import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Post Editor",
  robots: { index: false, follow: false },
};
import { getCurrentUserProfile } from "@/lib/supabase/server";
import {
  getEditorPostStats,
  getManagedCategories,
  queryEditorPosts,
} from "@/lib/supabase/posts";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { defaultCategories } from "@/menu.config";
import type { Category } from "@/lib/supabase/types";
import { Container, Section } from "@/components/craft";
import { PostsManagementList } from "@/components/editor/posts-management-list";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogIn, PenSquare, Plus, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditorDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    category?: string;
    page?: string;
  }>;
}) {
  const { isConfigured } = getSupabaseConfig();
  const profile = await getCurrentUserProfile();

  if (!isConfigured) {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <ShieldAlert className="h-12 w-12 text-amber-500" />
          <h1 className="text-3xl font-bold">Supabase Setup Required</h1>
          <p className="text-muted-foreground max-w-lg">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> and run{" "}
            <code className="font-mono">supabase/schema.sql</code> to use the
            Post Editor.
          </p>
        </Container>
      </Section>
    );
  }

  if (!profile) {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <LogIn className="h-12 w-12 text-primary" />
          <h1 className="text-3xl font-bold">Sign In Required</h1>
          <p className="text-muted-foreground max-w-md">
            Please sign in with an Editor or Admin account to write and edit
            posts.
          </p>
          <Button asChild>
            <Link href="/auth">Sign In / Register</Link>
          </Button>
        </Container>
      </Section>
    );
  }

  if (profile.role !== "editor" && profile.role !== "admin") {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <ShieldAlert className="h-12 w-12 text-amber-500" />
          <h1 className="text-3xl font-bold">Editor Role Required</h1>
          <p className="text-muted-foreground max-w-md">
            Your account ({profile.email}) currently has the{" "}
            <Badge variant="outline" className="capitalize">
              {profile.role}
            </Badge>{" "}
            role. Ask an administrator to assign you the{" "}
            <code className="font-mono">editor</code> or{" "}
            <code className="font-mono">admin</code> role in the{" "}
            <Link href="/admin" className="underline">
              Admin Panel
            </Link>
            .
          </p>
          <Button asChild variant="outline">
            <Link href="/posts">Browse Published Posts</Link>
          </Button>
        </Container>
      </Section>
    );
  }

  const params = await searchParams;
  const page = params.page ? Math.max(1, parseInt(params.page, 10) || 1) : 1;

  const [stats, postsResult, managedCategories] = await Promise.all([
    getEditorPostStats(),
    queryEditorPosts({
      search: params.search,
      status: params.status,
      category: params.category,
      page,
      pageSize: 20,
    }),
    getManagedCategories(),
  ]);

  const categoryNames = Array.from(
    new Set([
      ...defaultCategories,
      ...(managedCategories as Category[]).map((c) => c.name),
    ])
  ).sort();

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <PenSquare className="h-6 w-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">
                Post Editor Panel
              </h1>
            </div>
            <p className="text-muted-foreground text-sm">
              {stats.total.toLocaleString()} total posts ({stats.published}{" "}
              published, {stats.draft} drafts) &mdash; search, filter, and edit.
            </p>
          </div>
          <Button asChild>
            <Link href="/editor/new">
              <Plus className="h-4 w-4 mr-1.5" />
              New Post
            </Link>
          </Button>
        </div>

        <PostsManagementList
          posts={postsResult.posts}
          total={postsResult.total}
          page={postsResult.page}
          totalPages={postsResult.totalPages}
          pageSize={postsResult.pageSize}
          categories={categoryNames}
          basePath="/editor"
          initialSearch={params.search || ""}
          initialStatus={params.status || "all"}
          initialCategory={params.category || "all"}
        />
      </Container>
    </Section>
  );
}
