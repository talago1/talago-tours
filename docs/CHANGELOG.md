# Changelog

## Phase 0 — Reset & Cleanup (`phase/0-reset`)

- **Backup & Seed Export:** Dumped all 34 Prisma tables to `backups/pre-reset-2026-12-05/` (gitignored) and exported reusable catalog content (`7` live tours, `5` destinations, `5` zones, `839` snapshot items) to `prisma/seed/raw/` (gitignored).
- **Scoped DB Wipe:** Created `scripts/assert-dev-db.mjs` (`DEV_DB_PROJECT_REF` + `ALLOW_DB_RESET=true` + backup guard) and ran `scripts/p0-wipe.mjs` clearing transactional/ephemeral rows (`booking: 4`, `transaction: 4`, `customerProfile: 11`, `bookingConversation: 4`, `bookingMessage: 11`, `preBookingThread: 3`, `preBookingMessage: 3`, `abandonedCheckout: 1`, `notificationLog: 18`, `tourRedirect: 25`, `ephemeralAuthNonces: 8`) while keeping `Tour`, `TourScheduleRule`, `Destination`, `Zone`, `BlogPost`, `NewsletterSubscription`, and `SystemSetting`.
- **Deleted:** Legacy `/partner/*` shell & API (`src/app/(partner)/`, `src/app/api/partner/`, `next.config.js` `/partner` redirects), cart drawer/context remnants, `graphify-out/`, `.agents/rules/graphify.md`, `.agents/workflows/graphify.md`, and `docs/archive/`.
- **Renamed & Added:** Standardized brand references to **Talago** across `src/`, `e2e/`, `public/`, and `docs/`. Added `src/lib/logger.ts`, Zod-validated `src/lib/env.ts`, `scripts/check-banned.mjs`, `scripts/check-i18n.mjs`, `vitest.config.ts`, `knip.json`, `docs/PROTECTED_FEATURES.md`, `docs/design-system/reference/*.png`, and `npm run check`.
- **Gates:** `npm run check` (`tsc --noEmit`, `next lint`, `check-banned`, `check-i18n`, `vitest run` 1/1), `npm run build` (96/96 pages), and `e2e/protected-features-smoke.spec.ts` (7/7 passed) all green.
