# Kafinta Documentation

This folder documents the Kafinta backend and Nuxt frontend as one system.

**Reconciliation date: 2026-12-11**

## Source-of-truth rules

Use these documents in this order:

1. [BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md) — current backend
   readiness and known backend defects.
2. [FRONTEND-UPDATE-GUIDE.md](FRONTEND-UPDATE-GUIDE.md) — current API request
   and response contracts.
3. [FRONTEND-IMPLEMENTATION-TRACKER.md](FRONTEND-IMPLEMENTATION-TRACKER.md) —
   frontend implementation status and live-verification work.
4. [PROJECT-OVERVIEW.md](PROJECT-OVERVIEW.md) — architecture and conventions.

[FEATURE-AUDIT.md](FEATURE-AUDIT.md) is a historical code-read audit with finding
IDs. Its urgent/finding text predates later reconciliations. It must not override
the three status documents above.

## Holistic overview

### Ready in the backend

- Sanctum/Vercel cookie proxy and 2FA challenge flow.
- Cart active-status and stock validation, including availability metadata.
- Required-attribute validation at publish.
- Seller earnings, payouts, and paid-order refunds.
- Product variants and public variant reads.
- Notification routes for both buyers and sellers.
- Seller order pagination/status filtering and buyer order pagination.
- Private KYC storage and owner/admin document downloads.
- P0 catalogue, KYC, debug-route, and logging hardening.
- Inventory stock-bounds enforcement.

### Frontend implemented but not yet live-verified

- 2FA login challenge handling.
- Cart mutation 422 handling and unavailable/out-of-stock checkout guards.
- Publish required-attribute error handling.
- Notification route migration and notification-preferences UI.

Check live behavior only after deployment. Unit tests, static contract checks,
and code implementation do not replace authenticated live verification.

### Frontend work still outstanding

- Product variant management/selection and variant-aware cart identity.
- Seller earnings, payout history, and withdrawal UI.
- Account profile, profile-picture, and email-update flows.
- Review authoring/edit/delete/reply/helpful/flag actions.
- Seller discount management.
- Shipping-method selection and refreshed checkout totals.
- Buyer paid-order refund UI.
- Order pagination and server-side status filtering.
- KYC pending/approved/rejected UI and authorized document UX.
- Verified-purchase and latest-review presentation.
- Ranked marketplace metadata/filter integration.
- Remaining design-system page migrations and visual QA.

### Backend work still outstanding

- Unpaid-order reservation expiry/restocking.
- Server-side signup email validation.
- Real phone OTP, complete KYC document persistence, phone validation, and
  category-ID alignment.
- Product creation status/price/image-cap parity.
- Low/out-of-stock notification triggers.
- Rating/review/sales fields and filterable ranked endpoints.
- Verified-purchase derivation, latest review loading, and review image shape.
- Category/location pagination.
- Unverified-signup remember-me policy.
- Explicit CORS allowlist for active frontend origins.
- Discount-aware price filtering.

### Highest-priority implementation sequence

1. Live-verification pass for 2FA, cart availability, publish validation, and
   notification routes/preferences.
2. Seller earnings/payouts and product variants.
3. KYC and order pagination/status filtering.
4. Shipping selection, account settings, refunds, discounts, and review actions.
5. Marketplace metadata/ranking after backend fields are available.
6. Remaining UI migration and production smoke testing.

## Start here

| Document | Read it when you need to… |
|---|---|
| [PROJECT-OVERVIEW.md](PROJECT-OVERVIEW.md) | understand topology, auth, request lifecycle, data model, and conventions |
| [BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md) | check whether a backend contract exists and whether known defects remain |
| [FRONTEND-UPDATE-GUIDE.md](FRONTEND-UPDATE-GUIDE.md) | implement or debug against current API payloads |
| [FRONTEND-IMPLEMENTATION-TRACKER.md](FRONTEND-IMPLEMENTATION-TRACKER.md) | track frontend progress and verification |
| [FEATURE-AUDIT.md](FEATURE-AUDIT.md) | inspect historical finding IDs and original code evidence |
| [BACKEND-CONTRACT-GAPS.md](BACKEND-CONTRACT-GAPS.md) | see concise remaining work only |

## Design system (redesign work)

| Document | Purpose |
|---|---|
| [UI-SYSTEM-CHECKLIST.md](UI-SYSTEM-CHECKLIST.md) | progress tracker for the design-system revamp, including the work log |
| [UI-COMPONENT-STANDARDS.md](UI-COMPONENT-STANDARDS.md) | component, token, icon, and state contract; shared component API reference |
| [UI-MODEL-WORKFLOW.md](UI-MODEL-WORKFLOW.md) | ownership and handoff rules when several agents or models work on UI |

## Operations

| Document | Purpose |
|---|---|
| [environment-setup.md](environment-setup.md) | local environment variables and setup |
| [PRODUCTION-CHECKLIST.md](PRODUCTION-CHECKLIST.md) | deployment and security checklist |

## Conventions used in these documents

- **Evidence**: `BE <path>:<line>` refers to the backend repo; `FE <path>:<line>`
  refers to the frontend repo. Line numbers are from the repository state at the
  time of the audit.
- **Finding IDs** are prefixed by feature area (`A-`, `ONB-`, `CAT-`, `PRD-`,
  `INV-`, `MKT-`, `CRT-`, `PAY-`, `ORD-`, `REV-`, `NOTIF-`, `SD-`). Cite the ID
  rather than repeating evidence.
- **Finding classes** in `FEATURE-AUDIT.md`: `MISSING`, `UNUSED`, `WRONG`,
  `DRIFT`, `DEAD`, `RISK`, `BACKEND-DEFECT`.
- Anything that was not verified at runtime is either stated as code-read
  evidence or listed under a slice's "Open questions".
