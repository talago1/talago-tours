# Talago — Master Plan

One plan. Phases run **in order**. A phase starts only when the previous phase's exit
gate is green. Rules and standards live in `AGENTS.md`; this file says *what to build
and in what order*. Tick the boxes as you go. New ideas go to `docs/BACKLOG.md`.

Current phase: **P0**

Vertical rollout (feature flags): `EXPERIENCE` on from P3 · `STAY`, `TRANSFER`,
`SERVICE` on from P4 (they depend on the supplier calendar) · all data-model-ready from P1.

---

## P0 — Reset and cleanup

Goal: a small, clean, green repo with an empty dev database.

- [ ] Create branch `phase/0-reset`. Tag the current state `pre-reset` in git.
- [ ] **Protected Features audit (before deleting anything).** Locate every feature in
      AGENTS.md §5B in the existing code (AI assistant and its settings keys, Paste
      Import, Google/magic-link/Telegram sign-in, Book-click sign-up, booking chat,
      notifications). Write `docs/PROTECTED_FEATURES.md` (entry points, files, models,
      settings keys, env vars). Report any that cannot be found. Also inventory **every
      current Admin screen and action** under "Admin capabilities" (AGENTS.md §5B.9) and
      document the media gallery and its folder structure (§5B.8).
- [ ] Write a smoke test for each protected feature (AI with a mocked provider) and get
      them green on the current code. Keep them green for the rest of the project.
- [ ] Capture screenshots of the key traveler pages into
      `docs/design-system/reference/` (§5B.7).
- [ ] Export reusable catalog content (titles, descriptions, itineraries, inclusions,
      pickup notes, image assets) from the existing snapshot to `prisma/seed/raw/`
      (gitignored). No bookings, users, or reviews are exported.
- [ ] Create `scripts/assert-dev-db.mjs` (AGENTS.md §11) and wire it into every
      destructive script.
- [ ] Delete everything listed in AGENTS.md §11 "MUST delete" (legacy redirects, dead
      code via `knip`/`depcheck`, Quick-Create, graphify, other agent files,
      `docs/archive/`, contradictory docs).
- [ ] Replace the old `AGENTS.md` and docs index with the new ones. Rewrite
      `docs/README.md` as a short index (architecture, development, operations,
      design-system). Delete anything that is not accurate.
- [ ] Remove unused locale keys and unused dependencies.
- [ ] Rename every user-visible and code reference from "Talago Tours" to "Talago"
      (metadata, titles, emails, footer, manifest, structured data, README).
- [ ] Add `scripts/check-banned.mjs`, `scripts/check-i18n.mjs`, eslint boundaries,
      `knip`, `vitest`, and the `npm run check` script.
- [ ] Add `src/lib/env.ts` (zod-validated env) and a typed logger; replace `console.log`.

**Exit gate:** `npm run check` green on a skeleton where every protected feature still
works (protected-feature smoke tests green). Repo has no banned strings. File count and dependency count are reported in
the changelog (before/after).

---

## P1 — Foundation

Goal: the new schema, domain modules, auth, and design system that everything else sits on.

**Run P1 as five sub-steps. Each ends with `npm run check` green and a STOP for owner review.**
- **P1a** Schema v2: clean baseline migration, seed from `prisma/seed/raw/`, switch from
  `db push` to `prisma migrate`.
- **P1b** Domain modules: `pricing`, `availability`, `booking`, `payments` with unit tests.
- **P1c** `identity`, `ai`, `messaging`, `notifications` (move existing protected features
  onto the new modules without losing behavior).
- **P1d** Content runtime: loader, `t()` chain, wrappers, block registry, theme/motion
  settings, `no-literal-string` rule (enabled per app as each is rebuilt).
- **P1e** Design system primitives, `/dev/ui` showcase, `ar` + RTL, i18n parity.

**Schema v2 (clean baseline migration + seed):**
- [ ] `Listing` (vertical enum, status, slug, i18n content table, badges as data),
      `ListingVariant`, `Destination` (Country → Region → City → Area, lat/lng, tz),
      `Category`, `Currency`, `TaxFeeRule`.
- [ ] `GuestType` (per listing/variant, age range, price), `PriceRule` (date, season,
      weekend, holiday), `AddOn`, `BookingQuestion`.
- [ ] `Availability` / `Departure` (fixed, flexible, on-request, private), capacity per
      departure and per variant, blackout dates, notice and booking-window rules.
- [ ] `PickupZone`, `PickupOption`, `PickupTime`, `MeetingPoint`.
- [ ] `RoutePoint`, `ItineraryItem` (structured, not text blobs).
- [ ] `Booking` (with `source`, `externalReference`, `channelCommission`), `BookingGuest`,
      `Payment`, `Refund`, `CancellationPolicy`.
- [ ] `Review` (FK to completed booking, unique per booking), `ReviewMedia`, `ReviewVote`.
- [ ] `User` + roles, `SupplierProfile` (+ KYC docs), `AffiliateProfile`, `Referral`,
      `Commission`, `Payout`.
- [ ] `LoyaltyLedger` (append-only), `Conversation`, `Message`, `Inquiry`, `Notification`,
      `AuditLog`, `FeatureFlag`, `SiteSettings`.
- [ ] Content system models: `ContentString` (+ versions), `Page`, `PageBlock`,
      `AiProviderKey` (encrypted), `AiJob`, `GlossaryTerm`, `TranslationMemory`, `ImportDraft`,
      `NotificationEvent`, `NotificationPreference`, `Menu`/`MenuItem`, `ThemeSetting`, `MotionSetting`, `MessageTemplate`, `MediaFolder`, `MediaAsset`
      (+ per-locale alt, focal point, usage), `SeoMeta`, `Redirect`, `Banner`, `ContentSnapshot`.

**Domain modules (unit-tested before any UI):**
- [ ] `pricing`: totals for all four verticals (per person, per group, nights + cleaning
      fee, one-way/round-trip, per unit/session), guest types, price rules, add-ons,
      taxes/fees, promo codes, loyalty redemption. All integer minor units.
- [ ] `availability`: capacity check + decrement inside one transaction; channel bookings
      consume capacity; sold-out and on-request states.
- [ ] `booking`: lifecycle (`PENDING → CONFIRMED → COMPLETED / CANCELLED / REFUNDED /
      NO_SHOW`), idempotency, cancellation policy evaluation.
- [ ] `payments`: Paymob, deposit, cash-on-arrival, HMAC-verified idempotent webhooks, refunds.
- [ ] `identity`: sessions, roles, permission helper `requireRole()` used by every route.
      Google, magic link and Telegram sign-in behind one interface, each toggleable by Admin.
- [ ] `ai`: provider gateway (existing Gemini/Groq/OpenRouter/DeepSeek pool + adapter
      interface for more), AES-GCM encrypted key storage (migrate `ai_providers`),
      `AiJob` log, spend cap and rate limit, zod-validated outputs, glossary, translation
      memory, draft-only writes. Unit tests with a mocked provider.
- [ ] `messaging`: booking and pre-booking conversations, unread counts, attachments,
      system messages from templates.
- [ ] `notifications`: event → channel matrix, per-user preferences, templates, delivery log.

**Design system:**
- [ ] `src/ui/tokens` + all primitives listed in AGENTS.md §7, with a `/dev/ui`
      showcase page (excluded from production build and sitemap).
- [ ] RTL and dark-mode-ready tokens. Contrast checks pass.

**i18n:** [ ] Tier-1 locales wired, `ar` added with RTL layout, parity script green.

**Content runtime (AGENTS.md §5A):**
- [ ] `modules/content` + `modules/settings`: cached server loader with tag revalidation,
      `t(key)` resolution chain (DB → default → English), draft/publish/version/rollback.
- [ ] Wrappers `<Text/>`, `<Img/>`, `<Link/>`, `<Block/>` and the block registry (zod
      schemas). Seed all code defaults into the DB.
- [ ] ESLint `no-literal-string` rule for Traveler, Supplier and Affiliate code.
- [ ] Theme and motion tokens read from settings, with AA validation and
      `prefers-reduced-motion` support.

**Exit gate:** `npm run check` green. Unit tests cover: pricing for each vertical,
overbooking race, idempotent double-submit, webhook replay, RBAC matrix, content
resolution chain, version rollback, and render-with-empty-content-tables.

---

## P2 — Admin app and the unified listing editor

Goal: the team can create and run a complete catalog from one place.

- [ ] Admin shell: grouped sidebar (Operations, Catalog, Marketplace, Finance, System),
      `Ctrl+K` command palette, role-aware menu.
- [ ] **Unified Listing Editor** (one create/edit). Sections as collapsible groups:
      1 Basics & identity · 2 Location & destination · 3 Media · 4 Pricing & guest types ·
      5 Variants · 6 Availability & departures · 7 Pickup & meeting points ·
      8 Route & itinerary · 9 Inclusions, requirements, accessibility, safety ·
      10 Booking rules & cancellation · 11 Languages & guide · 12 SEO & publishing.
      Vertical-specific fields appear per vertical. Save draft anytime; publish
      validation lists exactly what is missing.
- [ ] Destinations and categories management (zero active listings = hidden/Coming Soon).
- [ ] Bookings: list, detail, status changes, manual refund, and **manual channel booking
      entry** (source = Viator/GYG/Tripster/Sputnik8/Tripadvisor/Manual) that consumes capacity.
- [ ] Operations: daily manifest per departure, crew/fleet assignment, QR check-in scan.
- [ ] Reviews moderation (hide/flag only), Q&A moderation, inquiries oversight.
- [ ] Marketplace governance: supplier/affiliate approval, KYC review, Superhost badge,
      payouts queue.
- [ ] Analytics: revenue by vertical, channel, destination; conversion funnel;
      channel commission report.
- [ ] **Content Studio** (AGENTS.md §5A), built before the traveler app so every page
      is born editable:
  - [ ] Live Edit mode on the real site (text, images, links, blocks) with side panel,
        per-locale editing, draft, preview link, publish, schedule.
  - [ ] Content Manager table (search, filters, missing translations, bulk edit,
        CSV/JSON import/export, usage links).
  - [ ] Page builder with block registry and generated forms; reorder, hide, schedule,
        target by locale/country/device; data-bound shelves via rules.
  - [ ] Navigation manager (header, footer, mobile nav, mega-menu, social, legal) per
        app and locale.
  - [ ] Theme and brand editor (colors, fonts, radius, logo, favicon, share image) with
        live preview and contrast validation.
  - [ ] Motion settings (presets, durations, hover, page transitions).
  - [ ] Message template editor (email, WhatsApp, in-app, voucher) with variables,
        preview and test-send.
  - [ ] SEO manager, slug manager, redirects, sitemap and robots controls.
  - [ ] **Media gallery with nested folders** (AGENTS.md §5B.8): drag-and-drop move,
        bulk upload, search/tags, WebP/AVIF pipeline, focal point, per-locale alt text
        (AI-assisted), usage tracking, delete-blocked-when-in-use, replace-keeping-URL,
        and one shared picker used by every editor and block.
  - [ ] Banners, announcement bar, popups, cookie banner, maintenance page.
  - [ ] Version history, snapshot rollback, audit log, `CONTENT` / `SUPER` permissions,
        optional second approver for legal pages.
- [ ] **AI Studio** (AGENTS.md §5B.1–5B.2):
  - [ ] Settings → AI: provider keys (masked, encrypted, test connection), model per
        task, spend cap, rate limits, brand-voice guide, glossary.
  - [ ] AI buttons (Write / Improve / Shorten / Translate) on every text field in the
        listing editor, Live Edit and Content Manager, with diff and Approve.
  - [ ] Bulk translation: missing keys, whole listing, whole page, Tier-1 locales, with
        `AI` vs `Reviewed` status.
  - [ ] **Paste Import** screen: official text template, parser + AI mapper, side-by-side
        preview with confidence and unmapped text, create `DRAFT` listing, then
        translate. JSON export/import and CSV bulk import.
  - [ ] AI job log and cost dashboard.
- [ ] Notification matrix screen (event → channel), chat oversight, sign-in methods
      toggles.
- [ ] Business-rule screens: fees, taxes, badges, cancellation policies, loyalty tiers,
      commissions, promo codes, currencies, languages, checkout questions and labels.
- [ ] **Admin parity:** every capability in the P0 "Admin capabilities" inventory exists
      in the new Admin or is marked "retired by owner" (AGENTS.md §5B.9).
- [ ] Feature flags UI. Audit log viewer. Site settings.
- [ ] **Seed the catalog:** rebuild the existing tours from `prisma/seed/raw/` as
      deduplicated listings with variants and correct destination vs departure city.
      Anything lacking real photos, complete itinerary, or verified details is `DRAFT`.
      No reviews are seeded.

**Exit gate:** Admin Playwright suite green. A new listing can be created, published and
edited entirely from the editor. Seeded catalog has zero duplicate itineraries.
Content Studio suite green (edit → preview → publish → rollback; block reorder; theme AA
rejection; template edit). AI Studio suite green with a mocked provider: Paste Import of a
sample trip keeps step order; translation preserves variables; nothing publishes without
approval.
Media gallery suite green (nested folders, bulk upload, move, in-use delete block, replace
file). Admin parity checklist is 100% complete.

---

## P3 — Traveler app (Experiences live)

Goal: a trustworthy, fast, beautiful booking experience for experiences.

- [ ] Traveler shell: header (logo, destinations, search, language/currency, account),
      footer, mobile bottom nav. No cart. Every page is composed of registered blocks and
      content wrappers: no literal text, colors, menu items or image URLs in components.
- [ ] Home: hero search (destination, date, guests), curated shelves from real data,
      destination cards, trust section (how booking, pickup and cancellation work),
      latest blog. Empty shelves are hidden.
- [ ] Search/listing page (`/experiences`): filters (destination, category, price,
      duration, rating, language, free cancellation, private/shared, pickup available,
      accessibility), sort, split view with map, URL-synced filters.
- [ ] Listing page: gallery, structured highlights, itinerary timeline from data, map,
      included/excluded, pickup and meeting info, cancellation policy, accessibility,
      verified reviews with photos, Q&A, sticky booking card with one primary action.
- [ ] Book-click sign-up (§5B.4): persistent draft, sign-in sheet (Google / magic link /
      Telegram), return to the same step.
- [ ] Booking chat and pre-booking messaging UI (§5B.5) and the traveler notification
      center and preferences (§5B.6).
- [ ] Booking flow: date → time/variant → guests → pickup → add-ons → details → payment →
      confirmation. Total price shown before payment, server-priced, idempotent.
- [ ] Confirmation: booking ID, QR boarding pass, email and WhatsApp-ready message,
      add-to-calendar.
- [ ] Account: bookings, tickets, messages with operator, wishlist (shareable),
      loyalty ledger, profile, language/currency preferences.
- [ ] Post-trip review prompt (email + in-app) producing verified reviews.
- [ ] Destination and category pages with SEO: metadata, `schema.org`
      (`TouristTrip`/`Product`/`AggregateRating` only from real data), sitemap,
      hreflang for Tier-1 locales.
- [ ] Legal pages: terms, privacy, cancellation & refund policy, cookies, contact.
- [ ] Performance and accessibility pass (budget in AGENTS.md §7).

**Exit gate:** traveler booking suite, idempotency/capacity suite, Arabic RTL smoke test
and an audit proving zero literal user-facing strings in the traveler app, all green. Lighthouse mobile: performance ≥ 85, accessibility ≥ 95, SEO ≥ 95
on home, listing and destination pages.

---

## P4 — Supplier app (enables STAY, TRANSFER, SERVICE)

Goal: third parties can list and run their business without touching Admin.

- [ ] Supplier shell, adaptive per business type (Property Host, Tour Operator,
      Fleet & Transfer, Service Provider). No customer header/footer. All copy, menus and
      notification templates are admin-editable through the Content Studio.
- [ ] Onboarding wizard + KYC upload (private storage), pending/approved/rejected states.
- [ ] Listing creation using the same listing modules as Admin (shared editor
      components, supplier-scoped permissions; admin approval before publishing).
- [ ] Calendar: availability and pricing by date, bulk edit, iCal import/export
      (two-way sync with conflict handling).
- [ ] Bookings and operations: accept/decline (on-request), manifests, manual channel
      booking entry, messages and pre-booking inquiries.
- [ ] Earnings: statements, payout status, commission breakdown.
- [ ] AI writing and translation help inside the supplier listing editor, within quotas
      and models the Admin sets; AI output stays a draft.
- [ ] Enable `STAY` (nights, check-in/out, cleaning fee, house rules), `TRANSFER`
      (one-way/round-trip, vehicle classes, flight number), `SERVICE` (per unit/session)
      in the traveler app: search tabs, listing pages, checkout variants.
- [ ] Stay-specific trust: damage/incident reporting flow and a clear host cancellation
      penalty policy (written, enforced by data).

**Exit gate:** supplier Playwright suite and RBAC suite green. A supplier-created stay
can be booked by a traveler end to end; double-booking via iCal and direct booking
is prevented.

---

## P5 — Affiliate app

Goal: agents and partners can sell Talago and get paid transparently.

- [ ] Affiliate shell and approval flow. All copy, menus, marketing assets and
      notification templates are admin-editable through the Content Studio.
- [ ] Tracking links with `?ref=`, first-touch/last-touch rule documented, cookie window
      configurable, attribution stored on the booking.
- [ ] Quote builder for clients (multi-listing, share via WhatsApp/link, QR code).
- [ ] Commission rules (per listing, per affiliate, per tier) computed server-side;
      statuses `PENDING → APPROVED → PAID`, reversed on refund.
- [ ] Payout requests, history, and admin approval.
- [ ] Marketing assets page (logos, approved imagery, deep links).
- [ ] Fraud basics: self-referral blocking, duplicate-click filtering, admin review queue.

**Exit gate:** affiliate Playwright suite green; commission reverses correctly after a refund.

---

## P6 — Hardening and launch readiness

- [ ] Security review against AGENTS.md §6; `npm audit` clean of high/critical.
- [ ] Load test checkout and availability (concurrent last-seat test at scale).
- [ ] Observability: error tracking, uptime checks, booking/payment alerting.
- [ ] Backups and a documented restore drill. Staging environment mirrors production.
- [ ] Email/WhatsApp templates in Tier-1 locales; deliverability (SPF/DKIM/DMARC).
- [ ] Legal and payments: live Paymob credentials, refund flow tested with real small payments.
- [ ] Content QA: every published listing has real photos, complete itinerary,
      reviewed pickup rules, and a cancellation policy.
- [ ] Analytics and consent banner. Search Console and sitemap submitted.
- [ ] Soft launch checklist: staging sign-off by the owner, then production deploy.

**Exit gate:** owner sign-off on staging. Production deploy checklist completed.

---

## Standing rules for every phase

1. Only the current phase's work. Everything else goes to `docs/BACKLOG.md`.
2. Replace, then delete: no parallel old and new versions.
3. Gates are the truth. Green gates = done; anything else is not done.
4. Keep the changelog entries short and factual.
5. Never delete a Protected Feature (AGENTS.md §5B). Fix it instead.
6. Build the admin control with the feature, not after it. A visible element without
   a default and an admin control is unfinished.
