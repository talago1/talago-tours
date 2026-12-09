# Talago — Master Plan (lean)

Steps run in order. Each step ends with ONE full `npm run check` and a 3-line summary
(AGENTS.md §1). Run in batches: S3+S4 together, then S5+S6+S7 together, then S8. The owner
tests the running app between batches. Work on a branch per step. New ideas go to `docs/BACKLOG.md`.
Phase 0 (reset and baseline checks) is done. The old `phase/1a-schema` branch and
`docs/SCHEMA_V2.md` are abandoned: delete them. Current step: **S1**.

---

## S1 — Clean slate

Goal: a small, clean project with the right structure and an empty catalog. Do it in one
pass, no mid-step stops. Delete first, then fix.

- [ ] Delete branch `phase/1a-schema` and `docs/SCHEMA_V2.md`.
- [ ] Take a fresh JSON backup (`backups/`, gitignored), then wipe all catalog and business
      data: tours, availability and schedule rules, destinations, zones, blog posts, promo
      codes, redirects, bookings, customers, conversations, crew/fleet test data, newsletter
      test rows. **Keep** `SystemSetting` configuration (AI keys, notification templates,
      company profile, languages, payment settings) and storage files.
- [ ] Delete every scraped or third-party catalog file and script: `source_*.json`,
      snapshot and seed-raw catalog exports, their export scripts, anything under `research/`.
- [ ] Close security: remove anon SELECT policies on `Tour`, `Destination`, `Zone` (reroute
      any browser-side Supabase read through a server API first). Confirm the anon key reads
      nothing.
- [ ] Routes: one family per vertical. Remove the `/tours` family and any duplicate or chained
      page. Result: `/experiences`, `/experiences/[slug]`, `/stays`, `/stays/[slug]`. Fix the
      bug where one nav link opens two pages in sequence. No legacy redirects.
- [ ] Fold TRANSFER and SERVICE out of the top-level verticals in navigation, filters and
      copy: they become Experience types (data model change happens in S2).
- [ ] Remove every hardcoded country, city, currency or local-market phrase from components
      and `src/locales` (banned-strings gate). Copy becomes global.
- [ ] Simplify header, footer and Admin sidebar to AGENTS.md §5 and §8.
- [ ] Delete dead code, unused models, unused dependencies and unused locale keys (knip).
      Never delete anything in AGENTS.md §6; if unsure, keep and list it in the log.
- [ ] Write `docs/CLEANUP_LOG.md` (short: what was deleted, what was kept and why).

**Gate:** `npm run check` green, protected smoke tests green, `/experiences` and `/stays`
render an honest empty state, Admin loads.

---

## S2 — Data model, in place

Goal: the existing models grow to fit the product. No parallel tables.

- [ ] `Tour` (the listing entity) gets: `vertical` (`EXPERIENCE|STAY`), `experienceType`
      (`TRIP|TOUR|TRANSFER|SERVICE`) or `stayType`, a zod-validated per-type spec,
      `confirmationMode` (`INSTANT|REQUEST`), allowed payment methods (`fullOnline`,
      `deposit`, `payOnArrival`), cancellation policy, commission and deposit overrides,
      status (`DRAFT|PENDING|ACTIVE|SUSPENDED`), owner supplier.
- [ ] Per-listing **booking questions** (text, select, checkbox, date, phone; required flag)
      stored with the listing and rendered in booking step 1.
- [ ] Stays: unit types with quantity, nightly pricing, cleaning fee, check-in/out, min/max
      nights, per-night availability, booking dates and nights on `Booking`.
- [ ] Experiences: departures with shared capacity across variants/categories, guest
      categories, add-ons, pickup options; transfers (route, vehicle, one-way/round trip),
      services (per session/unit). Keep the atomic capacity update.
- [ ] Destinations: country → region → city, each with an `enabled` switch. Admin switches for
      portals (traveler, supplier, affiliate), verticals and countries (`SystemSetting` or
      a small flags table, whichever already exists).
- [ ] Commission and deposit percentages: platform, affiliate and deposit each with a global
      default plus per-supplier, per-affiliate, per-listing overrides. A **link switch**
      (global, supplier or listing scope): deposit % = commission %, or independent. All
      computed server-side.
- [ ] Settlement per booking: paid online, due on arrival, platform fee, affiliate commission,
      supplier net, and who owes whom. Payouts and supplier statements read from it.
- [ ] One payment provider interface (create, verify webhook, refund) with Paymob behind it.
- [ ] One base currency (admin setting, locked after the first booking); optional approximate
      display conversion with admin-managed rates; locked-rate conversion at checkout only if
      the provider cannot charge the base currency (store both amounts).
- [ ] Listing workflow `DRAFT → SUBMITTED → APPROVED/REJECTED → ACTIVE`, plus pending content
      revisions for edits to published listings (calendar and price edits apply immediately).
- [ ] Cancellation policy templates (admin) with supplier custom policies pending approval.
- [ ] Translations stored per language with status (`DRAFT`/`APPROVED`) and source language;
      fallback chain requested → English → source language.
- [ ] Request-to-book timeout (admin setting, default 24h): auto-decline, release capacity, notify.
- [ ] Payout records with statuses `REQUESTED → APPROVED → PAID/REJECTED` and a payment reference.
- [ ] Money: integer minor units + currency for the models you touch (listing prices,
      booking totals, payments, commissions, payouts). Update `priceCalculator` and
      checkout accordingly.
- [ ] Optional at the end: one mechanical rename `Tour` → `Listing`.

**Gate:** unit tests for pricing (experience and stay), capacity (last spot sells once),
payment-method rules, and deposit/commission/settlement in both linked and independent modes; `npm run check` green.

---

## S3 — Creation forms

Goal: simple, type-specific, step-by-step forms in Admin and Supplier (same components).

- [ ] **Money cleanup first:** delete every legacy Float/Decimal money column and its
      dual-write (`Tour`, `Booking`, `PromoCode`, `Zone`, `TripExpense`, `TourAvailability`).
      Editor, catalog, promo codes, zones and expenses use integer minor units only.
- [ ] **Auth rebuild (delete the old UI, write one clean `AuthPanel`)** used on `/auth`, the
      sign-in modal, supplier and affiliate registration, and booking step 1:
      email + password (normal password rules, strength hint, rate limits); Google with a clean
      consent experience (use Google Identity Services with Supabase `signInWithIdToken` so the
      database/Supabase domain is never shown; app name "Talago"); Telegram; magic link.
      Registration collects name, phone, email and an optional password; an existing email
      prompts sign-in. Verification is built but OFF in dev via `emailVerificationRequired` and
      `phoneVerificationRequired` flags; dev registration auto-confirms the email server-side.
      Email and WhatsApp senders are provider-ready (only API keys missing). Each method has an
      Admin on/off switch.

- [ ] Start screen: choose **Experience** or **Stay**, then the type
      (Trip / Tour / Transfer / Service, or Stay type).
- [ ] Experience wizard modeled on GetYourGuide / Viator / Tripadvisor: basics, location,
      description and highlights, photos, schedule and capacity, pricing and guest
      categories, pickup/meeting point, itinerary, included/excluded, requirements, cancellation,
      confirmation mode, **payment methods**, **booking questions**, add-ons. Type-specific
      steps for Transfer and Service.
- [ ] Stay wizard modeled on Airbnb / Booking / Expedia: property type, address and map,
      photos, description and amenities, units/rooms, house rules, check-in/out, pricing and
      fees, calendar and iCal, cancellation, booking mode (instant / request), payment methods,
      booking questions.
- [ ] Save draft at any step; submit-for-approval validation lists exactly what is missing.
      Admin approve / reject (with reason) / edit. After submit, AI generates translation drafts
      into the enabled languages for admin to review.
- [ ] Evolve `UnifiedTourEditor` into these wizards (do not keep two editors). Keep Paste
      Import and AI assist working for Experiences; add basic stay support to Paste Import.

**Gate:** create one listing of each type end to end in Admin and in Supplier; `npm run check`
green.

---

## S4 — Traveler app

- [ ] Home: global hero search (destination, dates, guests), Experiences and Stays entry points,
      shelves from real data (hidden when empty), destination cards.
- [ ] `/experiences`: type chips (Trips, Tours, Transfers, Services), filters, sort, map.
- [ ] `/stays`: Airbnb-style dates/guests search, filters (type, price, amenities, rooms), map.
- [ ] Listing pages: separate layouts for Experiences and Stays, sticky booking card,
      services/add-ons shown on the experience page, verified reviews, Q&A, cancellation policy.
- [ ] **Two-step booking** from the Book click: (1) details (sign-in with Google / magic link /
      Telegram, name, phone, email, listing questions), (2) payment methods enabled for the
      listing. Draft survives the sign-in redirect. Confirmation with QR and message.
- [ ] Account (bookings, tickets, messages, wishlist, loyalty), booking chat, notifications.
- [ ] Add the `ar` locale (Tier 1) with RTL layout; verify RTL on home, listing and booking.
- [ ] SEO basics: metadata, sitemap, structured data from real data only.

**Gate:** e2e: experience booking with each payment method, stay booking (instant and request),
sign-up at step 1; `npm run check` green.

---

## S5 — Supplier portal (one portal)

- [ ] Registration: choose Experiences, Stays or both; KYC upload; admin approves each
      capability. Portal navigation adapts to approved capabilities.
- [ ] Listings (shared wizards), calendar and pricing (iCal for stays), bookings (accept/decline
      for request mode, manifests), messages and inquiries, earnings and payout requests
      (paid manually by admin).

**Gate:** e2e: register as stays supplier, add experiences capability, create and publish a
listing of each kind (after admin approval).

---

## S6 — Affiliate portal

- [ ] Registration and approval, tracking links, quote builder with share, attribution on
      bookings, commissions (admin-set), payout requests. Commission reverses on refund.

**Gate:** e2e: referral link → booking → commission visible → refund reverses it.

---

## S7 — Admin control

- [ ] Switches: portals, verticals, countries. Approvals queue for suppliers, capabilities,
      listings, content revisions, custom cancellation policies and translations. Commission and
      deposit settings. Per-listing payment-method overrides.
- [ ] Base currency and rates, cancellation policy templates, request-to-book timeout.
- [ ] Payouts queue: approve, then mark paid with a reference; supplier and affiliate statements.
- [ ] Admin access via named `ADMIN` accounts with a permissions list; the shared admin token
      works only outside production.
- [ ] Content control per AGENTS.md §5 by extending existing screens: text overrides with
      per-language editing and AI translation, pages/sections, menus, banners, notification
      templates, media gallery with folders, draft → publish → rollback.
- [ ] Company profile in Admin Settings (legal name, founded year, registration and tax numbers,
      licenses, address, contact) feeds the footer, legal pages, invoices and emails.
- [ ] Admin parity: every capability in `docs/PROTECTED_FEATURES.md` exists or is marked
      "retired by owner".

**Gate:** e2e: edit a text → publish → visible in the right language → rollback; close a
portal → it becomes unavailable; `npm run check` green.

---

## S8 — Launch readiness

- [ ] Legal: terms (marketplace role and supplier responsibility), privacy, cancellation and
      refund policy; have a lawyer review them for each target market before launch.
- [ ] Security review, `npm audit`, live payment test with small amounts, webhook replay test.
- [ ] Monitoring, backups with a restore drill, staging that mirrors production.
- [ ] Switch to `prisma migrate` with a baseline; additive-only after launch.
- [ ] Performance and accessibility pass; email and notification templates in Tier-1 languages.
- [ ] Owner sign-off on staging, then production deploy.
