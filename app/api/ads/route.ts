import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import type {
  AdFormat,
  AdPageTarget,
  AdPlacement,
  AdType,
} from "@/lib/supabase/types";

const ALLOWED_PLACEMENTS: AdPlacement[] = [
  "header",
  "inline",
  "within_post",
  "sidebar",
  "footer",
];
const ALLOWED_TYPES: AdType[] = ["adsense", "custom"];
const ALLOWED_FORMATS: AdFormat[] = [
  "auto",
  "in-article",
  "fluid",
  "rectangle",
  "horizontal",
  "vertical",
];
const ALLOWED_PAGES: AdPageTarget[] = [
  "all",
  "home",
  "posts_list",
  "post_detail",
  "pages",
];

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ ads: [] });
  }

  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ads: [] });
  }

  return NextResponse.json({ ads: data ?? [] });
}

export async function POST(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage ads" },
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
  const ad_type: AdType = ALLOWED_TYPES.includes(body.ad_type)
    ? body.ad_type
    : "adsense";
  const adsense_slot_id = String(body.adsense_slot_id || "").trim();
  const ad_format: AdFormat = ALLOWED_FORMATS.includes(body.ad_format)
    ? body.ad_format
    : "auto";
  const image_url = String(body.image_url || "").trim();
  const target_url = String(body.target_url || "").trim();
  const placement: AdPlacement = ALLOWED_PLACEMENTS.includes(body.placement)
    ? body.placement
    : "within_post";
  const rawPages: unknown[] = Array.isArray(body.target_pages)
    ? body.target_pages
    : ["all"];
  const target_pages = rawPages.filter((p): p is AdPageTarget =>
    ALLOWED_PAGES.includes(p as AdPageTarget)
  );
  const max_per_page = Math.max(1, Math.min(10, Number(body.max_per_page) || 1));
  const insert_after_block = Math.max(
    1,
    Math.min(20, Number(body.insert_after_block) || 2)
  );
  const is_active = body.is_active !== false;

  if (!title) {
    return NextResponse.json({ error: "Ad title is required" }, { status: 400 });
  }

  if (ad_type === "adsense" && !adsense_slot_id) {
    return NextResponse.json(
      { error: "AdSense Slot ID is required for Google AdSense units" },
      { status: 400 }
    );
  }

  if (ad_type === "custom" && (!image_url || !target_url)) {
    return NextResponse.json(
      { error: "Image URL and target URL are required for custom banners" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("ads")
    .insert({
      title,
      ad_type,
      adsense_slot_id,
      ad_format,
      image_url,
      target_url,
      placement,
      target_pages: target_pages.length ? target_pages : ["all"],
      max_per_page,
      insert_after_block,
      is_active,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ad: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage ads" },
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
  if (!id) {
    return NextResponse.json({ error: "Ad id is required" }, { status: 400 });
  }

  if (body.action === "delete") {
    const { error: deleteError } = await supabase
      .from("ads")
      .delete()
      .eq("id", id);
    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  const updates: Record<string, unknown> = {};
  if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
  if (body.title !== undefined) updates.title = String(body.title).trim();
  if (ALLOWED_TYPES.includes(body.ad_type)) updates.ad_type = body.ad_type;
  if (body.adsense_slot_id !== undefined)
    updates.adsense_slot_id = String(body.adsense_slot_id).trim();
  if (ALLOWED_FORMATS.includes(body.ad_format))
    updates.ad_format = body.ad_format;
  if (body.image_url !== undefined)
    updates.image_url = String(body.image_url).trim();
  if (body.target_url !== undefined)
    updates.target_url = String(body.target_url).trim();
  if (ALLOWED_PLACEMENTS.includes(body.placement)) {
    updates.placement = body.placement;
  }
  if (Array.isArray(body.target_pages)) {
    const pages = body.target_pages.filter((p: unknown): p is AdPageTarget =>
      ALLOWED_PAGES.includes(p as AdPageTarget)
    );
    updates.target_pages = pages.length ? pages : ["all"];
  }
  if (body.max_per_page !== undefined) {
    updates.max_per_page = Math.max(
      1,
      Math.min(10, Number(body.max_per_page) || 1)
    );
  }
  if (body.insert_after_block !== undefined) {
    updates.insert_after_block = Math.max(
      1,
      Math.min(20, Number(body.insert_after_block) || 2)
    );
  }

  const { data, error } = await supabase
    .from("ads")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ad: data });
}

export async function DELETE(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can manage ads" },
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
    return NextResponse.json({ error: "Ad id is required" }, { status: 400 });
  }

  const { error } = await supabase.from("ads").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
