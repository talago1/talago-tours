# Specification: Stays & Property Marketplace Domain

## 1. Existing Behavior and Actual Problem
- Stays booking and detail pages need Airbnb-grade visual immersion (photo mosaic + swipeable mobile gallery) combined with Booking.com-style room category comparison cards and full Paymob / Account / Admin lifecycle closure.

## 2. Desired Behavior
- **Catalog (`/stays`):** Mirrors `/experiences` with `PageHero`, `StaySearchHeader` (search, destination, purpose, property type, bedrooms, instant book, sort), and 3-column `StaysGrid` of `PublicStayCard`s with Wishlist Heart and skeleton states.
- **Detail (`/stays/[slug]`):**
  - Desktop Airbnb-style 5-tile photo mosaic + full-screen Lightbox; Mobile swipeable slider.
  - At-a-Glance property specs strip (Bedrooms, Bathrooms, Max Guests, Space m², Confirmation, Check-in/out).
  - Booking.com-style Room Category Comparison Cards (bed config, m², meal plan, room photos, amenities, available units, per-room rate, 1-tap `Select This Option` synced to `StayBookingWidget`).
  - 2-step booking (`Step 1`: Unit/Dates/Guests + live `FOR UPDATE` availability; `Step 2`: Name/Phone/optional Email + `PAY_ON_ARRIVAL | DEPOSIT_ONLINE | FULL_ONLINE` + Policy). `PROPERTY_FOR_SALE` routes to Buyer Enquiry & Viewing Request.
- **Fulfillment:** `/stays/voucher/[token]`, Paymob checkout redirect, Customer `/account` (`Stays & Enquiries`), Admin `/admin/bookings` (`Stay Bookings & Enquiries`).

## 3. Source-of-Truth Ownership
- Domain services: `src/domains/stays/{pricing,availability,stayService,bookingService}.ts`
- UI: `src/domains/stays/components/{PublicStayCard,StaysGrid,StaySearchHeader,StayDetailsClient,StayBookingWidget,AccountStaysTab}.tsx`
- Money: `src/core/money/money.ts` (`BIGINT` minor units)
- Schema: `StayProperty`, `StayTranslation`, `StayUnit`, `StayUnitDateLock`, `StayBooking`, `PropertyEnquiry`.

## 4. Acceptance Criteria
- Double-booking same unit/dates under concurrency is rejected by `FOR UPDATE` lock.
- `PROPERTY_FOR_SALE` never enters accommodation booking.
- `vitest` unit tests + `tsc` + `vercel-build` + Playwright pass.
