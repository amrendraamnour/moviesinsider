"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  CheckCircle2,
  Save,
  Upload,
  User,
} from "lucide-react";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [location, setLocation] = useState(profile.location || "");
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url || "");
  const [twitterHandle, setTwitterHandle] = useState(
    profile.twitter_handle || ""
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleAvatarUpload = async (file: File) => {
    const supabase = createClient();
    if (!supabase) return;

    setUploading(true);
    setFeedback(null);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const fileName = `avatar-${profile.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("post-images")
        .upload(fileName, file, { upsert: true });

      if (error) {
        setFeedback({ type: "error", message: error.message });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("post-images").getPublicUrl(fileName);
      setAvatarUrl(publicUrl);
      setFeedback({
        type: "success",
        message: "Avatar uploaded to Supabase Storage. Click Save Profile to apply.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          avatar_url: avatarUrl || null,
          bio,
          location,
          website_url: websiteUrl,
          twitter_handle: twitterHandle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to update profile.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: "Profile updated successfully!",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-6 rounded-xl border bg-card space-y-6">
        <div className="flex flex-wrap items-center gap-4 pb-4 border-b">
          <div className="h-16 w-16 rounded-full overflow-hidden border bg-muted flex items-center justify-center shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName || "Avatar"}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-7 w-7 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold">
                {fullName || profile.email}
              </h2>
              <Badge className="capitalize">{profile.role}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{profile.email}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Full Name</Label>
            <Input
              id="profile-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your display name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-avatar">Avatar Image URL</Label>
            <div className="flex gap-2">
              <Input
                id="profile-avatar"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
              />
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAvatarUpload(f);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  asChild
                  disabled={uploading}
                >
                  <span>
                    <Upload className="h-4 w-4" />
                  </span>
                </Button>
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-bio">Bio / Author About</Label>
          <textarea
            id="profile-bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell readers about yourself, your favorite genres, or editorial focus..."
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="profile-location">Location</Label>
            <Input
              id="profile-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Los Angeles, CA"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-website">Website URL</Label>
            <Input
              id="profile-website"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yoursite.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-twitter">X / Twitter Handle</Label>
            <Input
              id="profile-twitter"
              value={twitterHandle}
              onChange={(e) => setTwitterHandle(e.target.value)}
              placeholder="@username"
            />
          </div>
        </div>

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

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4 mr-1.5" />
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>
    </form>
  );
}
