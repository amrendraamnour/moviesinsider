import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/supabase/server";
import { getPostById } from "@/lib/supabase/posts";
import { PostEditor } from "@/components/editor/post-editor";
import { Container, Section } from "@/components/craft";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentUserProfile();

  if (!profile || (profile.role !== "editor" && profile.role !== "admin")) {
    return (
      <Section>
        <Container className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <ShieldAlert className="h-12 w-12 text-amber-500" />
          <h1 className="text-3xl font-bold">Editor Access Required</h1>
          <p className="text-muted-foreground max-w-md">
            You must be signed in as an Editor or Admin to edit posts.
          </p>
          <Button asChild>
            <Link href="/auth">Sign In / Register</Link>
          </Button>
        </Container>
      </Section>
    );
  }

  const post = await getPostById(id);
  if (!post) {
    notFound();
  }

  return <PostEditor initialPost={post} />;
}
