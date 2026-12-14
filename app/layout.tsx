import "./globals.css";

import { Suspense } from "react";
import { Section, Container } from "@/components/craft";
import { Inter as FontSans } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { SiteHeader } from "@/components/nav/site-header";
import { Analytics } from "@vercel/analytics/react";

import { mainMenu, contentMenu, defaultCategories } from "@/menu.config";
import { siteConfig } from "@/site.config";
import { cn } from "@/lib/utils";
import { getCurrentUserProfile } from "@/lib/supabase/server";
import { getPostFacets } from "@/lib/supabase/posts";
import { getActiveAds, getAdSettings } from "@/lib/supabase/ads";
import { AdRotator } from "@/components/ads/ad-rotator";

import Logo from "@/public/logo.png";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";

import type { Metadata } from "next";
import ShareButtons from "@/components/share";

const font = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Movie Insider - Movie News, Reviews, Trailers & Analysis",
    template: "%s | Movie Insider",
  },
  description:
    "Stay updated with the latest movie news, in-depth film reviews, streaming series previews, trailers, and box office analysis on Movie Insider.",
  keywords: [
    "movie news",
    "film reviews",
    "movie trailers",
    "box office",
    "streaming series",
    "cinema analysis",
  ],
  metadataBase: new URL(siteConfig.site_domain),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.site_name,
    title: "Movie Insider - Movie News, Reviews, Trailers & Analysis",
    description:
      "Stay updated with the latest movie news, in-depth film reviews, streaming series previews, and box office analysis.",
    url: siteConfig.site_domain,
  },
  twitter: {
    card: "summary_large_image",
    title: "Movie Insider - Movie News, Reviews, Trailers & Analysis",
    description:
      "Stay updated with the latest movie news, in-depth film reviews, and box office analysis.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [
    profile,
    { categories: liveCategories },
    headerAds,
    footerAds,
    adSettings,
  ] = await Promise.all([
    getCurrentUserProfile(),
    getPostFacets(),
    getActiveAds("header"),
    getActiveAds("footer"),
    getAdSettings(),
  ]);

  const categories = Array.from(
    new Set([...defaultCategories, ...liveCategories])
  );

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.site_name,
    description: siteConfig.site_description,
    url: siteConfig.site_domain,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteConfig.site_domain.replace(/\/$/, "")}/posts?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body
        className={cn(
          "min-h-screen flex flex-col font-sans antialiased bg-background text-foreground",
          font.variable
        )}
      >
        <Script
          id="google-analytics-script"
          async
          src="https://www.googletagmanager.com/gtm.js?id=G-MRP3VSQ7RT"
          strategy="afterInteractive"
        />
        <Script
          id="google-tag-manager-script"
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-WCKM5TNR"
          strategy="afterInteractive"
        />
        <Script id="google-analytics-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        {adSettings.adsense_client_id && (
          <Script
            id="google-adsense-script"
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adSettings.adsense_client_id)}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Suspense fallback={<div className="h-[101px] border-b bg-background" />}>
            <SiteHeader profile={profile} categories={categories} />
          </Suspense>
          {headerAds.length > 0 && (
            <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-4">
              <AdRotator
                ads={headerAds}
                adsenseClientId={adSettings.adsense_client_id}
              />
            </div>
          )}
          <div className="flex-1 w-full">{children}</div>
          {footerAds.length > 0 && (
            <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pb-6">
              <AdRotator
                ads={footerAds}
                adsenseClientId={adSettings.adsense_client_id}
              />
            </div>
          )}
          <Footer />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}

const Footer = () => {
  return (
    <footer className="border-t bg-muted/20 w-full">
      <Section className="py-8">
        <Container className="grid md:grid-cols-[1.5fr_0.5fr_0.5fr_0.5fr] gap-10">
          <div className="flex flex-col gap-4 not-prose">
            <Link href="/" className="flex items-center gap-3">
              <Image
                src={Logo}
                alt="Logo"
                className="dark:invert"
                width={42}
                height={26.44}
              />
              <span className="font-bold tracking-wider">
                {siteConfig.site_name}
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-md">
              {siteConfig.site_description} — Editorial blog &amp; movie
              reviews powered by Next.js and Supabase.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <h5 className="font-medium text-base">Blog Navigation</h5>
            {Object.entries(mainMenu).map(([key, href]) => (
              <Link
                className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
                key={href}
                href={href}
              >
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </Link>
            ))}
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <h5 className="font-medium text-base">Explore</h5>
            {Object.entries(contentMenu).map(([key, href]) => (
              <Link
                className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
                key={href}
                href={href}
              >
                {key
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              </Link>
            ))}
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/pages/privacy-policy"
            >
              Privacy Policy
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/pages/terms"
            >
              Terms &amp; Conditions
            </Link>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <h5 className="font-medium text-base">Sitemaps</h5>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/sitemap.xml"
            >
              Sitemap Index
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/sitemaps/posts.xml"
            >
              Posts Sitemap
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/sitemaps/categories.xml"
            >
              Categories Sitemap
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/sitemaps/tags.xml"
            >
              Tags Sitemap
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground hover:underline underline-offset-4"
              href="/sitemaps/pages.xml"
            >
              Pages Sitemap
            </Link>
          </div>
        </Container>
        <Container className="border-t pt-6 not-prose flex flex-col md:flex-row md:gap-2 gap-4 justify-between md:items-center text-sm">
          <ShareButtons customMessage="Check out Movie Insider!" />
          <p className="text-muted-foreground">
            &copy; <a href="https://movieinsider.vercel.app/">MOVIE INSIDER</a>.
            All rights reserved. 2025-present.
          </p>
        </Container>
      </Section>
    </footer>
  );
};
