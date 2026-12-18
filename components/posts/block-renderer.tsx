"use client";

import React, { useState } from "react";
import type { Ad, ContentBlock, LinkBlock } from "@/lib/supabase/types";
import { AdRotator } from "@/components/ads/ad-rotator";
import { ArrowUpRight, GripVertical, Link2 } from "lucide-react";

function isSafeUrl(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function renderTextWithLinks(text: string): React.ReactNode {
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const label = match[1];
    const url = match[2];

    if (isSafeUrl(url)) {
      const isExternal = url.startsWith("http://") || url.startsWith("https://");
      parts.push(
        <a
          key={`${match.index}-${url}`}
          href={url}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
          className="text-primary font-medium underline underline-offset-4 hover:opacity-80 transition-opacity"
        >
          {label}
        </a>
      );
    } else {
      parts.push(match[0]);
    }

    lastIndex = linkRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function buildLinkRel(block: LinkBlock): string | undefined {
  const tokens: string[] = [];
  if (block.openInNewTab !== false) {
    tokens.push("noopener", "noreferrer");
  }
  if (block.rel === "nofollow") {
    tokens.push("nofollow");
  } else if (block.rel === "sponsored") {
    tokens.push("sponsored", "nofollow");
  }
  return tokens.length > 0 ? tokens.join(" ") : undefined;
}

export function BlockRenderer({
  blocks,
  withinPostAds = [],
  adsenseClientId = "",
  onBlockClick,
  activeBlockId,
  onBlockReorder,
}: {
  blocks: ContentBlock[];
  withinPostAds?: Ad[];
  adsenseClientId?: string;
  onBlockClick?: (blockId: string) => void;
  activeBlockId?: string | null;
  onBlockReorder?: (fromIndex: number, toIndex: number) => void;
}) {
  const [previewDragIndex, setPreviewDragIndex] = useState<number | null>(null);
  const [previewOverIndex, setPreviewOverIndex] = useState<number | null>(null);

  if (!blocks || blocks.length === 0) {
    return null;
  }

  // Determine which block indices should inject an in-post ad
  const injectionPoints = new Map<number, Ad[]>();
  if (withinPostAds.length > 0) {
    for (const ad of withinPostAds) {
      const step = Math.max(1, ad.insert_after_block || 2);
      const maxCount = Math.max(1, ad.max_per_page || 1);
      let placed = 0;
      for (
        let idx = step - 1;
        idx < blocks.length && placed < maxCount;
        idx += step
      ) {
        const list = injectionPoints.get(idx) ?? [];
        list.push(ad);
        injectionPoints.set(idx, list);
        placed++;
      }
    }
  }

  const isInteractive = Boolean(onBlockClick || onBlockReorder);
  const canDrag = Boolean(onBlockReorder);

  return (
    <div className="space-y-6">
      {blocks.map((block, index) => {
        const adsAfterBlock = injectionPoints.get(index) ?? [];
        const isActive = isInteractive && activeBlockId === block.id;
        const isDragging = previewDragIndex === index;
        const isDragOver = previewOverIndex === index && previewDragIndex !== index;

        return (
          <div
            key={block.id}
            draggable={canDrag}
            onDragStart={
              canDrag
                ? (e) => {
                    setPreviewDragIndex(index);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", block.id);
                  }
                : undefined
            }
            onDragOver={
              canDrag
                ? (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (previewOverIndex !== index) {
                      setPreviewOverIndex(index);
                    }
                  }
                : undefined
            }
            onDragLeave={
              canDrag
                ? () => {
                    if (previewOverIndex === index) {
                      setPreviewOverIndex(null);
                    }
                  }
                : undefined
            }
            onDrop={
              canDrag
                ? (e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData("text/plain");
                    const fromIdx =
                      previewDragIndex !== null
                        ? previewDragIndex
                        : blocks.findIndex((b) => b.id === droppedId);
                    if (fromIdx !== -1 && fromIdx !== index) {
                      onBlockReorder?.(fromIdx, index);
                    }
                    setPreviewDragIndex(null);
                    setPreviewOverIndex(null);
                  }
                : undefined
            }
            onDragEnd={
              canDrag
                ? () => {
                    setPreviewDragIndex(null);
                    setPreviewOverIndex(null);
                  }
                : undefined
            }
            onClick={
              isInteractive
                ? (e) => {
                    e.preventDefault();
                    onBlockClick?.(block.id);
                  }
                : undefined
            }
            className={`space-y-6 relative group/preview-block ${
              isInteractive
                ? "cursor-pointer rounded-lg transition-all p-2 -mx-2 hover:bg-muted/40"
                : ""
            } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""} ${
              isDragging ? "opacity-50 scale-[0.99]" : ""
            } ${
              isDragOver
                ? "ring-2 ring-primary bg-primary/10"
                : isActive
                  ? "ring-2 ring-primary/50 bg-primary/5"
                  : ""
            }`}
          >
            {canDrag && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/90 border text-[10px] text-muted-foreground opacity-0 group-hover/preview-block:opacity-100 transition-opacity pointer-events-none shadow-xs"
              >
                <GripVertical className="h-3 w-3" />
                Drag
              </span>
            )}

            {block.type === "title" && (
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight pt-4">
                {block.content}
              </h2>
            )}

            {block.type === "subtitle" && (
              <h3 className="text-lg sm:text-xl font-medium text-muted-foreground leading-relaxed">
                {block.content}
              </h3>
            )}

            {block.type === "text" && (
              <p className="text-base sm:text-lg leading-8 text-foreground/90 whitespace-pre-line">
                {renderTextWithLinks(block.content)}
              </p>
            )}

            {block.type === "image" && block.url && (
              <figure className="my-6 rounded-xl overflow-hidden border bg-muted/30">
                <img
                  src={block.url}
                  alt={block.caption || "Article image"}
                  className="w-full max-h-[600px] object-cover"
                />
                {block.caption && (
                  <figcaption className="px-4 py-2.5 text-sm text-muted-foreground border-t bg-muted/20 italic">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )}

            {block.type === "link" && block.url && isSafeUrl(block.url) && (
              <a
                href={block.url}
                target={block.openInNewTab !== false ? "_blank" : undefined}
                rel={buildLinkRel(block)}
                className="group flex items-center justify-between gap-4 p-4 rounded-xl border bg-muted/25 hover:bg-muted/50 hover:border-primary/50 transition-all"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg border bg-background flex items-center justify-center text-primary shrink-0 mt-0.5">
                    <Link2 className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-sm sm:text-base group-hover:text-primary transition-colors truncate">
                      {block.label?.trim() || block.url}
                    </p>
                    {block.description && (
                      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                        {block.description}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground/80 font-mono truncate">
                      {block.url}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.5}
                />
              </a>
            )}

            {adsAfterBlock.length > 0 && (
              <AdRotator
                ads={adsAfterBlock}
                adsenseClientId={adsenseClientId}
                className="my-4"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
