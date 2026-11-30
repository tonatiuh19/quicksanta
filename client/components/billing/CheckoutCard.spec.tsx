import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderApp, user } from "@/test/render";

// Stripe is external: stub its loader and Elements so the form renders in jsdom.
vi.mock("@stripe/stripe-js", () => ({ loadStripe: () => Promise.resolve({}) }));
vi.mock("@stripe/react-stripe-js", () => {
  const Field = (p: { className?: string }) => <div className={p.className} />;
  return {
    Elements: ({ children }: { children: unknown }) => children,
    CardNumberElement: Field,
    CardExpiryElement: Field,
    CardCvcElement: Field,
    useStripe: () => ({}),
    useElements: () => ({ getElement: () => null }),
  };
});

async function renderCard(mode: "subscribe" | "update") {
  vi.stubEnv("VITE_STRIPE_PUBLISHABLE_KEY", "pk_test_x");
  vi.resetModules();
  const { default: CheckoutCard } = await import("./CheckoutCard");
  renderApp(<CheckoutCard mode={mode} label="Acme" amountCents={890} currency="usd" onDone={() => undefined} />, { signedIn: user() });
}

describe("CheckoutCard: creative pay button + clear renewal disclosure", () => {
  it("the subscribe button says 'Unwrap Pro' with the monthly price, and the recurring charge is stated right under it", async () => {
    await renderCard("subscribe");
    const btn = await screen.findByRole("button", { name: "Unwrap Pro · $8.90/mo" });
    expect(btn.querySelector("svg")).toBeTruthy(); // an icon, never an emoji
    expect(btn.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    const note = document.getElementById(btn.getAttribute("aria-describedby")!)!;
    expect(note).toHaveTextContent("Monthly subscription: $8.90 renews each month until you cancel. Cancel anytime in Plan & billing.");
    expect(screen.queryByText(/one-time payment|no subscription/i)).toBeNull();
  });

  it("updating a card shows no subscription CTA or renewal note", async () => {
    await renderCard("update");
    expect(screen.queryByRole("button", { name: /unwrap pro/i })).toBeNull();
    expect(screen.queryByText(/monthly subscription/i)).toBeNull();
  });
});
