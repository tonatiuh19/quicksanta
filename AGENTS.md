# QuickSanta — Agent / Copilot Instructions

QuickSanta is a multi-tenant platform for creative gift-exchange services (Secret Santa, white elephant,
wishlist exchange, book swap, cookie swap, and more from the Command Center catalog). Same architecture as
groundwork / optimum-credit: Vite + React 18 SPA, one inline Express serverless function on Vercel, TiDB Cloud,
Resend, Redux Toolkit, i18next (EN/ES), Tailwind + hand-written CSS, Vitest, **npm only**.

## ⚠️ CRITICAL RULES - MUST FOLLOW

- **ALWAYS reference `database/schema.sql` for exact table structure and column names; never assume columns**
- **NEVER touch schema.sql directly for schema changes — write a migration in `database/migrations/` first, apply it, then sync schema.sql**
- **Multi-tenant**: every tenant-owned row has `tenant_id`; `/api/app/*` handlers scope every query by `tenantCtx(res).tenant_id` (from `requireTenant`), never from the body
- **ALL data fetching in Redux slices (`createApiThunk`)**; components only dispatch + select
- **Every list is a server-side grid** (`ServerGrid` + `createGridSlice` + `parseGridQuery`): filter, search, sort, paginate in SQL
- **All runtime API logic inline in `api/index.ts`** (Vercel serverless). `import type` only from `shared/`. `npm run check:api-inline`
- **If `api/index.ts` changes, update `api/swagger.yaml` in the same change**
- **If UI / branding / email chrome changes, update `DESIGN_SYSTEM.md` in the same change**
- **i18n**: every user-visible string in BOTH `client/locales/en` and `client/locales/es` (checked by `client/i18n.spec.ts`)
- **Mobile mandatory**: ~320px+, no document horizontal scroll; portal shell = top bar + bottom tab bar + bottom-sheet menu under 900px (`.cursor/rules/mobile-responsive.mdc`)
- **Passwordless only** (email OTP). Never add passwords/JWT
- **Tests & QA never send real email** (`VITEST=true` → dry-run). Integration fixtures: `qsit-<suite>-<ts>-…@example.com`
- **Fix root causes; no breaking changes; add reusable components instead of duplicating**
- **NO EXCEPTIONS to these rules**

## Roles

| Scope | Role | Can |
|---|---|---|
| Platform (Command Center `/admin`) | `owner` | everything, incl. granting platform roles + platform settings. First owner: **Alex Gomez (alex@disruptinglabs.com)**, seeded by migration |
| Platform | `admin` | manage tenants (status/plan/limits), users (suspend), catalog; read events, emails, audit. Cannot touch owners or grant roles |
| Tenant (workspace `/app`) | `organizer` | create exchanges, manage participants/rules, run/reset the draw, manage members/workspace |
| Tenant | `participant` | see own exchanges, reveal own match, edit own wishlist |

Matrix: `shared/api.ts` (`PLATFORM_PERMS`, `TENANT_PERMS`) mirrored inline in `api/index.ts` (drift test `api/permissions.test.ts`).
Guards: last owner can't be demoted/suspended; last organizer can't be removed; nobody changes their own access.

## Core flows

1. **Wizard** `/start` (exchange-only): service → details → people (paste lists) → rules (exclusions) → account (OTP, skipped when signed in) → review → `POST /api/wizard/launch`. Creates the tenant implicitly (first time), organizer membership, event, participants, exclusions, invites — one transaction. Drafts: one active draft per user — always in localStorage (`qs_wizard_draft` v2: draft + step + savedAt), and when signed in also autosaved (debounced) to `wizard_drafts` via `GET/PUT/DELETE /api/wizard/draft` (`client/store/draftSync.ts`). On sign-in the newer of browser/account wins (a signed-out draft moves into the account). Shown as a "Continue" ticket (`DraftCard`) on the dashboard and on the `/start` resume screen. Logout clears only the browser copy; launch deletes the draft; 30-day expiry (client + `/api/cron/cleanup`). Drafts are not exchanges and never count toward limits.
2. **Join** `/join/:token`: public preview → sign in with the invited email → accept → participant membership.
   **Invite link / code** (free on every plan): organizer turns it on in the exchange's People tab (`InviteLinkPanel`: code `XXXX-XXXX` from an unambiguous alphabet, link `/j/:code`, WhatsApp/native share, QR, optional cap `events.join_max` + expiry `join_expires_at`, regenerate = old code dies). Anyone with it: `/j/:code` (or type it at `/join`) → OTP sign-in → `POST /api/join-code/:code` joins instantly (`participants.joined_via = 'link'`), organizer emailed, can remove before the draw. Server-enforced: only while `status = open`; **running the draw sets `join_enabled = 0`** (a reset never silently re-opens a shared link); a paused link's preview is a bare 404 `errors.joinPaused` (no exchange details); expiry (real UTC dates only), cap, plan limit; removed people can't rejoin by link; organizer re-invites flip `joined_via` back to `email`. Every seat-taking write (link join, organizer add, re-invite) and the draw lock the event row and read participants with `FOR UPDATE`. Joins lock the event row and count seats with a **locking read** (`FOR UPDATE`) — a plain SELECT reads the transaction's start snapshot under TiDB/MySQL repeatable-read and would overfill under concurrency.
3. **Draw** `POST /api/app/events/:id/draw`: randomized backtracking derangement honoring exclusions (`drawAssignments`), atomic status lock (`open → drawn`), assignment emails.
4. **Reveal** `/app/my/:publicId`: flip card shows receiver + wishlist; marks `viewed_at`.
5. **Command Center** `/admin`: overview KPIs/charts, tenants (drawer with controls), users/roles, **leads**, events, email log, audit log, service catalog, platform settings.
6. **Home** `/`: hero (no pill), "Have a code?" strip (→ `/j/:code`), how it works, invite-link showcase (free), Create-your-own designer (Pro), examples, trust, pricing (Enterprise → contact modal, also `/#contact`), FAQ, final CTA. Sections for newer features live in `client/components/landing/LandingSections.tsx`. Keep home copy true to the product (e.g. wishlists are per service).
8. **Emails** (`renderEmail` + `tpl*` in `api/index.ts`, design in DESIGN_SYSTEM.md → Email chrome): sent through Resend (`RESEND_API_KEY`, `SMTP_FROM`); invitations/reminders set Reply-To = organizer. Triggers: OTP; invite (wizard, add, resend, queued after payment); **reminder** (`POST /api/app/events/:id/remind`, once per exchange per UTC day); assignment at the draw; **reveal_day** (cron, "together" exchanges); link_joined; contact; billing to every active organizer in their locale — **pro_welcome** (→ active from not-live), **payment_failed** (→ past_due), **pro_ended** (canceled after live, or grace expired via cron), **cancel_scheduled/resumed** (cancel flag flips). Exactly-once: billing emails fire only for the request whose compare-and-set flips `subscription_status`/`cancel_at_period_end`; cron/one-off emails claim `email_notices (kind, ref)` with INSERT IGNORE. Gallery: Command Center → Email gallery (`/api/admin/email-previews*`, test sends only to yourself). Every template must be registered in `EMAIL_PREVIEWS` (test enforces EN/ES render cleanly).
7. **Enterprise leads**: `POST /api/contact` (public, 5/hour/IP, honeypot `website`, IP stored as HMAC keyed by `IP_HASH_SECRET`, falling back to `CRON_SECRET`) → `contact_requests` + email to active platform owners; Command Center → Leads (`GET /api/admin/leads` grid, `PATCH /api/admin/leads/:id` status/notes, perm `leads.manage` = owner + admin).

## Pricing & payments

| Plan | Price | People per exchange |
|---|---|---|
| Free | $0 | up to `free_max_participants` (20) |
| Pro | **$8.90/month per workspace** — Stripe subscription on `STRIPE_PLATFORM_PRICE_ID` | up to `pro_max_participants` (100) in every exchange |
| Enterprise | custom (tenant `plan = enterprise`, set in Command Center) | tenant `max_participants_per_event` |

- The charged amount is the Stripe price; `pro_price_cents` is display only (keep them in sync).
- Subscribe: `POST /api/app/billing/subscribe` (customer per tenant, `default_incomplete`, deterministic idempotency key per tenant/attempt) → Stripe Elements `confirmCardPayment` (3DS handled) → `/billing/sync`. Webhook (`customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`) does the same in the background; `syncTenantSubscription` mirrors status/period/card onto `tenants` and sets `tenants.plan`.
- Portal `/app/billing` (organizers): plan + usage, card update (SetupIntent → default PM; retries a past_due invoice), invoices (hosted + PDF), cancel flow under "Manage plan" (optional reason → one save offer `save_offer_percent` → type the workspace name) → cancel at period end; past_due cancels now + voids the open invoice; resume.
- Lapse: `past_due` keeps Pro for `subscription_grace_days` from `past_due_since`; then Free. Exchanges keep running; only growth above the Free limit is blocked.
- Wizard Pro launches on a Free workspace create the exchange as `pending_payment` with invites queued (`invites_pending`); the subscription opens them and sends the invites (tenant locale).
- Services: Free = Secret Santa + White Elephant; every other catalog type has `event_types.requires_pro = 1` (Command Center toggle; `custom` is always Pro). A Pro-only service on a Free workspace is created `pending_payment` and opens when the subscription starts.
- "Create your own" (`event_types.slug = 'custom'`): the design lives on the exchange (`events.custom_name/icon/color/match_mode/theme_rules/reveal_mode`); effective draw = `IF(match_mode IS NULL, et.uses_draw, match_mode='draw')`. `reveal_mode='together'` hides matches until `exchange_date` (UTC) and requires a date. Designs can be saved as workspace templates (`event_templates`, `GET/DELETE /api/app/templates`). Icons/colors: `CUSTOM_ICONS`/`CUSTOM_COLORS` in api/index.ts ↔ `client/components/customDesign.tsx`.
- Legal: `/privacy` and `/terms` render `client/content/legal/{privacy,terms}.{en,es}.md` (Gomez Framework, Mexico; contact hello@quicksanta.com). Update the Markdown when data handling, prices or billing rules change.
- Status changes go through `canTransition` (no reopening drawn/cancelled, no bypassing payment).
- All prices/limits are `system_settings` (Command Center → Platform settings). Stripe is faked in tests via `__test.setPaymentsApi`.

## Backend

- `api/index.ts`: sections = DB (swappable `Db`), utils (`HttpError`, `route`, `parseGridQuery`, cookies), settings/audit/email, draw engine, auth (OTP + sessions + guards), routes, `buildApp`.
- Sessions: random 32-byte token → `sha256` stored in `user_sessions`, cookie `qs_sid` (HttpOnly, SameSite=Lax, Secure in prod), default 30 days (`session_days`).
- CSRF: non-GET `/api/*` must come from our origin (`csrfOriginGuard`).
- Dev: `npm run dev` → Vite on :8080 proxies `/api` to the Express app on :8081 (vite.config.ts plugin).

### Running migrations (TiDB Cloud)

```bash
npm run db:migrate      # applies database/migrations/*.sql in order, ledger in schema_migrations
```

## Testing (mock-first, fast deploys) — full rule `.cursor/rules/testing.mdc`

- `npm test` → `unit` (pure helpers + every API route on the in-memory fake DB) + `ui` (jsdom pages with mocked API). Seconds, no network.
- `npm run test:integration` → real TiDB end-to-end (`api/*.integration.test.ts`), DB lock + fixture purge.
- `npm run deploy:prod` runs the mock suites; `npm run deploy:prod -- --full` also runs integration.

## Deploy

`npm run deploy:prod [version] [--full] [--skip-checks] [--allow-dirty]` (scripts/deploy-prod.ts, same as groundwork):
git gate (main, synced, no secrets) → api-inline → typecheck → tests → prod env check (`vercel env ls`) → version prompt
(terminal or Telegram) → `vercel --prod` → stamp `system_settings.app_version` → git tag → release notes (Slack).

## SEO

- **Source of truth:** `client/seo/pages.ts` (`SEO_PAGES`): every public page's title (25–70 chars), description (70–170), sitemap hints and JSON-LD (Organization, WebSite, SoftwareApplication with Free/Pro offers, FAQPage from `landing.faq`, Article + BreadcrumbList for guides). English is the indexed language (one URL per page; the ES toggle is client-side).
- **Prerender:** `npm run build` = `vite build` → SSR build of `client/entry-server.tsx` → `scripts/prerender.ts`, which writes real HTML per public page (`dist/<path>/index.html`, head between `<!--seo:start/end-->`, body into `<!--app-html-->`), `dist/app.html` (SPA shell, `noindex`), `dist/404.html`, `sitemap.xml`, `robots.txt`.
- **Routing (`vercel.json`):** public pages → their HTML; `/app|/admin|/login|/start|/join|/j` → `app.html` + `X-Robots-Tag: noindex`; anything else → `404.html` with HTTP 404 (no soft 404s). `client/seo/seo.spec.tsx` keeps routes, pages and guides in sync.
- **Runtime:** `SeoHead` updates title/description/canonical/OG/robots on client navigation.
- **Adding a public page:** add it to `SEO_PAGES`, render it in `entry-server.tsx`, add its route to `vercel.json` (tests fail otherwise). Guides: Markdown in `client/content/guides/<slug>.{en,es}.md` + slug in `GUIDES` + the guides regex in `vercel.json`.
- Share image: `public/og-image.png` (1200×630), regenerate with `npm run og:image` from `scripts/og/og-image.html`.

## Frontend

- `client/App.tsx` routes: `/`, `/login`, `/start`, `/join/:token`, `/app/*` (AppLayout), `/admin/*` (AdminLayout). Portals are lazy-loaded.
- **Deploy skew (P0 lesson):** a tab opened before a deploy requests lazy chunks that no longer exist. Always lazy-load routes with `lazy(lazyImport(() => import(…)))` (`client/lib/chunkReload.ts`: reload once, 30s loop guard; `vite:preloadError` handled in `main.tsx`), keep `AppErrorBoundary` at the root (never a blank page), and keep `vercel.json` headers: `/assets/*` immutable, `index.html` `no-store`.
- Shell: `client/components/portal/PortalShell.tsx` (nav items carry `section`, `perm`, `roles`).
- Grids: `client/components/ServerGrid.tsx` → `client/components/ui/data-grid.tsx` (ported from optimum-credit).
- Kit: `client/components/kit.tsx`; Modal / SideDrawer / OtpCodeInput ported from groundwork.
