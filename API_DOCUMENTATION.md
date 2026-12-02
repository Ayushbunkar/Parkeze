# ParkEazy API Documentation (`/api/v1/*`)

All endpoints return `{ data }` on success or `{ error: { code, message } }` with appropriate HTTP status codes.

## Health & Observability
- `GET /api/v1/health` — Database connectivity, latency, and non-PII observability counters (`failedWebhooksCount`, `failedNotificationsCount`, `openFraudAlertsCount`).

## Customer Discovery, Bookings & Retention
- `GET /api/v1/customer/search` & `GET /api/v1/customer/autocomplete` — Smart location & availability search
- `GET /api/v1/customer/bookings`, `POST /api/v1/bookings/hold`, `POST /api/v1/bookings/[id]/checkout`, `POST /api/v1/bookings/[id]/confirm`, `POST /api/v1/bookings/[id]/cancel`, `POST /api/v1/bookings/[id]/extend`, `POST /api/v1/bookings/[id]/reschedule`, `POST /api/v1/bookings/group`, `POST /api/v1/bookings/waitlist`
- `GET/POST/PATCH/DELETE /api/v1/customer/vehicles`, `saved`, `account`
- `POST/PATCH /api/v1/customer/reviews` — Verified completed-booking reviews, reporting, and admin moderation
- `GET/POST /api/v1/customer/retention` — Promo validation, referrals, loyalty point redemption, credits
- `GET/POST /api/v1/corporate`, `GET/POST /api/v1/subscriptions`, `GET/POST /api/v1/events`

## Payments & Webhooks
- `POST /api/v1/payments/razorpay/order`
- `POST /api/v1/payments/razorpay/verify` (HMAC-SHA256 signature verification)
- `POST /api/v1/payments/razorpay/refund`
- `POST /api/v1/webhooks/razorpay` (raw body HMAC signature verification + idempotent `WebhookEventLog`)

## Provider Operations
- `GET/POST /api/v1/provider/onboarding`, `properties`, `spaces`, `inventory/bulk`, `inventory/reconcile`, `inventory/walk-in`, `calendar`, `listings`, `pricing`, `staff`, `shifts`, `uploads`, `support`
- `GET /api/v1/provider/analytics` — Multi-location KPIs, forecasting, alerts
- `GET /api/v1/provider/reports` — Bulk CSV & printable PDF export (`bookings`, `earnings`, `inventory`, `occupancy`, `settlements`, `staff_activity`)

## Attendant Gate Operations
- `POST /api/v1/attendant/verify`, `check-in`, `check-out`, `incidents`

## Notifications, Support, Disputes & Admin
- `GET/PATCH/POST /api/v1/notifications` — Preferences, history, and retry dispatch
- `GET/POST/PATCH /api/v1/support/tickets` — Unified ticket threads & audit history
- `GET/POST/PATCH /api/v1/disputes` — Incident & dispute workflows
- `GET/POST/PATCH /api/v1/admin/users`, `providers/[id]`, `properties/[id]`, `config`, `analytics`, `analytics/export`
- `POST /api/v1/analytics/events` — PII-scrubbed funnel telemetry
