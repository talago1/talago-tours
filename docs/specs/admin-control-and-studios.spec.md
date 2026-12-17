# Specification: Admin Control Center, Modular Studios & Approval Queue

## 1. Existing Behavior and Actual Problem
- Oversized files (`UnifiedTourEditor.tsx` 4,234 lines, `settings/page.tsx` 2,589 lines, `account/page.tsx` 2,231 lines, `BookingQueue.tsx` 1,997 lines) slow down development.
- Admin feature/auth switches and supplier listing approval queues need end-to-end enforcement.

## 2. Desired Behavior
- **SOLID Modularization:** Extract step/tab sub-components from oversized files into focused domain folders without breaking existing functionality.
- **Live Feature & Auth Switches (`/admin/settings`):** Toggles for `experiences`, `stays`, `supplierPortal`, `affiliates`, and auth methods (`emailPassword`, `google`, `telegram`, `whatsappOtp`) enforced in APIs and UI.
- **Approval Queue:** Explicit `Draft / Pending Review -> Approve & Publish / Pause` actions in `/admin/experiences` and `/admin/stays`.
- **AI Studios Parity:** Both `UnifiedTourEditor` and `StayStudioEditor` provide top 8-language switcher, `AI Build`, `AI Rewrite` (Experiences), `AI Translate All`, and `MediaLibraryModal` + drag-drop upload.
