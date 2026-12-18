import { revalidatePath } from "next/cache";
import {
  createAdminClient,
  resolveDefaultAuthorId,
  validateServiceRoleKey,
} from "@/lib/supabase/admin";
import { convertImageToAvif } from "@/lib/media/convert-to-avif";
import { estimateReadingTime } from "@/lib/supabase/posts";
import { defaultCategories } from "@/menu.config";
import { siteConfig } from "@/site.config";
import type { ContentBlock, PostStatus } from "@/lib/supabase/types";

export const MCP_PROTOCOL_VERSION = "2024-11-05";

export const MCP_SERVER_INFO = {
  name: "movie-insider-mcp",
  version: "1.0.0",
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeBlocks(rawBlocks: unknown): ContentBlock[] {
  if (!Array.isArray(rawBlocks)) return [];

  return rawBlocks
    .map((item, idx): ContentBlock | null => {
      if (!item || typeof item !== "object") return null;
      const b = item as Record<string, unknown>;
      const type = String(b.type || "");
      const id =
        typeof b.id === "string" && b.id.trim()
          ? b.id.trim()
          : `${type}-${Date.now()}-${idx}`;

      if (type === "title" || type === "subtitle" || type === "text") {
        return {
          id,
          type,
          content: String(b.content || ""),
        };
      }

      if (type === "image") {
        return {
          id,
          type: "image",
          url: String(b.url || "").trim(),
          caption: String(b.caption || "").trim(),
        };
      }

      if (type === "link") {
        const rel = b.rel;
        return {
          id,
          type: "link",
          label: String(b.label || "").trim(),
          url: String(b.url || "").trim(),
          description: b.description ? String(b.description).trim() : "",
          rel:
            rel === "nofollow" || rel === "sponsored" || rel === "dofollow"
              ? rel
              : "dofollow",
          openInNewTab: b.openInNewTab !== false,
        };
      }

      return null;
    })
    .filter((b): b is ContentBlock => b !== null);
}

export const MCP_TOOLS = [
  {
    name: "create_post",
    description:
      "Create a new blog post on Movie Insider with title, content blocks, cover image, category, tags, and full SEO/OpenGraph metadata.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: {
          type: "string",
          description: "Headline of the post (required).",
        },
        subtitle: {
          type: "string",
          description: "Subtitle or deck shown under the headline.",
        },
        excerpt: {
          type: "string",
          description: "Short summary shown on post cards.",
        },
        slug: {
          type: "string",
          description:
            "URL slug (auto-generated from title if omitted, e.g. 'dune-part-three-review').",
        },
        category: {
          type: "string",
          description:
            "Post category (e.g. News, Reviews, Features, Trailers, Analysis, Interviews, Box Office).",
          default: "News",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Topic tags for the post.",
        },
        cover_image_url: {
          type: "string",
          description:
            "Public cover image URL (use upload_image first if uploading a new image).",
        },
        cover_image_caption: {
          type: "string",
          description: "Caption or photo credit for the cover image.",
        },
        content_blocks: {
          type: "array",
          description:
            "Structured content blocks: title, subtitle, text (supports [anchor](url)), image, or link (backlink).",
          items: {
            type: "object",
            required: ["type"],
            properties: {
              id: { type: "string" },
              type: {
                type: "string",
                enum: ["title", "subtitle", "text", "image", "link"],
              },
              content: {
                type: "string",
                description: "Text content for title, subtitle, or text blocks.",
              },
              url: {
                type: "string",
                description: "URL for image or link blocks.",
              },
              caption: {
                type: "string",
                description: "Caption for image blocks.",
              },
              label: {
                type: "string",
                description: "Anchor text for link (backlink) blocks.",
              },
              description: {
                type: "string",
                description: "Optional description for link (backlink) blocks.",
              },
              rel: {
                type: "string",
                enum: ["dofollow", "nofollow", "sponsored"],
                description: "SEO rel attribute for link blocks.",
              },
              openInNewTab: {
                type: "boolean",
                description: "Whether link opens in a new tab (default true).",
              },
            },
          },
        },
        meta_title: {
          type: "string",
          description: "Custom SEO meta title (recommended <= 60 chars).",
        },
        meta_description: {
          type: "string",
          description:
            "Custom SEO meta description (recommended 140-160 chars).",
        },
        meta_keywords: {
          type: "array",
          items: { type: "string" },
          description: "SEO meta keywords.",
        },
        canonical_url: {
          type: "string",
          description: "Optional canonical URL override.",
        },
        og_image_url: {
          type: "string",
          description: "Optional OpenGraph social image URL override.",
        },
        status: {
          type: "string",
          enum: ["draft", "published"],
          default: "draft",
          description: "Publication status ('draft' or 'published').",
        },
        author_id: {
          type: "string",
          description:
            "Optional UUID of author profile. Defaults to MCP_DEFAULT_AUTHOR_ID or first admin/editor profile.",
        },
      },
    },
  },
  {
    name: "upload_image",
    description:
      "Upload an image to Supabase Storage (post-images bucket) from base64 data or a remote source URL, returning a permanent public URL for use in cover_image_url, og_image_url, or image blocks.",
    inputSchema: {
      type: "object",
      properties: {
        image_base64: {
          type: "string",
          description:
            "Base64-encoded image bytes (with or without data:image/...;base64, prefix).",
        },
        source_url: {
          type: "string",
          description:
            "Remote HTTP/HTTPS image URL to download and store in Supabase Storage.",
        },
        filename: {
          type: "string",
          description: "Desired filename (e.g. 'poster.jpg').",
        },
        content_type: {
          type: "string",
          description: "MIME type (e.g. 'image/jpeg', 'image/png', 'image/webp').",
        },
      },
    },
  },
  {
    name: "update_post",
    description:
      "Update an existing blog post by id or slug (title, content_blocks, images, SEO metadata, status, etc.).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Post UUID." },
        slug: { type: "string", description: "Post slug (if id not given)." },
        new_slug: { type: "string", description: "Updated slug." },
        title: { type: "string" },
        subtitle: { type: "string" },
        excerpt: { type: "string" },
        category: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
        cover_image_url: { type: "string" },
        cover_image_caption: { type: "string" },
        content_blocks: { type: "array", items: { type: "object" } },
        meta_title: { type: "string" },
        meta_description: { type: "string" },
        meta_keywords: { type: "array", items: { type: "string" } },
        canonical_url: { type: "string" },
        og_image_url: { type: "string" },
        status: { type: "string", enum: ["draft", "published"] },
      },
    },
  },
  {
    name: "list_posts",
    description: "List or search existing posts by title/slug, status, or category.",
    inputSchema: {
      type: "object",
      properties: {
        search: { type: "string" },
        status: { type: "string", enum: ["all", "draft", "published"] },
        category: { type: "string" },
        limit: { type: "number", default: 20 },
      },
    },
  },
  {
    name: "list_categories",
    description: "List available blog categories.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
] as const;

export async function executeMcpTool(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: { type: "text"; text: string }[]; isError?: boolean }> {
  const keyError = validateServiceRoleKey();
  if (keyError) {
    return {
      isError: true,
      content: [{ type: "text", text: keyError }],
    };
  }

  const supabase = createAdminClient();
  if (!supabase) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: "Server is missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.",
        },
      ],
    };
  }

  try {
    if (name === "list_categories") {
      const { data } = await supabase
        .from("categories")
        .select("name, slug, description")
        .order("name", { ascending: true });

      const merged = Array.from(
        new Set([
          ...defaultCategories,
          ...(data ?? []).map((c) => c.name as string),
        ])
      ).sort();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ categories: merged, managed: data ?? [] }, null, 2),
          },
        ],
      };
    }

    if (name === "list_posts") {
      const limit = Math.min(50, Math.max(1, Number(args.limit) || 20));
      let query = supabase
        .from("posts")
        .select("id, slug, title, status, category, published_at, updated_at")
        .order("updated_at", { ascending: false })
        .limit(limit);

      if (args.status === "published" || args.status === "draft") {
        query = query.eq("status", args.status);
      }
      if (typeof args.category === "string" && args.category.trim()) {
        query = query.ilike("category", args.category.trim());
      }
      if (typeof args.search === "string" && args.search.trim()) {
        const escaped = args.search.trim().replace(/[%_,()]/g, " ").trim();
        if (escaped) {
          query = query.or(
            `title.ilike.%${escaped}%,slug.ilike.%${escaped}%`
          );
        }
      }

      const { data, error } = await query;
      if (error) {
        return {
          isError: true,
          content: [{ type: "text", text: `Database error: ${error.message}` }],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ count: data?.length ?? 0, posts: data ?? [] }, null, 2),
          },
        ],
      };
    }

    if (name === "upload_image") {
      let buffer: Buffer;
      let contentType =
        typeof args.content_type === "string" && args.content_type.trim()
          ? args.content_type.trim()
          : "image/jpeg";
      let ext = "jpg";

      if (typeof args.image_base64 === "string" && args.image_base64.trim()) {
        const raw = args.image_base64.trim();
        const dataUriMatch = raw.match(/^data:([^;]+);base64,(.+)$/);
        const base64Body = dataUriMatch ? dataUriMatch[2] : raw;
        if (dataUriMatch?.[1]) {
          contentType = dataUriMatch[1];
        }
        buffer = Buffer.from(base64Body, "base64");
      } else if (
        typeof args.source_url === "string" &&
        args.source_url.trim()
      ) {
        const sourceUrl = args.source_url.trim();
        if (
          !sourceUrl.startsWith("https://") &&
          !sourceUrl.startsWith("http://")
        ) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: "source_url must start with http:// or https://",
              },
            ],
          };
        }
        const resp = await fetch(sourceUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; MovieInsiderBot/1.0; +https://movieinsider.vercel.app)",
            Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          },
          redirect: "follow",
        });
        if (!resp.ok) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: `Failed to fetch source_url (${resp.status} ${resp.statusText})`,
              },
            ],
          };
        }
        const headerType = resp.headers.get("content-type");
        if (headerType && headerType.startsWith("image/")) {
          contentType = headerType.split(";")[0].trim();
        }
        const arrBuf = await resp.arrayBuffer();
        buffer = Buffer.from(arrBuf);
      } else {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Provide either image_base64 or source_url.",
            },
          ],
        };
      }

      if (buffer.byteLength === 0 || buffer.byteLength > 10 * 1024 * 1024) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Image must be non-empty and <= 10MB.",
            },
          ],
        };
      }

      let finalBuffer = buffer;
      try {
        const converted = await convertImageToAvif(buffer);
        finalBuffer = converted.buffer;
        contentType = converted.contentType;
        ext = converted.ext;
      } catch {
        if (typeof args.filename === "string" && args.filename.includes(".")) {
          ext =
            args.filename.split(".").pop()?.replace(/[^a-z0-9]/gi, "") ||
            "jpg";
        } else if (contentType.includes("/")) {
          ext =
            contentType.split("/")[1].replace(/[^a-z0-9]/gi, "") || "jpg";
          if (ext === "jpeg") ext = "jpg";
        }
      }

      const fileName = `mcp/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(fileName, finalBuffer, {
          contentType,
          upsert: true,
        });

      if (uploadError) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Storage upload failed: ${uploadError.message}`,
            },
          ],
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("post-images").getPublicUrl(fileName);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ publicUrl, path: fileName, contentType }, null, 2),
          },
        ],
      };
    }

    if (name === "create_post") {
      const title = String(args.title || "").trim();
      if (!title) {
        return {
          isError: true,
          content: [{ type: "text", text: "title is required." }],
        };
      }

      const subtitle = String(args.subtitle || "").trim();
      const excerpt = String(args.excerpt || subtitle || "").trim();
      const rawSlug = String(args.slug || "").trim();
      const slug = slugify(rawSlug || title) || `post-${Date.now()}`;
      const category = String(args.category || "News").trim() || "News";
      const tags = Array.isArray(args.tags)
        ? args.tags.map((t) => String(t).trim()).filter(Boolean)
        : [];
      const cover_image_url =
        typeof args.cover_image_url === "string" && args.cover_image_url.trim()
          ? args.cover_image_url.trim()
          : null;
      const cover_image_caption =
        typeof args.cover_image_caption === "string" &&
        args.cover_image_caption.trim()
          ? args.cover_image_caption.trim()
          : null;
      const content_blocks = normalizeBlocks(args.content_blocks);
      const meta_title = String(args.meta_title || "").trim();
      const meta_description = String(args.meta_description || "").trim();
      const meta_keywords = Array.isArray(args.meta_keywords)
        ? args.meta_keywords.map((k) => String(k).trim()).filter(Boolean)
        : [];
      const canonical_url = String(args.canonical_url || "").trim();
      const og_image_url = String(args.og_image_url || "").trim();
      const status: PostStatus =
        args.status === "published" ? "published" : "draft";

      const author_id = await resolveDefaultAuthorId(
        typeof args.author_id === "string" ? args.author_id : undefined
      );
      const reading_time_minutes = estimateReadingTime(
        title,
        subtitle,
        content_blocks
      );

      const { data, error } = await supabase
        .from("posts")
        .insert({
          title,
          subtitle,
          excerpt,
          slug,
          cover_image_url,
          cover_image_caption,
          content_blocks,
          category,
          tags,
          meta_title,
          meta_description,
          meta_keywords,
          canonical_url,
          og_image_url,
          status,
          reading_time_minutes,
          author_id,
          published_at:
            status === "published" ? new Date().toISOString() : null,
        })
        .select("id, slug, title, status, category, published_at")
        .single();

      if (error) {
        return {
          isError: true,
          content: [
            { type: "text", text: `Failed to create post: ${error.message}` },
          ],
        };
      }

      revalidatePath("/");
      revalidatePath("/posts");
      revalidatePath(`/posts/${data.slug}`);

      const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                message: "Post created successfully.",
                post: data,
                url: `${baseUrl}/posts/${data.slug}`,
                editorUrl: `${baseUrl}/editor/${data.id}`,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (name === "update_post") {
      const id = typeof args.id === "string" ? args.id.trim() : "";
      const slug = typeof args.slug === "string" ? args.slug.trim() : "";

      if (!id && !slug) {
        return {
          isError: true,
          content: [
            { type: "text", text: "Provide either id or slug to update." },
          ],
        };
      }

      const updates: Record<string, unknown> = {};
      if (args.title !== undefined) updates.title = String(args.title).trim();
      if (args.subtitle !== undefined)
        updates.subtitle = String(args.subtitle).trim();
      if (args.excerpt !== undefined)
        updates.excerpt = String(args.excerpt).trim();
      if (args.new_slug !== undefined)
        updates.slug = slugify(String(args.new_slug));
      if (args.category !== undefined)
        updates.category = String(args.category).trim() || "News";
      if (Array.isArray(args.tags)) {
        updates.tags = args.tags.map((t) => String(t).trim()).filter(Boolean);
      }
      if (args.cover_image_url !== undefined) {
        updates.cover_image_url = args.cover_image_url
          ? String(args.cover_image_url).trim()
          : null;
      }
      if (args.cover_image_caption !== undefined) {
        updates.cover_image_caption = args.cover_image_caption
          ? String(args.cover_image_caption).trim()
          : null;
      }
      if (Array.isArray(args.content_blocks)) {
        updates.content_blocks = normalizeBlocks(args.content_blocks);
      }
      if (args.meta_title !== undefined)
        updates.meta_title = String(args.meta_title).trim();
      if (args.meta_description !== undefined)
        updates.meta_description = String(args.meta_description).trim();
      if (Array.isArray(args.meta_keywords)) {
        updates.meta_keywords = args.meta_keywords
          .map((k) => String(k).trim())
          .filter(Boolean);
      }
      if (args.canonical_url !== undefined)
        updates.canonical_url = String(args.canonical_url).trim();
      if (args.og_image_url !== undefined)
        updates.og_image_url = String(args.og_image_url).trim();
      if (args.status === "published" || args.status === "draft") {
        updates.status = args.status;
        if (args.status === "published") {
          updates.published_at = new Date().toISOString();
        }
      }

      let query = supabase.from("posts").update(updates);
      query = id ? query.eq("id", id) : query.eq("slug", slug);

      const { data, error } = await query
        .select("id, slug, title, status, category, updated_at")
        .single();

      if (error) {
        return {
          isError: true,
          content: [
            { type: "text", text: `Failed to update post: ${error.message}` },
          ],
        };
      }

      revalidatePath("/");
      revalidatePath("/posts");
      revalidatePath(`/posts/${data.slug}`);

      const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                message: "Post updated successfully.",
                post: data,
                url: `${baseUrl}/posts/${data.slug}`,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: err instanceof Error ? err.message : "Unexpected MCP tool error",
        },
      ],
    };
  }
}
