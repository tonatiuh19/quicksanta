import { describe, expect, it } from "vitest";
import { render as rtlRender } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import vercel from "../../vercel.json";
import { GUIDES, OG_IMAGE, SEO_PAGES, SITE_URL, headTags, seoFor } from "./pages";
import SeoHead from "./SeoHead";
import { render as ssr } from "@/entry-server";

describe("SEO pages (source of truth)", () => {
  it("every public page has a unique, well-sized title and description", () => {
    const titles = new Set(SEO_PAGES.map((p) => p.title));
    const descs = new Set(SEO_PAGES.map((p) => p.description));
    expect(titles.size).toBe(SEO_PAGES.length);
    expect(descs.size).toBe(SEO_PAGES.length);
    for (const p of SEO_PAGES) {
      expect(p.title.length, p.path).toBeGreaterThanOrEqual(25);
      expect(p.title.length, p.path).toBeLessThanOrEqual(70);
      expect(p.description.length, p.path).toBeGreaterThanOrEqual(70);
      expect(p.description.length, p.path).toBeLessThanOrEqual(170);
    }
  });

  it("head tags: canonical on www, OG/Twitter with the share image, index,follow", () => {
    const h = headTags(seoFor("/guides/secret-santa-rules")!);
    expect(h).toContain(`<link rel="canonical" href="${SITE_URL}/guides/secret-santa-rules" />`);
    expect(h).toContain(`<meta property="og:image" content="${OG_IMAGE}" />`);
    expect(h).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(h).toContain('content="index, follow, max-image-preview:large"');
    expect(h).toContain('<meta property="og:type" content="article" />');
    expect(headTags(null)).toContain('content="noindex, nofollow"');
  });

  it("JSON-LD is valid and describes the product, price and FAQ", () => {
    const h = headTags(seoFor("/")!);
    const json = JSON.parse(h.match(/<script type="application\/ld\+json">(.*)<\/script>/)![1]);
    const types = json["@graph"].map((n: any) => n["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite", "SoftwareApplication", "FAQPage"]));
    const app = json["@graph"].find((n: any) => n["@type"] === "SoftwareApplication");
    expect(app.offers.map((o: any) => [o.name, o.price, o.priceCurrency])).toEqual([["Free", "0", "USD"], ["Pro", "8.90", "USD"]]);
    const faq = json["@graph"].find((n: any) => n["@type"] === "FAQPage");
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(7);
    expect(h).not.toMatch(/<\/script>.*<\/script>/s); // no breaking out of the JSON-LD block
  });

  it("titles escape quotes/ampersands in attributes", () => {
    expect(headTags({ ...SEO_PAGES[0], title: 'A "b" & <c>' })).toContain('content="A &quot;b&quot; &amp; &lt;c>"');
  });
});

describe("prerendered HTML (what crawlers and link previews read)", () => {
  it.each(SEO_PAGES.map((p) => [p.path]))("%s renders real content", (path) => {
    const html = ssr(path);
    expect(html.length).toBeGreaterThan(1500);
    expect(html).toMatch(/<h1|<h2/);
    expect(html).toContain('href="/privacy"'); // internal links crawlers can follow
  });
  it("home HTML has the headline, FAQ and guides link; a guide has its article text", () => {
    expect(ssr("/")).toContain("Gift exchanges,");
    expect(ssr("/")).toContain('href="/guides"');
    expect(ssr("/guides/secret-santa-rules")).toContain("Everyone gives one gift and gets one gift");
  });
  it("unknown URL renders the Not Found page", () => {
    expect(ssr("/nope")).toContain("We couldn&#x27;t find that page");
  });
});

describe("vercel.json routing stays in sync", () => {
  const routes = (vercel as any).routes as Array<{ src: string; dest?: string; status?: number; headers?: Record<string, string> }>;
  const match = (url: string) => routes.find((r) => r.dest && new RegExp(`^${r.src}$`).test(url));
  it("public pages → their prerendered HTML", () => {
    expect(match("/")!.dest).toBe("/index.html");
    expect(match("/privacy")!.dest).toBe("/$1/index.html");
    for (const g of GUIDES) expect(match(`/guides/${g}`)!.dest, g).toBe("/guides/$1/index.html");
  });
  it("app routes → noindex shell; everything else → real 404", () => {
    for (const u of ["/app", "/app/events/5", "/admin/leads", "/login", "/start", "/join/abc", "/j/7K4P-QX9M"]) {
      const r = match(u)!;
      expect(r.dest, u).toBe("/app.html");
      expect(r.headers?.["X-Robots-Tag"], u).toContain("noindex");
    }
    const nf = match("/some-old-page")!;
    expect([nf.dest, nf.status]).toEqual(["/404.html", 404]);
    expect(match("/guides/not-a-guide")!.status).toBe(404);
  });
});

describe("SeoHead (client-side navigation)", () => {
  it("updates title/description/canonical per page and marks private routes noindex", async () => {
    let go: (to: string) => void = () => undefined;
    const Nav = () => {
      const n = useNavigate();
      useEffect(() => void (go = n), [n]);
      return null;
    };
    rtlRender(
      <MemoryRouter initialEntries={["/guides"]}>
        <SeoHead />
        <Nav />
        <Routes>
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>,
    );
    expect(document.title).toBe(seoFor("/guides")!.title);
    expect(document.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(`${SITE_URL}/guides`);
    const { act } = await import("@testing-library/react");
    act(() => go("/app/events/5"));
    expect(document.querySelector('meta[name="robots"]')!.getAttribute("content")).toBe("noindex, nofollow");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
