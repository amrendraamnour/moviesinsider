"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type {
  ContentBlock,
  ContentBlockType,
  LinkRelType,
  PostStatus,
  PostWithAuthor,
} from "@/lib/supabase/types";
import { BlockRenderer } from "@/components/posts/block-renderer";
import { MediaPickerButton } from "@/components/editor/media-picker";
import { defaultCategories } from "@/menu.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Eye,
  FileText,
  Globe,
  GripVertical,
  Heading1,
  Heading2,
  Image as ImageIcon,
  Link2,
  Plus,
  Save,
  Send,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

function createBlock(type: ContentBlockType): ContentBlock {
  const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (type === "image") {
    return { id, type: "image", url: "", caption: "" };
  }
  if (type === "link") {
    return {
      id,
      type: "link",
      label: "",
      url: "",
      description: "",
      rel: "dofollow",
      openInNewTab: true,
    };
  }
  return { id, type, content: "" };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function PostEditor({
  initialPost,
}: {
  initialPost?: PostWithAuthor | null;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialPost?.id);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [slugEditedManually, setSlugEditedManually] = useState(
    Boolean(initialPost?.slug)
  );
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [category, setCategory] = useState(initialPost?.category ?? "News");
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags?.join(", ") ?? ""
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    initialPost?.cover_image_url ?? ""
  );
  const [coverImageCaption, setCoverImageCaption] = useState(
    initialPost?.cover_image_caption ?? ""
  );
  const [status, setStatus] = useState<PostStatus>(
    initialPost?.status ?? "draft"
  );
  const [blocks, setBlocks] = useState<ContentBlock[]>(
    initialPost?.content_blocks?.length
      ? initialPost.content_blocks
      : [
          createBlock("title"),
          createBlock("subtitle"),
          createBlock("text"),
          createBlock("image"),
        ]
  );

  const [availableCategories, setAvailableCategories] =
    useState<string[]>(defaultCategories);
  const [metaTitle, setMetaTitle] = useState(initialPost?.meta_title ?? "");
  const [metaDescription, setMetaDescription] = useState(
    initialPost?.meta_description ?? ""
  );
  const [metaKeywordsInput, setMetaKeywordsInput] = useState(
    initialPost?.meta_keywords?.join(", ") ?? ""
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialPost?.canonical_url ?? ""
  );
  const [ogImageUrl, setOgImageUrl] = useState(
    initialPost?.og_image_url ?? ""
  );

  const [activeTab, setActiveTab] = useState<"content" | "details" | "seo">(
    "content"
  );
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragEnabledId, setDragEnabledId] = useState<string | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(
    null
  );

  const handlePreviewBlockClick = (blockId: string) => {
    setActiveTab("content");
    setHighlightedBlockId(blockId);
    setTimeout(() => {
      const el = document.getElementById(`editor-block-${blockId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.categories?.length) {
          const names = data.categories.map((c: { name: string }) => c.name);
          setAvailableCategories(
            Array.from(new Set([...defaultCategories, ...names])).sort()
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugEditedManually) {
      setSlug(slugify(nextTitle));
    }
  };

  const addBlock = (type: ContentBlockType) => {
    setBlocks((prev) => [...prev, createBlock(type)]);
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? ({ ...b, ...patch } as ContentBlock) : b))
    );
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setBlocks(next);
  };

  const reorderBlock = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= blocks.length ||
      toIndex >= blocks.length
    ) {
      return;
    }
    const next = [...blocks];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, item);
    setBlocks(next);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleImageUpload = async (
    file: File,
    targetKey: "cover" | "og" | string
  ) => {
    setUploadingKey(targetKey);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: `Upload failed: ${data.error || "Unknown error"}. You can still paste any external image URL.`,
        });
        return;
      }

      const publicUrl = data.publicUrl as string;
      if (targetKey === "cover") {
        setCoverImageUrl(publicUrl);
      } else if (targetKey === "og") {
        setOgImageUrl(publicUrl);
      } else {
        updateBlock(targetKey, { url: publicUrl });
      }
      setFeedback({
        type: "success",
        message: "Image converted to AVIF and uploaded to Supabase Storage.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while uploading image.",
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const handleImagePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    targetKey: "cover" | "og" | string
  ) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imgItem = items.find((i) => i.type.startsWith("image/"));
    const file = imgItem?.getAsFile() || e.clipboardData?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      e.preventDefault();
      handleImageUpload(file, targetKey);
    }
  };

  const handleSave = async (targetStatus: PostStatus) => {
    setFeedback(null);
    if (!title.trim()) {
      setFeedback({ type: "error", message: "Post title is required." });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        slug: slugify(slug || title) || `post-${Date.now()}`,
        excerpt: excerpt.trim() || subtitle.trim(),
        category,
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        cover_image_url: coverImageUrl.trim() || null,
        cover_image_caption: coverImageCaption.trim() || null,
        content_blocks: blocks,
        meta_title: metaTitle.trim(),
        meta_description: metaDescription.trim(),
        meta_keywords: metaKeywordsInput
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        canonical_url: canonicalUrl.trim(),
        og_image_url: ogImageUrl.trim(),
        status: targetStatus,
      };

      const url = isEditing
        ? `/api/posts/${initialPost!.id}`
        : "/api/posts";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to save post.",
        });
        return;
      }

      setStatus(targetStatus);
      setFeedback({
        type: "success",
        message:
          targetStatus === "published"
            ? "Post published successfully!"
            : "Draft saved successfully!",
      });

      if (!isEditing && data.post?.id) {
        router.push(`/editor/${data.post.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while saving post.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditing || !initialPost?.id) return;
    if (!confirm("Are you sure you want to delete this post?")) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${initialPost.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/editor");
        router.refresh();
      } else {
        const data = await res.json();
        setFeedback({
          type: "error",
          message: data.error || "Failed to delete post.",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full flex flex-col">
      {/* Editor Action Header */}
      <div className="w-full border-b bg-muted/20">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/editor">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                All Posts
              </Link>
            </Button>
            <Badge
              variant={status === "published" ? "default" : "secondary"}
              className="capitalize"
            >
              {status}
            </Badge>
            {isEditing && initialPost?.slug && status === "published" && (
              <Button asChild variant="link" size="sm" className="px-1">
                <Link href={`/posts/${initialPost.slug}`} target="_blank">
                  View Live Post
                </Link>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPreview((p) => !p)}
            >
              <Eye className="h-4 w-4 mr-1.5" />
              {showPreview ? "Hide Preview" : "Show Preview"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => handleSave("draft")}
            >
              <Save className="h-4 w-4 mr-1.5" />
              Save Draft
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => handleSave("published")}
            >
              <Send className="h-4 w-4 mr-1.5" />
              {status === "published" ? "Update Published" : "Publish Post"}
            </Button>
            {isEditing && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={saving}
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-4">
          <div
            className={`p-3 rounded-lg border text-sm flex items-center gap-2 ${
              feedback.type === "success"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        </div>
      )}

      {/* Full-Width Split Workspace */}
      <div
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 grid gap-8 items-start ${
          showPreview ? "max-w-[1600px] xl:grid-cols-2" : "max-w-4xl grid-cols-1"
        }`}
      >
        {/* Left: Tabbed Structured Post Editor */}
        <div className="space-y-5 min-w-0">
          {/* Editor Section Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl border bg-muted/40 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab("content")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "content"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileText className="h-4 w-4" />
              Content ({blocks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "details"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Details &amp; Taxonomy
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("seo")}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === "seo"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Globe className="h-4 w-4" />
              SEO &amp; Social
            </button>
          </div>

          {/* Tab 1: Content (Headline, Cover, Content Blocks) */}
          {activeTab === "content" && (
            <div className="space-y-6">
              <div className="p-5 sm:p-6 rounded-xl border bg-card space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="post-title">Title</Label>
                  <Input
                    id="post-title"
                    placeholder="Enter an engaging movie headline..."
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="text-lg font-semibold h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="post-subtitle">Subtitle</Label>
                  <Input
                    id="post-subtitle"
                    placeholder="Add a compelling subtitle or deck..."
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t">
                  <div className="space-y-2">
                    <Label htmlFor="cover-url">Cover Image</Label>
                    <div className="flex gap-2">
                      <Input
                        id="cover-url"
                        placeholder="Paste image or https://... (auto AVIF)"
                        value={coverImageUrl}
                        onChange={(e) => setCoverImageUrl(e.target.value)}
                        onPaste={(e) => handleImagePaste(e, "cover")}
                      />
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageUpload(file, "cover");
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          asChild
                          disabled={uploadingKey === "cover"}
                        >
                          <span>
                            <Upload className="h-4 w-4" />
                          </span>
                        </Button>
                      </label>
                      <MediaPickerButton
                        onSelect={(url) => setCoverImageUrl(url)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cover-caption">Cover Image Caption</Label>
                    <Input
                      id="cover-caption"
                      placeholder="Photo credit or scene caption..."
                      value={coverImageCaption}
                      onChange={(e) => setCoverImageCaption(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Content Blocks */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold">
                    Content Blocks ({blocks.length})
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    Drag handle to reorder &bull; Title &bull; Subtitle &bull; Text &bull; Image &bull; Backlink
                  </span>
                </div>

                {blocks.map((block, index) => {
                  const isDragging = draggedIndex === index;
                  const isDragOver =
                    dragOverIndex === index &&
                    draggedIndex !== null &&
                    draggedIndex !== index;
                  const isHighlighted = highlightedBlockId === block.id;

                  return (
                  <div
                    id={`editor-block-${block.id}`}
                    key={block.id}
                    onClick={() => setHighlightedBlockId(block.id)}
                    draggable={dragEnabledId === block.id}
                    onDragStart={(e) => {
                      setDraggedIndex(index);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", block.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverIndex !== index) {
                        setDragOverIndex(index);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === index) {
                        setDragOverIndex(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedIndex !== null) {
                        reorderBlock(draggedIndex, index);
                      }
                      setDraggedIndex(null);
                      setDragOverIndex(null);
                      setDragEnabledId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedIndex(null);
                      setDragOverIndex(null);
                      setDragEnabledId(null);
                    }}
                    className={`p-4 rounded-xl border bg-card space-y-3 transition-all ${
                      isDragging ? "opacity-50 scale-[0.99]" : ""
                    } ${
                      isDragOver
                        ? "border-primary ring-2 ring-primary/25 bg-primary/5"
                        : isHighlighted
                          ? "border-primary ring-2 ring-primary/30 bg-primary/5"
                          : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onMouseDown={() => setDragEnabledId(block.id)}
                          onMouseUp={() => setDragEnabledId(null)}
                          onMouseLeave={() => {
                            if (draggedIndex === null) setDragEnabledId(null);
                          }}
                          title="Drag to reorder block"
                          aria-label="Drag to reorder block"
                          className="cursor-grab active:cursor-grabbing p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          <GripVertical className="h-4 w-4" />
                        </button>
                        <Badge variant="outline" className="capitalize gap-1.5">
                        {block.type === "title" && (
                          <Heading1 className="h-3.5 w-3.5" />
                        )}
                        {block.type === "subtitle" && (
                          <Heading2 className="h-3.5 w-3.5" />
                        )}
                        {block.type === "text" && (
                          <Type className="h-3.5 w-3.5" />
                        )}
                        {block.type === "image" && (
                          <ImageIcon className="h-3.5 w-3.5" />
                        )}
                        {block.type === "link" && (
                          <Link2 className="h-3.5 w-3.5" />
                        )}
                        {block.type === "link" ? "Backlink" : block.type}
                      </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={index === 0}
                          onClick={() => moveBlock(index, -1)}
                          title="Move up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={index === blocks.length - 1}
                          onClick={() => moveBlock(index, 1)}
                          title="Move down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeBlock(block.id)}
                          title="Remove block"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>

                    {block.type === "title" && (
                      <Input
                        placeholder="Section Title..."
                        value={block.content}
                        onChange={(e) =>
                          updateBlock(block.id, { content: e.target.value })
                        }
                        className="text-base font-semibold"
                      />
                    )}

                    {block.type === "subtitle" && (
                      <Input
                        placeholder="Section Subtitle..."
                        value={block.content}
                        onChange={(e) =>
                          updateBlock(block.id, { content: e.target.value })
                        }
                      />
                    )}

                    {block.type === "text" && (
                      <div className="space-y-1.5">
                        <textarea
                          rows={4}
                          placeholder="Write your paragraph text here..."
                          value={block.content}
                          onChange={(e) =>
                            updateBlock(block.id, { content: e.target.value })
                          }
                          className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Tip: Add inline links with{" "}
                          <code className="font-mono">
                            [anchor text](https://example.com)
                          </code>
                          .
                        </p>
                      </div>
                    )}

                    {block.type === "image" && (
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Paste image or https://... (auto AVIF)"
                            value={block.url}
                            onChange={(e) =>
                              updateBlock(block.id, { url: e.target.value })
                            }
                            onPaste={(e) => handleImagePaste(e, block.id)}
                          />
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleImageUpload(file, block.id);
                              }}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              asChild
                              disabled={uploadingKey === block.id}
                            >
                              <span>
                                <Upload className="h-4 w-4" />
                              </span>
                            </Button>
                          </label>
                          <MediaPickerButton
                            onSelect={(url) => updateBlock(block.id, { url })}
                          />
                        </div>
                        <Input
                          placeholder="Image caption..."
                          value={block.caption}
                          onChange={(e) =>
                            updateBlock(block.id, { caption: e.target.value })
                          }
                        />
                      </div>
                    )}

                    {block.type === "link" && (
                      <div className="space-y-3">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <Input
                            placeholder="Anchor text / Link title (e.g. Official Trailer on YouTube)"
                            value={block.label}
                            onChange={(e) =>
                              updateBlock(block.id, { label: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Target URL (https://... or /posts/...)"
                            value={block.url}
                            onChange={(e) =>
                              updateBlock(block.id, { url: e.target.value })
                            }
                          />
                        </div>
                        <Input
                          placeholder="Optional description or source note..."
                          value={block.description || ""}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              description: e.target.value,
                            })
                          }
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              SEO Link Type:
                            </span>
                            <Select
                              value={block.rel || "dofollow"}
                              onValueChange={(val) =>
                                updateBlock(block.id, {
                                  rel: val as LinkRelType,
                                })
                              }
                            >
                              <SelectTrigger className="h-8 w-[150px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="dofollow">
                                  Dofollow (SEO)
                                </SelectItem>
                                <SelectItem value="nofollow">Nofollow</SelectItem>
                                <SelectItem value="sponsored">
                                  Sponsored
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={block.openInNewTab !== false}
                              onChange={(e) =>
                                updateBlock(block.id, {
                                  openInNewTab: e.target.checked,
                                })
                              }
                            />
                            Open in new tab
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}

                {/* Quick Add Block Bar */}
                <div className="p-4 rounded-xl border border-dashed bg-muted/20 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground mr-2 flex items-center gap-1">
                    <Plus className="h-3.5 w-3.5" /> Add Block:
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlock("title")}
                  >
                    <Heading1 className="h-4 w-4 mr-1.5" />
                    Title
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlock("subtitle")}
                  >
                    <Heading2 className="h-4 w-4 mr-1.5" />
                    Subtitle
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlock("text")}
                  >
                    <Type className="h-4 w-4 mr-1.5" />
                    Text
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlock("image")}
                  >
                    <ImageIcon className="h-4 w-4 mr-1.5" />
                    Image + Caption
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlock("link")}
                  >
                    <Link2 className="h-4 w-4 mr-1.5" />
                    Backlink
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Details & Taxonomy */}
          {activeTab === "details" && (
            <div className="p-5 sm:p-6 rounded-xl border bg-card space-y-5">
              <div>
                <h2 className="text-lg font-semibold">
                  Post Details &amp; Taxonomy
                </h2>
                <p className="text-xs text-muted-foreground">
                  Configure the URL slug, category, tags, and card excerpt.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="post-slug">URL Slug</Label>
                  <Input
                    id="post-slug"
                    placeholder="my-movie-post"
                    value={slug}
                    onChange={(e) => {
                      setSlugEditedManually(true);
                      setSlug(e.target.value);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="post-tags">Tags (comma-separated)</Label>
                <Input
                  id="post-tags"
                  placeholder="Sci-Fi, IMAX, 2026, Review"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="post-excerpt">Short Excerpt (for cards)</Label>
                <textarea
                  id="post-excerpt"
                  rows={3}
                  placeholder="Brief summary shown on the homepage and posts grid..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            </div>
          )}

          {/* Tab 3: SEO & Social */}
          {activeTab === "seo" && (
            <div className="p-5 sm:p-6 rounded-xl border bg-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    SEO &amp; Search Meta Settings
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Optimize how this story appears on Google and social feeds.
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  OpenGraph
                </Badge>
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta-title">
                  SEO Meta Title{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    ({(metaTitle || title).length}/60 chars)
                  </span>
                </Label>
                <Input
                  id="meta-title"
                  placeholder={title || "Custom search engine title..."}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta-description">
                  SEO Meta Description{" "}
                  <span className="text-xs text-muted-foreground font-normal">
                    ({(metaDescription || subtitle || excerpt).length}/160 chars)
                  </span>
                </Label>
                <textarea
                  id="meta-description"
                  rows={3}
                  placeholder={
                    subtitle ||
                    excerpt ||
                    "Compelling 140-160 character summary for Google search results..."
                  }
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meta-keywords">
                  SEO Keywords (comma-separated)
                </Label>
                <Input
                  id="meta-keywords"
                  placeholder="movie review, sci-fi 2026, box office, director name"
                  value={metaKeywordsInput}
                  onChange={(e) => setMetaKeywordsInput(e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="canonical-url">
                    Canonical URL (optional)
                  </Label>
                  <Input
                    id="canonical-url"
                    placeholder="https://movieinsider.vercel.app/posts/..."
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="og-image-url">
                    Social OG Image URL (optional)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="og-image-url"
                      placeholder={
                        coverImageUrl || "Paste image or https://... (auto AVIF)"
                      }
                      value={ogImageUrl}
                      onChange={(e) => setOgImageUrl(e.target.value)}
                      onPaste={(e) => handleImagePaste(e, "og")}
                    />
                    <MediaPickerButton onSelect={(url) => setOgImageUrl(url)} />
                  </div>
                </div>
              </div>

              {/* Live Google Search Snippet Preview */}
              <div className="p-4 rounded-lg border bg-muted/30 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Search Engine Preview
                </span>
                <p className="text-sm text-emerald-700 dark:text-emerald-400 truncate">
                  {canonicalUrl ||
                    `https://movieinsider.vercel.app/posts/${slug || "your-post-slug"}`}
                </p>
                <p className="text-base font-semibold text-blue-600 dark:text-blue-400 line-clamp-1">
                  {metaTitle || title || "Your Post Title | Movie Insider"}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {metaDescription ||
                    subtitle ||
                    excerpt ||
                    "Add a meta description to control how this post appears in Google search results."}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Preview */}
        {showPreview && (
          <div className="rounded-xl border bg-card p-6 sm:p-8 space-y-6 h-fit xl:sticky xl:top-[116px] xl:max-h-[calc(100vh-8.5rem)] xl:overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Live Article Preview
              </span>
              <Badge variant="outline">{category}</Badge>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {title || "Your Post Title"}
              </h1>
              {subtitle && (
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {subtitle}
                </p>
              )}
              {tagsInput.trim() && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {tagsInput
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                </div>
              )}
            </div>

            {coverImageUrl && (
              <figure className="rounded-xl overflow-hidden border bg-muted/30">
                <img
                  src={coverImageUrl}
                  alt={coverImageCaption || title || "Cover"}
                  className="w-full max-h-[380px] object-cover"
                />
                {coverImageCaption && (
                  <figcaption className="px-4 py-2 text-xs text-muted-foreground border-t italic">
                    {coverImageCaption}
                  </figcaption>
                )}
              </figure>
            )}

            <BlockRenderer
              blocks={blocks}
              onBlockClick={handlePreviewBlockClick}
              activeBlockId={highlightedBlockId}
              onBlockReorder={(fromIdx, toIdx) => {
                reorderBlock(fromIdx, toIdx);
                setDraggedIndex(null);
                setDragOverIndex(null);
                setDragEnabledId(null);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
