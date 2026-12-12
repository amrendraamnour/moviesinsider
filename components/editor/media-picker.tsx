"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { FolderOpen, Loader2, Upload, X } from "lucide-react";

interface StorageFile {
  name: string;
  url: string;
}

export function MediaPickerButton({
  onSelect,
}: {
  onSelect: (publicUrl: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<StorageFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFiles = async () => {
    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    setError(null);
    try {
      const { data, error: listError } = await supabase.storage
        .from("post-images")
        .list("", { limit: 60, sortBy: { column: "created_at", order: "desc" } });

      if (listError) {
        setError(listError.message);
        return;
      }

      const mapped = (data ?? [])
        .filter((item) => item.name && !item.name.startsWith("."))
        .map((item) => {
          const {
            data: { publicUrl },
          } = supabase.storage.from("post-images").getPublicUrl(item.name);
          return { name: item.name, url: publicUrl };
        });

      setFiles(mapped);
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
    const supabase = createClient();
    if (!supabase) return;

    setUploading(true);
    setError(null);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("post-images").getPublicUrl(fileName);

      onSelect(publicUrl);
      setOpen(false);
    } finally {
      setUploading(false);
    }
  };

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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-xl border bg-background shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-4 border-b flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-base">
                  Supabase Storage Media Library
                </h3>
                <p className="text-xs text-muted-foreground">
                  Bucket: <code className="font-mono">post-images</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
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

            <div className="p-5 overflow-y-auto flex-1">
              {error && (
                <p className="text-sm text-destructive mb-4">{error}</p>
              )}

              {loading ? (
                <div className="py-16 flex items-center justify-center text-muted-foreground gap-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading media from Supabase Storage...
                </div>
              ) : files.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  No media files uploaded yet. Click &ldquo;Upload New&rdquo; to
                  add your first image.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {files.map((file) => (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => {
                        onSelect(file.url);
                        setOpen(false);
                      }}
                      className="group rounded-lg border overflow-hidden bg-muted/30 hover:border-primary transition-all text-left"
                    >
                      <div className="aspect-square w-full overflow-hidden bg-muted">
                        <img
                          src={file.url}
                          alt={file.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <p className="px-2 py-1.5 text-[11px] truncate text-muted-foreground">
                        {file.name}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
