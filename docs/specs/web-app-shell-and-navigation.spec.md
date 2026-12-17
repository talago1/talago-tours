# Specification: Web App Shell, Navigation & Unified PageHero

## 1. Existing Behavior and Actual Problem
- Web App ergonomics require strict alignment between Desktop Header, Mobile Drawer, Mobile Bottom App Bar, Footer, and Hero backgrounds across all public routes.

## 2. Desired Behavior
- **Desktop Header (`Navbar.tsx`):** Brand + `Experiences`, `Stays` (when enabled), `Destinations` + Language/Currency + single `Sign In`/Account menu. Zero search icon in header.
- **Mobile Bottom Bar (`MobileAppTabBar.tsx`):** Fixed bottom tab bar (`Home`, `Experiences`, `Stays`, `Saved`, `Account`) with `env(safe-area-inset-bottom)`, hidden on `/checkout*`; `LiveChatWidget` positioned above bar.
- **Unified `PageHero`:** Used on `/experiences`, `/stays`, `/destinations` inheriting Homepage background settings (`image | globe | video | slides`, `globeBackdropMode: dark | image`, `heroOverlayOpacity`). `0%` overlay = zero dark scrim.
- **Destinations (`/destinations`):** Filterable by search, country, continent/region, sort; cards jump directly to `/experiences?destination=<slug>` and `/stays?destination=<slug>`.

## 3. Source-of-Truth Ownership
- `src/components/layout/{Navbar,NavLinks,NavActions,MobileAppTabBar,FooterContent,FooterWorldMapCanvas}.tsx`
- `src/components/public/{PageHero,DestinationSearchHeader}.tsx`
- `src/components/landing/{Hero,GlobeHeroCanvas,PopularDestinations,ExploreByInterest}.tsx`
