import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { isChunkLoadError, lazyImport, reloadOnce } from "./chunkReload";
import AppErrorBoundary from "@/components/AppErrorBoundary";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("deploy skew: missing chunks after a deploy", () => {
  it("recognizes chunk-load errors from every browser, not other errors", () => {
    for (const m of [
      "Failed to fetch dynamically imported module: https://www.quicksanta.com/assets/AppLayout-B5b_kWAl.js", // Chrome
      "Importing a module script failed.", // Safari
      "error loading dynamically imported module", // Firefox
      "Unable to preload CSS for /assets/x.css",
    ])
      expect(isChunkLoadError(new TypeError(m))).toBe(true);
    expect(isChunkLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it("reloads once, then never again within 30s (no reload loop)", () => {
    const store = mem();
    const reload = vi.fn();
    expect(reloadOnce(1_000_000, store, reload)).toBe(true);
    expect(reloadOnce(1_010_000, store, reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadOnce(1_040_001, store, reload)).toBe(true); // a later deploy can recover again
  });

  it("lazyImport rethrows non-chunk errors and chunk errors once the reload budget is spent", async () => {
    await expect(lazyImport(() => Promise.reject(new Error("boom")))()).rejects.toThrow("boom");
    sessionStorage.setItem("qs_chunk_reload_at", String(Date.now()));
    await expect(lazyImport(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module: x")))()).rejects.toThrow(/dynamically imported/);
  });

  it("lazyImport passes the module through when it loads", async () => {
    await expect(lazyImport(() => Promise.resolve({ default: 1 }))()).resolves.toEqual({ default: 1 });
  });
});

describe("AppErrorBoundary: never a blank page", () => {
  const Boom = ({ msg }: { msg: string }) => {
    throw new TypeError(msg);
  };
  it("a missing chunk explains that QuickSanta was updated, with Reload", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <AppErrorBoundary>
        <Boom msg="Failed to fetch dynamically imported module: /assets/AppLayout.js" />
      </AppErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/quicksanta was just updated/i);
    expect(screen.getByRole("button", { name: /reload/i })).toBeInTheDocument();
  });
  it("any other crash shows a generic message with Reload and Home", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <AppErrorBoundary>
        <Boom msg="x is undefined" />
      </AppErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/something went wrong/i);
    expect(screen.getByRole("link", { name: /go to home/i })).toHaveAttribute("href", "/");
  });
});
