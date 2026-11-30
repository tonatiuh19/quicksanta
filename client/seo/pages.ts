/**
 * SEO source of truth for every PUBLIC page: title, description, structured data, sitemap entry.
 * Used at build time (scripts/prerender.ts writes real HTML per page) and at runtime (SeoHead keeps <head> in sync
 * on client-side navigation). English is the indexed language (one URL per page; the ES toggle is client-side).
 * Private routes (/app, /admin, /login, /start, /join, /j) are never listed here: they get `noindex`.
 */
import en from "@/locales/en/translation.json";

export const SITE_URL = "https://www.quicksanta.com";
export const SITE_NAME = "QuickSanta";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export const GUIDES = ["secret-santa-rules", "white-elephant-rules", "office-gift-exchange", "gift-ideas-by-budget"] as const;
export type GuideSlug = (typeof GUIDES)[number];

export interface SeoPage {
  path: string;
  title: string;
  description: string;
  /** Sitemap hints. */
  priority: number;
  changefreq: "weekly" | "monthly" | "yearly";
  ogType?: "website" | "article";
  jsonLd?: Record<string, unknown>[];
}

const ORG = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#org`,
  name: "Disrupting Labs",
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: "alex@disruptinglabs.com",
  address: { "@type": "PostalAddress", addressCountry: "MX" },
};

const faq = (en.landing as any).faq as Record<string, string>;
const FAQ_LD = {
  "@type": "FAQPage",
  mainEntity: Object.keys(faq)
    .filter((k) => /^q\d+$/.test(k))
    .map((k) => ({ "@type": "Question", name: faq[k], acceptedAnswer: { "@type": "Answer", text: faq[`a${k.slice(1)}`] } })),
};

const GUIDE_META: Record<GuideSlug, { title: string; description: string }> = {
  "secret-santa-rules": {
    title: "Secret Santa Rules: How to Run a Fair, Fun Gift Exchange",
    description: "The basic and optional Secret Santa rules, how to set a budget and exclusions, and how to organize the draw online in one minute, free.",
  },
  "white-elephant-rules": {
    title: "White Elephant Gift Exchange Rules (with Stealing)",
    description: "How a white elephant exchange works, popular stealing rules like the three-steal limit, and tips to run a great one for your office or family.",
  },
  "office-gift-exchange": {
    title: "How to Organize an Office Gift Exchange (Without the Awkwardness)",
    description: "A simple plan for office Secret Santa or white elephant: pick a format, keep it inclusive, invite with one link, run a fair draw and send reminders.",
  },
  "gift-ideas-by-budget": {
    title: "Gift Exchange Ideas by Budget: Under $10, $25 and $50",
    description: "Secret Santa and gift exchange ideas that work for coworkers, friends and family, organized by the most common budgets.",
  },
};

const breadcrumb = (items: Array<[string, string]>) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
});

export const SEO_PAGES: SeoPage[] = [
  {
    path: "/",
    title: "QuickSanta: Free Secret Santa Generator & Gift Exchange Organizer",
    description:
      "Run Secret Santa, white elephant and creative gift exchanges online in a minute. Invite with one link or QR, keep couples apart, private fair draws. Free up to 20 people.",
    priority: 1,
    changefreq: "weekly",
    ogType: "website",
    jsonLd: [
      ORG,
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, inLanguage: ["en", "es"], publisher: { "@id": `${SITE_URL}/#org` } },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        description: "Online Secret Santa generator and gift exchange organizer with private draws, exclusions, wishlists and invite links.",
        offers: [
          { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD", description: "Up to 20 people per exchange" },
          {
            "@type": "Offer",
            name: "Pro",
            price: "8.90",
            priceCurrency: "USD",
            description: "Up to 100 people per exchange and every service, per workspace",
            priceSpecification: { "@type": "UnitPriceSpecification", price: "8.90", priceCurrency: "USD", unitCode: "MON", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "MON" } },
          },
        ],
        publisher: { "@id": `${SITE_URL}/#org` },
      },
      FAQ_LD,
    ],
  },
  {
    path: "/guides",
    title: "Gift Exchange Guides: Secret Santa, White Elephant & Office Ideas",
    description: "Free guides to run Secret Santa and white elephant exchanges: rules, office tips and gift ideas by budget.",
    priority: 0.8,
    changefreq: "monthly",
    ogType: "website",
    jsonLd: [breadcrumb([["Home", "/"], ["Guides", "/guides"]])],
  },
  ...GUIDES.map(
    (slug): SeoPage => ({
      path: `/guides/${slug}`,
      ...GUIDE_META[slug],
      priority: 0.7,
      changefreq: "monthly",
      ogType: "article",
      jsonLd: [
        {
          "@type": "Article",
          headline: GUIDE_META[slug].title,
          description: GUIDE_META[slug].description,
          url: `${SITE_URL}/guides/${slug}`,
          image: OG_IMAGE,
          inLanguage: "en",
          author: { "@id": `${SITE_URL}/#org` },
          publisher: { "@id": `${SITE_URL}/#org` },
        },
        breadcrumb([["Home", "/"], ["Guides", "/guides"], [GUIDE_META[slug].title, `/guides/${slug}`]]),
      ],
    }),
  ),
  { path: "/privacy", title: "Privacy Policy · QuickSanta", description: "How QuickSanta (Disrupting Labs) collects, uses and protects personal data under Mexico's LFPDPPP.", priority: 0.3, changefreq: "yearly" },
  { path: "/terms", title: "Terms of Service · QuickSanta", description: "The terms for using QuickSanta: accounts, plans, Pro billing, cancellation and acceptable use.", priority: 0.3, changefreq: "yearly" },
];

export const seoFor = (path: string): SeoPage | undefined => SEO_PAGES.find((p) => p.path === path.replace(/\/+$/, "") || (path === "/" && p.path === "/"));

export const GUIDE_TITLES = GUIDE_META;

/** Every <head> tag for a page (static HTML at build; same values applied at runtime). */
export function headTags(page: SeoPage | null): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  if (!page) {
    return [`<title>${SITE_NAME}</title>`, `<meta name="robots" content="noindex, nofollow" />`].join("\n    ");
  }
  const url = `${SITE_URL}${page.path === "/" ? "/" : page.path}`;
  const graph = page.jsonLd?.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": page.jsonLd }).replace(/</g, "\\u003c")}</script>` : "";
  return [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${page.ogType ?? "website"}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="QuickSanta: gift exchanges, made magical" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:locale:alternate" content="es_MX" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    graph,
  ]
    .filter(Boolean)
    .join("\n    ");
}
