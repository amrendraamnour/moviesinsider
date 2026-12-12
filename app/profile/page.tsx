import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Profile",
  robots: { index: false, follow: false },
};
import { getCurrentUserProfile } from "@/lib/supabase/server";
import { Container, Section } from "@/components/craft";
import { ProfileForm } from "@/components/profile/profile-form";
import { Button } from "@/components/ui/button";
import { LogIn, UserCog } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await getCurrentUserProfile();

  if (!profile) {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <LogIn className="h-12 w-12 text-primary" />
          <h1 className="text-3xl font-bold">Sign In Required</h1>
          <p className="text-muted-foreground max-w-md">
            Sign in or register an account to customize your profile details.
          </p>
          <Button asChild>
            <Link href="/auth">Sign In / Register</Link>
          </Button>
        </Container>
      </Section>
    );
  }

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="max-w-4xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <UserCog className="h-7 w-7 text-primary" />
              Your Profile
            </h1>
            <p className="text-muted-foreground">
              Update your author bio, avatar, location, and social links.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/">Back to Blog</Link>
          </Button>
        </div>

        <ProfileForm profile={profile} />
      </Container>
    </Section>
  );
}
