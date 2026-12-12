export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  const isValidUrl =
    url.startsWith("https://") || url.startsWith("http://");

  return {
    url,
    anonKey,
    isConfigured: Boolean(isValidUrl && anonKey.length > 0),
  };
}
