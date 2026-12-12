import Link from "next/link";
import type { ArchiveMonthItem, SidebarPostItem } from "@/lib/supabase/posts";
import type { Ad } from "@/lib/supabase/types";
import { AdRotator } from "@/components/ads/ad-rotator";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, FolderOpen, Layers } from "lucide-react";

function SidebarMiniCard({ post }: { post: SidebarPostItem }) {
  const dateStr = new Date(
    post.published_at || post.created_at
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group flex items-start gap-3 p-2.5 rounded-lg border bg-background hover:border-primary/50 hover:bg-accent/40 transition-all"
    >
      <div className="w-20 h-14 rounded-md overflow-hidden bg-muted shrink-0 border">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
            No img
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="text-sm font-semibold leading-snug line-clamp-2 group-hover:text-primary transition-colors">
          {post.title}
        </h4>
        <span className="text-[11px] text-muted-foreground block">
          {dateStr}
        </span>
      </div>
    </Link>
  );
}

export function PostSidebar({
  recentPosts,
  sameCategoryPosts,
  currentCategory,
  archives,
  activeMonth,
  sidebarAds = [],
  adsenseClientId = "",
}: {
  recentPosts: SidebarPostItem[];
  sameCategoryPosts?: SidebarPostItem[];
  currentCategory?: string;
  archives: ArchiveMonthItem[];
  activeMonth?: string;
  sidebarAds?: Ad[];
  adsenseClientId?: string;
}) {
  return (
    <aside className="w-full space-y-6">
      {sidebarAds.length > 0 && (
        <AdRotator ads={sidebarAds} adsenseClientId={adsenseClientId} />
      )}

      {/* Section 1: Recent 5 Posts */}
      <section className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold tracking-tight flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Recent Posts
          </h3>
          <Link
            href="/posts"
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            View all
          </Link>
        </div>
        {recentPosts.length > 0 ? (
          <div className="space-y-3">
            {recentPosts.map((post) => (
              <SidebarMiniCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No recent posts yet.</p>
        )}
      </section>

      {/* Section 2: Recent 5 from Same Category */}
      {currentCategory && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-base font-bold tracking-tight flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              More in {currentCategory}
            </h3>
            <Link
              href={`/posts?category=${encodeURIComponent(currentCategory)}`}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              All
            </Link>
          </div>
          {sameCategoryPosts && sameCategoryPosts.length > 0 ? (
            <div className="space-y-3">
              {sameCategoryPosts.map((post) => (
                <SidebarMiniCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No other posts in {currentCategory} yet.
            </p>
          )}
        </section>
      )}

      {/* Section 3: Archive by Month */}
      <section className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-bold tracking-tight flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Archive by Month
          </h3>
          <FolderOpen className="h-4 w-4 text-muted-foreground" />
        </div>
        {archives.length > 0 ? (
          <ul className="space-y-1.5">
            {archives.map((item) => {
              const isSelected = activeMonth === item.monthKey;
              return (
                <li key={item.monthKey}>
                  <Link
                    href={
                      isSelected
                        ? "/posts"
                        : `/posts?month=${encodeURIComponent(item.monthKey)}`
                    }
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-medium"
                        : "hover:bg-accent text-foreground/90"
                    }`}
                  >
                    <span>{item.label}</span>
                    <Badge
                      variant={isSelected ? "secondary" : "outline"}
                      className="text-xs"
                    >
                      {item.count}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No archives yet.</p>
        )}
      </section>
    </aside>
  );
}
