import Link from "next/link";
import type { PostWithAuthor } from "@/lib/supabase/types";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User } from "lucide-react";

export function SupabasePostCard({ post }: { post: PostWithAuthor }) {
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
      className="group rounded-xl border bg-card overflow-hidden flex flex-col justify-between hover:border-primary/50 hover:shadow-md transition-all"
    >
      <div>
        <div className="aspect-[16/10] w-full overflow-hidden bg-muted relative">
          {post.cover_image_url ? (
            <img
              src={post.cover_image_url}
              alt={post.cover_image_caption || post.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
              No cover image
            </div>
          )}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <Badge className="shadow-sm">{post.category}</Badge>
          </div>
        </div>

        <div className="p-5 space-y-2.5">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {post.reading_time_minutes} min read
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {dateStr}
            </span>
          </div>

          <h3 className="text-lg font-bold leading-snug group-hover:text-primary transition-colors line-clamp-2">
            {post.title}
          </h3>

          {(post.subtitle || post.excerpt) && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {post.subtitle || post.excerpt}
            </p>
          )}

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {post.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary" className="text-[11px]">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 py-3.5 border-t bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5 truncate">
          <User className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {post.author?.full_name || "Movie Insider Editorial"}
          </span>
        </span>
        <span className="text-primary font-medium shrink-0">Read more &rarr;</span>
      </div>
    </Link>
  );
}
