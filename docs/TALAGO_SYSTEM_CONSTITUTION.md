# TALAGO — System Constitution & Engineering Blueprint

> **Purpose:** This document is the single authoritative architectural & UX constitution for TALAGO. Every future feature, page, or AI studio must follow these patterns rather than inventing new or stripped-down layouts.

---

## 1. Brand & Core Domain Structure
- **One Brand:** Always **TALAGO** (never "TALAGO Tours" or "TALAGO Stays" as separate brands).
- **Two Independent Commercial Domains + Unified Destinations Hub:**
  1. **Experiences** (`/experiences`, canonical legacy redirects from `/tours*`): Tours, Excursions, Water/Sea Activities, Desert Safaris, Transfers, Cultural Trips.
  2. **Stays & Properties** (`/stays`, controllable via Admin `modules.stays`): Short-Term Stays (Hotels, Resorts, Villas, Chalets, Apartments), Long-Term Rentals, and Properties for Sale.
  3. **Destinations Hub** (`/destinations`, `/destinations/[slug]`): Grouped by Country (`countryCode`) and Continent/Region (`region`), showing live `Experiences` and `Stays` counts with direct filtered links.

---

## 2. Public Web Application Shell & Visual Identity
- **Palette & Surfaces:**
  - Deep Ocean Navy base `#070F1E`, elevated glass card `#0B1528`, Cyan accent `#00E5FF`, Gold accent `#FFD700` / `#EAB308`.
- **App-Shell Header (`Navbar.tsx` + `NavLinks.tsx` + `NavActions.tsx`):**
  - Clean desktop top bar: Brand + **3 domain tabs** (`Experiences`, `Stays`, `Destinations`) + Language/Currency + **single** `Sign In` / Account button.
  - **No search icon in the header.** Global search lives inside the Hero.
  - **Mobile Bottom App Bar (`MobileAppTabBar.tsx`):** Fixed bottom tab bar (`Home`, `Experiences`, `Stays`, `Saved`, `Account`).
  - Secondary links (`Blog`, `About Us`, `FAQ`, policies) live in the Footer alongside the animated flat world map (`FooterWorldMapCanvas`).
- **Unified Hero System:**
  - **Homepage Hero (`Hero.tsx`):** Supports `image`, `globe` (`GlobeHeroCanvas` on desktop & mobile), `video`, and `slides`. Overlay Darkness `0%` means zero dark scrim (`heroOverlayOpacity === 0` renders no dark layer). Globe mode has its own backdrop toggle (`dark` vs `image`).
  - **Subpage Hero (`PageHero.tsx`):** `/experiences`, `/stays`, and `/destinations` all share this compact Hero inheriting Homepage background settings + the simple glassmorphic Global Search bar.
- **Cards & Carousels:**
  - **Full-Bleed Image Cards** site-wide (`PublicTourCard`, `StayCard`, `PopularDestinations` cards, `/destinations` cards) with crisp gradient readability and zero solid bottom blocks.
  - **Scrollbar-Free Horizontal Carousels** on Homepage (`ExperienceCarousel`, `PopularDestinations`) + smooth auto-scrolling CSS marquee on `ExploreByInterest` (no visible scrollbar).
- **Detail Pages (`/experiences/[slug]` & `/stays/[slug]`):**
  - Full-width Cover Hero at top (cover image + gradient + breadcrumbs + title/location/badges) followed by a 2-column layout: Left = Gallery + Overview + Room Categories / Itinerary + Amenities + Rules & Cancellation; Right = Sticky Booking / Enquiry card.

---

## 3. Admin Panel Architecture & Studio Parity
- **Separate Top-Level Sections:**
  - `/admin/experiences` (`+ /new`, `+ /[tourId]`) → `AdminToursClient` + `UnifiedTourEditor`.
  - `/admin/stays` (`+ /new`, `+ /[stayId]`) → `AdminStaysTab` + `StayStudioEditor`.
  - `/admin/destinations` → `DestinationManager` with Country (`countryCode`) & Continent/Region (`region`) selectors + 8-language descriptions + Media Library integration.
- **Studio Parity Standard (Never Build Stripped-Down Forms):**
  Both `UnifiedTourEditor` and `StayStudioEditor` must always provide:
  1. Top sticky **8-Language Switcher Bar** (`en`, `de`, `ru`, `it`, `fr`, `pl`, `es`, `uk`).
  2. **AI Builder Modal** (generate structured listing content from raw text).
  3. **`MediaLibraryModal` + drag-and-drop upload** (`/api/admin/upload`) — never raw URL-only fields.
  4. **Multi-step guided architecture:** Hotels support Booking.com-style **Room Categories** (bed config, m², meal plans, inventory qty, per-room rates/photos); Villas/Apartments/Long-Term/Sale adapt conditionally.

---

## 4. Technical & Security Invariants
- **Money:** Store stay/property money in PostgreSQL `BIGINT` minor currency units (`src/core/money/money.ts`). Never use floats for money math.
- **Concurrency:** Use row-level locking (`FOR UPDATE` in `src/domains/stays/availability.ts`) for stay unit reservations.
- **RLS:** Every public schema table in Supabase must have RLS enabled with zero unauthenticated `anon` read policies (`scripts/enforce_rls.sql`).
- **Git Workflow (Owner Directive):** Always develop and push directly to `main` (`git push origin main`) during this pre-launch phase rather than leaving work on preview-only branches.
- **Verification Gate:** Every milestone must pass `tsc --noEmit` (0 errors), `vitest run`, and `npm run vercel-build` (`prisma generate && next build`).
- **UI & Responsive Integrity Policy (Mandatory on Every Visual Change):**
  1. **Card Grid Proportions:** Catalog grids (`/experiences`, `/stays`, `/destinations`) MUST use `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` (matching the ~340px+ card width of Homepage carousels) — never 4 cramped columns on standard desktop viewports.
  2. **Zero Overlap Rule:** Any card with a top-right interactive button (e.g. Wishlist Heart at `right-2 top-2`) MUST reserve `pr-14` on its top badge row so badges never collide with the button.
  3. **Mobile Safe-Area & Overlay Rule:** `MobileAppTabBar` must stay above iOS/Android safe areas, hide during `/checkout*`, and floating buttons (`LiveChatWidget`, `FloatingConciergeWidget`) must sit cleanly above the tab bar on mobile.
  4. **Pre-Ship Verification:** Run Playwright responsive checks (`375px` mobile + `1280px` desktop) verifying zero console errors, zero horizontal overflow, and zero overlapping card badges/buttons.
