---
name: movie-insider-publisher
description: Guide for AI agents to comfortably use the Movie Insider MCP server and app to research, upload related images, and publish SEO-optimized movie news, reviews, trailers, and analysis posts.
---

# Movie Insider Publishing & SEO Skill

Use this skill whenever creating, updating, or optimizing blog posts on **Movie Insider** via the `/api/mcp` MCP server or the web editor.

## 1. Available MCP Tools

| Tool | Purpose |
| :--- | :--- |
| `list_categories` | Fetch valid categories before creating a post. |
| `list_posts` | Search existing posts by title/slug/category to avoid duplicates and find internal backlink targets. |
| `upload_image` | Upload a local base64 image (`image_base64`) or mirror a remote image (`source_url`) into Supabase Storage (`post-images`), returning a permanent `publicUrl`. |
| `create_post` | Create a new post with content blocks, images, backlinks, and full SEO metadata. |
| `update_post` | Update an existing post by `id` or `slug`. |

---

## 2. Recommended Publishing Workflow

1. **Check Categories & Existing Posts**
   - Call `list_categories` first and pick the best matching category (`News`, `Reviews`, `Features`, `Trailers`, `Analysis`, `Interviews`, `Box Office`, or a managed category).
   - Call `list_posts` with a keyword from your topic to:
     - Ensure you don't duplicate an existing slug or story.
     - Collect 1–2 relevant internal `/posts/<slug>` links to reference inside the article.

2. **Prepare & Upload Related Images**
   - Always attach a high-resolution, landscape **cover image** (`cover_image_url`) relevant to the movie/topic, plus 1–2 **in-article `image` blocks** for longer posts.
   - Call `upload_image` with `source_url` (or `image_base64` + `filename` + `content_type`) so images are hosted permanently in Supabase Storage (`post-images`).
   - Always write a descriptive `cover_image_caption` and `caption` (used for both `<figcaption>` and `alt` text for image SEO).
   - Set `og_image_url` to the uploaded `cover_image_url` (recommended 1200×630 or 16:10 aspect ratio).

3. **Write SEO-Optimized Metadata**
   - **`title`**: Clear, engaging headline (~50–65 chars) with the primary keyword (movie title / topic) near the beginning.
   - **`slug`**: Clean lowercase kebab-case URL (e.g., `dune-messiah-release-date-cast-trailer`), no filler words.
   - **`subtitle`**: Compelling 1-sentence deck expanding on the headline.
   - **`excerpt`**: 1–2 sentence summary for homepage and `/posts` cards.
   - **`meta_title`**: **50–60 characters** max. Do **not** append `| Movie Insider` (the site's layout template appends it automatically).
   - **`meta_description`**: **140–160 characters** summarizing the angle and including the primary keyword naturally.
   - **`meta_keywords`**: 5–10 specific keywords/phrases (e.g., `["Dune Messiah", "Denis Villeneuve", "sci-fi movies 2026", "IMAX release"]`).
   - **`tags`**: 3–6 concise tags (e.g., `["Sci-Fi", "IMAX", "Warner Bros"]`).

4. **Structure `content_blocks` for Readability & SEO**
   Build `content_blocks` using these 5 block types:
   - **`title`** (`<h2>`): Clear section headings containing secondary keywords.
   - **`subtitle`** (`<h3>`): Optional subheadings under major sections.
   - **`text`** (`<p>`): Well-paced paragraphs (2–4 sentences each). Supports inline Markdown links:
     - External source: `[official studio announcement](https://example.com)`
     - Internal link: `[our earlier box office breakdown](/posts/some-slug)`
   - **`image`**: Permanent `publicUrl` from `upload_image` + descriptive `caption`.
   - **`link`** (Backlink card): Highlighted reference/source/trailer card with:
     - `label`: Clear anchor text (e.g., `"Watch the Official Trailer on YouTube"`)
     - `url`: Target `https://...` or `/posts/...`
     - `description`: Brief context on why the link is useful
     - `rel`: `"dofollow"` (trusted editorial/internal), `"nofollow"` (general external), or `"sponsored"` (paid/affiliate)
     - `openInNewTab`: `true` for external links, `false` for internal `/posts/...` links.

5. **Create as Draft or Publish**
   - Use `status: "draft"` by default so an editor can review, unless the user explicitly asks to publish immediately (`status: "published"`).
   - After `create_post` succeeds, share the returned `url` and `editorUrl` with the user.

---

## 3. Example `create_post` Payload

```json
{
  "title": "Dune: Messiah Sets IMAX Release Window With Returning Cast",
  "slug": "dune-messiah-imax-release-window-cast",
  "subtitle": "Denis Villeneuve's next chapter in Arrakis targets a major theatrical run with key stars returning.",
  "excerpt": "Everything we know so far about Dune: Messiah's IMAX production schedule, returning cast, and what comes next for the sci-fi saga.",
  "category": "News",
  "tags": ["Dune", "IMAX", "Sci-Fi", "Denis Villeneuve"],
  "cover_image_url": "https://<project>.supabase.co/storage/v1/object/public/post-images/mcp/cover.jpg",
  "cover_image_caption": "Large-format theatrical presentation continues to define Denis Villeneuve's sci-fi epic.",
  "og_image_url": "https://<project>.supabase.co/storage/v1/object/public/post-images/mcp/cover.jpg",
  "meta_title": "Dune: Messiah IMAX Release Window & Returning Cast",
  "meta_description": "Get the latest update on Dune: Messiah's IMAX release window, returning cast, and Denis Villeneuve's production timeline on Movie Insider.",
  "meta_keywords": ["Dune Messiah", "Dune 3", "Denis Villeneuve", "IMAX movies", "sci-fi news"],
  "status": "draft",
  "content_blocks": [
    {
      "type": "title",
      "content": "What We Know About the Production Timeline"
    },
    {
      "type": "text",
      "content": "Following the global box office success of Dune: Part Two, Warner Bros. and Legendary are moving ahead with the third installment. Read [our full box office analysis](/posts/dune-part-two-box-office) for context on why IMAX remains central to the franchise."
    },
    {
      "type": "image",
      "url": "https://<project>.supabase.co/storage/v1/object/public/post-images/mcp/scene.jpg",
      "caption": "Filming is expected to utilize large-format cameras for key desert sequences."
    },
    {
      "type": "link",
      "label": "Official IMAX Theatrical Slate",
      "url": "https://www.imax.com/",
      "description": "Explore upcoming large-format releases and theater locations.",
      "rel": "nofollow",
      "openInNewTab": true
    }
  ]
}
```
