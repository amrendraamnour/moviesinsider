"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import type { PostWithAuthor } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  X,
} from "lucide-react";

interface PostsManagementListProps {
  posts: PostWithAuthor[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
  categories: string[];
  basePath: string;
  extraQuery?: Record<string, string>;
  initialSearch?: string;
  initialStatus?: string;
  initialCategory?: string;
}

function getPageWindow(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

export function PostsManagementList({
  posts,
  total,
  page,
  totalPages,
  pageSize,
  categories,
  basePath,
  extraQuery,
  initialSearch = "",
  initialStatus = "all",
  initialCategory = "all",
}: PostsManagementListProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(initialSearch);

  React.useEffect(() => {
    setSearchValue(initialSearch);
  }, [initialSearch]);

  const buildUrl = React.useCallback(
    (overrides: {
      search?: string;
      status?: string;
      category?: string;
      page?: number;
    }) => {
      const sp = new URLSearchParams();
      if (extraQuery) {
        Object.entries(extraQuery).forEach(([k, v]) => {
          if (v) sp.set(k, v);
        });
      }

      const nextSearch =
        overrides.search !== undefined ? overrides.search : initialSearch;
      const nextStatus =
        overrides.status !== undefined ? overrides.status : initialStatus;
      const nextCategory =
        overrides.category !== undefined ? overrides.category : initialCategory;
      const nextPage = overrides.page !== undefined ? overrides.page : page;

      if (nextSearch.trim()) sp.set("search", nextSearch.trim());
      if (nextStatus && nextStatus !== "all") sp.set("status", nextStatus);
      if (nextCategory && nextCategory !== "all")
        sp.set("category", nextCategory);
      if (nextPage > 1) sp.set("page", String(nextPage));

      const qs = sp.toString();
      return `${basePath}${qs ? `?${qs}` : ""}`;
    },
    [basePath, extraQuery, initialCategory, initialSearch, initialStatus, page]
  );

  const debouncedSearch = useDebouncedCallback((term: string) => {
    router.push(buildUrl({ search: term, page: 1 }));
  }, 300);

  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, page * pageSize);
  const pageNumbers = getPageWindow(page, totalPages);

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl border bg-card">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder="Search posts by title, slug, or subtitle..."
            value={searchValue}
            onChange={(e) => {
              const next = e.target.value;
              setSearchValue(next);
              debouncedSearch(next);
            }}
            className="pl-9 pr-8"
            aria-label="Search posts"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                setSearchValue("");
                router.push(buildUrl({ search: "", page: 1 }));
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter Pills */}
          <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
            {(["all", "published", "draft"] as const).map((st) => {
              const active = (initialStatus || "all") === st;
              return (
                <Link
                  key={st}
                  href={buildUrl({ status: st, page: 1 })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st}
                </Link>
              );
            })}
          </div>

          {/* Category Filter */}
          <Select
            value={initialCategory || "all"}
            onValueChange={(val) =>
              router.push(buildUrl({ category: val, page: 1 }))
            }
          >
            <SelectTrigger className="w-[160px] h-9 text-xs">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(initialSearch ||
            (initialStatus && initialStatus !== "all") ||
            (initialCategory && initialCategory !== "all")) && (
            <Button asChild variant="ghost" size="sm" className="h-9 text-xs">
              <Link href={buildUrl({ search: "", status: "all", category: "all", page: 1 })}>
                Reset
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          {total === 0
            ? "No matching posts found"
            : `Showing ${startIdx}–${endIdx} of ${total.toLocaleString()} post${total === 1 ? "" : "s"}`}
        </span>
        {totalPages > 1 && (
          <span>
            Page {page} of {totalPages}
          </span>
        )}
      </div>

      {/* Posts List */}
      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center space-y-3 bg-card/50">
          <p className="text-base font-medium">No posts found</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting your search or filter criteria, or create a new post.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {(initialSearch ||
              (initialStatus && initialStatus !== "all") ||
              (initialCategory && initialCategory !== "all")) && (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={buildUrl({
                    search: "",
                    status: "all",
                    category: "all",
                    page: 1,
                  })}
                >
                  Clear Filters
                </Link>
              </Button>
            )}
            <Button asChild size="sm">
              <Link href="/editor/new">
                <Plus className="h-4 w-4 mr-1.5" />
                Write New Post
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-card divide-y overflow-hidden">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      post.status === "published" ? "default" : "secondary"
                    }
                    className="capitalize text-[11px]"
                  >
                    {post.status}
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {post.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {post.reading_time_minutes} min
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Updated{" "}
                    {new Date(post.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  {post.author?.full_name && (
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      &bull; {post.author.full_name}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold truncate">
                  <Link
                    href={`/editor/${post.id}`}
                    className="hover:text-primary transition-colors"
                  >
                    {post.title}
                  </Link>
                </h3>

                <p className="text-xs text-muted-foreground font-mono truncate">
                  /posts/{post.slug}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {post.status === "published" && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/posts/${post.slug}`} target="_blank">
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      View
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm">
                  <Link href={`/editor/${post.id}`}>
                    <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                    Edit
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button
            asChild={page > 1}
            variant="outline"
            size="sm"
            disabled={page <= 1}
          >
            {page > 1 ? (
              <Link href={buildUrl({ page: page - 1 })}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Link>
            ) : (
              <span>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </span>
            )}
          </Button>

          <div className="flex flex-wrap items-center gap-1">
            {pageNumbers.map((p, idx) =>
              p === "..." ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-xs text-muted-foreground"
                >
                  ...
                </span>
              ) : (
                <Button
                  key={p}
                  asChild={p !== page}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  className="h-8 w-8 p-0 text-xs"
                >
                  {p !== page ? (
                    <Link href={buildUrl({ page: p })}>{p}</Link>
                  ) : (
                    <span>{p}</span>
                  )}
                </Button>
              )
            )}
          </div>

          <Button
            asChild={page < totalPages}
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
          >
            {page < totalPages ? (
              <Link href={buildUrl({ page: page + 1 })}>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            ) : (
              <span>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
