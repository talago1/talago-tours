# TALAGO — Master Engineering & Design Guidelines

> **Authoritative Policy:** This document is the permanent engineering, UI/UX, and product constitution for TALAGO. All future features, refactors, and AI-assisted edits MUST follow these rules.

## 1. Brand & Domain Architecture
- **Single Brand:** Always **TALAGO** (never "TALAGO Tours" or "TALAGO Stays" as separate brands).
- **Two Independent Commercial Domains + Unified Destinations Hub:**
  - **Experiences** (`/experiences`, `308` permanent redirects from `/tours*`, keeping `/tours/voucher/*` and `/tours/boarding-pass/*` working).
  - **Stays & Properties** (`/stays`, toggled via Admin `modules.stays`): Short-Term Stays (`HOTEL`, `VILLA`, `APARTMENT`, `CHALET`, `STUDIO`, `HOLIDAY_HOME`), Long-Term Rentals (`LONG_TERM_RENTAL`), and Properties for Sale (`PROPERTY_FOR_SALE`).
  - **Destinations** (`/destinations`): Country & Continent/Region filterable hub linking directly to `/experiences?destination=<slug>` and `/stays?destination=<slug>`.

## 2. World-Class Visual & Card Standards
- **Tokens:** Canvas `#070F1E`, Elevated `#0B1528`, Cyan CTA `#00E5FF`, Gold Ratings/Pricing `#FFD700`, Coral Urgency `#FF5B00`.
- **Unified Iconography:** `lucide-react` exclusively (`16px–20px` crisp stroke), zero mixed icon libraries or emoji labels.
- **3-Layer Card Hierarchy (3-Column Desktop Grid `lg:grid-cols-3`):**
  1. **Top Layer:** Location/Category chip (`pr-14` safe zone) + Wishlist Heart (`44×44px` tap target, `right-2 top-2`, zero overlap).
  2. **Middle Layer:** 2-line max bold Title + verified Rating/Reviews (only when `ratingCount > 0`) or `New` badge.
  3. **Bottom Layer:** Clear Price anchor + max 2 trust pills (`Free Cancel`, `Pay on Arrival`, `Instant`) + CTA.
- **Swipeable Media & Skeletons:** Progressive `<Image />` loading with skeleton placeholders (`animate-pulse`) on slow networks.

## 3. Web App Shell & Mobile Ergonomics
- **Desktop Header:** Brand + 3 domain tabs (`Experiences`, `Stays`, `Destinations`) + Language/Currency + single `Sign In` / Account button. **Zero search icon in header.**
- **Mobile Bottom App Bar (`MobileAppTabBar.tsx`):** `Home`, `Experiences`, `Stays`, `Saved`, `Account` with `env(safe-area-inset-bottom)`, hidden on `/checkout*`, and floating chat widgets positioned safely above it.
- **Unified `PageHero`:** Shared compact Hero across `/experiences`, `/stays`, `/destinations` inheriting Homepage background settings (`image` / `globe` / `video` / `slides`) with `Overlay Darkness = 0%` meaning zero dark scrim.

## 4. Code Quality, Speed & Git Workflow
- **SOLID & Modularity:** Keep components focused (<400 lines where practical); default to React Server Components; dynamically import heavy modals and canvases.
- **Financial & Concurrency Integrity:** `BIGINT` minor currency units (`src/core/money/money.ts`); `FOR UPDATE` locks (`src/domains/stays/availability.ts`); Supabase RLS enabled on all public tables (`scripts/enforce_rls.sql`).
- **Direct-to-`main` Git Workflow:** Always commit and push verified changes directly to `origin/main` after passing:
  1. `.\node_modules\.bin\tsc.cmd --noEmit` (0 errors)
  2. `.\node_modules\.bin\vitest.cmd run`
  3. `npm run vercel-build` (`prisma generate && next build`)
  4. `.\node_modules\.bin\playwright.cmd test e2e/ui-integrity.spec.ts`
