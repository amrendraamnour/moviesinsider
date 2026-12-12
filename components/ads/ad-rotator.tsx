"use client";

import { useEffect, useRef, useState } from "react";
import type { Ad } from "@/lib/supabase/types";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function AdSenseUnit({
  ad,
  clientId,
}: {
  ad: Ad;
  clientId: string;
}) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!clientId || !ad.adsense_slot_id || pushedRef.current) return;
    try {
      pushedRef.current = true;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded yet or blocked by client
    }
  }, [clientId, ad.adsense_slot_id]);

  if (!clientId || !ad.adsense_slot_id) {
    return null;
  }

  const isInArticle = ad.ad_format === "in-article";

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-muted/10 p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 px-1">
        Advertisement
      </div>
      <ins
        className="adsbygoogle"
        style={{
          display: "block",
          textAlign: isInArticle ? "center" : undefined,
        }}
        data-ad-client={clientId}
        data-ad-slot={ad.adsense_slot_id}
        data-ad-layout={isInArticle ? "in-article" : undefined}
        data-ad-format={ad.ad_format || "auto"}
        data-full-width-responsive="true"
      />
    </div>
  );
}

export function AdRotator({
  ads,
  adsenseClientId = "",
  intervalMs = 6000,
  className = "",
}: {
  ads: Ad[];
  adsenseClientId?: string;
  intervalMs?: number;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Filter out AdSense units if Publisher ID is not configured yet
  const renderableAds = (ads || []).filter((ad) =>
    ad.ad_type === "adsense"
      ? Boolean(adsenseClientId && ad.adsense_slot_id)
      : Boolean(ad.image_url && ad.target_url)
  );

  useEffect(() => {
    if (renderableAds.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % renderableAds.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [renderableAds.length, intervalMs, paused]);

  // Only show when active, renderable ads are available
  if (renderableAds.length === 0) {
    return null;
  }

  const safeIndex = index % renderableAds.length;
  const current = renderableAds[safeIndex];

  if (current.ad_type === "adsense") {
    return (
      <div className={`w-full ${className}`}>
        <AdSenseUnit
          key={current.id}
          ad={current}
          clientId={adsenseClientId}
        />
      </div>
    );
  }

  return (
    <div
      className={`w-full relative rounded-xl border bg-muted/20 overflow-hidden group ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <a
        href={current.target_url}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="block relative w-full"
      >
        <img
          src={current.image_url}
          alt={current.title}
          className="w-full max-h-[220px] sm:max-h-[260px] object-cover transition-opacity duration-300"
        />
        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-background/85 backdrop-blur text-[10px] font-semibold uppercase tracking-wider text-muted-foreground border">
          Sponsored
        </div>
        <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-background/85 backdrop-blur text-xs font-medium flex items-center gap-1 border opacity-90 group-hover:opacity-100">
          <span className="max-w-[200px] truncate">{current.title}</span>
          <ExternalLink className="h-3 w-3 shrink-0" />
        </div>
      </a>

      {renderableAds.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex(
                (prev) => (prev - 1 + renderableAds.length) % renderableAds.length
              );
            }}
            aria-label="Previous ad"
            className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 backdrop-blur border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex((prev) => (prev + 1) % renderableAds.length);
            }}
            aria-label="Next ad"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/80 backdrop-blur border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-background/75 backdrop-blur border">
            {renderableAds.map((ad, i) => (
              <button
                key={ad.id}
                type="button"
                aria-label={`Show ad ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex
                    ? "w-4 bg-primary"
                    : "w-1.5 bg-muted-foreground/50"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
