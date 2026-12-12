import Link from "next/link";
import type { Metadata } from "next";
import { getPostFacets } from "@/lib/supabase/posts";
import { Section, Container } from "@/components/craft";
import { Badge } from "@/components/ui/badge";
import BackButton from "@/components/back";
import { Tag } from "lucide-react";

import { siteConfig } from "@/site.config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Tags",
  description:
    "Explore Movie Insider articles, reviews, and features by topic tags.",
  alternates: {
    canonical: `${siteConfig.site_domain.replace(/\/$/, "")}/posts/tags`,
  },
  openGraph: {
    title: `All Tags | ${siteConfig.site_name}`,
    description:
      "Explore Movie Insider articles, reviews, and features by topic tags.",
    url: `${siteConfig.site_domain.replace(/\/$/, "")}/posts/tags`,
    type: "website",
  },
};

export default async function TagsPage() {
  const { tags } = await getPostFacets();

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-8">
        <div className="flex items-center justify-between border-b pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Tag className="h-7 w-7 text-primary" />
              All Tags
            </h1>
            <p className="text-muted-foreground">
              Explore blog posts by topic tags.
            </p>
          </div>
          <BackButton />
        </div>

        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/posts?tag=${encodeURIComponent(tag)}`}
              >
                <Badge
                  variant="secondary"
                  className="text-sm px-4 py-2 hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                >
                  #{tag}
                </Badge>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">No tags available yet.</p>
        )}
      </Container>
    </Section>
  );
}
