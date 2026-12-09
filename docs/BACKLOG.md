# Talago — Engineering Backlog

Items discovered during P0 cleanup that are deferred to their target phase per `AGENTS.md` §1.

| ID | Item | Target Phase | Notes |
|---|---|---|---|
| `B-001` | Eliminate `440` legacy `any` usages in `src/app/`, `src/components/`, `src/lib/`, `src/utils/` and enable the `any` rule in `scripts/check-banned.mjs` across all of `src/` | `P1–P5` | Currently enforced in `src/modules/`, `src/ui/`, `e2e/`. Remove legacy `any` as each domain module and app shell is rebuilt. |
| `B-002` | Enable `no-literal-string`, hardcoded color, and hardcoded URL checks in `scripts/check-banned.mjs` for Traveler/Supplier/Affiliate JSX | `P2–P5` | Requires Content Studio (`P2`) and app shell rebuilds (`P3` Traveler, `P4` Supplier, `P5` Affiliate). |
| `B-003` | Migrate 7 legacy `localStorage`/`sessionStorage` usages (`account/page.tsx`, `booking/[token]/page.tsx`, `checkout/[tourId]/page.tsx`, `auth/callback/page.tsx`, `AffiliateTracker.tsx`, `AskQuestionModal.tsx`, `MessageHostModal.tsx`) to server/cookie state | `P1–P3` | `bookingDraftStorage.ts` (`sessionStorage`) and UI preference contexts stay whitelisted. |
| `B-004` | Consolidate legacy `src/types/*` DTOs and `src/lib/gemini.ts` into `src/modules/ai` and `src/modules/*` | `P1` | Unused exported types (`CheckoutFormData`, `InitializeRequest`, `PriceBreakdown`, `DestinationFormData`, etc.) and `gemini.ts` fallback exports will be unified in `P1`. |
| `B-005` | Replace legacy `/uploads/...` paths in `Tour.images` / `Tour.galleryImages` with Supabase Storage `MediaAsset` URLs | `P1` | Caught by `5B.9` route smoke test (`/admin/tours`, `/`, `/tours`). |
| `ASSUMED` | Kept legacy `Tour`/`Booking` float fields beside new minor-unit fields until `S3`/`S4` migrate forms & checkout; kept `Tour` model name (mechanical rename `Tour -> Listing` deferred to `S2`/`S3` handoff) | `S3–S4` | Preserves zero-downtime compatibility across existing routes. |
