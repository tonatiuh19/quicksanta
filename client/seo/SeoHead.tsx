/**
 * Keeps <head> in sync on client-side navigation with the same values the prerendered HTML ships:
 * public pages → their title/description/canonical/OG; everything else (app, admin, login…) → noindex.
 */
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { OG_IMAGE, SITE_NAME, SITE_URL, seoFor } from "./pages";

function setMeta(attr: "name" | "property", key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (content == null) return void el?.remove();
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

export function applySeo(pathname: string) {
  const page = seoFor(pathname);
  document.title = page?.title ?? SITE_NAME;
  setMeta("name", "robots", page ? "index, follow, max-image-preview:large" : "noindex, nofollow");
  setMeta("name", "description", page?.description ?? null);
  const url = page ? `${SITE_URL}${page.path === "/" ? "/" : page.path}` : null;
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (url) {
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  } else canonical?.remove();
  for (const [k, v] of [
    ["og:title", page?.title],
    ["og:description", page?.description],
    ["og:url", url],
    ["og:image", page ? OG_IMAGE : null],
  ] as const)
    setMeta("property", k, v ?? null);
}

export default function SeoHead() {
  const { pathname } = useLocation();
  useEffect(() => applySeo(pathname), [pathname]);
  return null;
}
