"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FolderPlus,
  Save,
  Trash2,
  X,
} from "lucide-react";

export function CategoryManager({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to add category",
        });
        return;
      }
      setCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewName("");
      setNewDescription("");
      setFeedback({
        type: "success",
        message: `Category "${data.category.name}" created.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (cat: Category) => {
    if (!editName.trim()) return;
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cat.id,
          name: editName.trim(),
          description: editDescription.trim(),
          oldName: cat.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to update category",
        });
        return;
      }
      setCategories((prev) =>
        prev
          .map((c) => (c.id === cat.id ? data.category : c))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setEditingId(null);
      setFeedback({
        type: "success",
        message: `Updated category "${data.category.name}".`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/categories?id=${encodeURIComponent(cat.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to delete category",
        });
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setFeedback({
        type: "success",
        message: `Deleted category "${cat.name}".`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="p-4 rounded-xl border bg-card grid sm:grid-cols-[1fr_1.5fr_auto] gap-3 items-end"
      >
        <div className="space-y-1.5">
          <Label htmlFor="cat-name">New Category Name</Label>
          <Input
            id="cat-name"
            placeholder="e.g. Documentaries"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cat-desc">Description (optional)</Label>
          <Input
            id="cat-desc"
            placeholder="Short SEO description for this category..."
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy}>
          <FolderPlus className="h-4 w-4 mr-1.5" />
          Add Category
        </Button>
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

      <div className="rounded-xl border overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b text-left">
              <tr>
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Slug</th>
                <th className="py-3 px-4 font-semibold">Description</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {categories.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No managed categories found. Run{" "}
                    <code className="font-mono">supabase/schema.sql</code> or
                    add a category above.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const isEditing = editingId === cat.id;
                  return (
                    <tr key={cat.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4 font-medium">
                        {isEditing ? (
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                        ) : (
                          cat.name
                        )}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground font-mono text-xs">
                        {cat.slug}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {isEditing ? (
                          <Input
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                          />
                        ) : (
                          cat.description || "—"
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isEditing ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busy}
                                onClick={() => handleUpdate(cat)}
                              >
                                <Save className="h-3.5 w-3.5 mr-1" />
                                Save
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingId(null)}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingId(cat.id);
                                  setEditName(cat.name);
                                  setEditDescription(cat.description || "");
                                }}
                              >
                                <Edit3 className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={busy}
                                onClick={() => handleDelete(cat)}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
