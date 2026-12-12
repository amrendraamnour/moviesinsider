import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { estimateReadingTime } from "@/lib/supabase/posts";
import type { ContentBlock, PostStatus } from "@/lib/supabase/types";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("posts")
    .select("*, author:profiles(id, full_name, email, avatar_url, role)")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ posts: data });
}

export async function POST(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can create posts" },
      { status: 403 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const body = await request.json();
  const title = String(body.title || "").trim();
  const subtitle = String(body.subtitle || "").trim();
  const excerpt = String(body.excerpt || "").trim();
  const rawSlug = String(body.slug || "").trim();
  const slug = slugify(rawSlug || title) || `post-${Date.now()}`;
  const cover_image_url = body.cover_image_url
    ? String(body.cover_image_url).trim()
    : null;
  const cover_image_caption = body.cover_image_caption
    ? String(body.cover_image_caption).trim()
    : null;
  const content_blocks: ContentBlock[] = Array.isArray(body.content_blocks)
    ? body.content_blocks
    : [];
  const category = String(body.category || "News").trim() || "News";
  const tags: string[] = Array.isArray(body.tags)
    ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
    : [];
  const meta_title = String(body.meta_title || "").trim();
  const meta_description = String(body.meta_description || "").trim();
  const meta_keywords: string[] = Array.isArray(body.meta_keywords)
    ? body.meta_keywords.map((k: unknown) => String(k).trim()).filter(Boolean)
    : [];
  const canonical_url = String(body.canonical_url || "").trim();
  const og_image_url = String(body.og_image_url || "").trim();
  const status: PostStatus =
    body.status === "published" ? "published" : "draft";

  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const reading_time_minutes = estimateReadingTime(
    title,
    subtitle,
    content_blocks
  );

  const { data, error } = await supabase
    .from("posts")
    .insert({
      title,
      subtitle,
      excerpt: excerpt || subtitle,
      slug,
      cover_image_url,
      cover_image_caption,
      content_blocks,
      category,
      tags,
      meta_title,
      meta_description,
      meta_keywords,
      canonical_url,
      og_image_url,
      status,
      reading_time_minutes,
      author_id: profile.id,
      published_at: status === "published" ? new Date().toISOString() : null,
    })
    .select("*, author:profiles(*)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ post: data }, { status: 201 });
}
