"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  FolderOpen,
  Link2Off,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface StorageFile {
  path: string;
  name: string;
  url: string;
  createdAt: string | null;
  size: number;
  attached: boolean;
  attachedCount: number;
  attachedPosts: { id: string; title: string }[];
}

type MediaFilterTab = "all" | "attached" | "unattached";

export function MediaPickerButton({
  onSelect,
}: {
  onSelect: (publicUrl: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MediaFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadFiles = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/media", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load media library.");
        return;
      }
      setFiles(Array.isArray(data.files) ? data.files : []);
    } catch {
      setError("Network error while loading media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadFiles();
    }
  }, [open]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/media", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
        return;
      }

      onSelect(data.publicUrl);
      setOpen(false);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
    }
  };

  const handleModalPaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imgItem = items.find((i) => i.type.startsWith("image/"));
    const file = imgItem?.getAsFile() || e.clipboardData?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      e.preventDefault();
      handleUpload(file);
    }
  };

  const handleDelete = async (
    e: React.MouseEvent,
    file: StorageFile
  ) => {
    e.stopPropagation();
    const confirmMsg = file.attached
      ? `"${file.name}" is currently attached to ${file.attachedCount} post(s). Deleting it will break those image links. Delete anyway?`
      : `Delete unattached image "${file.name}" permanently from Supabase Storage?`;

    if (!confirm(confirmMsg)) return;

    setDeletingPath(file.path);
    setError(null);
    try {
      const res = await fetch(
        `/api/media?path=${encodeURIComponent(file.path)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete file.");
        return;
      }
      setFiles((prev) => prev.filter((f) => f.path !== file.path));
    } catch {
      setError("Network error while deleting file.");
    } finally {
      setDeletingPath(null);
    }
  };

  const counts = useMemo(() => {
    const attached = files.filter((f) => f.attached).length;
    return {
      all: files.length,
      attached,
      unattached: files.length - attached,
    };
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (activeTab === "attached" && !f.attached) return false;
      if (activeTab === "unattached" && f.attached) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, activeTab, searchQuery]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        title="Browse Supabase Storage Media"
      >
        <FolderOpen className="h-4 w-4" />
      </Button>

      {open && (
        <div
          onPaste={handleModalPaste}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl rounded-xl border bg-background shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-base">
                  Supabase Storage Media Library
                </h3>
                <p className="text-xs text-muted-foreground">
                  Recent uploads in <code className="font-mono">post-images</code>{" "}
                  categorized by post attachment
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={loadFiles}
                  disabled={loading}
                  title="Refresh media"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  />
                </Button>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f);
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    asChild
                    disabled={uploading}
                  >
                    <span>
                      {uploading ? (
                        <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4 mr-1.5" />
                      )}
                      Upload New
                    </span>
                  </Button>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Filter Tabs + Search */}
            <div className="px-5 py-3 border-b bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg border bg-muted/40 w-fit">
                {(
                  [
                    { id: "all", label: "Recent / All", count: counts.all },
                    {
                      id: "attached",
                      label: "Attached",
                      count: counts.attached,
                    },
                    {
                      id: "unattached",
                      label: "Unattached",
                      count: counts.unattached,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                      activeTab === tab.id
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-muted text-[10px]">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  type="search"
                  placeholder="Filter by filename..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </div>

            {/* Media Grid */}
            <div className="p-5 overflow-y-auto flex-1">
              {error && (
                <p className="text-sm text-destructive mb-4">{error}</p>
              )}

              {loading ? (
                <div className="py-16 flex items-center justify-center text-muted-foreground gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading media from Supabase Storage...
                </div>
              ) : filteredFiles.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  {files.length === 0
                    ? 'No media files uploaded yet. Click "Upload New" to add your first image.'
                    : "No media files match this filter."}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filteredFiles.map((file) => {
                    const isDeleting = deletingPath === file.path;
                    return (
                      <div
                        key={file.path}
                        className="group relative rounded-lg border overflow-hidden bg-muted/20 hover:border-primary transition-all flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(file.url);
                            setOpen(false);
                          }}
                          className="text-left flex-1 flex flex-col"
                        >
                          <div className="aspect-square w-full overflow-hidden bg-muted relative">
                            <img
                              src={file.url}
                              alt={file.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute top-2 left-2">
                              {file.attached ? (
                                <Badge className="text-[10px] px-1.5 py-0 gap-1 bg-emerald-600 hover:bg-emerald-600 text-white shadow-xs">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  Attached ({file.attachedCount})
                                </Badge>
                              ) : (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] px-1.5 py-0 gap-1 shadow-xs"
                                >
                                  <Link2Off className="h-2.5 w-2.5" />
                                  Unattached
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="px-2.5 py-2 space-y-0.5 w-full">
                            <p
                              className="text-[11px] font-medium truncate text-foreground"
                              title={file.name}
                            >
                              {file.name}
                            </p>
                            {file.attached && file.attachedPosts.length > 0 ? (
                              <p
                                className="text-[10px] text-muted-foreground truncate"
                                title={file.attachedPosts
                                  .map((p) => p.title)
                                  .join(", ")}
                              >
                                In: {file.attachedPosts[0].title}
                              </p>
                            ) : (
                              <p className="text-[10px] text-muted-foreground">
                                {file.createdAt
                                  ? new Date(file.createdAt).toLocaleDateString(
                                      "en-US",
                                      {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                      }
                                    )
                                  : "Unused"}
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, file)}
                          disabled={isDeleting}
                          title={`Delete ${file.name}`}
                          aria-label={`Delete ${file.name}`}
                          className="absolute top-2 right-2 h-7 w-7 rounded-md bg-background/85 backdrop-blur border text-destructive hover:bg-destructive hover:text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shadow-xs disabled:opacity-50"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
