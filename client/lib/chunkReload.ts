/**
 * Deploy skew: a tab opened before a deploy still runs the old bundle, whose lazy chunks no longer exist
 * (Vercel serves only the new build's /assets). Loading one fails ("Failed to fetch dynamically imported module")
 * and React would render a blank page. Recovery: reload once to pick up the new index.html + chunks.
 * Guarded with sessionStorage so a genuinely broken chunk can never cause a reload loop.
 */
const KEY = "qs_chunk_reload_at";
const WINDOW_MS = 30_000;

export function isChunkLoadError(e: unknown): boolean {
  const msg = String((e as { message?: string })?.message ?? e ?? "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError|Loading chunk [\w-]+ failed/i.test(msg);
}

/** Reload the page unless we already did so in the last 30s. Returns whether a reload was started. */
export function reloadOnce(now = Date.now(), storage: Pick<Storage, "getItem" | "setItem"> | null = safeSession(), reload: () => void = () => window.location.reload()): boolean {
  try {
    const last = Number(storage?.getItem(KEY) ?? 0);
    if (last && now - last < WINDOW_MS) return false;
    storage?.setItem(KEY, String(now));
  } catch {
    /* storage blocked: still try once (no loop risk beyond this tab's single attempt) */
  }
  reload();
  return true;
}

function safeSession(): Storage | null {
  try {
    return typeof sessionStorage !== "undefined" ? sessionStorage : null;
  } catch {
    return null;
  }
}

/** `React.lazy` for route pages: a missing chunk after a deploy reloads once instead of crashing. */
export function lazyImport<T>(load: () => Promise<T>): () => Promise<T> {
  return () =>
    load().catch((e: unknown) => {
      if (isChunkLoadError(e) && reloadOnce()) return new Promise<T>(() => undefined); // page is reloading
      throw e;
    });
}

/** Vite's own signal for failed preloads (JS or CSS) of a dynamic import. */
export function installChunkReloadHandler() {
  if (typeof window === "undefined") return;
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadOnce()) event.preventDefault(); // otherwise let the error boundary show its message
  });
}
