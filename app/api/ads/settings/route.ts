import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({
      settings: { adsense_client_id: "", auto_ads_enabled: false },
    });
  }

  const { data, error } = await supabase
    .from("ad_settings")
    .select("*")
    .eq("id", "default")
    .single();

  if (error || !data) {
    return NextResponse.json({
      settings: { adsense_client_id: "", auto_ads_enabled: false },
    });
  }

  return NextResponse.json({ settings: data });
}

export async function PATCH(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return NextResponse.json(
      { error: "Only editors and admins can update AdSense settings" },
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
  const adsense_client_id = String(body.adsense_client_id || "").trim();
  const auto_ads_enabled = Boolean(body.auto_ads_enabled);

  const { data, error } = await supabase
    .from("ad_settings")
    .upsert(
      {
        id: "default",
        adsense_client_id,
        auto_ads_enabled,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ settings: data });
}
