import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { STATIC_PAGES } from "@/lib/static-pages";
import { siteConfig } from "@/site.config";
import { Section, Container } from "@/components/craft";
import BackButton from "@/components/back";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export async function generateStaticParams() {
  return Object.keys(STATIC_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = STATIC_PAGES[slug];
  if (!page) return { title: "Page Not Found" };

  const baseUrl = siteConfig.site_domain.replace(/\/$/, "");
  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: `${baseUrl}/pages/${page.slug}`,
    },
    openGraph: {
      title: `${page.title} | ${siteConfig.site_name}`,
      description: page.description,
      url: `${baseUrl}/pages/${page.slug}`,
      type: "website",
    },
  };
}

export default async function StaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = STATIC_PAGES[slug];

  if (!page) {
    notFound();
  }

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="max-w-4xl space-y-8">
        <div className="space-y-4 border-b pb-6">
          <div className="flex items-center justify-between gap-4">
            <BackButton />
            <Badge variant="outline">Last Updated: {page.updatedAt}</Badge>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            {page.title}
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            {page.subtitle}
          </p>
        </div>

        <div className="space-y-8">
          {page.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-2xl font-bold tracking-tight">
                {section.heading}
              </h2>
              <div className="space-y-3 text-base leading-7 text-foreground/90">
                {section.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="pt-8 border-t flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex flex-wrap gap-4">
            <Link href="/pages/about" className="hover:text-foreground underline underline-offset-4">
              About
            </Link>
            <Link href="/pages/privacy-policy" className="hover:text-foreground underline underline-offset-4">
              Privacy Policy
            </Link>
            <Link href="/pages/terms" className="hover:text-foreground underline underline-offset-4">
              Terms &amp; Conditions
            </Link>
          </div>
          <Link href="/posts" className="text-primary font-medium hover:underline">
            Browse All Posts &rarr;
          </Link>
        </div>
      </Container>
    </Section>
  );
}
