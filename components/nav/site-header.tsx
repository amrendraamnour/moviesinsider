"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/site.config";
import type { Profile } from "@/lib/supabase/types";
import { UserMenu } from "@/components/nav/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MobileNav } from "@/components/nav/mobile-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Logo from "@/public/logo.png";

const PRIMARY_NAV = [
  { label: "Home", href: "/" },
  { label: "Posts", href: "/posts" },
  { label: "Categories", href: "/posts/categories" },
  { label: "Tags", href: "/posts/tags" },
  { label: "About", href: "/pages/about" },
];

export function SiteHeader({
  profile,
  categories,
}: {
  profile: Profile | null;
  categories: string[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(
    () => searchParams.get("search") || ""
  );

  // Sync header search input when URL ?search= changes
  const currentUrlSearch = searchParams.get("search") || "";
  React.useEffect(() => {
    setSearchValue(currentUrlSearch);
  }, [currentUrlSearch]);

  const activeCategory =
    pathname === "/posts" ? searchParams.get("category") : null;
  const activeTag = pathname === "/posts" ? searchParams.get("tag") : null;
  const activeMonth = pathname === "/posts" ? searchParams.get("month") : null;

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/posts") {
      return (
        pathname === "/posts" ||
        (pathname.startsWith("/posts/") &&
          !pathname.startsWith("/posts/categories") &&
          !pathname.startsWith("/posts/tags"))
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isAllCategoryActive =
    pathname === "/posts" &&
    !activeCategory &&
    !activeTag &&
    !activeMonth &&
    !currentUrlSearch;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (trimmed) {
      router.push(`/posts?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/posts");
    }
  };

  return (
    <header className="sticky z-50 top-0 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75 border-b">
      {/* Row 1: Brand + Primary Navigation + Search + Account/Theme */}
      <div
        id="nav-container"
        className="w-full max-w-[1600px] mx-auto h-16 px-4 sm:px-6 lg:px-10 flex justify-between items-center gap-4"
      >
        <div className="flex items-center gap-6 min-w-0">
          <Link
            className="hover:opacity-85 transition-opacity flex gap-2.5 items-center shrink-0"
            href="/"
          >
            <Image
              src={Logo}
              alt={siteConfig.site_name}
              loading="eager"
              className="dark:invert"
              width={38}
              height={24}
            />
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-wider leading-tight">
                {siteConfig.site_name}
              </span>
              <span className="text-[10px] text-muted-foreground hidden xl:block leading-tight">
                {siteConfig.site_description}
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {PRIMARY_NAV.map(({ label, href }) => {
              const active = isNavActive(href);
              return (
                <Button
                  key={href}
                  asChild
                  variant={active ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "h-8 px-3 text-sm transition-colors",
                    active
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center relative w-48 lg:w-56 xl:w-64"
          >
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              placeholder="Search stories..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="h-9 pl-8 pr-3 text-xs bg-muted/40 focus:bg-background"
              aria-label="Search stories"
            />
          </form>

          <UserMenu profile={profile} />
          <ThemeToggle />
          <MobileNav categories={categories} profile={profile} />
        </div>
      </div>

      {/* Row 2: Category Quick-Filter Bar */}
      <div className="border-t bg-muted/30">
        <nav
          aria-label="Categories"
          className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1.5 shrink-0">
            Categories
          </span>
          <Link
            href="/posts"
            className={cn(
              "px-2.5 py-1 rounded-full text-xs font-medium transition-colors shrink-0",
              isAllCategoryActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            All
          </Link>
          {categories.map((cat) => {
            const isActive =
              activeCategory?.toLowerCase() === cat.toLowerCase();
            return (
              <Link
                key={cat}
                href={`/posts?category=${encodeURIComponent(cat)}`}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-medium transition-colors shrink-0",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {cat}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
