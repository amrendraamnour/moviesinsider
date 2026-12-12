import Link from "next/link";
import type { Metadata } from "next";
import { getPostFacets } from "@/lib/supabase/posts";
import { defaultCategories } from "@/menu.config";
import { Section, Container } from "@/components/craft";
import { Badge } from "@/components/ui/badge";
import BackButton from "@/components/back";
import { FolderOpen } from "lucide-react";

import { siteConfig } from "@/site.config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Categories",
  description:
    "Browse all movie news, film reviews, trailers, and editorial categories on Movie Insider.",
  alternates: {
    canonical: `${siteConfig.site_domain.replace(/\/$/, "")}/posts/categories`,
  },
  openGraph: {
    title: `All Categories | ${siteConfig.site_name}`,
    description:
      "Browse all movie news, film reviews, trailers, and editorial categories on Movie Insider.",
    url: `${siteConfig.site_domain.replace(/\/$/, "")}/posts/categories`,
    type: "website",
  },
};

export default async function CategoriesPage() {
  const { categories: liveCategories } = await getPostFacets();
  const categories = Array.from(
    new Set([...defaultCategories, ...liveCategories])
  );

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-8">
        <div className="flex items-center justify-between border-b pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <FolderOpen className="h-7 w-7 text-primary" />
              All Categories
            </h1>
            <p className="text-muted-foreground">
              Choose a category to filter blog posts.
            </p>
          </div>
          <BackButton />
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/posts?category=${encodeURIComponent(cat)}`}
              className="p-6 rounded-xl border bg-card hover:border-primary/50 hover:shadow-sm transition-all flex items-center justify-between"
            >
              <span className="font-semibold text-lg">{cat}</span>
              <Badge variant="outline">Browse &rarr;</Badge>
            </Link>
          ))}
        </div>
      </Container>
    </Section>
  );
}
