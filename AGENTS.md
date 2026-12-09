# AGENTS.md — TALAGO Engineering Constitution

This is the **sole authoritative** development policy for **TALAGO** (never "Talago Tours", never separate brands).

---

## 1. Product & Domain Separation (Mandatory)

TALAGO is ONE brand with **two independent commercial domains**:

1. **Experiences (`experiences`)** — Tours, excursions, activities, adventures, water/cultural/historical experiences, tourist services.
   - Flow: Discover → Search → Experience Details → Date/Participants → 2-Step Booking → Confirmation.
2. **Stays & Property Marketplace (`stays`)** — Apartments, studios, rooms, hotels, villas, chalets, holiday homes:
   - **Short-Term Stay** (nightly booking, unit/room capacity, double-booking prevention)
   - **Long-Term Rental** (monthly/configured term, enquiry/booking)
   - **Property for Sale** (sale listing, enquiry/viewing request only — NEVER accommodation reservation)

**Non-negotiable separation rules:**
- Separate Creators (Experience Creator vs Stay Creator). Never one generic Listing Creator.
- Separate Booking models, availability engines, and booking forms (`ExperienceBooking` vs `StayBooking` vs `PropertyEnquiry`).
- Shared core services only: authentication, media, notifications, payments, localization, geography (`Country → Region → City → Destination`), auditing.

---

## 2. Four Independent Portals & Approval Workflow

- **Public & Customer (`/`, `/experiences`, `/stays`, `/account`)**: One account accesses both domains; booking records stay separate.
- **Supplier (`/supplier`)**: Manage profile, create/edit drafts for Experiences and/or Stays, submit for Admin approval. Suppliers can **never** publish directly.
- **Affiliate (`/affiliate`)**: Registration, referral links, tracking, conversions, commissions, withdrawals.
- **Admin (`/admin`)**: Central control of users, suppliers, affiliates, roles/permissions, feature switches (portals/domains/auth methods/channels), approvals (`Draft → Submitted → Under Review → Approved → Published`, plus `Changes Requested`, `Rejected`, `Paused`, `Archived`), content, AI, translations, payments, audit logs.

---

## 3. Architecture, Code & Database Standards

- **Structure**: `src/app/` (App Router shells), `src/domains/experiences/`, `src/domains/stays/`, `src/core/` (auth, payments, notifications, ai, localization, media, audit, geography), `src/components/`, `prisma/`.
- **Code quality**: TypeScript `strict: true`; no giant monolithic files; no duplicated business logic; no dead code or unused deps; no fake production data/reviews/counts; no hardcoded business rules.
- **Database**: PostgreSQL via Prisma (`prisma/schema.prisma`). Explicit relations, indexes, constraints, transactional writes, integer minor units + ISO currency for all money fields. Row-Level Security (RLS) enabled on all Supabase tables with zero anon read policies.
- **Booking limits**: Maximum **2 primary steps** for both Experience Booking and Stay Booking. Reuse saved customer details; never re-ask known fields.
- **AI**: Separate `AI Experience Creation` and `AI Stay Creation` assistants behind one provider adapter; never auto-publish; never invent real-world facts/prices/availability; keys encrypted server-side only.
- **Localization**: `en`, `ru`, `de`, `it`, `fr`, `pl`, `es` (+ extensible, e.g. `ar` RTL). Replaceable translation provider layer.
- **Design**: Preserve the approved TALAGO ocean-navy/turquoise/amber visual identity, light & dark modes, mobile-first, accessible contrast, zero promotional fluff.

---

## 4. Security & Verification

- **Fail closed**: Every protected API/portal route verifies session, role, permissions, and resource ownership on the server.
- **Auth**: Configurable per method (Email+Password, Google, Phone, WhatsApp OTP, Telegram) via Admin switches. Email/WhatsApp verification uses real providers; never treat phone number alone as proof of ownership.
- **Payments**: Never treat payment initiation as confirmation; verify via server-side provider webhook/signature; audit all financial actions.
- **Testing & Git**: Targeted checks during module work; integrated checks at milestones; never commit `.env*` or backups; never force-push or rewrite remote history without approval.

---

## 5. Active Project Skills (`.agents/skills/`)

| Skill | Purpose |
|---|---|
| `security-audit` | Auth, ownership, HMAC webhooks, RBAC, PII protection |
| `supabase-postgres-best-practices` | Schema design, indexes, RLS, transactions, locking |
| `vercel-react-best-practices` | RSC vs client boundaries, bundle size, caching |
| `vercel-optimize` | Production caching, edge/function cost optimization |
| `speed-engineer` | N+1 prevention, pagination, image optimization, skeletons |
| `frontend-design` / `ui-styling` / `ui-ux-pro-max` / `unslop` / `web-design-guidelines` | Preserving TALAGO visual identity, accessibility, responsive UI |
| `webapp-testing` / `superpowers` | Playwright E2E, systematic debugging, TDD |
