import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import Login from "@/pages/auth/Login";
import AuthBrandPanel from "./AuthBrandPanel";
import { mockApi, renderApp } from "@/test/render";

// jsdom has no matchMedia: install a controllable one.
const media = (desktop: boolean, reduced = false) =>
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((q: string) => ({ matches: q.includes("min-width") ? desktop : q.includes("reduce") ? reduced : false, addEventListener: () => undefined, removeEventListener: () => undefined })),
  });

describe("/login split screen", () => {
  it("one smart flow: sign in or create, with the brand panel's true facts (no invented stats)", () => {
    mockApi({});
    renderApp(<Login />, { route: "/signin", path: "/signin", signedIn: null }); // the harness stubs /login itself
    expect(screen.getByRole("heading", { name: "Sign in or create your account" })).toBeInTheDocument();
    expect(screen.getByText(/your account is created automatically/i)).toBeInTheDocument();
    const panel = screen.getByRole("complementary", { name: /about quicksanta/i });
    expect(panel).toHaveTextContent("Free · No passwords");
    expect(panel).toHaveTextContent("Invite with one link, code or QR");
    expect(panel).toHaveTextContent(/up to 20 people/i);
    expect(panel.textContent).not.toMatch(/\d[\d,]*\+|clients|verified|★/i);
  });

  it("video only on desktop without reduced motion; falls back to the animated scene on error", () => {
    media(true);
    const { container } = renderApp(<AuthBrandPanel />);
    const video = container.querySelector("video")!;
    expect(video).toBeTruthy();
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("playsinline");
    expect(container.querySelector(".qs-ab-scene")).toBeTruthy();
    fireEvent.error(video);
    expect(container.querySelector("video")).toBeNull(); // scene stays, never a blank panel
  });

  it("no video download on phones or with reduced motion", () => {
    media(false);
    expect(renderApp(<AuthBrandPanel />).container.querySelector("video")).toBeNull();
    media(true, true);
    expect(renderApp(<AuthBrandPanel />).container.querySelector("video")).toBeNull();
  });
});
