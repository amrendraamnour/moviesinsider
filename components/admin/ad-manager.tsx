"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  Ad,
  AdFormat,
  AdPageTarget,
  AdPlacement,
  AdSettings,
  AdType,
} from "@/lib/supabase/types";
import { MediaPickerButton } from "@/components/editor/media-picker";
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
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  Plus,
  Power,
  Save,
  Settings,
  Trash2,
} from "lucide-react";

const PAGE_OPTIONS: { value: AdPageTarget; label: string }[] = [
  { value: "all", label: "All Pages" },
  { value: "home", label: "Homepage" },
  { value: "posts_list", label: "Posts List" },
  { value: "post_detail", label: "Single Post" },
  { value: "pages", label: "About / Policy Pages" },
];

const PLACEMENT_LABELS: Record<AdPlacement, string> = {
  within_post: "Within Post",
  sidebar: "Right Sidebar",
  footer: "Footer",
  header: "Header",
  inline: "Feed Inline",
};

export function AdManager({
  initialAds,
  initialSettings,
}: {
  initialAds: Ad[];
  initialSettings: AdSettings;
}) {
  const router = useRouter();
  const [ads, setAds] = useState<Ad[]>(initialAds);
  const [clientId, setClientId] = useState(
    initialSettings?.adsense_client_id || ""
  );
  const [autoAds, setAutoAds] = useState(
    Boolean(initialSettings?.auto_ads_enabled)
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // New Ad Placement Form State
  const [title, setTitle] = useState("");
  const [adType, setAdType] = useState<AdType>("adsense");
  const [slotId, setSlotId] = useState("");
  const [adFormat, setAdFormat] = useState<AdFormat>("auto");
  const [imageUrl, setImageUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [placement, setPlacement] = useState<AdPlacement>("within_post");
  const [targetPages, setTargetPages] = useState<AdPageTarget[]>(["all"]);
  const [maxPerPage, setMaxPerPage] = useState(1);
  const [insertAfterBlock, setInsertAfterBlock] = useState(2);

  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/ads/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adsense_client_id: clientId.trim(),
          auto_ads_enabled: autoAds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to save AdSense settings.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: "Google AdSense Publisher settings saved!",
      });
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleTargetPage = (page: AdPageTarget) => {
    if (page === "all") {
      setTargetPages(["all"]);
      return;
    }
    setTargetPages((prev) => {
      const withoutAll = prev.filter((p) => p !== "all");
      const exists = withoutAll.includes(page);
      const next = exists
        ? withoutAll.filter((p) => p !== page)
        : [...withoutAll, page];
      return next.length === 0 ? ["all"] : next;
    });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          ad_type: adType,
          adsense_slot_id: slotId,
          ad_format: adFormat,
          image_url: imageUrl,
          target_url: targetUrl,
          placement,
          target_pages: targetPages,
          max_per_page: maxPerPage,
          insert_after_block: insertAfterBlock,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to create ad placement",
        });
        return;
      }
      setAds((prev) => [data.ad, ...prev]);
      setTitle("");
      setSlotId("");
      setImageUrl("");
      setTargetUrl("");
      setFeedback({
        type: "success",
        message: `Placement "${data.ad.title}" added and active.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (ad: Ad) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/ads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ad.id, is_active: !ad.is_active }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to update ad",
        });
        return;
      }
      setAds((prev) => prev.map((a) => (a.id === ad.id ? data.ad : a)));
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (ad: Ad) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/ads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ad.id, action: "delete" }),
      });
      const text = await res.text();
      let data: { error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: text || `HTTP ${res.status}` };
      }

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || `Failed to delete ad placement (HTTP ${res.status}).`,
        });
        return;
      }
      setAds((prev) => prev.filter((a) => a.id !== ad.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        message: `Deleted placement "${ad.title}".`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? `Delete failed: ${err.message}`
            : "Network error while deleting ad placement.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Global Google AdSense Publisher Config */}
      <form
        onSubmit={handleSaveSettings}
        className="p-5 rounded-xl border bg-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-base">
              Google AdSense Account Setup
            </h3>
          </div>
          <Badge variant={clientId ? "default" : "outline"}>
            {clientId ? "Connected" : "Not Configured"}
          </Badge>
        </div>

        <div className="grid sm:grid-cols-[1.5fr_auto_auto] gap-4 items-end">
          <div className="space-y-1.5">
            <Label htmlFor="adsense-client">
              AdSense Publisher ID (ca-pub-...)
            </Label>
            <Input
              id="adsense-client"
              placeholder="ca-pub-1234567890123456"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 h-9 px-3 rounded-md border bg-background text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={autoAds}
              onChange={(e) => setAutoAds(e.target.checked)}
              className="rounded"
            />
            <span>Enable AdSense Auto Ads</span>
          </label>
          <Button type="submit" disabled={savingSettings}>
            <Save className="h-4 w-4 mr-1.5" />
            {savingSettings ? "Saving..." : "Save AdSense ID"}
          </Button>
        </div>
      </form>

      {/* 2. WordPress-Style Ad Placement Creator */}
      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border bg-card space-y-4"
      >
        <h3 className="font-semibold text-base">
          Add Ad Placement (AdSense or Custom Banner)
        </h3>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="ad-title">Placement Name</Label>
            <Input
              id="ad-title"
              placeholder="e.g. In-Article Auto Ad"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>Ad Type</Label>
            <Select
              value={adType}
              onValueChange={(v) => setAdType(v as AdType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="adsense">Google AdSense</SelectItem>
                <SelectItem value="custom">Custom Banner</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Placement Location</Label>
            <Select
              value={placement}
              onValueChange={(v) => setPlacement(v as AdPlacement)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="within_post">Within Post</SelectItem>
                <SelectItem value="sidebar">Right Sidebar</SelectItem>
                <SelectItem value="footer">Footer</SelectItem>
                <SelectItem value="header">Header</SelectItem>
                <SelectItem value="inline">Feed Inline</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Ad Format / Size</Label>
            <Select
              value={adFormat}
              onValueChange={(v) => setAdFormat(v as AdFormat)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto (Responsive)</SelectItem>
                <SelectItem value="in-article">In-Article</SelectItem>
                <SelectItem value="fluid">Fluid</SelectItem>
                <SelectItem value="rectangle">Rectangle</SelectItem>
                <SelectItem value="horizontal">Horizontal Banner</SelectItem>
                <SelectItem value="vertical">Vertical Sidebar</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {adType === "adsense" ? (
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="adsense-slot">AdSense Ad Unit Slot ID</Label>
              <Input
                id="adsense-slot"
                placeholder="e.g. 9876543210"
                value={slotId}
                onChange={(e) => setSlotId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max-per-page">Max Placements Per Page</Label>
              <Input
                id="max-per-page"
                type="number"
                min={1}
                max={10}
                value={maxPerPage}
                onChange={(e) => setMaxPerPage(Number(e.target.value) || 1)}
              />
            </div>
            {placement === "within_post" && (
              <div className="space-y-1.5">
                <Label htmlFor="insert-after">Insert After Every N Blocks</Label>
                <Input
                  id="insert-after"
                  type="number"
                  min={1}
                  max={20}
                  value={insertAfterBlock}
                  onChange={(e) =>
                    setInsertAfterBlock(Number(e.target.value) || 2)
                  }
                />
              </div>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ad-image">Banner Image URL</Label>
              <div className="flex gap-1.5">
                <Input
                  id="ad-image"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  required
                />
                <MediaPickerButton onSelect={(url) => setImageUrl(url)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ad-target">Destination URL</Label>
              <Input
                id="ad-target"
                placeholder="https://sponsor.com"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max-per-page-custom">Max Per Page</Label>
              <Input
                id="max-per-page-custom"
                type="number"
                min={1}
                max={10}
                value={maxPerPage}
                onChange={(e) => setMaxPerPage(Number(e.target.value) || 1)}
              />
            </div>
            {placement === "within_post" && (
              <div className="space-y-1.5">
                <Label htmlFor="insert-after-custom">
                  Insert After N Blocks
                </Label>
                <Input
                  id="insert-after-custom"
                  type="number"
                  min={1}
                  max={20}
                  value={insertAfterBlock}
                  onChange={(e) =>
                    setInsertAfterBlock(Number(e.target.value) || 2)
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* Target Pages Selector */}
        <div className="space-y-2 pt-2 border-t">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground">
            Show On Pages
          </Label>
          <div className="flex flex-wrap gap-2">
            {PAGE_OPTIONS.map((opt) => {
              const checked = targetPages.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleTargetPage(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    checked
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-accent"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={busy}>
            <Plus className="h-4 w-4 mr-1.5" />
            Add Ad Placement
          </Button>
        </div>
      </form>

      {feedback && (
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
      )}

      {/* 3. Configured Placements List */}
      {ads.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
          <Megaphone className="h-6 w-6 opacity-60" />
          <span>
            No ad placements configured. All ad slots stay hidden until active
            placements are added.
          </span>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ads.map((ad) => (
            <div
              key={ad.id}
              className="rounded-xl border bg-card overflow-hidden flex flex-col justify-between"
            >
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={ad.is_active ? "default" : "secondary"}>
                    {ad.is_active ? "Active" : "Paused"}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {ad.ad_type === "adsense" ? "Google AdSense" : "Custom"}
                  </Badge>
                  <Badge variant="secondary">
                    {PLACEMENT_LABELS[ad.placement] || ad.placement}
                  </Badge>
                </div>

                <h4 className="font-semibold text-base truncate">{ad.title}</h4>

                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    Format: <strong className="text-foreground">{ad.ad_format}</strong>{" "}
                    &bull; Max/page:{" "}
                    <strong className="text-foreground">{ad.max_per_page}</strong>
                    {ad.placement === "within_post" && (
                      <>
                        {" "}
                        &bull; Every{" "}
                        <strong className="text-foreground">
                          {ad.insert_after_block}
                        </strong>{" "}
                        blocks
                      </>
                    )}
                  </p>
                  <p>
                    Pages:{" "}
                    <span className="text-foreground">
                      {(ad.target_pages || ["all"]).join(", ")}
                    </span>
                  </p>
                  {ad.ad_type === "adsense" ? (
                    <p className="font-mono">Slot: {ad.adsense_slot_id}</p>
                  ) : (
                    ad.target_url && (
                      <a
                        href={ad.target_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline flex items-center gap-1 truncate"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate">{ad.target_url}</span>
                      </a>
                    )
                  )}
                </div>
              </div>

              <div className="px-4 py-3 border-t flex items-center justify-between gap-2 bg-muted/20">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => toggleActive(ad)}
                >
                  <Power className="h-3.5 w-3.5 mr-1.5" />
                  {ad.is_active ? "Pause" : "Activate"}
                </Button>
                {confirmDeleteId === ad.id ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => handleDelete(ad)}
                    >
                      Confirm Delete
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => setConfirmDeleteId(ad.id)}
                    title="Delete placement"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
