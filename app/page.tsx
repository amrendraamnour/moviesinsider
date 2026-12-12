import Link from "next/link";
import { getPublishedPosts, getPostFacets } from "@/lib/supabase/posts";
import { getActiveAds, getAdSettings } from "@/lib/supabase/ads";
import { defaultCategories } from "@/menu.config";
import { SupabasePostCard } from "@/components/posts/supabase-post-card";
import { AdRotator } from "@/components/ads/ad-rotator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Calendar,
  Clock,
  Film,
  FolderOpen,
  User,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ posts, isDemo }, { categories: liveCategories }, inlineAds, adSettings] =
    await Promise.all([
      getPublishedPosts({ page: 1, pageSize: 9 }),
      getPostFacets(),
      getActiveAds("inline", "home"),
      getAdSettings(),
    ]);

  const categories = Array.from(
    new Set([...defaultCategories, ...liveCategories])
  );
  const featured = posts[0] ?? null;
  const recentPosts = posts.slice(1);

  return (
    <main className="w-full min-h-[calc(100vh-4rem)]">
      {isDemo && (
        <div className="w-full bg-amber-500/10 border-b border-amber-500/30 px-4 sm:px-6 lg:px-10 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Demo Mode:</strong> Add{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> and run{" "}
            <code className="font-mono">supabase/schema.sql</code> to connect
            your live Supabase database.
          </span>
          <Link href="/auth" className="underline font-medium">
            Sign In / Register &rarr;
          </Link>
        </div>
      )}

      {/* Full-Width Featured Blog Post Hero */}
      <section className="w-full border-b bg-gradient-to-b from-muted/50 via-background to-background">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          {featured ? (
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Featured Post</Badge>
                  <Link
                    href={`/posts?category=${encodeURIComponent(featured.category)}`}
                  >
                    <Badge variant="outline">{featured.category}</Badge>
                  </Link>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {featured.reading_time_minutes} min read
                  </span>
                </div>

                <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.1]">
                  {featured.title}
                </h1>

                {featured.subtitle && (
                  <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                    {featured.subtitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <User className="h-4 w-4" />
                    {featured.author?.full_name || "Movie Insider Editorial"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {new Date(
                      featured.published_at || featured.created_at
                    ).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button asChild size="lg">
                    <Link href={`/posts/${featured.slug}`}>
                      Read Full Post
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/posts">Browse All Posts</Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <Link
                  href={`/posts/${featured.slug}`}
                  className="block rounded-2xl overflow-hidden border bg-muted shadow-lg group"
                >
                  {featured.cover_image_url ? (
                    <img
                      src={featured.cover_image_url}
                      alt={featured.cover_image_caption || featured.title}
                      className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full aspect-[16/10] flex items-center justify-center text-muted-foreground">
                      <Film className="h-12 w-12" />
                    </div>
                  )}
                  {featured.cover_image_caption && (
                    <div className="px-4 py-2.5 text-xs text-muted-foreground bg-card border-t italic">
                      {featured.cover_image_caption}
                    </div>
                  )}
                </Link>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center space-y-4">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                Welcome to Movie Insider Blog
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                No published posts yet. Sign in to the Admin / Editor panel to
                publish your first story.
              </p>
              <Button asChild size="lg">
                <Link href="/posts">Explore Posts</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Full-Width Latest Blog Posts Grid */}
      <section className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
        {inlineAds.length > 0 && (
          <AdRotator
            ads={inlineAds}
            adsenseClientId={adSettings.adsense_client_id}
          />
        )}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Latest Blog Posts
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Recent articles, reviews, and editorial stories.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/posts">
              View All Posts
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {(recentPosts.length > 0 ? recentPosts : posts).map((post) => (
            <SupabasePostCard key={post.id} post={post} />
          ))}
        </div>
      </section>

      {/* Browse by Category Strip */}
      <section className="w-full border-t bg-muted/20">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-primary" />
              Browse by Category
            </h2>
            <Link
              href="/posts/categories"
              className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              All Categories
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => (
              <Button key={cat} asChild variant="outline" size="sm">
                <Link href={`/posts?category=${encodeURIComponent(cat)}`}>
                  {cat}
                </Link>
              </Button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
