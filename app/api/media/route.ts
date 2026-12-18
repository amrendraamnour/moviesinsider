import { NextRequest, NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { convertImageToAvif } from "@/lib/media/convert-to-avif";
import type { ContentBlock } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RawStorageItem {
  name: string;
  id: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  metadata?: { size?: number; mimetype?: string } | null;
}

export async function GET() {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = createAdminClient() ?? (await createClient());
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  // List root files/folders and also recursively list 1-level subfolders (e.g., mcp/)
  const { data: rootItems, error: rootError } = await supabase.storage
    .from("post-images")
    .list("", { limit: 100, sortBy: { column: "created_at", order: "desc" } });

  if (rootError) {
    return NextResponse.json({ error: rootError.message }, { status: 500 });
  }

  const allFiles: {
    path: string;
    name: string;
    createdAt: string | null;
    size: number;
  }[] = [];

  const folders: string[] = [];
  for (const item of (rootItems ?? []) as RawStorageItem[]) {
    if (!item.name || item.name.startsWith(".")) continue;
    if (item.id === null) {
      folders.push(item.name);
    } else {
      allFiles.push({
        path: item.name,
        name: item.name,
        createdAt: item.created_at ?? item.updated_at ?? null,
        size: Number(item.metadata?.size || 0),
      });
    }
  }

  if (folders.length > 0) {
    const folderResults = await Promise.all(
      folders.map(async (folder) => {
        const { data: subItems } = await supabase.storage
          .from("post-images")
          .list(folder, {
            limit: 100,
            sortBy: { column: "created_at", order: "desc" },
          });
        return { folder, items: (subItems ?? []) as RawStorageItem[] };
      })
    );

    for (const { folder, items } of folderResults) {
      for (const item of items) {
        if (!item.name || item.name.startsWith(".") || item.id === null) continue;
        allFiles.push({
          path: `${folder}/${item.name}`,
          name: `${folder}/${item.name}`,
          createdAt: item.created_at ?? item.updated_at ?? null,
          size: Number(item.metadata?.size || 0),
        });
      }
    }
  }

  // Sort newest first
  allFiles.sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });

  // Fetch post image references to categorize Attached vs Unattached
  const { data: posts } = await supabase
    .from("posts")
    .select("id, title, cover_image_url, og_image_url, content_blocks");

  const urlToPosts = new Map<string, { id: string; title: string }[]>();
  const addRef = (rawUrl: string | null | undefined, post: { id: string; title: string }) => {
    const clean = rawUrl?.trim();
    if (!clean) return;
    const existing = urlToPosts.get(clean) ?? [];
    if (!existing.some((p) => p.id === post.id)) {
      existing.push(post);
      urlToPosts.set(clean, existing);
    }
  };

  for (const post of posts ?? []) {
    const ref = { id: String(post.id), title: String(post.title || "Untitled") };
    addRef(post.cover_image_url, ref);
    addRef(post.og_image_url, ref);
    if (Array.isArray(post.content_blocks)) {
      for (const block of post.content_blocks as ContentBlock[]) {
        if (block.type === "image" && block.url) {
          addRef(block.url, ref);
        }
      }
    }
  }

  const files = allFiles.map((file) => {
    const {
      data: { publicUrl },
    } = supabase.storage.from("post-images").getPublicUrl(file.path);

    // Match either exact publicUrl or path suffix
    let attachedPosts = urlToPosts.get(publicUrl) ?? [];
    if (attachedPosts.length === 0) {
      for (const [url, refs] of urlToPosts.entries()) {
        if (url.endsWith(`/${file.path}`) || url.includes(`/post-images/${file.path}`)) {
          attachedPosts = refs;
          break;
        }
      }
    }

    return {
      path: file.path,
      name: file.name,
      url: publicUrl,
      createdAt: file.createdAt,
      size: file.size,
      attached: attachedPosts.length > 0,
      attachedCount: attachedPosts.length,
      attachedPosts: attachedPosts.slice(0, 3),
    };
  });

  return NextResponse.json({ files });
}

export async function POST(request: NextRequest) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = createAdminClient() ?? (await createClient());
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing file field" }, { status: 400 });
  }

  if (file.size === 0 || file.size > 15 * 1024 * 1024) {
    return NextResponse.json(
      { error: "File must be non-empty and <= 15MB" },
      { status: 400 }
    );
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  let uploadBuffer: Buffer = rawBuffer;
  let contentType = file.type || "image/avif";
  let ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "avif";

  if (!file.type || file.type.startsWith("image/")) {
    try {
      const converted = await convertImageToAvif(rawBuffer);
      uploadBuffer = converted.buffer;
      contentType = converted.contentType;
      ext = converted.ext;
    } catch {
      // Fallback for non-raster images like SVG if sharp cannot rasterize
    }
  }

  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from("post-images")
    .upload(fileName, uploadBuffer, {
      contentType,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("post-images").getPublicUrl(fileName);

  return NextResponse.json({
    publicUrl,
    path: fileName,
    contentType,
  });
}

export async function DELETE(request: NextRequest) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = createAdminClient() ?? (await createClient());
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  let path = request.nextUrl.searchParams.get("path")?.trim() || "";
  if (!path) {
    try {
      const body = await request.json();
      path = typeof body.path === "string" ? body.path.trim() : "";
    } catch {
      // ignore invalid JSON
    }
  }

  if (!path || path.includes("..")) {
    return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
  }

  const { error } = await supabase.storage.from("post-images").remove([path]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, path });
}
