# Specification: Four-Portal Ecosystem & Configurable Authentication

## 1. Existing Behavior and Actual Problem
- Affiliate Portal (`/affiliate`) and dynamic Admin-controlled Auth method switches on `/auth` are not yet live on the Nov 27 baseline.

## 2. Desired Behavior
- **Auth (`/auth` + `/api/auth/methods`):** Reads Admin-enabled auth methods (`Email/Password`, `Google`, `Telegram`, `WhatsApp OTP`) and renders only active methods; supports non-blocking email verification.
- **Customer Portal (`/account`):** Modular tabs for Overview, Experience Bookings, Stay Bookings & Enquiries, Messages, Wishlist, Profile, Preferences, Security.
- **Supplier Portal (`/partner`):** Authenticated supplier portal managing Experiences & Stays (`DRAFT` submission), viewing bookings, and tracking earnings.
- **Affiliate Portal (`/affiliate`):** Registration, referral link generator (`?ref=CODE`), click & conversion tracking, self-referral/duplicate guard, commission ledger, and payout requests (gated by `modules.affiliates`).
