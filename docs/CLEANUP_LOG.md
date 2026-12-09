# S1 Cleanup Log (`step/1-clean-slate`)

## Deleted
- **Abandoned branch & doc:** `phase/1a-schema` branch, `docs/SCHEMA_V2.md`.
- **Scraped / third-party catalog data & scripts:** `scripts/data/sources/source_*.json`, `prisma/seed/raw/`, `scripts/export-seed-raw.mjs`, and 102 legacy scrape/import/seed/audit scripts in `scripts/`. Removed `"db:seed"` from `package.json`.
- **Database business & catalog data (post-backup `backups/pre-reset-2026-12-09/`):** Wiped `Tour`, `TourScheduleRule`, `Zone`, `Destination`, `BlogPost`, `CustomerProfile`, `PreBookingThread`, `PreBookingMessage`, `NewsletterSubscription` (and all other transactional/catalog tables).
- **Anon RLS policies:** Dropped `dest_public_read`, `tour_public_read`, `zone_public_read`, `media_asset_public_read`, and `reviews_public_read_approved`; verified Supabase anon key reads `0` rows across all `34` tables.
- **Route & UI cleanup:** Removed `src/app/(public)/tours/` (moved catalog/detail to `/experiences`, `/experiences/[slug]`, `/stays`, `/stays/[slug]`; moved booking artifacts to `/checkout/*`, `/voucher/*`, `/boarding-pass/*`). Folded `TRANSFER` and `SERVICE` out of top-level navigation and Hero tabs into Experiences. Simplified header, footer, and Admin sidebar (≤ 8 top-level items). Replaced hardcoded city/country copy in `src/locales/*.ts`, UI components, and `src/app/api/public/geo/route.ts`.

## Kept & Why
- **`SystemSetting` rows (`16`) & Supabase Storage files:** Preserved AI provider keys, notification templates, company profile, languages, `media_folders`, and `uploaded_assets` per `AGENTS.md` §10–§11.
- **Protected Features (`AGENTS.md` §6):** Kept AI Assistant (`ai-router.ts`, `gemini.ts`, `settings/ai`), Paste Import (`UnifiedTourEditor.tsx`, 28-section template), Sign-in methods (Google, Magic Link, Telegram, OTP), `bookingDraftStorage.ts`, Pre-booking & Booking chat (`LiveChatWidget`, `MessageHostModal`, `ListingQASection`), Notification system (`notificationDispatcher.ts`, templates, logs), and Media gallery (`/admin/media`).
- **`src/components/checkout/CountryCodeSelector.tsx`:** Kept ISO country phone-code data table (`190+` countries).
