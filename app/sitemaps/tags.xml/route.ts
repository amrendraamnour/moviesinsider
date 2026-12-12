import { siteConfig } from "@/site.config";
import { getPostFacets } from "@/lib/supabase/posts";
import { buildUrlSetXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const { tags } = await getPostFacets();
  const now = new Date().toISOString();

  const entries = tags.map((tag) => ({
    loc: `${baseUrl}/posts?tag=${encodeURIComponent(tag)}`,
    lastmod: now,
    changefreq: "weekly" as const,
    priority: "0.6",
  }));

  return xmlResponse(buildUrlSetXml(entries));
}
