# Frontend Implementation Tracker

This is the single working checklist for frontend implementation and
integration. Use [BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md) as the
source of truth for backend readiness and
[FRONTEND-UPDATE-GUIDE.md](FRONTEND-UPDATE-GUIDE.md) for current request and
response contracts. Backend changes are live on Render per the project owner
(2026-12-09). Check a frontend item only after its UI behavior is implemented
and verified against the live contract.

**Checkbox convention:** `[x]` means the frontend behavior is implemented and
verified. A completed code change that still needs deployment or an authenticated
live check remains `[ ]` until that verification is complete.

## P0 - Production proxy

- [x] **Same-origin API and Sanctum proxy.** Vercel rewrites `/api/*` and
  `/sanctum/*`; browser requests use relative URLs with credentials enabled.
  The CSRF endpoint was verified through Vercel and its cookie was stored.

Backend route hardening and private KYC storage are tracked in
[BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md); no additional frontend
changes are required for `CAT-01`, `CAT-02`, `ONB-03`, `A-05`, or `ONB-05`.

## P1 - Integrity and contract handling

- [x] **PAY-02 - Server-authoritative checkout totals.** Checkout displays the
  calculation API's subtotal, shipping, tax, and total, and requires a fresh
  successful calculation before submission.
- [ ] **A-01 - 2FA login challenge.** Handle `requires_2fa`, retain the
  `challenge_token`, submit the code or recovery code to
  `POST /api/2fa/challenge`, and establish frontend auth state only after
  challenge success. Implemented; deployment and live verification remain.
- [x] **A-06 - Frontend signup email validation.** Reject missing or malformed
  email before submitting. Server-side validation remains a backend item.
- [x] **A-07 - Signup verification-email feedback.** Show whether the
  verification email was sent, failed, or its status was not returned, and
  carry that state to the verification screen.
- [ ] **CRT-01 / CRT-02 / CRT-03 - Cart availability UX.** Surface cart
  mutation `422` errors, show unavailable/out-of-stock states, constrain
  quantity controls using `max_quantity`, and prevent checkout for unavailable
  items. Implemented; deployment and live verification remain.
- [ ] **PRD-02 - Required attributes on publish.** Surface the backend's `422`
  missing-attributes response on the publish step and link the seller back to
  the relevant specifications. Implemented; deployment and live verification
  remain.
- [x] **NOTIF-03 - Email delivery contract.** Backend delivery worker and
  transport are live; signup verification-email result is surfaced under A-07.

## P2 - Backend capabilities to integrate

- [ ] **NOTIF-01 / NOTIF-02 - Notification API integration.** Replace the
  stale `/api/sellers/notifications*` calls with `/api/notifications*` in
  `useNotifications` (implemented and unit-tested); the old unread-count
  endpoint had returned 404. Verify list, unread count, read, mark-all-read,
  and delete for authenticated buyers and sellers after deploying this change.
- [ ] **NOTIF-05 - Notification preferences.** Settings UI now loads the
  dynamic notification types and saves `email_enabled` / `app_enabled` through
  `GET/PUT /api/notifications/preferences`; authenticated live verification
  remains after deployment.

- [ ] **INV-02 / INV-03 - Product variants.** Seller variant management and
  buyer variant selection, price/stock/gallery updates, and variant-aware cart
  identity. Product payloads and variant image endpoints are ready. Implemented;
  deployment and live verification remain.
- [ ] **SD-01 / SD-02 - Seller earnings and payouts.** Replace the current
  unavailable-state page with earnings summary/history, payout history, and
  withdrawal flow using the live seller endpoints. Implemented; deployment and
  live verification remain.
- [x] **SD-05 - Seller dashboard metrics.** Use `/products/my-stats` and
  `/inventory/summary` for supported KPIs.
- [ ] **A-02 - Account settings.** Profile details, profile-picture upload,
  and email update beyond the existing theme preference.
- [ ] **REV-03 - Review actions.** Edit/delete own reviews, reply, mark helpful,
  and flag using supported endpoints.
- [x] **INV-01 - Inventory management.** Seller inventory page with tracked
  product adjustments, low-stock and out-of-stock product/variant views, and
  bulk adjustments.
- [x] **PRD-06 - Bulk product status.** Add seller bulk status actions.
- [ ] **PRD-07 - Discount management.** Add seller discount create/update and
  removal flows.
- [ ] **PAY-03 - Shipping method selection.** Fetch shipping methods, refresh
  server calculations when cart or shipping choice changes, and submit the
  selected method. Keep the existing server-authoritative totals behavior.
  Implemented; deployment and live verification remain.
- [ ] **Paid-order refund requests.** Show refund eligibility and submit a
  reason through the buyer order flow; display the resulting status.
  Implemented; deployment and live verification remain.

## P3 - Data integration and correctness

- [x] **ORD-02 - Seller order statuses.** Align status choices with
  `processing | shipped | delivered | cancelled` and display update failures.
- [x] **ORD-03 / BD-03 - Buyer order statuses.** Remove the unused `completed`
  tab/filter and use supported order states.
- [ ] **ORD-04 - Order pagination and server-side status filters.** Consume
  `orders` and `pagination` from buyer and seller responses; request page and
  status from the API rather than filtering only the current client-side page.
  Implemented; deployment and live verification remain.
- [x] **PRD-01 - Product actions.** Hide Resume for `draft` and `denied`
  products; direct sellers to the appropriate edit/publish flow.
- [x] **BD-02 - Buyer dashboard failures.** Show an explicit error state when
  `getOrders` fails instead of presenting zeroed KPIs as real data.
- [x] **MKT-01 - Product room chips.** Marketplace cards consume
  `product.locations` from the list payload.
- [ ] **MKT-02 / MKT-08 - Product rating and sales metadata.** Add rating,
  review-count, and sales-count presentation when those fields are delivered
  by the backend.
- [ ] **MKT-05 - Filterable ranked browsing.** Preserve active filters when
  selecting top/trending/featured ranking after backend ranking-filter support
  is available.
- [ ] **ONB-03 / ONB-04 - KYC status and private document UX.** Show none,
  pending, approved, and rejected states with rejection reasons; use the
  authorized document endpoint and never expose private files through
  `/storage`. Implemented; deployment and live verification remain.
- [ ] **REV-05 / REV-06 / REV-07 - Review data presentation.** Render
  verified-purchase status, loaded latest reviews, and the agreed image shape
  after backend resource fixes are live.

## Backend work still blocking final integration

These are tracked in [BACKEND-CONTRACT-STATUS.md](BACKEND-CONTRACT-STATUS.md)
and should not be treated as completed frontend work until their APIs are live:

- **PAY-01:** unpaid order reservation expiry and restock.
- **A-06:** server-side signup email-format validation (frontend validation is
  already complete).
- **ONB-01 / ONB-06 / ONB-13 / ONB-14:** real phone OTP, persistence of both
  KYC documents, phone-format validation, and category-ID alignment.
- **PRD-03 / PRD-04 / PRD-05:** creation status, positive-price, and image-cap
  parity.
- **NOTIF-04:** trigger low/out-of-stock notifications from stock changes.
- **CAT-09:** optional category/location pagination.
- **A-09:** remember-me policy for unverified signup sessions.
- **MKT-02 / MKT-08 / MKT-05:** list rating/sales metadata and filterable
  ranked endpoints.
- **REV-05 / REV-06 / REV-07:** verified-purchase derivation, latest-review
  loading, and consistent review-image shape.

## Recommended implementation order

1. Deploy and verify notification routes and preferences for authenticated
   buyers and sellers.
2. Deploy and verify the implemented 2FA challenge, cart availability UX, and
   required-attribute publish errors against the live contracts.
3. Integrate seller earnings/payouts and product variants.
4. Add order pagination/status filtering, KYC status/document UX, and shipping
   method selection.
5. Finish account settings, review actions, discounts, then marketplace
   metadata/ranking as backend fields become available.

Each item can be implemented and verified as a separate task; update its
checkbox and the work log only after validation.

## Design-system and UI cleanup

### Legacy icons

- [x] Migrate `Carousels/TopProducts.vue` to `UiIcon`.
- [x] Migrate `Navigation/DashboardNavBar/NavLink.vue` to `UiIcon`.
- [x] Confirm `check:ui` reports no legacy-icon warnings.
- [x] Search all source imports for remaining `components/Ui/Icons/` usage.
- [x] Remove `app/components/Ui/Icons/` only after no imports or runtime
  dependencies remain.

### Remaining page groups

For each group, migrate legacy colors/borders to semantic tokens and complete
light/dark and responsive QA.

- [ ] Buying: cart.
- [ ] Buying: checkout.
- [ ] Buying: payment.
- [ ] Buying: buyer orders and order detail.
- [ ] Seller onboarding pages.
- [ ] Auth pages.
- [ ] Profile and settings.
- [ ] Error page.
- [ ] Marketplace product listing.
- [ ] Marketplace categories.
- [ ] Marketplace locations.
- [ ] Marketplace subcategories.
- [x] Gate or remove `response-preview.vue` (**PGS-01**).

## Work log

### 2026-12-01 - Checkout totals and signup feedback

- Completed PAY-02 frontend behavior: checkout renders server-calculated
  subtotal, shipping, tax, and total; invalid/missing totals are not replaced
  with client-computed values, and payment submission requires a fresh
  successful calculation.
- Completed frontend portions of A-06/A-07: validate email format before
  signup and communicate the verification-email result on the verification
  screen.
- Added focused checkout response-normalization tests; `npm.cmd run test --
  tests/unit/checkout.spec.ts` passed (2 tests).
- Build not run.

### 2026-12-01 - 2FA integration blocker

- At that time, the documented frontend contract was insufficient for a
  working 2FA screen: login returned `requires_2fa` before authenticating, but
  the verification endpoint required an authenticated user. No speculative UI
  integration was kept; A-01 remained blocked pending a backend contract.

### 2026-12-01 - Inventory management

- Added the seller inventory workspace with stock summary cards, tracked
  product pagination, low-stock and out-of-stock product/variant lists,
  individual quantity adjustments, and bulk adjustments.
- Added the Inventory seller-navigation entry and API composable.
- `npm.cmd run check:ui` passed with the two existing legacy-icon warnings.
- `npm.cmd run test` passed (3 files, 11 tests). Build not run.

### Legacy icon migration

- Replaced the remaining legacy icons in TopProducts and the dashboard
  navigation with registered `UiIcon` names.
- `npm.cmd run check:ui` passed (187 files scanned, zero legacy-icon warnings).
- `npm.cmd run test` passed (3 files, 11 tests). Build not run.

### 2026-12-08 - Frontend backlog & legacy icon removal

- Fixed `/sanctum` and `/storage` proxy targets in `nuxt.config.ts`, added `/storage/:path*`
  rewrite in `vercel.json`, and routed seller product, publish, carousel, and cart image URLs
  through `resolveBackendAssetUrl`.
- Gated `response-preview.vue` to dev mode (`404` in production; **PGS-01**).
- Restricted seller Resume action to `paused` products and routed `draft` products to publish
  (**PRD-01**); added bulk status selection and Activate/Pause actions (**PRD-06**).
- Added explicit buyer dashboard order error/loading states (**BD-02**) and removed unsupported
  `completed` order status tabs/options while preventing optimistic seller status drift (**ORD-02**,
  **ORD-03**, **BD-03**, **SD-06**).
- Replaced hardcoded `₦0.00` seller earnings KPIs with an explicit unavailable notice (**SD-02**).
- Fixed `useProductsApi` response unwrapping (`fetchMyStats`, `bulkUpdateStatus`, `updateStatus`,
  `publishProduct`) and wired seller dashboard metrics to `/products/my-stats` and
  `/inventory/summary` (**SD-05**).
- Migrated all remaining `<UiIcons*>` tags to `<UiIcon>` and removed `app/components/Ui/Icons/`.
- `npm.cmd run verify` passed (`check:ui`: 156 files, 0 warnings; `test`: 5 files, 15 tests;
  `nuxt build` succeeded).

### 2026-12-09 - Backend contract reconciliation

- Reconciled readiness against the backend status and integration guide after
  the project owner confirmed the backend changes are live on Render.
- Removed the obsolete A-01 backend blocker and recorded the available
  `challenge_token` / `/api/2fa/challenge` contract.
- Separated backend readiness from frontend completion: cart availability,
  required-attribute errors, variants, earnings/payouts, order pagination,
  notifications, KYC states, and other listed UI integrations remain
  unchecked until implemented and verified.
- Recorded backend-only blockers and an ordered frontend implementation plan.

### 2026-12-09 - Notification endpoint migration

- Updated notification list, unread-count, read, mark-all-read, and delete
  requests to use `/api/notifications/*`.
- Added a focused endpoint test; it passed. An unauthenticated request to the
  live unread-count route returned `401` rather than `404`, confirming the new
  route resolves. Authenticated buyer/seller integration verification remains
  open until the frontend change is deployed.
- The guide lists notification-preference endpoints but omits their response
  schema. The confirmed GET response returns the preference map in
  `data.preferences`; each event type has `email_enabled` and `app_enabled`
  booleans, matching the PUT payload. The UI uses returned keys and reports a
  shape error rather than assuming defaults.
- Added notification-preference controls to Account Settings and covered the
  GET/PUT contract in the focused unit tests.

### 2026-12-09 - 2FA, cart availability, and publish validation

- Added the login challenge step for `requires_2fa`; the session is established
  only after `POST /api/2fa/challenge` succeeds, then guest-cart transfer and
  existing post-login routing continue.
- Added stock metadata to cart item handling, quantity caps, availability
  messages, and cart/checkout guards for unavailable or over-stock items.
- Preserved publish API error details so required-attribute `422` responses
  show the backend message and a direct link to product specifications.
- These items remain unchecked until deployment and live verification.

### 2026-12-26 - Order pagination, shipping selection, refunds, and KYC status UX

- **ORD-04**: Added `getOrdersPage` and `getSellerOrdersPage` (pointing seller
  requests to `/api/seller/orders`), normalized paginated responses (`orders` +
  `pagination`), added server-side `?page=` and `?status=` filtering plus
  `UiPagination` controls on buyer and seller order pages, and migrated
  `Ui/Pagination.vue` and `buying/orders/index.vue` to semantic design tokens.
- **PAY-03**: Wired `GET /api/checkout/shipping-methods` on `buying/checkout.vue`,
  re-running `POST /api/checkout/calculate` when the selected method changes and
  submitting `shipping_method` on `POST /api/checkout/place-order`.
- **Paid-order refunds**: Added 24-hour refund eligibility state, refund status
  and note display, and `POST /api/orders/{orderNumber}/refund` submission on
  `buying/orders/[id].vue`, plus inline cancel confirmation and semantic tokens.
- **ONB-03 / ONB-04**: Updated `useOnboarding`, `selling/onboarding/index.vue`,
  and `selling/onboarding/kyc.vue` to handle `none | pending | approved | rejected`
  KYC states, show `rejection_reason` with resubmission, and preview private KYC
  documents via authenticated `GET /api/sellers/{seller}/document`.
- **SD-01 / SD-02**: Replaced `selling/earnings/index.vue` with live earnings
  summary (`GET /api/seller/earnings/summary`), paginated earnings and payout
  histories (`GET /api/seller/earnings`, `GET /api/seller/payouts`), and
  withdrawal submission (`POST /api/seller/payouts`) with unit tests.
- **INV-02 / INV-03**: Added `useVariantsApi` and `variants.ts`, buyer variant
  selection with swatch/price/stock/gallery updates and `variant_id` cart
  submission across product details, guest cart, and checkout, and a seller
  variant CRUD + variant image manager at
  `selling/products/[slug]/variants.vue`.
- These items remain unchecked until deployment and live verification.
