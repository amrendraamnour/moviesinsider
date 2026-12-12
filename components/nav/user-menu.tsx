"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown,
  LogIn,
  LogOut,
  PenSquare,
  PlusCircle,
  Shield,
  User,
} from "lucide-react";

export function UserMenu({ profile }: { profile: Profile | null }) {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/");
    router.refresh();
  };

  if (!profile) {
    return (
      <Button asChild variant="outline" size="sm" className="h-9">
        <Link href="/auth">
          <LogIn className="h-4 w-4 sm:mr-1.5" />
          <span className="hidden sm:inline">Sign In</span>
        </Link>
      </Button>
    );
  }

  const canEdit = profile.role === "editor" || profile.role === "admin";
  const isAdmin = profile.role === "admin";
  const displayName = profile.full_name || profile.email.split("@")[0];

  return (
    <div className="flex items-center gap-2">
      {canEdit && (
        <Button
          asChild
          variant="secondary"
          size="sm"
          className="hidden xl:inline-flex h-9"
        >
          <Link href="/editor">
            <PenSquare className="h-4 w-4 mr-1.5" />
            Editor
          </Link>
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 px-2.5 bg-muted/40 hover:bg-muted"
            aria-label="Account menu"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary text-[11px] font-bold uppercase shrink-0">
              {displayName.charAt(0)}
            </span>
            <span className="hidden md:inline font-medium truncate max-w-[120px] text-xs">
              {displayName}
            </span>
            <Badge
              variant={
                profile.role === "admin"
                  ? "default"
                  : profile.role === "editor"
                    ? "secondary"
                    : "outline"
              }
              className="hidden sm:inline-flex capitalize text-[10px] px-1.5 py-0"
            >
              {profile.role}
            </Badge>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium leading-none truncate">
                  {displayName}
                </p>
                <Badge
                  variant={
                    profile.role === "admin"
                      ? "default"
                      : profile.role === "editor"
                        ? "secondary"
                        : "outline"
                  }
                  className="capitalize text-[10px] px-1.5 py-0 shrink-0"
                >
                  {profile.role}
                </Badge>
              </div>
              <p className="text-xs leading-none text-muted-foreground truncate">
                {profile.email}
              </p>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link href="/profile" className="cursor-pointer">
              <User className="mr-2 h-4 w-4" />
              Profile Settings
            </Link>
          </DropdownMenuItem>

          {canEdit && (
            <>
              <DropdownMenuItem asChild>
                <Link href="/editor" className="cursor-pointer">
                  <PenSquare className="mr-2 h-4 w-4" />
                  Post Editor
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/editor/new" className="cursor-pointer">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Story
                </Link>
              </DropdownMenuItem>
            </>
          )}

          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link href="/admin" className="cursor-pointer">
                <Shield className="mr-2 h-4 w-4" />
                Admin Dashboard
              </Link>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleSignOut}
            className="cursor-pointer text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
