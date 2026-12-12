import { NextResponse } from "next/server";
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  const profile = await getCurrentUserProfile();
  if (!profile) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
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
  const updates = {
    full_name: String(body.full_name ?? profile.full_name).trim(),
    avatar_url: body.avatar_url ? String(body.avatar_url).trim() : null,
    bio: String(body.bio ?? "").trim(),
    website_url: String(body.website_url ?? "").trim(),
    twitter_handle: String(body.twitter_handle ?? "").trim(),
    location: String(body.location ?? "").trim(),
  };

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", profile.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}
