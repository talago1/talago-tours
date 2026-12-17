# Specification: Experiences Domain, Unified Home Search & 3-Layer Cards

## 1. Existing Behavior and Actual Problem
- Homepage search only returned `Experiences` (`TourCatalog`) even when `Stays` were enabled.
- Cards need strict 3-layer visual hierarchy, skeleton loading states, and zero badge/heart overlap.

## 2. Desired Behavior
- **3-Layer Card Standard (`PublicTourCard`, `PublicStayCard`):**
  - 3-column desktop grid (`lg:grid-cols-3`).
  - Top: Destination/Category pill (`pr-14` safe zone) + Wishlist Heart (`44×44px`, `right-2 top-2`).
  - Middle: 2-line max Title + Rating (only when `ratingCount > 0`) or `New` badge.
  - Bottom: Starting price + max 2 trust pills (`Free Cancel`, `Pay on Arrival`, `Instant`) + `Explore →`.
- **Unified Home Search:** Searching from Homepage Hero renders matching **Experiences** AND matching **Stays** (when `modules.stays` is enabled) cleanly in grouped sections.
- **Experience Detail (`/experiences/[slug]`):** GetYourGuide/Viator-style interactive itinerary timeline + instant/free-cancel trust ribbon + Sputnik8 sticky mobile bottom CTA.

## 3. Source-of-Truth Ownership
- `src/components/tours/PublicTourCard.tsx`, `src/app/(public)/tours/*`, `src/app/(public)/experiences/*`, `src/app/(public)/page.tsx`.

## 4. Acceptance Criteria
- Zero badge/heart overlap at `375px` and `1280px` in Playwright `e2e/ui-integrity.spec.ts`.
- Unified Home search displays both Experiences and Stays when `modules.stays` is enabled.
