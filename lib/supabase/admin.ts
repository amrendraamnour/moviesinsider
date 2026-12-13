import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

export function createAdminClient() {
  const { url, isConfigured } = getSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

  if (!isConfigured || !serviceRoleKey) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function resolveDefaultAuthorId(
  preferredId?: string
): Promise<string | null> {
  if (preferredId?.trim()) {
    return preferredId.trim();
  }

  const envAuthor = process.env.MCP_DEFAULT_AUTHOR_ID?.trim();
  if (envAuthor) {
    return envAuthor;
  }

  const supabase = createAdminClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, role")
    .in("role", ["admin", "editor"])
    .order("created_at", { ascending: true })
    .limit(1);

  if (data && data.length > 0) {
    return data[0].id as string;
  }

  return null;
}
