import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ categories: [] });
  }

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ categories: [] });
  }

  return NextResponse.json({ categories: data ?? [] });
}

export async function POST(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage categories" },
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
  const name = String(body.name || "").trim();
  const description = String(body.description || "").trim();
  const slug = slugify(String(body.slug || name));

  if (!name || !slug) {
    return NextResponse.json(
      { error: "Category name is required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("categories")
    .insert({ name, slug, description })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ category: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage categories" },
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
  const id = String(body.id || "").trim();
  const name = String(body.name || "").trim();
  const description = String(body.description || "").trim();
  const oldName = body.oldName ? String(body.oldName).trim() : null;

  if (!id || !name) {
    return NextResponse.json(
      { error: "Category id and name are required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("categories")
    .update({ name, slug: slugify(name), description })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Keep existing posts in sync if category was renamed
  if (oldName && oldName !== name) {
    await supabase
      .from("posts")
      .update({ category: name })
      .eq("category", oldName);
  }

  return NextResponse.json({ category: data });
}

export async function DELETE(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage categories" },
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

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { error: "Category id is required" },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
