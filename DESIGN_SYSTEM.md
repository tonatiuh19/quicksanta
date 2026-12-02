# QuickSanta Design System

Festive but calm: warm cream canvas, deep red brand, gold accents, generous radii, soft shadows. Manrope everywhere.
Source of truth for tokens: `:root` in `client/global.css` (semantic HSL vars feed Tailwind; `--qs-*` feed hand-written CSS).

## Tokens

| Token | Value | Use |
|---|---|---|
| `--qs-red` | `#b91c1c` | primary actions, links, active states |
| `--qs-red-deep` | `#7f1d1d` | tickets, danger buttons, email header |
| `--qs-gold` / `--qs-gold-soft` | `#d6a23a` / `#fde68a` | accents, section headings, active tab pill |
| `--qs-green` | `#166534` | success, switches on |
| `--qs-cream` | `#fdf6ec` | soft surfaces, mobile cards |
| `--qs-line` | `#f1e4cf` | borders |
| `--qs-sidebar` | `#2a0f0f` (workspace) / `#111827` (Command Center) | portal sidebar |
| radius | 14px base; cards 18px; hero cards 22px; pills 999px | |

Badges (`StatusBadge`): green = active/joined/open/sent, blue = drawn/organizer/pro, gold = invited, red = suspended/failed/declined/cancelled, purple = owner/enterprise, gray = everything else.

## Layout

- **Portal shell** (`PortalShell`, ported from groundwork): 264px dark sidebar with category headings (`portal-nav-section`, gold rule) → account strip → logout. Workspace sidebar includes the tenant switcher.
- **≤900px**: sticky translucent top bar (brand + section kicker), **bottom tab bar** (max 4 + "More"), full menu as a **bottom sheet** (grip, 2-column tiles, category headings). Zero document sideways scroll (`overflow-x: clip`).
- **≤640px**: forms single column, stats 2-up, wizard rule builder stacks, OTP boxes shrink.
- Pages: `portal-page` (max 1200px) → `PageHeader` (kicker, h1, sub, actions) → stats (`qs-stats`) → cards / grid.

## Mobile (≤ 900px) — app-like patterns

- **Wizard:** sticky translucent header; 3px progress bar pinned under it; "Step N of M · Label" instead of the dot rail; a slim **mini ticket** (service, exchange name, people count; takes the custom color) replaces the big preview; panel is full-bleed (no card); **sticky bottom action bar** (Back + full-width primary, safe-area aware, text wraps); service cards become compact rows (icon left, 2-line description); people list never scrolls inside the page; review tiles 2-up (1-up ≤ 380px).
- **Landing:** nav keeps brand + language + Sign in; the hero carries the CTA (full-width buttons).
- **Portal shell:** bottom tab bar uses short labels (`tabLabelKey`: Home, Mine…); closed bottom sheet is `visibility: hidden` (not focusable); page headers shrink, header actions stretch, grid filters 2-up.
- Inputs are ≥ 44px tall and 16px font (no iOS zoom). Verified by `e2e/mobile-audit.spec.ts` at 390px and 320px (`MOBILE_W=320`): fails on any sideways overflow and screenshots every screen.

## Components

- `Brand`, `PageHeader`, `StatCard` (tones default/red/green/gold), `StatusBadge`, `ErrorNote` (translates API keys), `EmptyState`, `Card`, `SearchBox` (300ms debounce), `FilterSelect` — `client/components/kit.tsx`
- `ServerGrid` + `DataGrid` (optimum-credit port): sortable headers with chevrons, sticky first column, skeleton rows, "Showing x–y of n" pager, `mobileCard` renderer under 640px.
- `Modal`, `SideDrawer` (right slide-over, full width on phones), `OtpCodeInput` (6 boxes, paste/autofill, verifying overlay) — groundwork ports.
- Wizard: step rail with dots (done = green check, current = red ring), gradient progress bar, animated panel, live **ticket preview** (sticky on desktop, on top on phones), choice cards, budget chips, people list with avatars, rule builder (⇄ / →), review tiles, confetti success.
- Reveal card: 3D flip from a striped red "gift" front to a gold-bordered back with the receiver name + wishlist.
- Command Center charts are CSS-only (stacked bars for signups, horizontal bars for services).

## Checkout

`CheckoutCard`: Stripe split card fields (number / expiry / CVC, brand-styled iframes) beside a live 3D card that floats, shows the detected brand (Visa blue, Mastercard graphite, Amex teal, default QuickSanta red), flips to the back while the CVC is focused and glows gold when complete. Pay button shows the amount; success overlay with pop animation. Wizard review has a Free/Pro plan picker (Pro forced above the free limit); event pages show a gold "Upgrade to Pro" banner or a red "Payment pending" banner.

- Pay button (card form, subscribe mode): **"Unwrap Pro · $8.90/mo"** with the lucide `Gift` icon — icons, never emojis. Directly under it, always: the renewal note (`.qs-renewal-note`, `Repeat` icon, 12.5px slate, linked via `aria-describedby`): "Monthly subscription: $8.90 renews each month until you cancel. Cancel anytime in Plan & billing." Never shrink, hide or move this note away from the button (card-network, Stripe and PROFECO recurring-billing disclosure). Card-update mode shows neither.

## Pro services + Create your own

Service cards: Pro-only cards carry a red→gold "Pro" pill (lock icon on Free workspaces, crown when covered). "Create your own" is a dashed card with a bobbing gradient icon. The Design step has an icon grid (12), color swatches (8 gradients), match-mode and reveal cards, rules textarea and a "save as template" switch; the ticket preview takes the chosen gradient, icon and rules live. Saved designs show as gradient pills above the grid. Keyboard focus = gold outline; selection = red border.

## Wizard · People step

- Ask for a piece of information once. The organizer's name lives only in the "You, the organizer" card (`.qs-me-card`, dashed gold): name field + hint (shown on invitations / signed-in email) + "I'm taking part too" switch. It is required even when the organizer doesn't take part, and the OTP account step sends it with the code instead of asking again.
- Guests are added under their own heading ("Add the people you're inviting", `.qs-subhead`) with fields labelled "Their name" / "Their email" — never a bare "Name" next to "Your name".
- Validation follows field order (name, then email) and clears as soon as the user types. Avatars without a name show a person icon, not "?".

## Invite link (exchange → People)

- `InviteLinkPanel` (`.qs-invite-link`): one switch ("Let people join with a link"); when on, a red code ticket (`.qs-invite-code`, monospace, letter-spaced `XXXX-XXXX`, state badge; grey gradient when closed/expired/full), the read-only URL + Copy, then actions: WhatsApp (green `.qs-btn-whatsapp`; a disabled *button* when the link can't be used), native Share (only where `navigator.share` exists), QR (modal, PNG download), Copy code. Stats line: joined via link · seats left · cap · until date. "Limits" (cap + date) and "New link" (two-step, destructive) sit in the footer.
- Join page (`/j/:code`, `/join`): the same invite ticket as email invites, then exactly one next step — OTP card (signed out), "Join the exchange" (signed in), "already in" link, or a plain explanation (paused / closed / expired / full). Code input `.qs-code-input` auto-formats to `XXXX-XXXX`.
- People grid tags link joiners with a purple "via link" badge and can filter by "How they joined".
- Under 560px the URL row stacks and the actions become a 2-column grid.

## Home sections (newer features)

- Order: hero → "Have a code?" strip (`.qs-code-strip`, white card, gold key icon, monospace code input) → how it works (step 2 shows a dashed link chip next to the envelopes) → invite-link showcase → Create-your-own showcase → examples → trust → pricing → FAQ → final CTA.
- Showcases (`.qs-showcase`, `.is-reverse` flips sides): kicker + h2 + lead + 2×2 icon points (or a check list) + one primary CTA, next to a live visual. Visuals are decorative (`aria-hidden`) or real controls with labels; all animation stops under `prefers-reduced-motion`.
- Invite visual: a phone (`.qs-phone`) looping code ticket + QR → group chat bubbles → people popping in "via link".
- Create-your-own visual: a gradient ticket that restyles from icon / color radios and a draw switch (`.qs-designer`); Pro tag inline in the kicker.
- Enterprise "Contact sales" opens a modal form (focus starts on the first field; honeypot `.qs-hp` off-screen). Leads in Command Center use colored status selects (`.qs-lead-status.is-*`).
- Under 860px showcases stack (copy first, then the visual); under 560px points go single-column and the phone shrinks.

## Sign in (/login)

- Split screen ≥1024px: form left (existing cream gradient + `OtpAuthCard`, title "Sign in or create your account" — one smart flow, new accounts are created by the code), brand panel right (`client/components/auth/AuthBrandPanel.tsx`, `.qs-ab`, sticky full height, dark #1a0b0b). Phones: the single centered card only, nothing downloaded for the panel.
- Panel layers: animated fallback scene (snow + floating gift icons) → looping muted video (`VITE_AUTH_VIDEO_URL`, default self-hosted `/videos/login.mp4` (`public/videos`, Mixkit #100601, 1280×720, ~3 MB), fades in at 32% only once playing; removed on error) → gradient shade + glow orbs → content (gold badge, two-tone headline from `landing.title1/2`, lead, 3 icon features, 3 fact tiles). Staggered fade-up; everything static under `prefers-reduced-motion` (and no video).
- True facts only: no invented stats, ratings or testimonials until real ones exist.

## Guides, 404 and share image

- Guides (`/guides`, `/guides/:slug`) use the legal-page chrome (`.qs-legal` article) + breadcrumb, a primary CTA button from the Markdown's `/start…` link, and "More guides". Index: card grid (`.qs-guide-list`, 3-line excerpt).
- Not found (`.qs-notfound`): compass icon, short copy, Home + Guides buttons. Served with a real HTTP 404.
- Public footer (`components/PublicFooter.tsx`): Guides · Privacy · Terms (kept tiny — it ships in the home bundle).
- Share image `public/og-image.png`: dark red gradient, logo, "Gift exchanges, made magical." (gold gradient second line), tagline, three chips, quicksanta.com.

## Drafts

- `DraftCard` (`client/components/DraftCard.tsx`, `.qs-draft`): a ticket with a coloured stub (service icon; custom designs use their own gradient via `--draft-accent`), a gold "Draft" pill, the exchange name (or "Untitled exchange"), people count, next step, relative "Edited …" time, where it is saved + days left, and a `ProgressRing` (`.qs-ring`, share of steps done).
- Actions: primary **Continue**; destructive actions are two-step (link button → red "Yes, delete it").
- Shown on the dashboard (above the KPIs, also for users without a workspace) and on the `/start` resume screen (`.qs-resume`: "Pick up where you left off" + "Start a new exchange"). Entering `/start` with a draft always shows the resume screen unless the user came through **Continue**.
- Under 560px the ring moves to the top-right corner and the buttons stack full width. Entry animation respects `prefers-reduced-motion`.

## Billing portal

`/app/billing`: Pro "plan hero" (red gradient with a slow shine, crown icon, price/month, renewal line, usage meter that turns gold→red near the limit); Free shows the upgrade box. Payment-method card shows a mini credit card in brand colors. Invoices table with view/PDF icons. Banners: red past-due (fix card), gold scheduled-cancel (resume). Cancel flow is a 3-step modal with a progress bar: reason chips (optional) → save offer card (bobbing icon) → confirm by typing the workspace name (primary button = Keep Pro). Legal pages use `.qs-legal` (820px reading column, scrollable tables).

## Email chrome

**Minimal & clean.** `renderEmail(lang, spec)` in `api/index.ts` builds HTML **and** plain text from one structured spec:
`subject`, `preheader` (hidden inbox preview line), optional `kicker`, `title`, `blocks`, optional `cta`, `reason`.

- Chrome: warm off-white page (#f6f4f1), logo image (`/icon-192.png`, 28px) + "QuickSanta" above a 560px white card (16px radius, 1px #ebe5de border, 36/40px padding; 28/22px under 600px). Footer: why you got it · help email (hello@quicksanta.com) · Privacy · "QuickSanta · Gomez Framework · México".
- Type: system font stack; h1 24px/700; body 15px/1.65 #3f3a36; muted #8a8079. One accent: #b91c1c.
- Blocks: `p`, `details` (label/value rows in a soft box, empty rows dropped), `code` (34px monospace, spaced — OTP), `quote` (left rule, keeps line breaks), `note` (small muted), `html` (trusted only).
- Button: bulletproof — VML roundrect for Outlook, padded link elsewhere — followed by "Button not working? Copy this link".
- Dark mode: `color-scheme` meta + `prefers-color-scheme` overrides on `.qs-bg/.qs-card/.qs-text/.qs-muted/.qs-box`.
- Dates via `fmtEmailDate` ("Thursday, December 24, 2026" / "jueves, 24 de diciembre de 2026", UTC). Every user string is escaped; subjects/titles from user input go through `cleanSubjectText`.
- Templates: otp, invite, reminder, assignment (+ together), reveal_day, link_joined, pro_welcome, payment_failed, pro_ended, cancel_scheduled, resumed, contact (internal). Preview all of them in **Command Center → Email gallery** (EN/ES, phone, dark, text, send a test to yourself). Add new ones to `EMAIL_PREVIEWS`.

## Copy

EN + ES for everything. No em dashes joining sentences in customer copy; use periods or " · ".
