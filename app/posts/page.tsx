import Link from "next/link";
import { getPublishedPosts, getPostFacets, getPostSidebarData } from "@/lib/supabase/posts";
import { getActiveAds, getAdSettings } from "@/lib/supabase/ads";
import { Container, Section } from "@/components/craft";
import { SupabasePostCard } from "@/components/posts/supabase-post-card";
import { PostSidebar } from "@/components/posts/post-sidebar";
import { AdRotator } from "@/components/ads/ad-rotator";
import { SearchInput } from "@/components/posts/search-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import type { Metadata } from "next";
import { siteConfig } from "@/site.config";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    tag?: string;
    month?: string;
    page?: string;
    search?: string;
  }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");

  let title = "All Stories & Articles";
  let description =
    "Browse all movie news, film reviews, trailers, and editorial features on Movie Insider.";
  let canonical = `${baseUrl}/posts`;

  if (params.category) {
    title = `${params.category} Articles & Reviews`;
    description = `Explore the latest ${params.category} movie news, reviews, and editorial analysis on Movie Insider.`;
    canonical = `${baseUrl}/posts?category=${encodeURIComponent(params.category)}`;
  } else if (params.tag) {
    title = `#${params.tag} Articles`;
    description = `Browse Movie Insider stories and reviews tagged with #${params.tag}.`;
    canonical = `${baseUrl}/posts?tag=${encodeURIComponent(params.tag)}`;
  } else if (params.search) {
    title = `Search: ${params.search}`;
    description = `Search results for "${params.search}" on Movie Insider.`;
  }

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} | ${siteConfig.site_name}`,
      description,
      url: canonical,
      type: "website",
    },
    ...(params.search
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export const dynamic = "force-dynamic";

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    tag?: string;
    month?: string;
    page?: string;
    search?: string;
  }>;
}) {
  const params = await searchParams;
  const page = params.page ? Math.max(1, parseInt(params.page, 10) || 1) : 1;

  const [
    { posts, total, totalPages, isDemo },
    { categories, tags },
    inlineAds,
    sidebarAds,
    adSettings,
    sidebarData,
  ] = await Promise.all([
    getPublishedPosts({
      category: params.category,
      tag: params.tag,
      month: params.month,
      search: params.search,
      page,
      pageSize: 12,
    }),
    getPostFacets(),
    getActiveAds("inline", "posts_list"),
    getActiveAds("sidebar", "posts_list"),
    getAdSettings(),
    getPostSidebarData(undefined, params.category),
  ]);

  const buildUrl = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const merged = {
      category: params.category,
      tag: params.tag,
      month: params.month,
      search: params.search,
      page: page > 1 ? page : undefined,
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && !(k === "page" && Number(v) <= 1)) {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    return `/posts${qs ? `?${qs}` : ""}`;
  };

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {params.category
                ? `${params.category} Stories`
                : params.tag
                  ? `Posts Tagged #${params.tag}`
                  : params.search
                    ? `Search: "${params.search}"`
                    : "All Stories & Articles"}
            </h1>
            <p className="text-muted-foreground">
              {total} {total === 1 ? "article" : "articles"} published
              {isDemo ? " (Demo Mode)" : ""}
            </p>
          </div>
          <div className="w-full md:w-80">
            <SearchInput defaultValue={params.search} />
          </div>
        </div>

        {/* Category & Tag Filters */}
        <div className="flex flex-col gap-3">
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground mr-1">
                Categories:
              </span>
              <Link href={buildUrl({ category: undefined, page: 1 })}>
                <Badge
                  variant={!params.category ? "default" : "outline"}
                  className="cursor-pointer"
                >
                  All
                </Badge>
              </Link>
              {categories.map((cat) => (
                <Link key={cat} href={buildUrl({ category: cat, page: 1 })}>
                  <Badge
                    variant={
                      params.category?.toLowerCase() === cat.toLowerCase()
                        ? "default"
                        : "outline"
                    }
                    className="cursor-pointer"
                  >
                    {cat}
                  </Badge>
                </Link>
              ))}
            </div>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground mr-1">
                Tags:
              </span>
              {tags.map((tag) => (
                <Link
                  key={tag}
                  href={buildUrl({
                    tag: params.tag === tag ? undefined : tag,
                    page: 1,
                  })}
                >
                  <Badge
                    variant={params.tag === tag ? "default" : "secondary"}
                    className="cursor-pointer text-xs"
                  >
                    #{tag}
                  </Badge>
                </Link>
              ))}
              {(params.category || params.tag || params.month || params.search) && (
                <Button asChild variant="ghost" size="sm" className="h-6 px-2">
                  <Link href="/posts">Clear filters</Link>
                </Button>
              )}
            </div>
          )}
        </div>

        {inlineAds.length > 0 && (
          <AdRotator
            ads={inlineAds}
            adsenseClientId={adSettings.adsense_client_id}
          />
        )}

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 xl:col-span-9 space-y-8 min-w-0">
            {posts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {posts.map((post) => (
                  <SupabasePostCard key={post.id} post={post} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-12 text-center space-y-3">
                <p className="text-lg font-medium">No posts found</p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your search or filter criteria.
                </p>
                <Button asChild variant="outline">
                  <Link href="/posts">Reset Filters</Link>
                </Button>
              </div>
            )}

            {totalPages > 1 && (
              <div className="pt-4 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    {page > 1 && (
                      <PaginationItem>
                        <PaginationPrevious
                          href={buildUrl({ page: page - 1 })}
                        />
                      </PaginationItem>
                    )}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (pageNum) => (
                        <PaginationItem key={pageNum}>
                          <PaginationLink
                            href={buildUrl({ page: pageNum })}
                            isActive={pageNum === page}
                          >
                            {pageNum}
                          </PaginationLink>
                        </PaginationItem>
                      )
                    )}
                    {page < totalPages && (
                      <PaginationItem>
                        <PaginationNext href={buildUrl({ page: page + 1 })} />
                      </PaginationItem>
                    )}
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-28">
            <PostSidebar
              recentPosts={sidebarData.recentPosts}
              sameCategoryPosts={sidebarData.sameCategoryPosts}
              currentCategory={params.category}
              archives={sidebarData.archives}
              activeMonth={params.month}
              sidebarAds={sidebarAds}
              adsenseClientId={adSettings.adsense_client_id}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}
