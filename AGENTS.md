# AGENTS.md — Talago

The ONLY agent instruction file in this repo. The work plan is `docs/MASTER_PLAN.md`.
If they conflict, this file wins. Keep your own output short (see §1).

---

## 0. The product (single source of truth)

**Talago** (never "Talago Tours") is a **global** marketplace that sells two things:

1. **Experiences** — with a type chosen at creation: `TRIP`, `TOUR`, `TRANSFER`, `SERVICE`.
   Services and transfers are experience types, shown inside Experiences like Viator or
   GetYourGuide. They are NOT separate verticals.
2. **Stays** — hotels, houses/villas, apartments, studios, and other types an admin can add.

**Four portals**, each with its own shell:
- **Traveler** `/` — header: Experiences, Stays, language/currency, sign-in. Nothing else crowds it.
- **Supplier** `/supplier` — ONE portal, ONE account. At registration the supplier chooses
  Experiences, Stays, or both; admin approves each capability. The portal shows only what the
  supplier is approved for.
- **Affiliate** `/affiliate` — marketing partners earning an admin-controlled commission.
- **Admin** `/admin` — controls everything. Admin can open/close portals, verticals and
  countries with switches.

**Global, not local.** No country, city, currency or language is hardcoded in UI copy or code.
Countries and destinations are data; admin enables them when Talago expands.

**Creation forms.** Each listing type has its own simple, step-by-step creation form,
modeled on the best of the field: GetYourGuide / Viator / Tripadvisor for Experiences,
Airbnb / Booking / Expedia for Stays. Forms are shared between Admin and Supplier. Drafts
can be saved at any step. The same form engine serves all types; do not clone it per type.

**Each listing owns its rules.** At creation the supplier defines the listing's own booking
questions (e.g. a name, a flight number, a dietary note), what is included (transfer, fixed
items, etc.), confirmation mode (instant or on request), cancellation policy, and which
payment methods are allowed. The platform can approve, reject or edit any listing, but the
listing carries its own data and its own booking form.

**Booking is two steps after the traveler clicks Book** (same for Experiences and Stays;
date/guests/options are chosen on the listing page):
1. **Your details** — sign up / sign in (Google, magic link, Telegram) with name, phone and
   email only, plus the listing's own questions.
2. **Payment** — the methods enabled for that listing: **deposit**, **full online**, **pay on
   arrival**. Admin can enable or disable each method per listing (and globally).

**Commission and deposit are admin-controlled percentages.** Platform commission, affiliate
commission and deposit each have a global default and per-supplier / per-affiliate /
per-listing overrides. Admin chooses, per scope (global, supplier or listing), whether the
deposit is **linked** to the platform commission (deposit % = commission %, so the platform
collects its commission upfront and the rest is paid on arrival) or **independent** (separate
percentages).

---

## 0A. Decisions already made (do not re-ask; implement exactly)

- **Payments:** Paymob is the only online provider for now. All payment calls go through ONE
  provider interface (create payment, verify webhook, refund) so another provider can be added
  later without touching booking logic. Adding a provider needs the owner's approval.
- **Payouts (suppliers and affiliates) are manual:** a payout is requested or created by admin,
  admin transfers the money outside the system and marks it paid with a reference. Statuses
  `REQUESTED → APPROVED → PAID` (or `REJECTED`), all audit-logged, driven by the settlement
  ledger (§4).
- **Approval:** every listing must be approved by admin before it is public. Flow: `DRAFT →
  SUBMITTED → APPROVED/REJECTED (with a reason) → ACTIVE`. After publishing, availability and
  price edits apply immediately; content edits (title, description, photos, itinerary,
  cancellation policy, booking questions) create a pending revision that admin reviews while the
  live version stays unchanged. Admin can also edit directly, suspend or unpublish.
- **Currency:** one base currency chosen by admin; all listing prices and charges are in it.
  Showing prices in the traveler's currency is optional (admin toggle), approximate, clearly
  labeled, using admin-managed rates, and never what is charged. If the payment provider
  cannot charge the base currency, convert at checkout with a locked rate and store both
  amounts. The base currency is locked after the first real booking.
- **Cancellation policies:** admin defines policy templates (for example flexible, moderate,
  strict). Suppliers pick a template by default. A custom policy is allowed but becomes active
  only after admin approval, as part of listing approval.
- **Translation:** the supplier writes in their own language; AI translates into the enabled
  languages as drafts; admin reviews and publishes each language. A listing is live in its
  source language once approved; other languages appear as they are approved. Fallback chain:
  requested language → English → source language.
- **Request-to-book:** the supplier must answer within a limit set by admin (default 24 hours);
  otherwise the request auto-declines, capacity is released and the traveler is notified.
- **Authentication:** email + password, Google, Telegram, magic link and phone/WhatsApp OTP all
  exist and are individually switchable by admin. Everything is built and provider-ready, but
  **verification is OFF in development** (`emailVerificationRequired`, `phoneVerificationRequired`
  flags): no confirmation codes are needed now, and turning verification on later needs only
  the email or WhatsApp provider API keys, not code changes. Passwords follow normal rules
  (minimum length, mixed characters, rate-limited attempts). Booking registration collects name,
  phone, email and an optional password; without a password the account signs in later by
  magic link, Google or Telegram. One `AuthPanel` component serves every sign-in and
  registration surface.
- **Staff:** one `ADMIN` role with a permissions list, so support, finance and content staff
  can be added later without redesign. Staff UI is optional for now.

---

## 1. How to work (token economy)

1. **Extend, never duplicate.** Before building anything, search the repo for an existing
   owner. Modify and grow it. Do not create a parallel system, a second model for the same
   concept, or a "v2" next to a working feature. When you replace something, delete the old
   one in the same change.
2. **Do not restructure what works.** Keep the existing folder layout and canonical owners
   (§3). No mass moves into new folders.
3. **Checks are targeted.** After each task run only what the change touches (`tsc --noEmit`
   plus the relevant test). Run the full `npm run check` once, at the END of each plan step.
   Do not re-run or re-audit things already verified.
4. **No reports.** When a step ends, reply in at most 3 lines (done / deleted / gate result).
   No documents, no lists, no design notes unless the plan asks for one.
5. **This is development; code and data are disposable.** Anything unclear, unused, duplicated,
   odd or half-finished: delete or simplify it. Do not ask and do not report it. Only the
   protected features in §6 are exempt. **Rewrite, do not patch:** if something keeps causing
   problems, or a second fix attempt fails, delete it and write it again cleanly. Patch only
   when the fix is small and obvious. Never keep two versions (old Float and new Int columns,
   old and new components) side by side.
6. Work only on the current step in `docs/MASTER_PLAN.md`. New ideas go to `docs/BACKLOG.md`
   (one line). Do not stop for questions mid-step unless the "ask first" list applies.

**Ask the owner first before:** changing the brand, adding a paid service or new payment
provider, running a DB reset against anything that might be production, or skipping a gate.
For any other missing decision, choose the simplest default that fits this file, add a line
`ASSUMED: ...` to `docs/BACKLOG.md`, and continue. Do not stop to ask.

---

## 2. Non-negotiable rules

1. **One owner per concept** (prices, availability, booking rules, roles, translations).
2. **The server decides money.** Totals, fees, discounts, commissions are computed
   server-side from the database. Client numbers are display only.
3. **Money is integer minor units + ISO currency** for everything you create or touch.
4. **No fake data anywhere users can see:** no invented reviews, ratings, "X booked today",
   "only N left" (unless real capacity), countdowns, or fake "verified" claims. This includes
   hardcoded rating badges (such as "4.9/5"), "verified" labels, and promises ("instant
   confirmation", "flexible cancellation", "24/7 support") that are not backed by data or settings.
5. **Nothing business-specific hardcoded in UI:** prices, fees, destinations, badges,
   currencies, policies, payment methods come from the database or typed config.
6. **Fail closed.** Every route touching user, supplier, affiliate or admin data checks
   session AND role on the server.
7. **Idempotency** on every reservation and payment start, enforced by a unique key.
8. **Overbooking is impossible:** capacity is checked and updated atomically in one
   transaction.
9. **Reviews only from completed bookings.** No imported or generated reviews.
10. **Admin controls everything visible** (§5). Hardcoding visible text, images, links or
    menu items is a bug.
11. **No dead code.** No `TODO` without a `BACKLOG.md` id, no `console.log`, no unjustified
    `any` or `@ts-ignore`.

**Banned strings** (`scripts/check-banned.mjs` already enforces most; extend it): `Talago Tours`,
`SYNTH`, `lorem`, `fake`, `Add to Cart`, `/partner/`, `graphify`, `antigravity`; and in UI
code and `src/locales`: hardcoded country or city names (`Egypt`, `Hurghada`, `Cairo`,
`Red Sea`, …). Place names belong in data, not in copy.

---

## 3. Structure and canonical owners (keep; extend)

Four app shells under `src/app/`: traveler `(public)`, `(supplier)`, `(affiliate)`, `(admin)`.
A shell must never import from another shell. Shared UI lives in `src/components/` and
shared logic in `src/lib`, `src/server`, `src/utils`. Verify exact paths with a search;
these are the owners to extend:

| Responsibility | Owner |
|---|---|
| Auth, sessions, roles | `src/server/auth.ts`, `src/context/AuthContext.tsx`, `api/auth/*` |
| Booking + payment start | `src/app/api/checkout/initialize/route.ts` |
| Pricing | `src/utils/priceCalculator.ts` |
| Capacity | `src/utils/capacityEngine.ts` |
| Notifications | `src/utils/notificationDispatcher.ts` |
| AI | `src/lib/ai-router.ts` |
| Listing editor | `src/components/admin/UnifiedTourEditor.tsx` (grows into the type-based forms) |
| Media | `src/app/(admin)/admin/media`, `MediaAsset` |
| DB | `src/lib/prisma.ts`, `prisma/schema.prisma` |

The `Tour` model is the listing entity. Grow it in place (types, stay fields, per-listing
payment methods, booking questions). Do not create a parallel `Listing` table. A single
mechanical rename `Tour` → `Listing` is allowed once, at the end of plan step 2.

Roles: `TRAVELER`, `SUPPLIER`, `AFFILIATE`, `ADMIN`. One user may hold several roles.
Every admin mutation writes an audit log entry.

---

## 4. Domain rules

- **Listing types.** Experience types `TRIP|TOUR|TRANSFER|SERVICE`; stay types are data.
  Type-specific fields live in a typed spec validated with zod.
- **Stays:** units (a hotel has several unit types with a quantity; a home has one),
  nightly price, cleaning fee, check-in/out times, min/max nights, house rules, amenities,
  per-night availability, iCal import/export, `INSTANT` or `REQUEST` booking mode.
- **Experiences:** date/time departures with shared capacity, guest categories, pickup or
  meeting point, itinerary, inclusions, add-ons. Transfers: route, vehicle class, price per
  vehicle, one-way or round trip. Services: per session or per unit.
- **Payment methods per listing:** `fullOnline`, `deposit`, `payOnArrival`. At least one
  enabled; admin can force-disable any. The deposit percentage comes from admin settings
  (linked to or independent of commission, see §0), never from the supplier.
- **Settlement:** for every booking the server computes what the traveler paid online, what is
  due on arrival, the platform fee, the affiliate commission and the supplier net, and from
  that who owes whom (for example, an independent deposit smaller than the commission means
  the supplier owes the platform the difference). Payouts and statements use this ledger.
- **Destinations:** hierarchy country → region → city, each with an `enabled` switch.
- **Channels:** every booking records its source (direct, affiliate, manual, and external
  platforms such as Viator or GetYourGuide) so manual channel bookings consume the same
  capacity.
- **Cancellation** is a policy attached to the listing, rendered to travelers from data.

---

## 5. Admin controls everything

From the Admin app, with no deploy, an admin can change every word, image, link, menu,
email/notification text, price and rule, and open or close portals, verticals and countries.
**Do this by extending what already exists** (`/admin/content`, `homepage_sections`,
`banners`, `content_pages`, notification templates, media gallery, settings, `ai_providers`),
not by building a new CMS. Required:
- **Text overrides:** every UI string has a key; a database value (when published)
  overrides the locale-file default; the site always renders from defaults if the database is
  unavailable. Edit per language; show missing translations; AI can translate.
- **Live edit** of text and images on the real page is a goal, not a prerequisite.
- Pages and homepage sections reorderable, hideable, schedulable; menus editable.
- Images through one media gallery with folders, replace-in-place, usage warning on delete.
- Draft → publish with history and rollback for text and pages.
- Admin cannot break the site: validation (required variables, length, contrast), safe
  defaults, no raw scripts in rich text.
- Code-only: auth and security logic, payment signature verification, the DB schema, the
  money algorithm (its inputs are admin data), and the Admin app's own UI text.

**Admin sidebar stays short** (target ≤ 8 top-level items): Dashboard, Listings
(Experiences / Stays tabs), Bookings, Marketplace (suppliers, affiliates, payouts), Content
(text, pages, blog, media), Operations, Messages & Notifications, Settings. Header and footer
for travelers stay minimal.

---

## 6. Protected features (never delete; fix or extend)

AI assistant (translate, write, create, import; provider keys in Admin Settings, encrypted,
draft-only output, never invents facts) · Paste Import (text → listing with exact order and
steps) · Email + password, Google, magic link, Telegram and phone/WhatsApp sign-in · booking chat, pre-booking
messages and Q&A · notification system (events → channels, templates) · media gallery with
folders · the current visual design language · every existing Admin capability (extend or mark
"retired by owner" in `docs/PROTECTED_FEATURES.md`). Their smoke tests in
`e2e/protected-features-smoke.spec.ts` must stay green.

---

## 7. Security

Admin access uses named accounts with the `ADMIN` role (a shared admin token is for local and
test use only, never production). Env vars validated at boot; secrets never in client code or logs; HMAC-verified idempotent
payment webhooks; rate limits on auth, OTP, inquiry and checkout; validated uploads; private
KYC storage with signed URLs; no PII in logs. **Supabase:** Row Level Security stays enabled on
every table and the anon key reads nothing (remove any anon SELECT policy); all data goes
through the server.

---

## 8. UI

Keep the current visual design. Fix structure, not looks. Tailwind with shared tokens; mobile
first; RTL-safe (logical properties); loading, empty and error states on every screen; AA
contrast. Traveler header: logo, Experiences, Stays, language/currency, sign-in/account, and a
"Become a partner" link. Footer: short and global (company, support, legal, partners,
language/currency). The legal line comes from the company profile in Admin (legal name, founded year,
registration and tax numbers, licenses, address, contact). Show `© {founded year}–{current year}
{legal name}` when set, otherwise `© {current year} Talago`. Never hardcoded in code.
`/experiences` and `/stays` are two distinct pages, each with its own headline, copy and search
fields (stays search by dates and guests). One route family per vertical: `/experiences` and `/stays`. No duplicate
or chained pages, no cart.

Language: admin chooses enabled languages. Tier 1 translated and reviewed: `en`, `ar`, `ru`,
`de`, `pl`. Others fall back to English and stay hidden until reviewed.

---

## 9. Gates and git

Full `npm run check` (tsc, eslint, check-banned, knip, check-i18n, vitest, build, protected
smoke tests) runs at the END of each plan step, plus the few e2e flows the step lists. Branch
per step, small conventional commits, never commit `.env`, backups or dumps, merge only after
the end-of-step gate is green. Never weaken a test to get green.

---

## 10. Cleanup and reset guard

Talago is pre-production and the catalog data is disposable. Delete, do not archive:
dead routes and components, duplicated systems, unused models, unused dependencies, unused
locale keys, any scraped or third-party catalog data, and any code that does not serve §0.
**Keep** git history, working infrastructure (Supabase project, Paymob test credentials,
hosting), `SystemSetting` configuration (AI key pool, notification templates, company profile,
languages), storage bucket files, and everything in §6.

Destructive DB scripts call `scripts/assert-dev-db.mjs` first (non-production, Supabase
project ref equals `DEV_DB_PROJECT_REF`, `ALLOW_DB_RESET=true`, fresh JSON backup in
`backups/`). Before launch, schema changes may be destructive (`prisma db push` on the dev
project). After launch, migrations are additive and backward-compatible.

---

## 11. Done means

The step's checklist in `docs/MASTER_PLAN.md` is complete, the end-of-step gate is green, old
code replaced by new code is deleted, nothing hardcoded or fake was added, and every new
visible value has an Admin control.
