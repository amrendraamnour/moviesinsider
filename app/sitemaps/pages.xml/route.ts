import { siteConfig } from "@/site.config";
import { STATIC_PAGES } from "@/lib/static-pages";
import { buildUrlSetXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const now = new Date().toISOString();

  const entries = [
    { loc: `${baseUrl}/`, lastmod: now, changefreq: "daily" as const, priority: "1.0" },
    { loc: `${baseUrl}/posts`, lastmod: now, changefreq: "daily" as const, priority: "0.9" },
    { loc: `${baseUrl}/posts/categories`, lastmod: now, changefreq: "weekly" as const, priority: "0.7" },
    { loc: `${baseUrl}/posts/tags`, lastmod: now, changefreq: "weekly" as const, priority: "0.7" },
    { loc: `${baseUrl}/pages`, lastmod: now, changefreq: "monthly" as const, priority: "0.5" },
    ...Object.keys(STATIC_PAGES).map((slug) => ({
      loc: `${baseUrl}/pages/${slug}`,
      lastmod: now,
      changefreq: "monthly" as const,
      priority: "0.6",
    })),
  ];

  return xmlResponse(buildUrlSetXml(entries));
}
