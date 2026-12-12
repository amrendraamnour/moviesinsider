import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import { estimateReadingTime } from "@/lib/supabase/posts";
import type { ContentBlock, PostStatus } from "@/lib/supabase/types";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can edit posts" },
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
  const updates: Record<string, unknown> = {};

  if (body.title !== undefined) updates.title = String(body.title).trim();
  if (body.subtitle !== undefined)
    updates.subtitle = String(body.subtitle).trim();
  if (body.excerpt !== undefined) updates.excerpt = String(body.excerpt).trim();
  if (body.slug !== undefined) updates.slug = String(body.slug).trim();
  if (body.cover_image_url !== undefined) {
    updates.cover_image_url = body.cover_image_url
      ? String(body.cover_image_url).trim()
      : null;
  }
  if (body.cover_image_caption !== undefined) {
    updates.cover_image_caption = body.cover_image_caption
      ? String(body.cover_image_caption).trim()
      : null;
  }
  if (Array.isArray(body.content_blocks)) {
    updates.content_blocks = body.content_blocks as ContentBlock[];
  }
  if (body.category !== undefined) {
    updates.category = String(body.category).trim() || "News";
  }
  if (Array.isArray(body.tags)) {
    updates.tags = body.tags
      .map((t: unknown) => String(t).trim())
      .filter(Boolean);
  }
  if (body.meta_title !== undefined) {
    updates.meta_title = String(body.meta_title).trim();
  }
  if (body.meta_description !== undefined) {
    updates.meta_description = String(body.meta_description).trim();
  }
  if (Array.isArray(body.meta_keywords)) {
    updates.meta_keywords = body.meta_keywords
      .map((k: unknown) => String(k).trim())
      .filter(Boolean);
  }
  if (body.canonical_url !== undefined) {
    updates.canonical_url = String(body.canonical_url).trim();
  }
  if (body.og_image_url !== undefined) {
    updates.og_image_url = String(body.og_image_url).trim();
  }
  if (body.status === "published" || body.status === "draft") {
    const nextStatus = body.status as PostStatus;
    updates.status = nextStatus;
    if (nextStatus === "published") {
      updates.published_at = body.published_at || new Date().toISOString();
    }
  }

  if (
    updates.title !== undefined ||
    updates.subtitle !== undefined ||
    updates.content_blocks !== undefined
  ) {
    updates.reading_time_minutes = estimateReadingTime(
      String(updates.title ?? ""),
      String(updates.subtitle ?? ""),
      (updates.content_blocks as ContentBlock[]) ?? []
    );
  }

  const { data, error } = await supabase
    .from("posts")
    .update(updates)
    .eq("id", id)
    .select("*, author:profiles(*)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ post: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can delete posts" },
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

  const { error } = await supabase.from("posts").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
