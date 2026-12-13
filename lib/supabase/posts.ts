import { unstable_cache } from "next/cache";
import { createClient, createPublicClient } from "./server";
import { getSupabaseConfig } from "./config";
import type { ContentBlock, PostWithAuthor } from "./types";

export const DEMO_POSTS: PostWithAuthor[] = [
  {
    id: "demo-1",
    slug: "welcome-to-movie-insider-supabase-edition",
    title: "Inside the New Wave of Cinema: Practical Effects Meet IMAX Scale",
    subtitle:
      "How directors are blending tactile miniature work with cutting-edge digital cinematography to redefine theatrical spectacle.",
    excerpt:
      "A deep dive into modern blockbuster filmmaking, practical stunts, and why theater-first storytelling is making a massive comeback.",
    cover_image_url:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80",
    cover_image_caption:
      "Wide-format theatrical projection remains the gold standard for immersive cinema.",
    content_blocks: [
      {
        id: "b1",
        type: "title",
        content: "The Return of Tactile Filmmaking",
      },
      {
        id: "b2",
        type: "subtitle",
        content: "Why audiences respond to real sets, real stunts, and physical lighting",
      },
      {
        id: "b3",
        type: "text",
        content:
          "Over the past decade, studio tentpoles leaned heavily on full-CG environments. Now, a new generation of filmmakers is reversing that trend—building massive practical sets and shooting on large-format film to give every frame physical weight.",
      },
      {
        id: "b4",
        type: "image",
        url: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1400&q=80",
        caption:
          "Classic theater auditoriums continue to anchor major global release weekends.",
      },
      {
        id: "b5",
        type: "text",
        content:
          "Once you connect your Supabase project, every article you publish in the Post Editor will appear right here with full support for titles, subtitles, rich text blocks, and captioned photography.",
      },
    ],
    category: "Features",
    tags: ["Cinema", "IMAX", "Filmmaking", "Behind The Scenes"],
    status: "published",
    reading_time_minutes: 4,
    author_id: null,
    published_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    author: {
      id: "demo-author",
      full_name: "Movie Insider Editorial",
      email: "editorial@movieinsider.local",
      avatar_url: null,
      bio: "Movie Insider editorial team covering cinema, streaming, and filmmaking craft.",
      role: "admin",
    },
  },
  {
    id: "demo-2",
    slug: "top-upcoming-sci-fi-series-to-watch",
    title: "2026 Sci-Fi & Thriller Preview: The Series Redefining Streaming",
    subtitle:
      "From high-concept mysteries to grounded space dramas, here are the standout releases on our radar.",
    excerpt:
      "Our editorial breakdown of the most anticipated series premiering this season, complete with cast notes and release windows.",
    cover_image_url:
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1600&q=80",
    cover_image_caption:
      "Atmospheric cinematography is taking center stage across prestige streaming dramas.",
    content_blocks: [
      {
        id: "b2-1",
        type: "title",
        content: "Prestige Genre Storytelling",
      },
      {
        id: "b2-2",
        type: "text",
        content:
          "Streaming platforms are investing in tighter 8-episode seasons with feature-film production values, attracting acclaimed directors and cinematographers.",
      },
    ],
    category: "Reviews",
    tags: ["Sci-Fi", "Streaming", "Series", "2026"],
    status: "published",
    reading_time_minutes: 5,
    author_id: null,
    published_at: new Date(Date.now() - 86400000).toISOString(),
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 86400000).toISOString(),
    author: {
      id: "demo-author",
      full_name: "Movie Insider Editorial",
      email: "editorial@movieinsider.local",
      avatar_url: null,
      bio: "Movie Insider editorial team covering cinema, streaming, and filmmaking craft.",
      role: "editor",
    },
  },
  {
    id: "demo-3",
    slug: "sound-design-secrets-of-modern-thrillers",
    title: "The Unsung Hero of Suspense: Sound Design in Modern Thrillers",
    subtitle:
      "How Foley artists and composers shape tension before a single line of dialogue is spoken.",
    excerpt:
      "Exploring the acoustic techniques that turn quiet scenes into unforgettable theatrical moments.",
    cover_image_url:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&q=80",
    cover_image_caption:
      "Precision sound mixing transforms how audiences experience tension on screen.",
    content_blocks: [
      {
        id: "b3-1",
        type: "title",
        content: "Building Tension Through Silence",
      },
      {
        id: "b3-2",
        type: "text",
        content:
          "Great sound designers know that what you remove from the mix is often more powerful than what you add.",
      },
    ],
    category: "Analysis",
    tags: ["Sound Design", "Thrillers", "Craft"],
    status: "published",
    reading_time_minutes: 3,
    author_id: null,
    published_at: new Date(Date.now() - 172800000).toISOString(),
    created_at: new Date(Date.now() - 172800000).toISOString(),
    updated_at: new Date(Date.now() - 172800000).toISOString(),
    author: {
      id: "demo-author",
      full_name: "Movie Insider Editorial",
      email: "editorial@movieinsider.local",
      avatar_url: null,
      bio: "Movie Insider editorial team covering cinema, streaming, and filmmaking craft.",
      role: "editor",
    },
  },
];

export interface PostQueryFilters {
  category?: string;
  tag?: string;
  search?: string;
  month?: string;
  page?: number;
  pageSize?: number;
}

export async function getPublishedPosts(filters: PostQueryFilters = {}) {
  const { isConfigured } = getSupabaseConfig();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 12;

  if (!isConfigured) {
    let items = [...DEMO_POSTS];
    if (filters.category) {
      items = items.filter(
        (p) => p.category.toLowerCase() === filters.category!.toLowerCase()
      );
    }
    if (filters.tag) {
      items = items.filter((p) =>
        p.tags.some((t) => t.toLowerCase() === filters.tag!.toLowerCase())
      );
    }
    if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
      items = items.filter((p) =>
        (p.published_at || p.created_at).startsWith(filters.month!)
      );
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q)
      );
    }
    return {
      posts: items,
      total: items.length,
      totalPages: 1,
      isDemo: true,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { posts: [], total: 0, totalPages: 1, isDemo: false };
  }

  let query = supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles(*)
    `,
      { count: "exact" }
    )
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (filters.category) {
    query = query.ilike("category", filters.category);
  }
  if (filters.tag) {
    query = query.contains("tags", [filters.tag]);
  }
  if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
    const [year, mon] = filters.month.split("-").map(Number);
    const startIso = new Date(Date.UTC(year, mon - 1, 1)).toISOString();
    const endIso = new Date(Date.UTC(year, mon, 1)).toISOString();
    query = query.gte("published_at", startIso).lt("published_at", endIso);
  }
  if (filters.search) {
    query = query.or(
      `title.ilike.%${filters.search}%,subtitle.ilike.%${filters.search}%,excerpt.ilike.%${filters.search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("Error fetching published posts:", error.message);
    return { posts: [], total: 0, totalPages: 1, isDemo: false };
  }

  const total = count ?? 0;
  return {
    posts: (data ?? []) as PostWithAuthor[],
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    isDemo: false,
  };
}

export async function getPostBySlug(
  slug: string
): Promise<{ post: PostWithAuthor | null; isDemo: boolean }> {
  const { isConfigured } = getSupabaseConfig();

  if (!isConfigured) {
    const found = DEMO_POSTS.find((p) => p.slug === slug) ?? null;
    return { post: found, isDemo: true };
  }

  const supabase = await createClient();
  if (!supabase) return { post: null, isDemo: false };

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles(*)
    `
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) {
    return { post: null, isDemo: false };
  }

  return { post: data as PostWithAuthor, isDemo: false };
}

export async function getAllPostsForEditor(): Promise<PostWithAuthor[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles(*)
    `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching editor posts:", error.message);
    return [];
  }

  return (data ?? []) as PostWithAuthor[];
}

export async function getEditorPostStats(): Promise<{
  total: number;
  published: number;
  draft: number;
}> {
  const supabase = await createClient();
  if (!supabase) return { total: 0, published: 0, draft: 0 };

  const [totalRes, publishedRes, draftRes] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("status", "draft"),
  ]);

  return {
    total: totalRes.count ?? 0,
    published: publishedRes.count ?? 0,
    draft: draftRes.count ?? 0,
  };
}

export async function queryEditorPosts({
  search,
  status,
  category,
  page = 1,
  pageSize = 20,
}: {
  search?: string;
  status?: string;
  category?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<{
  posts: PostWithAuthor[];
  total: number;
  totalPages: number;
  page: number;
  pageSize: number;
}> {
  const supabase = await createClient();
  if (!supabase) {
    return { posts: [], total: 0, totalPages: 1, page: 1, pageSize };
  }

  const safePage = Math.max(1, page);
  const from = (safePage - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles(*)
    `,
      { count: "exact" }
    )
    .order("updated_at", { ascending: false });

  if (status === "published" || status === "draft") {
    query = query.eq("status", status);
  }

  if (category && category !== "all") {
    query = query.ilike("category", category);
  }

  const trimmed = search?.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[%_,()]/g, " ").trim();
    if (escaped) {
      query = query.or(
        `title.ilike.%${escaped}%,slug.ilike.%${escaped}%,subtitle.ilike.%${escaped}%`
      );
    }
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    console.error("Error querying editor posts:", error.message);
    return { posts: [], total: 0, totalPages: 1, page: safePage, pageSize };
  }

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    posts: (data ?? []) as PostWithAuthor[],
    total,
    totalPages,
    page: safePage,
    pageSize,
  };
}

export async function getPostById(id: string): Promise<PostWithAuthor | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
      *,
      author:profiles(*)
    `
    )
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data as PostWithAuthor;
}

const fetchCachedPostFacets = unstable_cache(
  async (): Promise<{ categories: string[]; tags: string[] }> => {
    const supabase = createPublicClient();
    if (!supabase) return { categories: [], tags: [] };

    const [{ data }, { data: managedCats }] = await Promise.all([
      supabase
        .from("posts")
        .select("category, tags")
        .eq("status", "published"),
      supabase
        .from("categories")
        .select("name")
        .order("name", { ascending: true }),
    ]);

    const categories = Array.from(
      new Set([
        ...(managedCats ?? []).map((c) => c.name).filter(Boolean),
        ...(data ?? []).map((p) => p.category).filter(Boolean),
      ])
    ).sort();
    const tags = Array.from(
      new Set((data ?? []).flatMap((p) => p.tags || []).filter(Boolean))
    ).sort();

    return { categories, tags };
  },
  ["post-facets"],
  { revalidate: 60 }
);
export async function getPostFacets() {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    const categories = Array.from(new Set(DEMO_POSTS.map((p) => p.category)));
    const tags = Array.from(new Set(DEMO_POSTS.flatMap((p) => p.tags)));
    return { categories, tags };
  }

  return fetchCachedPostFacets();
}

export async function getManagedCategories() {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return [];
  }
  return data ?? [];
}

export function estimateReadingTime(
  title: string,
  subtitle: string,
  blocks: ContentBlock[]
): number {
  const textParts = [
    title,
    subtitle,
    ...blocks
      .filter((b) => b.type !== "image")
      .map((b) => ("content" in b ? b.content : "")),
  ];
  const words = textParts.join(" ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export interface SidebarPostItem {
  id: string;
  slug: string;
  title: string;
  cover_image_url: string | null;
  category: string;
  published_at: string | null;
  created_at: string;
}

export interface ArchiveMonthItem {
  monthKey: string;
  label: string;
  count: number;
}

export async function getPostSidebarData(
  currentSlug?: string,
  category?: string
): Promise<{
  recentPosts: SidebarPostItem[];
  sameCategoryPosts: SidebarPostItem[];
  archives: ArchiveMonthItem[];
}> {
  const { isConfigured } = getSupabaseConfig();

  const buildArchives = (rows: { published_at: string | null; created_at: string }[]) => {
    const map = new Map<string, { label: string; count: number }>();
    for (const row of rows) {
      const dateVal = row.published_at || row.created_at;
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) continue;
      const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      const existing = map.get(monthKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(monthKey, { label, count: 1 });
      }
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([monthKey, val]) => ({ monthKey, ...val }));
  };

  if (!isConfigured) {
    const recentPosts = DEMO_POSTS.filter((p) => p.slug !== currentSlug).slice(0, 5);
    const sameCategoryPosts = category
      ? DEMO_POSTS.filter(
          (p) =>
            p.slug !== currentSlug &&
            p.category.toLowerCase() === category.toLowerCase()
        ).slice(0, 5)
      : [];
    return {
      recentPosts,
      sameCategoryPosts,
      archives: buildArchives(DEMO_POSTS),
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { recentPosts: [], sameCategoryPosts: [], archives: [] };
  }

  const [recentRes, sameCatRes, archiveRes] = await Promise.all([
    supabase
      .from("posts")
      .select("id, slug, title, cover_image_url, category, published_at, created_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(6),
    category
      ? supabase
          .from("posts")
          .select("id, slug, title, cover_image_url, category, published_at, created_at")
          .eq("status", "published")
          .ilike("category", category)
          .order("published_at", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: [] }),
    supabase
      .from("posts")
      .select("published_at, created_at")
      .eq("status", "published"),
  ]);

  const recentPosts = ((recentRes.data ?? []) as SidebarPostItem[])
    .filter((p) => p.slug !== currentSlug)
    .slice(0, 5);

  const sameCategoryPosts = ((sameCatRes.data ?? []) as SidebarPostItem[])
    .filter((p) => p.slug !== currentSlug)
    .slice(0, 5);

  const archives = buildArchives(archiveRes.data ?? []);

  return { recentPosts, sameCategoryPosts, archives };
}

