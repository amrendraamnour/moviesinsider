import Link from "next/link";
import type { Metadata } from "next";
import { STATIC_PAGES } from "@/lib/static-pages";
import { Section, Container } from "@/components/craft";
import BackButton from "@/components/back";
import { FileText } from "lucide-react";

import { siteConfig } from "@/site.config";

export const metadata: Metadata = {
  title: "Information Pages",
  description: "About Movie Insider, Privacy Policy, and Terms & Conditions.",
  alternates: {
    canonical: `${siteConfig.site_domain.replace(/\/$/, "")}/pages`,
  },
  openGraph: {
    title: `Information Pages | ${siteConfig.site_name}`,
    description: "About Movie Insider, Privacy Policy, and Terms & Conditions.",
    url: `${siteConfig.site_domain.replace(/\/$/, "")}/pages`,
    type: "website",
  },
};

export default function PagesIndexPage() {
  const pages = Object.values(STATIC_PAGES);

  return (
    <Section className="min-h-[calc(100vh-4rem)]">
      <Container className="space-y-8">
        <div className="flex items-center justify-between border-b pb-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <FileText className="h-7 w-7 text-primary" />
              Information Pages
            </h1>
            <p className="text-muted-foreground">
              Editorial overview, privacy commitments, and terms of service.
            </p>
          </div>
          <BackButton />
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {pages.map((page) => (
            <Link
              key={page.slug}
              href={`/pages/${page.slug}`}
              className="p-6 rounded-xl border bg-card hover:border-primary/50 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <h2 className="text-xl font-bold">{page.title}</h2>
                <p className="text-sm text-muted-foreground">{page.subtitle}</p>
              </div>
              <span className="text-xs font-medium text-primary">
                Read page &rarr;
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </Section>
  );
}
