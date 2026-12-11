# Backend ↔ Frontend Contract Gaps

> **Reconciled on 2026-12-11.** This document contains the remaining action
> backlog only. Use [BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md) for
> backend readiness and [FRONTEND-IMPLEMENTATION-TRACKER.md](FRONTEND-IMPLEMENTATION-TRACKER.md)
> for implementation completion. Do not use historical findings as current
> blockers when a status table says they are done.

## 1. Backend capabilities still missing from the frontend

| Area | Remaining work | Backend ready | Ref |
|---|---|---|---|
| Notifications | Live-verification pass for list, unread count, read, mark-all-read, delete, and preferences | Yes | `NOTIF-01`, `NOTIF-02`, `NOTIF-05` |
| Variants | Seller CRUD/images and buyer selection/gallery/stock/price/cart identity | Yes | `INV-02`, `INV-03`, `MKT-09` |
| Earnings/payouts | Earnings summary/history, payout history, and withdrawal UI | Yes | `SD-01`, `SD-02` |
| Reviews | Authoring, edit/delete, seller reply, helpful, and flag UI | Yes for supported actions | `REV-03` |
| Account | Profile, profile picture, and email update UI | Yes | `A-02` |
| Shipping | Fetch methods, recalculate totals on change, submit selected method | Yes | `PAY-03` |
| Refunds | Eligibility, reason submission, and resulting status UI | Yes | `B-14` |
| Discounts | Seller create/update/remove UI | Yes | `PRD-07` |
| Orders | Consume paginated seller/buyer responses and server-side status filters | Yes | `ORD-04` |
| KYC | Pending/approved/rejected UI, rejection reason, resubmission, and authorized document access | Partially ready | `ONB-03`, `ONB-04` |

## 2. Contracts and UI behavior still incomplete

| Area | Remaining gap | Ref |
|---|---|---|
| Marketplace metadata | Rating, review count, sales count, and ranked/filter integration | `MKT-02`, `MKT-03`, `MKT-05`, `MKT-08` |
| Reviews | Verified purchase, latest reviews, and agreed image shape | `REV-01`, `REV-05`, `REV-06`, `REV-07` |
| Room chips | Finish and verify the existing `product.locations` card integration | `MKT-01` |
| Order detail/status | Remove the legacy `completed` status from shared UI types | `ORD-02`, `ORD-03`, `BD-03` |
| Account settings | Profile details and email actions beyond the theme control | `A-02`, `A-10` |
| Cart/checkout | Live-verification pass for availability metadata and server-authoritative totals | `CRT-01`–`CRT-03`, `PAY-02` |

## 3. Backend work that remains blocked

| Priority | Items | Finding IDs |
|---|---|---|
| P1 - Money and integrity | Unpaid order expiry/restock | `PAY-01` |
| P1 - Account integrity | Server signup email validation; unverified-signup remember-me policy | `A-06`, `A-09` |
| P1 - Onboarding | Real phone OTP, complete two-document KYC persistence, phone format, category-ID alignment | `ONB-01`, `ONB-06`, `ONB-13`, `ONB-14` |
| P1 - Product integrity | `inactive` handling, positive prices, product image-cap parity | `PRD-03`, `PRD-04`, `PRD-05` |
| P2 - Data | Rating/review/sales list fields; filterable top/trending/featured ranking | `MKT-02`, `MKT-05`, `MKT-08` |
| P2 - Reviews | Verified purchase derivation; latest review loading; image shape | `REV-05`, `REV-06`, `REV-07` |
| P2 - Notifications | Trigger low/out-of-stock notifications from stock changes | `NOTIF-04` |
| P3 - Hygiene | Category/location pagination | `CAT-09` |
| P3 - Search | Discount-aware price filtering | `B-13` |
| P3 - Security | Explicit CORS allowlist for active frontend origins | `B-10` |

## 4. UI migration and verification

- Migrate cart, checkout, payment states, buyer orders, and order confirmation.
- Migrate seller onboarding, auth, profile/settings, error, and marketplace
  listing/category/location/subcategory surfaces.
- Complete responsive, light/dark, keyboard, loading, empty, error, and asset
  smoke testing.
- Run the full frontend verification command before completion:
  `npm run verify`.
