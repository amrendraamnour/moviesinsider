"use client";

import * as React from "react";
import Link, { LinkProps } from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  FolderOpen,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
  PenSquare,
  Search,
  Shield,
  Tag,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetHeader,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { defaultCategories } from "@/menu.config";
import { siteConfig } from "@/site.config";
import Logo from "@/public/logo.png";

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "All Posts", href: "/posts", icon: FileText },
  { label: "Categories", href: "/posts/categories", icon: FolderOpen },
  { label: "Tags", href: "/posts/tags", icon: Tag },
  { label: "About", href: "/pages/about", icon: Info },
];

export function MobileNav({
  categories = defaultCategories,
  profile = null,
}: {
  categories?: string[];
  profile?: Profile | null;
}) {
  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeCategory =
    pathname === "/posts" ? searchParams.get("category") : null;

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/posts") {
      return pathname === "/posts" && !activeCategory;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setOpen(false);
    if (trimmed) {
      router.push(`/posts?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/posts");
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  const canEdit = profile?.role === "editor" || profile?.role === "admin";
  const isAdmin = profile?.role === "admin";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
          <span className="sr-only">Toggle Menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] sm:w-[340px] p-0">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="text-left">
            <MobileLink
              href="/"
              className="flex items-center gap-2.5"
              onOpenChange={setOpen}
            >
              <Image
                src={Logo}
                alt={siteConfig.site_name}
                className="dark:invert"
                width={32}
                height={20}
              />
              <span className="font-bold tracking-wider text-sm">
                {siteConfig.site_name}
              </span>
            </MobileLink>
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-4.5rem)] px-6 py-5">
          <div className="flex flex-col space-y-6 pb-8">
            {/* Quick Search */}
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </form>

            {/* Primary Navigation */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Navigation
              </h3>
              <Separator />
              <nav className="flex flex-col space-y-1 pt-1">
                {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                  const active = isRouteActive(href);
                  return (
                    <MobileLink
                      key={href}
                      href={href}
                      onOpenChange={setOpen}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground/85 hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {label}
                    </MobileLink>
                  );
                })}
              </nav>
            </div>

            {/* Categories */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Categories
              </h3>
              <Separator />
              <div className="flex flex-wrap gap-1.5 pt-1">
                <MobileLink
                  href="/posts"
                  onOpenChange={setOpen}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-medium border transition-colors",
                    pathname === "/posts" && !activeCategory
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/40 text-foreground/80 hover:bg-accent"
                  )}
                >
                  All
                </MobileLink>
                {categories.map((cat) => {
                  const isCatActive =
                    activeCategory?.toLowerCase() === cat.toLowerCase();
                  return (
                    <MobileLink
                      key={cat}
                      href={`/posts?category=${encodeURIComponent(cat)}`}
                      onOpenChange={setOpen}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-medium border transition-colors",
                        isCatActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/40 text-foreground/80 hover:bg-accent"
                      )}
                    >
                      {cat}
                    </MobileLink>
                  );
                })}
              </div>
            </div>

            {/* Account & Workspace */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Account
              </h3>
              <Separator />
              {profile ? (
                <div className="flex flex-col space-y-1 pt-1">
                  <div className="px-3 py-2 rounded-md bg-muted/40 border mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium truncate">
                      {profile.full_name || profile.email}
                    </span>
                    <Badge variant="outline" className="capitalize text-[10px]">
                      {profile.role}
                    </Badge>
                  </div>
                  <MobileLink
                    href="/profile"
                    onOpenChange={setOpen}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      pathname === "/profile"
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    )}
                  >
                    <User className="h-4 w-4" />
                    Profile Settings
                  </MobileLink>
                  {canEdit && (
                    <MobileLink
                      href="/editor"
                      onOpenChange={setOpen}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        pathname.startsWith("/editor")
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-accent"
                      )}
                    >
                      <PenSquare className="h-4 w-4" />
                      Post Editor
                    </MobileLink>
                  )}
                  {isAdmin && (
                    <MobileLink
                      href="/admin"
                      onOpenChange={setOpen}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        pathname.startsWith("/admin")
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-accent"
                      )}
                    >
                      <Shield className="h-4 w-4" />
                      Admin Dashboard
                    </MobileLink>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="pt-1">
                  <MobileLink
                    href="/auth"
                    onOpenChange={setOpen}
                    className="flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign In / Register
                  </MobileLink>
                </div>
              )}
            </div>

            {/* Info Pages */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Information
              </h3>
              <Separator />
              <div className="flex flex-col space-y-1 pt-1 text-sm text-muted-foreground">
                <MobileLink
                  href="/pages"
                  onOpenChange={setOpen}
                  className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors"
                >
                  All Info Pages
                </MobileLink>
                <MobileLink
                  href="/pages/privacy-policy"
                  onOpenChange={setOpen}
                  className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors"
                >
                  Privacy Policy
                </MobileLink>
                <MobileLink
                  href="/pages/terms"
                  onOpenChange={setOpen}
                  className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors"
                >
                  Terms &amp; Conditions
                </MobileLink>
              </div>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

interface MobileLinkProps extends LinkProps {
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

function MobileLink({
  href,
  onOpenChange,
  className,
  children,
  ...props
}: MobileLinkProps) {
  return (
    <Link
      href={href}
      onClick={() => onOpenChange?.(false)}
      className={cn("text-base", className)}
      {...props}
    >
      {children}
    </Link>
  );
}
