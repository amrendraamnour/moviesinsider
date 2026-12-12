import { unstable_cache } from "next/cache";
import { createClient, createPublicClient } from "./server";
import { getSupabaseConfig } from "./config";
import type { Ad, AdPageTarget, AdPlacement, AdSettings } from "./types";

const fetchCachedAdSettings = unstable_cache(
  async (): Promise<AdSettings> => {
    const fallback: AdSettings = {
      id: "default",
      adsense_client_id: "",
      auto_ads_enabled: false,
      updated_at: new Date().toISOString(),
    };

    const supabase = createPublicClient();
    if (!supabase) return fallback;

    const { data, error } = await supabase
      .from("ad_settings")
      .select("*")
      .eq("id", "default")
      .single();

    if (error || !data) {
      return fallback;
    }

    return data as AdSettings;
  },
  ["ad-settings"],
  { revalidate: 60 }
);

export async function getAdSettings(): Promise<AdSettings> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return {
      id: "default",
      adsense_client_id: "",
      auto_ads_enabled: false,
      updated_at: new Date().toISOString(),
    };
  }
  return fetchCachedAdSettings();
}

const fetchCachedActiveAds = unstable_cache(
  async (): Promise<Ad[]> => {
    const supabase = createPublicClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("ads")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data as Ad[];
  },
  ["active-ads"],
  { revalidate: 60 }
);

export async function getActiveAds(
  placement?: AdPlacement,
  pageTarget?: AdPageTarget
): Promise<Ad[]> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) return [];

  const allActive = await fetchCachedActiveAds();
  const now = Date.now();

  return allActive.filter((ad) => {
    if (placement && ad.placement !== placement) return false;
    const afterStart = !ad.starts_at || new Date(ad.starts_at).getTime() <= now;
    const beforeEnd = !ad.ends_at || new Date(ad.ends_at).getTime() >= now;
    if (!afterStart || !beforeEnd) return false;

    if (pageTarget) {
      const targets = ad.target_pages?.length ? ad.target_pages : ["all"];
      if (!targets.includes("all") && !targets.includes(pageTarget)) {
        return false;
      }
    }
    return true;
  });
}

export async function getAllAdsForAdmin(): Promise<Ad[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }
  return data as Ad[];
}
