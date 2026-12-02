import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { EMAIL_PREVIEWS } from "./index";

// Everything users or crawlers can see: client source + content + locales, API (emails), public assets text.
const ROOTS = ["client", "api/index.ts", "index.html", "public/site.webmanifest"];
const files = (p: string): string[] => (statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => files(path.join(p, f))) : [p]);

describe("brand: Gomez Framework (legal entity) + hello@quicksanta.com", () => {
  it("no user-facing file mentions the old company or its email", () => {
    const hits = ROOTS.flatMap(files)
      .filter((f) => /\.(tsx?|md|json|html|webmanifest|css)$/.test(f) && !/\.(spec|test)\.tsx?$/.test(f))
      .filter((f) => /disrupting\s*labs|disruptinglabs/i.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("legal pages name Gomez Framework as controller/operator with the new contact, EN and ES", () => {
    for (const f of ["privacy.en", "privacy.es", "terms.en", "terms.es"]) {
      const md = readFileSync(`client/content/legal/${f}.md`, "utf8");
      expect(md, f).toContain("Gomez Framework");
      expect(md, f).toContain("hello@quicksanta.com");
    }
    expect(readFileSync("client/content/legal/privacy.en.md", "utf8")).toMatch(/\*\*Data controller:\*\* Gomez Framework/);
    expect(readFileSync("client/content/legal/privacy.es.md", "utf8")).toMatch(/\*\*Responsable:\*\* Gomez Framework/);
  });

  it("every email footer carries the new brand and help address", () => {
    for (const k of Object.keys(EMAIL_PREVIEWS)) {
      const m = EMAIL_PREVIEWS[k]("en");
      expect(m.html, k).toContain("Gomez Framework");
      expect(m.text, k).toContain("hello@quicksanta.com");
    }
  });

  it("login video is self-hosted and served by Vercel (not the 404 route)", () => {
    expect(statSync("public/videos/login.mp4").size).toBeGreaterThan(500_000);
    expect(readFileSync("client/components/auth/AuthBrandPanel.tsx", "utf8")).toContain('"/videos/login.mp4"');
    const routes = JSON.parse(readFileSync("vercel.json", "utf8")).routes as Array<{ src: string; dest?: string; status?: number }>;
    const r = routes.find((x) => x.dest && new RegExp(`^${x.src}$`).test("/videos/login.mp4"))!;
    expect(r.dest).toBe("/$1");
    expect(r.status).toBeUndefined();
  });
});
