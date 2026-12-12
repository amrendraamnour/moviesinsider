"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Film,
  LogIn,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  PenTool,
} from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const { isConfigured } = getSupabaseConfig();

  const [mode, setMode] = useState<"login" | "register">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || email.split("@")[0],
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
        } else if (data.session) {
          setSuccess("Account created and signed in! Redirecting...");
          router.push("/");
          router.refresh();
        } else {
          setSuccess(
            "Registration successful! Please check your email to confirm your account, then sign in."
          );
          setMode("login");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError(signInError.message);
        } else {
          setSuccess("Signed in successfully! Redirecting...");
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full grid lg:grid-cols-2">
      {/* Left Full-Screen Editorial Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-muted/40 border-r">
        <div className="space-y-4">
          <Badge variant="outline" className="w-fit">
            Supabase Auth & Role-Based Access
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight">
            Join the Movie Insider Editorial Platform
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl">
            Register as a community member to read full-width movie features,
            or get promoted by an administrator to Editor to write and publish
            structured stories.
          </p>
        </div>

        <div className="grid gap-4 max-w-xl">
          <div className="p-4 rounded-xl border bg-background/80 flex items-start gap-3">
            <UserPlus className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Self-Service Registration</h3>
              <p className="text-xs text-muted-foreground mt-1">
                New accounts automatically register with the{" "}
                <code className="font-mono">user</code> role (the very first
                registered account is automatically promoted to{" "}
                <code className="font-mono">admin</code>).
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl border bg-background/80 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Admin Role Assignment</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Admins can assign <code className="font-mono">user</code>,{" "}
                <code className="font-mono">editor</code>, or{" "}
                <code className="font-mono">admin</code> roles from the{" "}
                <Link href="/admin" className="underline">
                  Admin Panel
                </Link>
                .
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl border bg-background/80 flex items-start gap-3">
            <PenTool className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Structured Post Editor</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Editors and admins can craft posts with titles, subtitles,
                paragraphs, and captioned images.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Film className="h-4 w-4" />
          <span>Movie Insider &bull; Powered by Next.js + Supabase</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">
              {mode === "register" ? "Create an account" : "Welcome back"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {mode === "register"
                ? "Register as a user. An admin can assign editor or admin roles later."
                : "Sign in with your Movie Insider credentials."}
            </p>
          </div>

          {!isConfigured && (
            <div className="p-4 rounded-lg border border-amber-500/40 bg-amber-500/10 text-sm flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">Supabase Not Configured</p>
                <p className="text-xs text-muted-foreground">
                  Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                  and{" "}
                  <code className="font-mono">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </code>{" "}
                  in <code className="font-mono">.env.local</code> and run{" "}
                  <code className="font-mono">supabase/schema.sql</code> in your
                  Supabase SQL Editor.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-muted">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
                setSuccess(null);
              }}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                mode === "register"
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setSuccess(null);
              }}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                mode === "login"
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Jane Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="p-3 rounded-md border border-destructive/40 bg-destructive/10 text-destructive text-sm flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "register"
                ? "Register Account"
                : "Sign In"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
