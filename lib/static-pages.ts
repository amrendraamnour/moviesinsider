export interface StaticPageSection {
  heading: string;
  body: string[];
}

export interface StaticPageData {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  updatedAt: string;
  sections: StaticPageSection[];
}

export const STATIC_PAGES: Record<string, StaticPageData> = {
  about: {
    slug: "about",
    title: "About Movie Insider",
    subtitle:
      "Independent cinema journalism, in-depth film reviews, streaming guides, and box office analysis.",
    description:
      "Learn about Movie Insider, our editorial mission, review standards, and the team covering global cinema and streaming series.",
    updatedAt: "December 2026",
    sections: [
      {
        heading: "Our Mission",
        body: [
          "Movie Insider was founded with a straightforward goal: to deliver thoughtful, spoiler-conscious, and deeply researched coverage of theatrical films, web series, and the craft of filmmaking.",
          "Rather than chasing clickbait rumors, our editorial team focuses on verified production updates, director and cinematographer spotlights, sound design breakdowns, and honest critical reviews.",
        ],
      },
      {
        heading: "What We Cover",
        body: [
          "From tentpole IMAX releases like Avengers: Doomsday to independent festival standouts and prestige streaming dramas, we organize our reporting across News, Reviews, Features, Trailers, Analysis, Interviews, and Box Office.",
          "Every article is structured for readability—combining clear headlines, contextual photography with captions, and concise reading-time estimates.",
        ],
      },
      {
        heading: "Editorial Standards & Community",
        body: [
          "Registered community members can personalize their author profiles, while verified Editors and Administrators collaborate through our structured publishing workflow.",
          "Have a tip, press inquiry, or correction? Reach out to our editorial desk or connect with our writers directly through their author profiles.",
        ],
      },
    ],
  },
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    subtitle:
      "How Movie Insider collects, uses, and protects your account and browsing information.",
    description:
      "Read the Movie Insider Privacy Policy covering user accounts, Supabase authentication, cookies, analytics, and your data rights.",
    updatedAt: "December 2026",
    sections: [
      {
        heading: "1. Information We Collect",
        body: [
          "When you browse Movie Insider as a reader, we do not require personal registration. Basic, privacy-respecting analytics (such as page views and performance metrics) may be collected to improve site speed and content relevance.",
          "If you register an account on Movie Insider, we collect the email address, password (securely hashed by Supabase Auth), full name, and any optional profile details you choose to provide such as a bio, avatar image, location, website URL, or social handle.",
        ],
      },
      {
        heading: "2. How We Use Your Information",
        body: [
          "Account information is used solely to authenticate your session, display your author attribution on published articles (if you hold an Editor or Admin role), and manage role-based permissions.",
          "We never sell, rent, or trade your personal email address or profile details to third-party data brokers.",
        ],
      },
      {
        heading: "3. Cookies & Authentication Storage",
        body: [
          "We use essential HTTP cookies managed by Supabase SSR to keep you signed in across page loads and protect administrative routes.",
          "Theme preferences (light or dark mode) are stored locally in your browser.",
        ],
      },
      {
        heading: "4. Sponsored Content & External Links",
        body: [
          "When sponsored banners are active in our ad rotator, they are clearly labeled as 'Sponsored'. Clicking an external link or sponsored banner takes you to a third-party website governed by that site's own privacy policy.",
        ],
      },
      {
        heading: "5. Your Rights & Data Updates",
        body: [
          "You can update your profile details at any time from your Profile page (/profile). To request deletion of your account or exported data, contact our site administrator.",
        ],
      },
    ],
  },
  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    subtitle:
      "Rules, intellectual property guidelines, and terms of use for Movie Insider.",
    description:
      "Review the Terms & Conditions governing access to Movie Insider, user accounts, editorial content, and acceptable use.",
    updatedAt: "December 2026",
    sections: [
      {
        heading: "1. Acceptance of Terms",
        body: [
          "By accessing or using Movie Insider, you agree to be bound by these Terms & Conditions and all applicable laws. If you do not agree with any part of these terms, please discontinue using the website.",
        ],
      },
      {
        heading: "2. Editorial Content & Fair Use",
        body: [
          "All original articles, reviews, and analysis published on Movie Insider remain the intellectual property of Movie Insider and its respective authors. You may share links and brief excerpts with proper attribution.",
          "Film stills, promotional posters, and trailer references are used for journalistic commentary, news reporting, and critical review.",
        ],
      },
      {
        heading: "3. User Accounts & Roles",
        body: [
          "You are responsible for maintaining the confidentiality of your login credentials. New accounts are registered with standard user permissions; Editor and Admin roles are granted at the discretion of site administrators.",
          "We reserve the right to suspend or terminate accounts that engage in spam, unauthorized scraping, automated abuse, or attempts to bypass access controls.",
        ],
      },
      {
        heading: "4. Disclaimer of Warranties",
        body: [
          "Movie release dates, box office projections, and casting reports are subject to change by studios and distributors. While we strive for accuracy, Movie Insider provides content on an 'as-is' basis without warranties of any kind.",
        ],
      },
      {
        heading: "5. Changes to These Terms",
        body: [
          "We may update these Terms & Conditions periodically to reflect new features or legal requirements. Continued use of the platform after updates constitutes acceptance of the revised terms.",
        ],
      },
    ],
  },
};
