# Protected Features & Admin Capabilities Audit (Phase 0)

> Generated before any Phase 0 deletions on branch `phase/0-reset` (tagged `pre-reset`).
> Every feature below MUST be preserved and improved across all phases (AGENTS.md §5B).

---

## 1. Protected Features Inventory (§5B.1 – §5B.8)

### 5B.1 AI Assistant in the Admin App
- **Status:** FOUND (with documented P1/P2 hardening gaps below)
- **Entry Points (UI):**
  - `src/app/(admin)/admin/settings/ai/page.tsx` (`/admin/settings/ai`)
  - `src/components/admin/AiKeyPoolManager.tsx`
  - `src/components/admin/AiTourBuilderModal.tsx`
  - `src/components/admin/UnifiedTourEditor.tsx` (AI translate / generate triggers)
- **Entry Points (API):**
  - `src/app/api/admin/settings/ai/route.ts` (`GET`, `POST` save & test connection)
  - `src/app/api/admin/translate/route.ts`
  - `src/app/api/admin/translate/job/route.ts` & `src/app/api/admin/translate/job/step/route.ts`
  - `src/app/api/admin/tours/ai/generate/route.ts`
  - `src/app/api/admin/blog/generate/route.ts`
  - `src/app/api/admin/content-pages/ai/route.ts`
- **Core Libraries:**
  - `src/lib/ai-router.ts` (`getAiProviders`, `saveAiProviders`, `testAiProvider`, multi-provider fallback)
  - `src/lib/ai-tour-generator.ts`
- **DB Models & Settings Keys:**
  - `TranslationJob` (`prisma/schema.prisma`)
  - `SystemSetting` key: `'ai_providers'` (masked on `GET`, rehydrated on `POST`)
- **Environment Variables:**
  - `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `DEEPSEEK_API_KEY` (fallback when DB pool empty)
- **Gaps to close in P1/P2:**
  - `SystemSetting` `'ai_providers'` currently uses `serializeSettingValue` rather than AES-GCM encryption with a master key.
  - Dedicated `AiJob` cost/token ledger, monthly spend cap, `GlossaryTerm`, and `TranslationMemory` tables are not yet in `prisma/schema.prisma` (planned P1).
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.1 AI settings & mocked translate/generate`).

### 5B.2 Paste Import (Text → Complete Listing)
- **Status:** FOUND
- **Entry Points (UI):**
  - `src/components/admin/UnifiedTourEditor.tsx` (28-section deterministic text parser + template download/copy modal)
  - `src/components/admin/AiTourBuilderModal.tsx` (Mode 3: Paste Tour Text)
  - `src/app/(admin)/admin/tours/import-review/page.tsx` (`/admin/tours/import-review`)
- **Entry Points (API):**
  - `src/app/api/admin/tours/ai/generate/route.ts`
  - `src/app/api/admin/tours/import-review/route.ts`
  - `src/app/api/admin/tours/create/route.ts`
- **Templates & Schemas:**
  - `public/templates/talago-tour-template-28-sections.txt`
  - `public/templates/talago-trip-template.json`
  - `src/lib/tourTemplates.ts`, `src/utils/tourJsonSchemas.ts`
- **DB Models:** `Tour`
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.2 Paste Import & templates`).

### 5B.3 Sign-In Methods (Supabase Auth)
- **Status:** FOUND (Google, Magic Link, Telegram, plus Phone/WhatsApp OTP)
- **Entry Points (UI):**
  - `src/app/(public)/auth/page.tsx` (`/auth`)
  - `src/app/(public)/login/page.tsx` (`/login`)
  - `src/app/auth/callback/page.tsx` (`/auth/callback`)
- **Entry Points (API):**
  - `src/app/api/auth/session/route.ts` (`GET`, `POST`, `PATCH`)
  - `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/register/route.ts`
  - `src/app/api/auth/magic-link/route.ts`
  - `src/app/api/auth/telegram/authorize/route.ts`, `src/app/api/auth/telegram/config/route.ts`, `src/app/api/auth/telegram/oidc-callback/route.ts`
  - `src/app/api/auth/otp/*`, `src/app/api/auth/phone/*`, `src/app/api/auth/whatsapp/*`
- **Core Files:**
  - `src/server/auth.ts`, `src/context/AuthContext.tsx`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`
- **DB Models:** `CustomerProfile`
- **Env Vars:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_BASE_URL`, `TELEGRAM_BOT_TOKEN`
- **Gap to close in P2:** Admin toggle per sign-in method in Content Studio.
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.3 Sign-in methods & Telegram config`).

### 5B.4 Light Sign-Up at the Book Click
- **Status:** PARTIAL (Draft persistence exists; dedicated inline sign-in sheet at Book click to be completed in P3)
- **Entry Points & Files:**
  - `src/utils/bookingDraftStorage.ts` (`saveBookingDraft`, `loadBookingDraft`, `clearBookingDraft` in `sessionStorage` keyed `talago_booking_draft_${tourId}`)
  - `src/app/(public)/tours/[slug]/TourDetailsClient.tsx`
  - `src/components/tours/DirectBookingDetailsModal.tsx`
  - `src/app/(public)/checkout/[tourId]/page.tsx`
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.4 Booking draft persistence`).

### 5B.5 Booking Chat & Pre-Booking Messaging
- **Status:** FOUND
- **Entry Points (UI):**
  - `src/components/layout/LiveChatWidget.tsx`
  - `src/components/modals/MessageHostModal.tsx` & `src/components/modals/AskQuestionModal.tsx`
  - `src/components/tours/ListingQASection.tsx`
  - `src/app/(public)/account/page.tsx` (Messages tab)
  - `src/app/(admin)/admin/bookings/page.tsx` (Admin chat drawer)
  - `src/app/(admin)/admin/questions/page.tsx` (Q&A moderation)
  - `src/app/(supplier)/supplier/page.tsx` (Inquiries tab)
- **Entry Points (API):**
  - `src/app/api/public/live-chat/session/route.ts`, `src/app/api/public/live-chat/messages/route.ts`
  - `src/app/api/public/inquiries/thread/route.ts`, `src/app/api/public/questions/route.ts`
  - `src/app/api/admin/bookings/[id]/messages/route.ts`, `src/app/api/admin/questions/route.ts`
  - `src/app/api/supplier/inquiries/route.ts`
- **DB Models:** `BookingConversation`, `BookingMessage`, `PreBookingThread`, `PreBookingMessage`, `ListingQuestion`
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.5 Booking chat & pre-booking messaging`).

### 5B.6 Notification System
- **Status:** FOUND
- **Entry Points (UI):**
  - `src/app/(admin)/admin/notifications/page.tsx`
  - `src/components/admin/NotificationSettingsDashboard.tsx`, `notification-template-editor.tsx`, `notification-delivery-log.tsx`
  - `src/components/layout/CustomerNotificationCenter.tsx`, `src/components/admin/AdminNotificationCenter.tsx`
- **Entry Points (API):**
  - `src/app/api/admin/notifications/route.ts`
  - `src/app/api/notifications/templates/route.ts`, `src/app/api/notifications/templates/[id]/route.ts`
  - `src/app/api/notifications/logs/route.ts`
  - `src/app/api/notifications/abandoned-recovery/route.ts`, `post-tour-reviews/route.ts`, `daily-cron/route.ts`
- **Core Utils:** `src/utils/notificationDispatcher.ts` (includes `sendWhatsApp` via Green API), `src/lib/email.ts`
- **DB Models & Settings Keys:** `NotificationLog`, `SystemSetting` key `'notifications'`
- **Env Vars:** `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `EMAIL_PROVIDER`, `GREEN_API_ID`, `GREEN_API_TOKEN`, `TELEGRAM_BOT_TOKEN`
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.6 Notifications & templates API`).

### 5B.7 The Team's Chosen Presentation
- **Status:** Reference screenshots captured in `docs/design-system/reference/` (home, search, listing, booking, account).

### 5B.8 Media Gallery with Folders
- **Status:** FOUND (Flat folders today; nested folders + usage blocking + focal point planned in P1/P2)
- **Entry Points (UI):**
  - `src/app/(admin)/admin/media/page.tsx` (`/admin/media` — implements folders, upload, and move UI directly)
  - `src/components/admin/MediaOrganizer.tsx`, `MediaLibraryModal.tsx`, `MediaCard.tsx`, `GlobalAssetStudio.tsx`
- **Entry Points (API):**
  - `src/app/api/admin/media/route.ts`, `src/app/api/admin/media/[id]/route.ts`
  - `src/app/api/admin/media/folders/route.ts`, `move/route.ts`, `reorder/route.ts`
  - `src/app/api/admin/upload/route.ts`, `src/app/api/media/sign-upload/route.ts`, `src/app/api/supplier/upload/route.ts`
- **DB Models & Settings Keys:** `MediaAsset`, `SystemSetting` key `'media_folders'`
- **Current Folder Structure:**
  - `tours-root` (`All Tour Photos`, prefix `tours/`, bucket `talago-tour-media`)
  - `general-root` (`General Media`, prefix `general/`, bucket `talago-media`)
- **Smoke Test:** `e2e/protected-features-smoke.spec.ts` (`5B.8 Media folders & upload endpoints`).

---

## 2. Admin Capabilities Inventory (§5B.9 — Parity Baseline)

Every screen, action, filter, export, and shortcut in the current Admin (`/admin`) that MUST exist in the new Admin (or be explicitly marked "retired by owner"):

| Area | Screen Route | Key Actions, Filters, Exports & Shortcuts |
|---|---|---|
| **Shell & Navigation** | `/admin/*` (`layout.tsx`) | Grouped sidebar (5 groups), `Ctrl+K` Command Palette quick-jump, unread notification badge (`AdminNotificationCenter`), Live Site link |
| **Control Desk** | `/admin` | Executive KPIs (active bookings, pending reviews, 30d/total revenue), recent bookings feed, quick links |
| **Analytics** | `/admin/analytics` | Period filter (`today`, `7d`, `month`, `ytd`, custom range), Gross/Net USD & EGP, Funnel conversion, Channel attribution, Vertical breakdown, Tour performance table |
| **Inventory & Unified Editor** | `/admin/tours`, `/admin/tours/new`, `/admin/tours/[tourId]`, `/admin/tours/[tourId]/media`, `/admin/tours/import-review` | Search, vertical tabs (`ALL/EXPERIENCE/STAY/TRANSFER/SERVICE`), destination & status filters, Unified 12-section editor, AI Builder & Paste Import, 28-section template, per-date availability & schedule rules, media manager, delete workflow |
| **Destinations & Zones** | `/admin/destinations` | Create/edit/toggle destinations & pickup zones (`continent`, `currencyCode`, `isVisible`), pickup fee rules |
| **Media Library** | `/admin/media` | Folder management (`tours/`, `general/`), bulk upload, move between folders, reorder, delete |
| **Bookings & Concierge** | `/admin/bookings`, `/admin/bookings/verify/[ref]` | Filter by status/channel/date, inline queue cards, edit booking, bulk actions, status transition, manual refund/cancellation, booking chat messages, send review invite, invoice modal, CSV export (`/api/admin/reports/export`), abandoned checkouts |
| **Operations & Check-in** | `/admin/operations`, `/admin/operations/dispatch`, `/admin/operations/scan` | Daily departures calendar, passenger manifest sheet, crew & fleet assignment, trip expenses, dispatch broadcast, QR code check-in scanner (`/api/admin/operations/verify-qr`) |
| **Reviews & Q&A** | `/admin/reviews`, `/admin/questions` | Approve/reject/hide reviews, CSV review import, external review profiles, filter Q&A (`ALL/PENDING/PUBLISHED`), answer & publish/unpublish questions |
| **CRM** | `/admin/crm` | Customer profiles, search, booking history |
| **Marketplace & Partners** | `/admin/marketplace`, `/admin/partners` | Approve/reject/suspend listings, verify/suspend suppliers, inspect KYC docs, grant/revoke `Superhost`, approve/tier affiliates, process payout requests, legacy partner applications |
| **Campaigns & Newsletter** | `/admin/campaigns` | Create/manage promo codes, email campaigns (Brevo), newsletter blast |
| **Blog & Content Studio** | `/admin/blog`, `/admin/blog/new`, `/admin/blog/[id]`, `/admin/content` | Create/edit/publish blog posts, AI blog generator, homepage collections & sections editor, static/legal content pages |
| **Notifications** | `/admin/notifications` | Event-to-channel toggles, message template editor, delivery logs, manual cron trigger (`/api/admin/trigger-cron`) |
| **Settings** | `/admin/settings`, `/admin/settings/ai`, `/admin/settings/company` | General system settings, feature flags/modules, languages, financial/exchange rates, AI provider key pool & test connection, company legal profile & contact settings |

---

## 3. Traveler, Supplier & Affiliate Apps Inventory (§5B.9 Parity)

### A. Traveler App (`/`)
| Screen Route | Key Actions, Filters & Features |
|---|---|
| `/` (Home) | Hero vertical search (`Experiences`, `Stays`, `Transfers`, `Services`, dates, guests), autocomplete, vertical shelves, popular destinations, curated collections, testimonials, FAQ, newsletter signup, language/currency switchers, mobile bottom nav |
| `/tours` (Catalog) | Search, vertical filter, destination/category/duration/rating/maxPrice/pickup/date/guests filters, sort, Grid / Split View / Map View (`Leaflet`), wishlist toggle |
| `/tours/[slug]` (Listing) | Image gallery, highlights, itinerary timeline, inclusions/exclusions, pickup & meeting point info, cancellation policy, verified reviews + photos + helpful votes, public Q&A (`ListingQASection`), in-page booking section, `Book Now →`, `Message Host`, `Ask a Question`, sticky availability bar |
| `/checkout/[tourId]` | Vertical-aware pricing (nights + cleaning fee, round-trip transfer, service units, guest tiers), pickup zone & hotel/flight details, custom booking questions, promo code, loyalty points redemption, payment scheme (`FULL_ONLINE` / `DEPOSIT_ONLINE` / `PAY_ON_ARRIVAL`), Paymob checkout |
| `/tours/checkout/success`, `/booking/[token]`, `/tours/voucher/[token]`, `/tours/boarding-pass/[token]` | Booking confirmation, QR boarding pass, printable voucher, guest onboarding/account link, add-to-calendar (`.ics`) |
| `/destinations`, `/destinations/[slug]` | Global destination hubs, active listings per destination |
| `/account` | Overview + Loyalty Tier (`EXPLORER/VOYAGER/VIP`) progress, Bookings list + filter + status/cancellation, Reservations/Inquiries, Live Chat with concierge, Profile edit & link booking |
| `/wishlist` | Saved listings, sort/search, shareable link (`?ids=...`), non-destructive "Save All to My Wishlist", WhatsApp bundle inquiry |
| `/blog`, `/blog/[slug]` | Editorial articles list and reader |
| `/auth`, `/login`, `/auth/callback` | Google OAuth, Email Magic Link, Telegram sign-in, Phone/WhatsApp OTP |
| `/support`, `/about`, `/faq`, `/terms`, `/privacy`, `/cancellation`, `/cookies`, `/booking-terms`, `/safety-policies`, `/payments-and-pricing`, `/flexible-protection`, `/concierge-help`, `/partners`, `/partner-terms`, `/affiliate-terms` | Static support, trust, and legal pages |

### B. Supplier & Host App (`/supplier`)
| Screen Route | Key Actions & Features |
|---|---|
| `/supplier` | Isolated Supplier & Host OS shell, onboarding form, adaptive workspace mode (`Property Host OS`, `Tour Operator OS`, `Fleet & Transfer OS`, `Service Concierge OS`), KPIs, Listings list, Bookings/Manifests, Pre-booking Inquiries inbox + reply, KYC document upload (`/api/supplier/kyc`), Payout requests |
| `/supplier/calendar` | Per-listing monthly calendar, per-date status (`AVAILABLE`, `BLACKOUT`, `SOLD_OUT`, `CLOSED`, `PRIVATE_EVENT`), price/capacity overrides, two-way iCal `.ics` export & import sync |
| `/supplier/listings/new`, `/supplier/listings/[id]/edit` | Vertical-aware listing creation & edit, Supabase image upload, submit for Admin review |

### C. Travel Agent / Affiliate App (`/affiliate`)
| Screen Route | Key Actions & Features |
|---|---|
| `/affiliate` | Isolated Travel Agent OS shell, agency registration, commission rate & tier KPIs, 1-click `?ref=` referral links, Client Quote Builder + WhatsApp share + QR Code Studio, Referred Bookings Ledger, Payout requests |
