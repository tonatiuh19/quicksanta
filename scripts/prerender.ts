/**
 * Build step (after `vite build` + the SSR build of client/entry-server.tsx):
 *  - dist/<public page>/index.html  real HTML + per-page <head> (title, description, canonical, OG/Twitter, JSON-LD)
 *  - dist/app.html                  the SPA shell for /app, /admin, /login, /start, /join, /j (noindex)
 *  - dist/404.html                  a real "not found" page (served with HTTP 404 by vercel.json)
 *  - dist/sitemap.xml, dist/robots.txt
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DIST = path.resolve("dist");
const SSR = path.resolve("dist-ssr/entry-server.js");

const mod = (await import(pathToFileURL(SSR).href)) as typeof import("../client/entry-server");
const template = readFileSync(path.join(DIST, "index.html"), "utf8");
if (!template.includes("<!--seo:start-->") || !template.includes("<!--app-html-->")) throw new Error("index.html is missing the SEO/app markers");

const fill = (head: string, html: string) =>
  template.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, head).replace("<!--app-html-->", html);

const write = (rel: string, content: string) => {
  const file = path.join(DIST, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
};

// 1) App shell first (from the untouched template): private routes, never indexed.
write("app.html", fill(mod.headTags(null), ""));

// 2) Public pages.
for (const page of mod.SEO_PAGES) {
  const html = mod.render(page.path);
  if (html.length < 200) throw new Error(`prerender produced almost nothing for ${page.path}`);
  write(page.path === "/" ? "index.html" : `${page.path.slice(1)}/index.html`, fill(mod.headTags(page), html));
}

// 3) Real 404.
write("404.html", fill(mod.headTags(null).replace("<title>QuickSanta</title>", "<title>Page not found · QuickSanta</title>"), mod.render("/__not-found__")));

// 4) Sitemap + robots.
const today = new Date().toISOString().slice(0, 10);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mod.SEO_PAGES.map(
    (p) => `  <url><loc>${mod.SITE_URL}${p.path === "/" ? "/" : p.path}</loc><lastmod>${today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`,
  ).join("\n")}\n</urlset>\n`,
);
write(
  "robots.txt",
  [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /app",
    "Disallow: /admin",
    // /login, /start, /join, /j stay crawlable on purpose: they answer `noindex`, which Google can only
    // honor if it may fetch them (a robots.txt block would leave bare URLs listed).
    "",
    `Sitemap: ${mod.SITE_URL}/sitemap.xml`,
    "",
  ].join("\n"),
);

rmSync(path.resolve("dist-ssr"), { recursive: true, force: true });
console.log(`✅ Prerendered ${mod.SEO_PAGES.length} public pages + app shell + 404, sitemap.xml, robots.txt`);
