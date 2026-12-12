import { siteConfig } from "@/site.config";
import { getPublishedPosts } from "@/lib/supabase/posts";
import { buildUrlSetXml, xmlResponse } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const { posts } = await getPublishedPosts({ page: 1, pageSize: 1000 });

  const entries = posts.map((post) => ({
    loc: `${baseUrl}/posts/${post.slug}`,
    lastmod: new Date(
      post.updated_at || post.published_at || post.created_at
    ).toISOString(),
    changefreq: "weekly" as const,
    priority: "0.8",
  }));

  return xmlResponse(buildUrlSetXml(entries));
}
