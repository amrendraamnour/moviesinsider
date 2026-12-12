import { Section, Container } from "@/components/craft";
import { Button } from "@/components/ui/button";
import { Film } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <Section>
      <Container>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-18rem)] text-center space-y-5">
          <div className="h-14 w-14 rounded-2xl border bg-muted/40 flex items-center justify-center text-muted-foreground">
            <Film className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">
              404 - Page Not Found
            </h1>
            <p className="text-muted-foreground max-w-md">
              Sorry, the page or article you are looking for does not exist or
              may have been moved.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 not-prose">
            <Button asChild>
              <Link href="/">Return Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/posts">Browse All Posts</Link>
            </Button>
          </div>
        </div>
      </Container>
    </Section>
  );
}
