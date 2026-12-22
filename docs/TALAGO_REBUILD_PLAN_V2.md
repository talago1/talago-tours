# TALAGO — Master Rebuild Plan V2 (Approved)

> **Owner Decisions Locked In (2026-12-22):**
> 1. **Languages:** Keep Ukrainian (`uk`), add **Arabic (`ar` with full RTL)** → 9 default languages (`en, de, ru, it, fr, pl, es, uk, ar`) + dynamic DB-backed `Language` registry so Admin can add/enable/disable any language without code edits.
> 2. **Default Theme:** **`system`** (`prefers-color-scheme`) — Dark when user OS is dark, Light when user OS is light — with manual `Light / Dark / System` toggle always available in the header and Admin Settings.
> 3. **Data Reset:** No backup required for legacy trips/test data. Keep core infrastructure config (`ai_providers`, `company_profile`, SMTP/Paymob) and replace old catalog data with clean structured seed data.
> 4. **Zero WhatsApp:** Remove all WhatsApp floating buttons, links, and WhatsApp OTP. Replace with **Internal AI Support Chat (grounded in published site content)** + **live handoff to any online Admin agent**.

## Active Execution Phases
- **P0:** Schema evolution (`Language`, polymorphic `MediaAsset`, AI/Handoff `BookingConversation` + `BookingMessageSender.AI`, unified `TranslationJob`), duplicate Admin route consolidation, remove WhatsApp floating button & OTP.
- **P1:** `darkMode: 'class'`, semantic Light/Dark CSS tokens, `ThemeContext` (`system` default) + no-FOUC init script, `ThemeToggle`, `ar` locale + dynamic `dir="rtl"`.
- **P2:** Internal AI RAG Support Chat (`/api/support/chat` grounded in published Experiences, Stays, Destinations, CMS/FAQ/Legal pages) + `/admin/inbox` live agent queue (Online/Accept/Return-to-AI/Close).
- **P3:** Admin Settings consolidation (6 clean groups) + full CMS & Media Library control.
- **P4:** Dynamic Language Registry + Checkpointed Resumable Translation Engine UI/API.
- **P5 & P6:** Experiences (GYG/Viator/Tripster/Sputnik8) & Stays (Airbnb/Booking) polish and modularization.
- **P7:** Full QA (`tsc`, `vitest`, `vercel-build`, Playwright Desktop + Mobile × Light + Dark, `graphify update .`).
