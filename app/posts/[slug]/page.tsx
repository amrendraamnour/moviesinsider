import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPostBySlug, getPostSidebarData } from "@/lib/supabase/posts";
import { getActiveAds, getAdSettings } from "@/lib/supabase/ads";
import { getCurrentUserProfile } from "@/lib/supabase/server";
import { siteConfig } from "@/site.config";
import { BlockRenderer } from "@/components/posts/block-renderer";
import { PostSidebar } from "@/components/posts/post-sidebar";
import { AdRotator } from "@/components/ads/ad-rotator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ShareButtons from "@/components/share-client";
import BackButton from "@/components/back";
import { Calendar, Clock, Edit3, User } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPostBySlug(slug);

  if (!post) {
    return { title: "Post Not Found" };
  }

  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const canonicalUrl =
    post.canonical_url?.trim() || `${baseUrl}/posts/${post.slug}`;
  const metaTitle = post.meta_title?.trim() || post.title;
  const description =
    post.meta_description?.trim() ||
    post.subtitle ||
    post.excerpt ||
    post.title;
  const keywords = Array.from(
    new Set([
      ...(post.meta_keywords || []),
      post.category,
      ...(post.tags || []),
    ])
  ).filter(Boolean);
  const ogImage =
    post.og_image_url?.trim() ||
    post.cover_image_url ||
    `${baseUrl}/api/og?title=${encodeURIComponent(metaTitle)}&description=${encodeURIComponent(description)}`;

  const resolvedTitle = metaTitle.toLowerCase().includes("movie insider")
    ? { absolute: metaTitle }
    : metaTitle;

  return {
    title: resolvedTitle,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: metaTitle,
      description,
      type: "article",
      url: canonicalUrl,
      publishedTime: post.published_at || post.created_at,
      modifiedTime: post.updated_at || post.published_at || post.created_at,
      section: post.category,
      tags: post.tags,
      authors: [post.author?.full_name || "Movie Insider Editorial"],
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: post.cover_image_caption || metaTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description,
      images: [ogImage],
    },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [
    { post, isDemo },
    profile,
    inlineAds,
    withinPostAds,
    sidebarAds,
    adSettings,
  ] = await Promise.all([
    getPostBySlug(slug),
    getCurrentUserProfile(),
    getActiveAds("inline", "post_detail"),
    getActiveAds("within_post", "post_detail"),
    getActiveAds("sidebar", "post_detail"),
    getAdSettings(),
  ]);

  if (!post) {
    notFound();
  }

  const sidebarData = await getPostSidebarData(slug, post.category);

  const canEdit =
    !isDemo && (profile?.role === "editor" || profile?.role === "admin");

  const isoPublished = post.published_at || post.created_at;
  const isoModified = post.updated_at || isoPublished;
  const dateStr = new Date(isoPublished).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.subtitle || post.excerpt || post.title,
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
    datePublished: isoPublished,
    dateModified: isoModified,
    articleSection: post.category,
    keywords: (post.tags || []).join(", "),
    author: {
      "@type": "Person",
      name: post.author?.full_name || "Movie Insider Editorial",
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.site_name,
      url: baseUrl,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${baseUrl}/posts/${post.slug}`,
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Posts",
        item: `${baseUrl}/posts`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.category,
        item: `${baseUrl}/posts?category=${encodeURIComponent(post.category)}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: post.title,
        item: `${baseUrl}/posts/${post.slug}`,
      },
    ],
  };

  return (
    <article className="w-full min-h-[calc(100vh-4rem)] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Full-Width Article Header */}
      <header className="w-full border-b bg-muted/30">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <BackButton />
              <Link href={`/posts?category=${encodeURIComponent(post.category)}`}>
                <Badge>{post.category}</Badge>
              </Link>
              <span className="text-xs text-muted-foreground flex items-center gap-1 ml-1">
                <Clock className="h-3.5 w-3.5" />
                {post.reading_time_minutes} min read
              </span>
            </div>

            {canEdit && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/editor/${post.id}`}>
                  <Edit3 className="h-4 w-4 mr-1.5" />
                  Edit Post
                </Link>
              </Button>
            )}
          </div>

          <div className="max-w-5xl space-y-4">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              {post.title}
            </h1>
            {post.subtitle && (
              <p className="text-lg sm:text-2xl text-muted-foreground leading-relaxed">
                {post.subtitle}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-sm text-muted-foreground">
            <div className="flex flex-wrap items-center gap-5">
              <span className="flex items-center gap-2 text-foreground font-medium">
                <User className="h-4 w-4 text-primary" />
                {post.author?.full_name || "Movie Insider Editorial"}
                {post.author?.role && (
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {post.author.role}
                  </Badge>
                )}
              </span>
              <time
                dateTime={isoPublished}
                className="flex items-center gap-1.5"
              >
                <Calendar className="h-4 w-4" />
                {dateStr}
              </time>
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/posts?tag=${encodeURIComponent(tag)}`}
                  >
                    <Badge variant="secondary" className="text-xs">
                      #{tag}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Full-Width Cover Image with Caption */}
      {post.cover_image_url && (
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
          <figure className="rounded-2xl overflow-hidden border bg-muted/30">
            <img
              src={post.cover_image_url}
              alt={post.cover_image_caption || post.title}
              className="w-full max-h-[680px] object-cover"
            />
            {post.cover_image_caption && (
              <figcaption className="px-5 py-3 text-sm text-muted-foreground border-t bg-card italic">
                {post.cover_image_caption}
              </figcaption>
            )}
          </figure>
        </div>
      )}

      {/* Article Body + Separate Right Sidebar */}
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-8 min-w-0">
          <BlockRenderer
            blocks={post.content_blocks}
            withinPostAds={withinPostAds}
            adsenseClientId={adSettings.adsense_client_id}
          />

          {inlineAds.length > 0 && (
            <AdRotator
              ads={inlineAds}
              adsenseClientId={adSettings.adsense_client_id}
            />
          )}

          {/* Author Bio Card */}
          {post.author && (
            <div className="p-5 rounded-xl border bg-muted/30 flex items-start gap-4">
              <div className="h-12 w-12 rounded-full overflow-hidden border bg-muted flex items-center justify-center shrink-0">
                {post.author.avatar_url ? (
                  <img
                    src={post.author.avatar_url}
                    alt={post.author.full_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    {post.author.full_name || "Movie Insider Editorial"}
                  </span>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {post.author.role}
                  </Badge>
                </div>
                {post.author.bio && (
                  <p className="text-sm text-muted-foreground">
                    {post.author.bio}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="pt-8 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ShareButtons
              title={post.title}
              description={post.subtitle || post.excerpt}
            />
            <Button asChild variant="outline">
              <Link href="/posts">Browse More Articles</Link>
            </Button>
          </div>
        </div>

        {/* Separate Right Sidebar Section */}
        <div className="lg:col-span-4 lg:sticky lg:top-28">
          <PostSidebar
            recentPosts={sidebarData.recentPosts}
            sameCategoryPosts={sidebarData.sameCategoryPosts}
            currentCategory={post.category}
            archives={sidebarData.archives}
            sidebarAds={sidebarAds}
            adsenseClientId={adSettings.adsense_client_id}
          />
        </div>
      </div>
    </article>
  );
}
