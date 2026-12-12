import { siteConfig } from "@/site.config";
import { defaultCategories } from "@/menu.config";
import { getPostFacets } from "@/lib/supabase/posts";
import { buildUrlSetXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const { categories: liveCategories } = await getPostFacets();
  const categories = Array.from(
    new Set([...defaultCategories, ...liveCategories])
  );
  const now = new Date().toISOString();

  const entries = categories.map((cat) => ({
    loc: `${baseUrl}/posts?category=${encodeURIComponent(cat)}`,
    lastmod: now,
    changefreq: "weekly" as const,
    priority: "0.7",
  }));

  return xmlResponse(buildUrlSetXml(entries));
}
