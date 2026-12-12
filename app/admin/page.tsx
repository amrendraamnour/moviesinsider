import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};
import { createClient, getCurrentUserProfile } from "@/lib/supabase/server";
import {
  getEditorPostStats,
  getManagedCategories,
  queryEditorPosts,
} from "@/lib/supabase/posts";
import { getAllAdsForAdmin, getAdSettings } from "@/lib/supabase/ads";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { defaultCategories } from "@/menu.config";
import type { Category, Profile } from "@/lib/supabase/types";
import { Container, Section } from "@/components/craft";
import { UserRoleManager } from "@/components/admin/user-role-manager";
import { CategoryManager } from "@/components/admin/category-manager";
import { AdManager } from "@/components/admin/ad-manager";
import { PostsManagementList } from "@/components/editor/posts-management-list";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Edit3,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogIn,
  Megaphone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

type AdminTab = "overview" | "posts" | "ads" | "categories" | "users";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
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
            Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            in <code className="font-mono">.env.local</code> and run{" "}
            <code className="font-mono">supabase/schema.sql</code> to enable
            the Admin Dashboard.
          </p>
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Blog
            </Link>
          </Button>
        </Container>
      </Section>
    );
  }

  if (!profile) {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <LogIn className="h-12 w-12 text-primary" />
          <h1 className="text-3xl font-bold">Admin Sign In Required</h1>
          <p className="text-muted-foreground max-w-md">
            This is a separate Admin section. Please sign in with an
            administrator account to manage posts and user roles.
          </p>
          <div className="flex gap-3">
            <Button asChild>
              <Link href="/auth">Sign In</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back to Blog</Link>
            </Button>
          </div>
        </Container>
      </Section>
    );
  }

  if (profile.role !== "admin") {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <ShieldAlert className="h-12 w-12 text-destructive" />
          <h1 className="text-3xl font-bold">Admin Access Required</h1>
          <p className="text-muted-foreground max-w-md">
            You are signed in as{" "}
            <span className="font-medium text-foreground">{profile.email}</span>{" "}
            with role{" "}
            <Badge variant="outline" className="capitalize">
              {profile.role}
            </Badge>
            . Only administrators can access the Admin Dashboard.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Back to Blog</Link>
          </Button>
        </Container>
      </Section>
    );
  }

  const params = await searchParams;
  const rawTab = params.tab || "overview";
  const activeTab: AdminTab = (
    ["overview", "posts", "ads", "categories", "users"].includes(rawTab)
      ? rawTab
      : "overview"
  ) as AdminTab;
  const page = params.page ? Math.max(1, parseInt(params.page, 10) || 1) : 1;

  const supabase = await createClient();

  const [
    postStats,
    managedCategories,
    ads,
    adSettings,
    usersResult,
    postsResult,
  ] = await Promise.all([
    getEditorPostStats(),
    getManagedCategories(),
    getAllAdsForAdmin(),
    getAdSettings(),
    supabase
      ? supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    activeTab === "posts"
      ? queryEditorPosts({
          search: params.search,
          status: params.status,
          category: params.category,
          page,
          pageSize: 20,
        })
      : activeTab === "overview"
        ? queryEditorPosts({ page: 1, pageSize: 6 })
        : Promise.resolve({
            posts: [],
            total: 0,
            totalPages: 1,
            page: 1,
            pageSize: 20,
          }),
  ]);

  const users = (usersResult.data ?? []) as Profile[];
  const activeAdsCount = ads.filter((a) => a.is_active).length;
  const categoryNames = Array.from(
    new Set([
      ...defaultCategories,
      ...(managedCategories as Category[]).map((c) => c.name),
    ])
  ).sort();

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "posts", label: "Posts", icon: FileText, badge: postStats.total },
    { id: "ads", label: "Ads & AdSense", icon: Megaphone, badge: activeAdsCount },
    {
      id: "categories",
      label: "Categories",
      icon: FolderOpen,
      badge: managedCategories.length,
    },
    { id: "users", label: "Users & Roles", icon: Users, badge: users.length },
  ];

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-6">
        {/* Admin Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight">
                Admin Dashboard
              </h1>
            </div>
            <p className="text-muted-foreground">
              Manage posts, ads, categories, and user roles in organized tabs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Back to Blog
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/editor/new">
                <Plus className="h-4 w-4 mr-1.5" />
                Write New Post
              </Link>
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b pb-3"
        >
          {tabs.map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <Link
                key={id}
                href={id === "overview" ? "/admin" : `/admin?tab=${id}`}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors shrink-0 ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none ${
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href="/admin?tab=posts"
                className="p-5 rounded-xl border bg-card hover:border-primary/50 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Posts
                  </span>
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold">{postStats.total}</p>
                <p className="text-xs text-muted-foreground">
                  {postStats.published} published &bull; {postStats.draft} drafts
                </p>
              </Link>

              <Link
                href="/admin?tab=ads"
                className="p-5 rounded-xl border bg-card hover:border-primary/50 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Active Ads
                  </span>
                  <Megaphone className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold">{activeAdsCount}</p>
                <p className="text-xs text-muted-foreground">
                  {ads.length} total configured
                </p>
              </Link>

              <Link
                href="/admin?tab=categories"
                className="p-5 rounded-xl border bg-card hover:border-primary/50 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Categories
                  </span>
                  <FolderOpen className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold">{managedCategories.length}</p>
                <p className="text-xs text-muted-foreground">
                  Manage blog taxonomy
                </p>
              </Link>

              <Link
                href="/admin?tab=users"
                className="p-5 rounded-xl border bg-card hover:border-primary/50 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Users
                  </span>
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <p className="text-3xl font-bold">{users.length}</p>
                <p className="text-xs text-muted-foreground">
                  Assign editor &amp; admin roles
                </p>
              </Link>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Recent Posts
                </h2>
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin?tab=posts">
                    Search &amp; Manage All Posts ({postStats.total}) &rarr;
                  </Link>
                </Button>
              </div>

              {postsResult.posts.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    No blog posts created yet.
                  </p>
                  <Button asChild size="sm">
                    <Link href="/editor/new">Create First Post</Link>
                  </Button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {postsResult.posts.map((post) => (
                    <div
                      key={post.id}
                      className="p-4 rounded-xl border bg-card flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={
                              post.status === "published"
                                ? "default"
                                : "secondary"
                            }
                            className="capitalize text-xs"
                          >
                            {post.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {post.category}
                          </Badge>
                        </div>
                        <h3 className="font-semibold line-clamp-1">
                          {post.title}
                        </h3>
                        {post.subtitle && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {post.subtitle}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/editor/${post.id}`}>
                            <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Posts (Searchable & Paginated for 1000+ posts) */}
        {activeTab === "posts" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  All Blog Posts
                </h2>
                <p className="text-sm text-muted-foreground">
                  Search by title or slug, filter by status or category, and jump
                  to any post to edit.
                </p>
              </div>
            </div>
            <PostsManagementList
              posts={postsResult.posts}
              total={postsResult.total}
              page={postsResult.page}
              totalPages={postsResult.totalPages}
              pageSize={postsResult.pageSize}
              categories={categoryNames}
              basePath="/admin"
              extraQuery={{ tab: "posts" }}
              initialSearch={params.search || ""}
              initialStatus={params.status || "all"}
              initialCategory={params.category || "all"}
            />
          </div>
        )}

        {/* Tab 3: Ads & AdSense */}
        {activeTab === "ads" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Dynamic Ad Rotator
              </h2>
              <p className="text-sm text-muted-foreground">
                Add sponsored banners or AdSense units that automatically rotate
                on the blog. Slots stay hidden when no active ads are available.
              </p>
            </div>
            <AdManager initialAds={ads} initialSettings={adSettings} />
          </div>
        )}

        {/* Tab 4: Categories */}
        {activeTab === "categories" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Category Management
              </h2>
              <p className="text-sm text-muted-foreground">
                Add, rename, or remove blog categories. Renamed categories
                automatically sync with existing posts and the header menu.
              </p>
            </div>
            <CategoryManager
              initialCategories={managedCategories as Category[]}
            />
          </div>
        )}

        {/* Tab 5: Users & Roles */}
        {activeTab === "users" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                User Role Management
              </h2>
              <p className="text-sm text-muted-foreground">
                Assign <code className="font-mono">user</code>,{" "}
                <code className="font-mono">editor</code>, or{" "}
                <code className="font-mono">admin</code> roles to registered
                accounts.
              </p>
            </div>
            <UserRoleManager
              initialUsers={users}
              currentAdminId={profile.id}
            />
          </div>
        )}
      </Container>
    </Section>
  );
}
