import { siteConfig } from "@/site.config";
import { buildSitemapIndexXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const now = new Date().toISOString();

  const xml = buildSitemapIndexXml([
    { loc: `${baseUrl}/sitemaps/pages.xml`, lastmod: now },
    { loc: `${baseUrl}/sitemaps/posts.xml`, lastmod: now },
    { loc: `${baseUrl}/sitemaps/categories.xml`, lastmod: now },
    { loc: `${baseUrl}/sitemaps/tags.xml`, lastmod: now },
  ]);

  return xmlResponse(xml);
}
