# AGENTS.md — Talago Engineering Law

This is the ONLY agent instruction file in this repository. It overrides every other
instruction file, report, roadmap, or note. The current work plan lives in
`docs/MASTER_PLAN.md`. If this file and the plan conflict, this file wins.

---

## 0. Mission and brand

- The brand is **Talago**. Never "Talago Tours", "TALAGO TOURS", or "Talago Travel".
- Talago is a direct-booking marketplace for experiences (tours, activities), stays,
  transfers and services, starting from Egypt's Red Sea and built to be
  destination-agnostic.
- Talago is NOT in production yet. The database holds no real customer data.
  Cleaning, wiping and rebuilding is allowed and expected (see section 11).
- Talago already sells on Viator, GetYourGuide, Tripster, Sputnik8 and Tripadvisor.
  This site is the brand's own direct channel. The system must treat those platforms
  as booking **channels** that consume the same inventory (see section 5).
- Four apps, one platform:
  1. **Traveler app** `/` — discovery and booking.
  2. **Supplier app** `/supplier` — hosts, operators, fleets, service providers.
  3. **Affiliate app** `/affiliate` — travel agents and referral partners.
  4. **Admin app** `/admin` — operations, finance, governance.

---

## 1. Working protocol (follow in this order, every task)

1. Read this file, then `docs/MASTER_PLAN.md`. Find the **current phase**. Work only on it.
2. Check which skills are installed in your environment. Use them where they fit
   (a frontend/UI design skill before building any screen; a testing skill before
   writing tests). Do not install new skills unless a task cannot be done without one.
3. Before building something, search the repo for an existing owner of that
   responsibility (section 4). Extend it. Never create a second one.
4. Make the change in small commits on a phase branch.
5. Run all gates (section 9). A task is not done until every gate is green.
6. If you discover a new problem or idea outside the current task, append it to
   `docs/BACKLOG.md` (one line) and keep going. **Do not fix it now.**
7. At the end of each phase write a short entry in `docs/CHANGELOG.md`
   (what changed, what was deleted, gate results). No long reports.

### Stop and ask the owner before:
- Changing the brand name, palette, or logo defaults.
- Adding a paid third-party service or a new payment provider.
- Running any DB reset against a URL that is not clearly local/dev (see section 11).
- Skipping a gate.

---

## 2. Non-negotiable rules

1. **One source of truth per concept.** Prices, availability, capacity, booking rules,
   roles, translations, currencies: each has exactly one owner module.
2. **The server decides money.** Totals, taxes, fees, discounts, loyalty redemption
   and commissions are computed server-side from the database. Client totals are
   display-only and never trusted.
3. **Money is stored as integer minor units** plus an ISO currency code. Never floats.
4. **No fake data in any user-visible surface.** No invented ratings, reviews,
   review counts, "X people booked today", "Only N left" (unless computed from real
   capacity), "Best price guaranteed" (unless a real policy page exists), countdown
   timers, or stock photos presented as real.
5. **No hardcoded business values in UI components** (prices, fees, pickup zones,
   cancellation terms, badges, currencies, destinations). They come from the database
   or from typed config.
6. **No silent failure.** Every API route validates input (zod), returns typed errors,
   and logs server-side without PII.
7. **Fail closed.** Any route that touches user, supplier, affiliate or admin data
   verifies session AND role server-side. Hiding a button is not authorization.
8. **Idempotency** on every payment and reservation initiation, enforced by a unique
   DB key.
9. **Overbooking is impossible.** Capacity is checked and decremented inside one
   transaction. Sold-out is a database fact.
10. **Leave no dead code.** If you replace something, delete the old one in the same PR.
11. **Admin controls everything the user can see or feel** (section 5A). If a traveler,
    supplier or affiliate can read it, see it, click it, or feel it move, an admin can
    change it from the Admin UI without a deploy. Hardcoding a visible word, image,
    link, color, menu item, email text, or animation is a bug.

---

## 3. Banned words, patterns, and the grep gate

Create `scripts/check-banned.mjs` and wire it into `npm run check`. It must fail the
build if any of these appear in `src/`, `prisma/`, `e2e/`, `public/`, `docs/` (except
`docs/CHANGELOG.md` and `docs/BACKLOG.md`):

| Banned | Why |
|---|---|
| `Talago Tours`, `TALAGO TOURS`, `Talago Travel` (case-insensitive) | Brand is "Talago" |
| `SYNTH`, `synthetic`, `lorem`, `placeholder review`, `fake` | No fake data |
| `Add to Cart`, `Trip Cart`, `ShoppingBag`, `useCart` | Cart removed |
| `graphify`, `antigravity`, `gemini.md`, `.cursorrules` | Legacy tooling removed |
| `TODO`, `FIXME`, `HACK` (without a `BACKLOG.md` ID, e.g. `TODO(B-123)`) | No orphan debt |
| `console.log` in `src/` (use the logger) | Clean logs |
| `any`, `@ts-ignore`, `@ts-expect-error` without a justification comment | Strict typing |
| `localStorage` for anything other than UI preferences | No business state client-side |
| `/partner/` route references | Replaced by `/supplier` |
| Literal user-facing text in Traveler/Supplier/Affiliate JSX, hardcoded colors, image URLs, menu items or email bodies | Must come from the Content Studio (§5A) |

Also banned in code review: copy that claims awards, certifications, safety records,
guide qualifications, or "verified" status that is not backed by a database field and
an admin verification record.

---

## 4. Architecture and ownership

**One Next.js 14 (App Router) codebase, four app shells, strict module boundaries.**
Subdomain-ready: `talago.com`, `supplier.`, `partners.`, `admin.` must be mappable by
middleware rewrite later without moving code.

```
src/
  app/
    (traveler)/      # shell: traveler header/footer/mobile nav
    (supplier)/supplier/
    (affiliate)/affiliate/
    (admin)/admin/
    api/             # thin HTTP layer only; calls domain services
  modules/           # DOMAIN LOGIC, framework-free where possible
    catalog/         # listings, destinations, categories, variants
    pricing/         # the ONLY place prices/fees/taxes/discounts are computed
    availability/    # calendars, departures, capacity
    booking/         # booking lifecycle, idempotency, channels
    payments/        # Paymob, deposits, cash-on-arrival, webhooks, refunds
    pickup/          # zones, fees, times, meeting points
    reviews/         # verified-booking reviews only
    loyalty/
    affiliate/       # tracking, attribution, commissions, payouts
    suppliers/       # onboarding, KYC, payouts
    messaging/       # booking conversations, pre-booking inquiries
    notifications/   # email / WhatsApp / in-app
    identity/        # auth, sessions, roles, permissions
    content/         # strings, pages, blocks, menus, templates, media, versions (§5A)
    settings/        # theme, motion, feature flags, site settings, SEO, redirects
    ai/              # provider gateway, translate, write, listing import (§5B)
    i18n/
  ui/                # shared design system (tokens, primitives, patterns)
  lib/               # prisma client, logger, env validation, utils
```

**Import rules (enforce with `eslint-plugin-boundaries` or equivalent; CI fails on violation):**
- An app shell may import from `modules/*`, `ui/`, `lib/` and its own folder only.
- An app shell must NEVER import from another app shell.
- `modules/*` must not import from `app/` or `ui/`.
- Only `modules/pricing` computes money. Only `modules/availability` + `modules/booking`
  mutate capacity. Only `modules/identity` decides authorization.

**Canonical owners** (extend, never duplicate):

| Responsibility | Owner |
|---|---|
| Auth/session/roles | `modules/identity` (Supabase Auth + signed JWT cookie) |
| Pricing | `modules/pricing` |
| Capacity/availability | `modules/availability` |
| Booking + idempotency | `modules/booking` |
| Payment + webhooks | `modules/payments` |
| Translations | `src/locales/` via `modules/i18n` |
| DB access | `src/lib/prisma.ts`, `prisma/schema.prisma` |
| Design tokens | `src/ui/tokens` |

**Roles (RBAC, enforced server-side):** `TRAVELER`, `SUPPLIER`, `AFFILIATE`,
`ADMIN` (with sub-permissions: `OPS`, `FINANCE`, `CONTENT`, `SUPPORT`, `SUPER`).
Every admin mutation writes an `AuditLog` row (who, what, before, after, when).

---

## 5. Domain rules

**Verticals:** `EXPERIENCE`, `STAY`, `TRANSFER`, `SERVICE`. All four exist in the data
model from day one. Their public availability is controlled by feature flags (see the
plan for which phase enables each). A disabled vertical has no routes in navigation,
no sitemap entries, and no empty pages.

**One unified listing editor.** There is no "quick create" vs "full create". One Create
and one Edit experience; essential fields first, "Save draft" anytime, advanced sections
collapsed. One listing = one complete configuration.

**Variants, not duplicates.** Standard / VIP / Private / Morning / Sunset are variants of
one listing, each with its own price, capacity, inclusions and cancellation policy.
Two listings with the same itinerary are a bug.

**Location model.** Country → Region → City → Area, with lat/lng and timezone. Departure
city and destination are separate fields ("Cairo Pyramids from Hurghada" has
destination = Giza/Cairo, departure = Hurghada). No Egypt-specific types in the
schema. Egypt is data.

**Pickup is never assumed.** Modes: none, meeting point, hotel, airport, port, station,
private address. Zones, fees and windows are data per listing, with tenant-level
defaults that can be overridden.

**Channels.** Every booking has `source` (`DIRECT`, `VIATOR`, `GETYOURGUIDE`,
`TRIPSTER`, `SPUTNIK8`, `TRIPADVISOR`, `AFFILIATE`, `MANUAL`) and an optional
`externalReference`. Admin and supplier can enter channel bookings manually so they
consume capacity and appear in operations (manifests, crew, vehicles). Commission rates
are configurable per channel. Never build a second inventory for channels.

**Reviews:** created only from a completed booking, by the booking's traveler,
through a post-trip email/in-app prompt. Admin may moderate but never create reviews.
No imported, seeded or generated reviews. Aggregate ratings are computed, never stored
as a typed-in number.

**Cancellation and refunds** are policy objects attached to listings or variants, and
are rendered to travelers from that data. Refund execution is logged.

**Loyalty:** points ledger (append-only), never a mutable balance column as the source
of truth.

---

## 5A. Admin controls everything (Content Studio)

**Principle:** from the Admin app, with no deploy, an admin can change every word,
image, link, number, color, layout, menu, email, rule and animation setting that
appears in the Traveler, Supplier and Affiliate apps. The default answer to "should this
be editable?" is **yes**.

**Code-only by design (the only exclusions):** authentication and security logic,
payment signature verification, the database schema, the money-calculation algorithm
(its *inputs* are all admin-editable; the algorithm is not), validation rules (their
*messages* are editable), and the Admin app's own UI strings (so an admin can never
lock themselves out of the tool that fixes the site).

**What must be admin-controlled (build each as data, never constants):**

1. **Every UI string, in every locale.** Each string has a key (`scope.page.element`).
   Locale files in `src/locales/` are only the *defaults and seed*. DB table
   `ContentString(key, locale, value, status, version)` overrides them. `t(key)`
   resolves: published DB override → locale default → English → never a raw key in
   production. Rich text allows only sanitized markup (bold, italic, link, list); no raw
   HTML or scripts. Interpolation variables (`{price}`, `{count}`) are validated: an
   edit that removes a required variable is rejected.
2. **Live Edit mode.** An admin toggles "Edit mode" on the real site. Every editable
   text, image, link and block is highlighted; click opens a side panel to edit per
   locale; changes save as drafts and can be previewed before publishing. Implement
   with wrapper components (`<Text k="..."/>`, `<Img slot="..."/>`, `<Link slot="..."/>`)
   that render normal output for visitors and add `data-content-key` for admins only.
   Components never render literal user-facing text.
3. **Content Manager.** One searchable table of all keys: filter by app, page, locale,
   missing translation, recently changed; bulk edit; CSV/JSON import and export; max
   length hints; "where is this used" links.
4. **Page builder.** Pages (home, destination, category, static, landing) are ordered
   lists of typed **Blocks** from a registry: hero, search, listing shelf, destination
   grid, banner, promo, trust/how-it-works, FAQ, rich text, gallery, CTA, newsletter,
   blog list, review highlights, partner logos, and more. Each block declares a zod
   schema; the admin form is generated from it. Admin can add, remove, reorder, hide,
   schedule, and target blocks by locale/country/device. Data-bound blocks (shelves)
   choose a *rule* (category, destination, tag, manual pick), never hardcoded IDs.
5. **Navigation.** Header, footer, mobile nav, mega-menus, social links and legal
   links, per app and per locale, all data.
6. **Theme and brand.** Colors, fonts (from a curated list), radius, shadow, density,
   logo, favicon, default share image. Live preview. Saving is blocked if text/background
   pairs fail WCAG AA.
7. **Motion.** Animation presets (`none` / `subtle` / `standard`) globally and per block;
   durations, hover effects, page transitions on/off. Every animation honors
   `prefers-reduced-motion` regardless of admin settings.
8. **Messaging templates.** Every email, WhatsApp message, in-app notification and
   voucher/ticket text, per locale, with variables, preview and test-send.
9. **SEO and routing.** Per page and locale: title, description, share image,
   canonical, robots, schema toggles. Slug management, 301 redirects manager, sitemap
   include/exclude, robots rules, hreflang.
10. **Business rules.** Prices, price rules, fees, taxes, badges, cancellation
    policies, pickup defaults, loyalty tiers and earn rates, commissions, promo codes,
    currencies, enabled languages, vertical flags, booking rules, checkout questions,
    field labels and required flags, limits.
11. **Media library / image gallery** (full spec in §5B.8).
12. **Static and legal pages** with version history.
13. **Forms and microcopy:** labels, placeholders, help texts, empty states, error and
    validation messages, buttons.
14. **Announcement bar, banners, popups, cookie banner, maintenance page.**

**Safety rails (an admin must not be able to break the site):**
- Draft → preview (shareable preview link) → publish, with optional scheduling.
- Every change is versioned with one-click rollback per key, per page, and per
  whole-site snapshot. Every change writes an `AuditLog` row.
- Permissions: `CONTENT` edits copy and pages; `SUPER` edits theme, flags, legal pages
  and templates. Legal pages may require a second approver.
- Validation at publish: required variables, length limits, contrast, broken links,
  missing alt text, missing Tier-1 translations (flagged; fallback applies).
- Every piece of content has a code-defined default and the site renders from those if
  content tables are empty or unreachable. The site never shows blank or broken
  content because of a CMS failure.

**Performance rules:** content is read through one cached server-side loader per page
with tag-based revalidation; publishing triggers `revalidateTag`. No client-side
waterfalls to fetch copy, no flash of default content, no extra round trip per string.

**Developer rules:**
- New UI uses the content wrappers and registered blocks. A lint rule
  (`no-literal-string` for Traveler, Supplier and Affiliate code) fails on literal
  user-facing text in JSX.
- Every new visible value ships together with its admin control and a default.
- Admin editing never bypasses server validation or the pricing module.

---

## 5B. Protected features (never delete, always preserve and improve)

These features already exist in the project and are core to how the team runs Talago.
The cleanup in §11 must not damage them. If you cannot find one in the code, tell the
owner instead of rebuilding it from scratch silently.

**Before deleting anything (Phase 0), create `docs/PROTECTED_FEATURES.md`:** for each
feature below list entry points, files, DB models, settings keys, env vars, and the
smoke test that proves it works. Write those smoke tests first and keep them green
through every phase.

### 5B.1 AI assistant in the Admin app
One provider-agnostic gateway in `modules/ai`. Tasks: **translate**, **write** (copy for
any text field), **create** (generate a listing draft), **import** (see 5B.2), and
**improve/shorten/rewrite** on any text field in the listing editor, Live Edit and
Content Studio.
- **Keys live in Admin Settings** (per provider), not in code. Keep the existing key pool
  with multi-provider fallback (Gemini, Groq, OpenRouter, DeepSeek today); new providers
  are added as adapters behind the same interface. Store encrypted at rest (AES-GCM with a master key from env), server-side
  only, never returned to the browser (show masked value), `SUPER` role only, with a
  "Test connection" button, every change in `AuditLog`. Keys never appear in logs,
  client bundles, error messages or prompts.
- The admin picks the provider and model per task. If no key is configured, AI buttons
  show a clear "Add an API key in Settings" state; the rest of the system keeps working.
- **Controls:** monthly spend cap, per-user rate limit, per-task logging in `AiJob`
  (task, provider, model, tokens, cost, status, user, target object).
- **Human in the loop:** AI output is always written as a **draft**, never auto-published,
  with a diff against the current value, an "AI-generated" marker, and an Approve action.
- **Never invent facts.** The AI must not make up prices, times, inclusions, safety
  claims, guide qualifications, awards or review content (§2 rule 4). Missing
  information is returned as `null` and shown as "Needs review", not guessed.
- **Untrusted input.** Text the admin pastes or content fetched from elsewhere is data,
  not instructions. Validate every AI response with zod, sanitize rich text, and give AI
  no tools beyond "write a draft".
- **Translation rules:** preserve `{variables}`, HTML-safe markup, brand and place names
  through an editable **glossary** (Talago, Hurghada, Marsa Alam…), respect field
  length limits, keep a translation memory to avoid re-paying for identical strings,
  mark each translation `AI` or `Reviewed`. Actions: translate one field, translate all
  missing keys, translate a whole listing to all Tier-1 locales. A brand-voice guide
  (editable in Settings) is included in writing prompts.

### 5B.2 Paste Import (text → complete listing)
The admin pastes the full text of a trip (for example copied from our own listing on
Viator, GetYourGuide, Tripster, Sputnik8, or from a document) and the system fills the
unified listing editor.
- **Preserve structure exactly:** same order, same steps, same wording. Itinerary steps,
  highlights, included/excluded lists, requirements, pickup details, cancellation text,
  languages, durations and price tiers keep their original sequence.
- Two engines behind one screen: a **deterministic parser** for the official Talago
  text template (a downloadable template the admin can copy), and an **AI-assisted
  mapper** for free text.
- **Preview before creating:** side-by-side original text vs. mapped fields, with
  per-field confidence and a panel of text that could not be mapped. The admin fixes
  anything, then creates a `DRAFT` listing in the same unified editor.
- Then one click: "Translate to all Tier-1 locales".
- Also keep **JSON export/import** of a complete listing and **CSV bulk import** for
  catalogs, using the same validation as the editor.
- Images and media are added separately through the Media Library.
- Show a reminder that imported text must be content Talago owns or may use.

### 5B.3 Sign-in methods (Supabase Auth)
All three stay: **Google**, **Magic link** (sent to any email address), and
**Telegram**, plus the existing **Phone/WhatsApp OTP**. Admin can enable/disable each method and edit its copy from the Content
Studio. One session model (signed JWT cookie), one `identity` module. No password-only
flow unless the owner asks.

### 5B.4 Light sign-up at the Book click
A visitor browses prices and availability without an account. On **Book** the booking
is held in a persistent draft and a small sheet asks only for what is needed to sign in
(choose Google / magic link / Telegram; name and WhatsApp/phone are collected on the
details step). After authentication the traveler lands back in the same booking step
with the draft intact. Never lose a draft across the auth redirect.

### 5B.5 Booking chat and pre-booking messaging
Inspired by Sputnik8 and kept: a conversation per booking between traveler and
operator/supplier, plus pre-booking "Message host/operator" and "Ask a question".
Unread counts, attachments (validated), in-app + email/Telegram notification on new
message, admin oversight and moderation, automatic system messages (confirmation, pickup
time, reminders) from admin-editable templates, and an AI "translate this message"
button for staff.

### 5B.6 Notification system
Every event (new booking, payment, cancellation, new message, review request, payout,
KYC decision, low capacity) goes through `modules/notifications` and an **event → channel
matrix** editable in Admin. Preserve whichever channels exist today (in-app center,
email, Telegram, and web push if present). Travelers and suppliers have per-channel
preferences. Templates are editable per locale (§5A).

### 5B.7 The team's chosen presentation
The listing, search and booking layouts the team designed are intentional choices. In
Phase 0 capture screenshots of the key traveler pages (home, search, listing, booking,
confirmation, account) into `docs/design-system/reference/`. Rebuild those layouts on
the new design system. Change a layout only with the owner's approval.

### 5B.8 Media gallery with folders
The Admin image gallery stays and becomes the single media system for the whole
platform. Required:
- **Folders** (nested), create / rename / move / delete, drag-and-drop between folders,
  breadcrumb navigation, grid and list views, search, tags, sort and filters (type,
  folder, unused, recently added).
- **Bulk upload** (drag many files, progress, retry), validation of type and size,
  metadata stripped, original kept.
- **Optimization:** automatic WebP/AVIF and responsive sizes via the storage/image
  pipeline; `next/image` everywhere; focal point per image for smart cropping.
- **Per-locale alt text and captions**, editable inline and by AI (§5B.1) as a draft.
- **Usage tracking:** every image shows where it is used (listing, block, theme, email,
  blog). Delete is blocked while in use, or offers "replace everywhere".
- **Replace file** while keeping the same asset and URL.
- **One picker component** used by every place that needs an image or video: listing
  editor, page blocks, theme/logo, banners, blog, templates, supplier uploads.
- Supplier uploads go to their own scoped folder; only Admin sees all folders.
- Storage provider (Supabase Storage or equivalent) behind one interface; private
  buckets for KYC and documents are separate and never appear in the gallery.
- Roles: `CONTENT` can manage the gallery; deletion and bulk delete are audited.

### 5B.9 Capability parity (new apps must be a superset of the old ones)
The existing Admin can do almost everything in the site without touching code. The
rebuild must not lose any of that power.
- In Phase 0, inventory **every screen, action, setting, filter, export and shortcut**
  of the current Admin into `docs/PROTECTED_FEATURES.md` under "Admin capabilities"
  (e.g. listings, bookings, destinations, reviews, blog, campaigns, promo codes,
  notifications, crew/fleet/QR scan, analytics, marketplace governance, Q&A, gallery,
  AI tools, settings).
- Every capability must exist in the new Admin, or be explicitly marked
  "retired by owner" in that file. Nothing is dropped silently.
- The same rule applies to the **Traveler, Supplier and Affiliate** apps. Before their
  phases start, inventory every existing screen and action (traveler account, tickets and
  QR, wishlist, loyalty; supplier calendar, iCal sync, KYC, inquiries; affiliate links,
  quote builder, QR, commissions, payout requests) and keep parity the same way.
- The existing `/admin/content` homepage collections and sections editor is the seed of
  the Content Studio. Evolve it; do not discard it.
- A parity checklist is part of each app's phase exit gate.

---

## 6. Security and data protection

- Secrets only via env vars; validate all env vars at boot with zod (`src/lib/env.ts`);
  the app must refuse to start with missing/invalid config.
- Verify Paymob webhooks with HMAC; process each webhook idempotently.
- Rate-limit auth, OTP, inquiry, and checkout routes.
- Uploads: validate type and size, strip metadata, serve via the storage provider.
- KYC documents are private, signed-URL access only, admin-role gated.
- Logs contain no PII (no emails, phones, passport/ID numbers, card data).
- Security headers and a CSP configured in `next.config`.
- Dependency hygiene: no unused deps; run `npm audit` and resolve high/critical issues.

---

## 7. UI, brand and design system

- Tailwind only, driven by tokens in `src/ui/tokens`. No raw hex colors, no ad-hoc
  pixel values in components.
- Default brand tokens (owner may change these; change them in ONE place):
  Deep Sea `#0A3D4A`, Reef Teal `#12A0A0`, Sand `#F4EBDD`, Coral accent `#FF6B4A`,
  Ink `#10222A`. All text/background pairs must pass WCAG AA.
- One type scale, one spacing scale, one radius scale, one shadow scale, one icon set
  (`lucide-react`).
- Build the primitives once: Button, Input, Select, DatePicker/Calendar, Badge, Card,
  Modal/Sheet, Tabs, Toast, Skeleton, EmptyState, PriceBlock, RatingStars, Gallery,
  MapView. Pages compose primitives; pages do not restyle them.
- Every screen ships with loading, empty, error and success states.
- Mobile first. Traveler app targets 360px width up. Touch targets ≥ 44px.
- RTL is a first-class citizen: use logical properties (`ms-*`, `ps-*`, `start`/`end`)
  everywhere. No `left`/`right` for layout.
- Performance budget (traveler app): LCP < 2.5s on mobile 4G, CLS < 0.1. Images via
  `next/image` with real alt text; no random demo images.
- Each app has its own shell, navigation and personality but the same tokens and
  primitives. Traveler: warm, photographic, trust-forward. Supplier/Affiliate/Admin:
  dense, calm, data-first.
- Copy voice: clear, specific, honest, no hype. Prices shown as the total the traveler
  pays, with fees included or explicitly itemised before checkout.

---

## 8. Localization

- **Tier 1 (fully translated, reviewed, shown in the switcher):** `en`, `ru`, `de`,
  `pl`, `ar` (RTL).
- **Tier 2 (kept in the codebase, hidden from the switcher until reviewed):** `uk`,
  `fr`, `it`, `es`. They fall back to English per key, never show raw keys.
- Listing content (title, description, itinerary) is stored per locale in the database
  with an English fallback. UI strings live in `src/locales/`.
- A script checks key parity across Tier-1 locales and fails on missing keys or
  hardcoded English strings in components.
- Locale files are defaults only; published DB content overrides them (§5A). Admin edits
  copy per locale from the Content Studio; Tier-1 locales flag missing translations.
- Dates, numbers and currencies use `Intl` with the active locale. Base currency EUR/USD
  configurable; display currency selectable; conversion rates come from a single table.

---

## 9. Quality gates (all must pass before any merge or push)

```
npm run check
```

`check` must run, in order:
1. `tsc --noEmit` (0 errors)
2. `eslint . --max-warnings 0` (includes boundary rules)
3. `node scripts/check-banned.mjs`
4. `knip` (no unused files, exports or dependencies)
5. `node scripts/check-i18n.mjs`
6. `vitest run` (unit tests for pricing, availability, booking, payments)
7. `npm run build` (every route green)
8. `npx playwright test` (see required suites below)

**Required Playwright suites** (they are the definition of "it works"):
- Traveler: search → listing → date → guests → pickup → pay → confirmation → account shows booking.
- Idempotency: double-submit creates one booking. Capacity: last spot sells once.
- Supplier: onboarding → create listing → set calendar → receive booking → reply to inquiry.
- Affiliate: ref link → attributed booking → commission visible → payout request.
- Admin: create/edit listing in the unified editor → manage booking → refund → audit log entry.
- RBAC: each role is denied every other app's routes and APIs.
- Arabic RTL smoke test on traveler checkout.
- Protected features: AI translate/write/import with a **mocked provider** (draft only,
  variables preserved, missing keys handled); Paste Import preserves step order; each of
  the three sign-in methods completes; Book click → sign-in → back to the same draft;
  booking chat sends and notifies; notification matrix routes an event to the chosen
  channel.
- Media gallery: create nested folder → bulk upload → move → use in a listing → delete is
  blocked while in use → replace file keeps URL → alt text per locale.
- Content Studio: edit a string in Live Edit → preview → publish → visible in the right
  locale only → rollback restores it. Reorder/hide a home block. Edit a menu item, a
  theme color (AA-failing color is rejected), and an email template. Site renders
  defaults when content tables are empty.

Never weaken, skip or delete a test to get green. Fix the code.

---

## 10. Git discipline

- Branch per phase: `phase/<n>-<slug>`. Commits are small and conventional
  (`feat:`, `fix:`, `refactor:`, `chore:`, `test:`).
- Never push to `main` directly. A phase merges only when `npm run check` is green.
- Never commit `.env*`, DB dumps, snapshots, or `node_modules`.
- Generated artifacts (`graphify-out/`, `.next/`, `playwright-report/`) are gitignored
  or deleted.

---

## 11. Cleanup policy and the reset guard

Talago is pre-production. The owner has authorized deletion of all existing data and
all code that does not serve the plan.

**You MUST delete (not comment out, not archive):**
- All existing DB data: users, bookings, reviews, payments, conversations, test records.
- All `SYNTH-*` records and any seeded or generated reviews.
- All legacy redirects and compatibility shims (e.g. `/partner/*`). There are no
  production URLs to preserve.
- All dead routes, components, hooks, utils, API routes, Prisma models/fields,
  locale keys, images and dependencies reported by `knip`/`depcheck` — **except anything
  that belongs to a Protected Feature (§5B)**. `knip` output is a suggestion, never proof.
- All Quick-Create / duplicate listing editors.
- The cart feature remnants (if any).
- Graphify and every legacy agent tool/config: `graphify-out/`, graphify commands,
  `.agent*`, `GEMINI.md`, `CLAUDE.md`, `.cursorrules`, and any other agent instruction
  file except this one. Remove all mentions from `package.json` scripts and docs.
- `docs/archive/` entirely. Old audits, closure reports and legacy roadmaps are
  deleted; git history keeps them.
- Any doc that contradicts this file or the plan.

**Data scope of the wipe.** Delete *business/test data*: customer accounts and profiles,
bookings, payments, reviews, conversations and messages, notification logs, abandoned
checkouts, loyalty records, test suppliers/affiliates. **Do NOT wipe configuration and
content:** `SystemSetting` rows (AI key pool, notification settings/templates, company
profile, languages, exchange rates, `media_folders`), destinations and pickup zones,
content pages, blog posts, promo codes, media assets and **all files in storage
buckets** (`talago-tour-media`, `talago-media`). Keep admin access working throughout
(`ADMIN_API_TOKEN` today; a seeded SUPER admin once the Phase 1 User schema exists).
**Catalog tables** (`Tour`, schedule/availability tables, `Destination`, `Zone`,
`PromoCode`, `BlogPost`, `ExternalReviewProfile`) and **operational master data**
(`CrewMember`, `FleetAsset`) are exported to `prisma/seed/raw/` but stay in place until
Phase 1's baseline migration replaces the schema; clear only their transactional children
(assignments, expenses). Do not delete `uploaded_assets` until its references are migrated
into `MediaAsset`. Before wiping, print
the exact list of tables to be cleared and the tables to be kept, and wait for the
owner's confirmation.

**You MUST keep:**
- Git history.
- The tour/content knowledge already written (titles, descriptions, itineraries,
  inclusions, pickup notes, image assets) to re-use as seed content, after it is
  deduplicated into variants and corrected (section 5). Export it from the existing
  catalog snapshot into `prisma/seed/` BEFORE wiping.
- Working infrastructure (Supabase project, Paymob test credentials, hosting config).
- **Every Protected Feature in §5B**, including its provider keys settings, prompts,
  parsers, UI and tests. If one is broken, fix it. Never delete it to get green.

**Reset guard.** Create `scripts/assert-dev-db.mjs`. Every destructive DB script
(`reset`, `seed`, `wipe`) must call it first and abort unless:
- `NODE_ENV !== 'production'`, AND
- the `DATABASE_URL` is `localhost`/`127.0.0.1`, OR its **Supabase project ref** (the
  `postgres.<ref>` user segment) equals the owner-set `DEV_DB_PROJECT_REF`. Never allowlist
  a shared pooler hostname: it is the same host for every project in the region. AND
- the owner has set `ALLOW_DB_RESET=true` for that session.

Stop and ask the owner if the DB looks like production.

**Backup first.** Before any wipe, write a full JSON dump of every table to
`backups/pre-reset-<date>/` (gitignored) and verify row counts match. The reset script
refuses to run without a fresh dump.

**Migrations:** switch from `prisma db push` to `prisma migrate`. Start from one clean
baseline migration generated from the new schema. After launch, migrations are
additive and backward-compatible only.

---

## 12. Definition of done

A task is done only when:
1. It meets the acceptance criteria in `docs/MASTER_PLAN.md`.
2. `npm run check` is green.
3. Old code it replaced is deleted.
4. No banned pattern, hardcoded business value, or fake data was introduced.
5. Loading, empty and error states exist (UI work), and RTL + mobile were checked.
6. Every new visible text, image, link, color, menu item or animation has a default and
   an Admin control (§5A).
7. `docs/CHANGELOG.md` has the entry (end of phase).

Do not write sprawling summary reports. State what changed, what was deleted, and the
gate results, then stop.
