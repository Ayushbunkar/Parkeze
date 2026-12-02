# Parkeazy — Phased Feature Roadmap & Implementation Sequence

This roadmap defines the exact build order from a greenfield repository to a production-ready multi-role parking platform.

---

## Phase 1: Project Foundation, Auth & RBAC (Weeks 1–2)
**Goal:** Bootable Next.js App Router app with PostgreSQL, Prisma, Auth.js, and role-protected route shells.
- Scaffold Next.js (TypeScript, Tailwind CSS v4, ESLint, Prettier) and install shadcn/ui primitives.
- Implement `prisma/schema.prisma` for core identity & facility models (`User`, `Vehicle`, `ProviderProfile`, `FacilityStaff`, `AuditLog`) and run initial migration + seed script.
- Configure Auth.js v5 (Credentials + Google OAuth) with `role` and `providerId` claims.
- Build `src/middleware.ts` and `src/lib/rbac.ts` enforcing route/API access for `CUSTOMER`, `ATTENDANT`, `MANAGER`, `PROVIDER`, and `ADMIN`.
- Create `/api/v1/health` and Auth UI (`/login`, `/register`).

## Phase 2: Facility Inventory & Customer Discovery (Weeks 3–4)
**Goal:** Providers can list facilities with floors/slots; customers can search on a map and list view.
- Implement `ParkingFacility`, `ParkingFloor`, `ParkingSlot`, and `PricingRule` models & CRUD APIs.
- Build S3/R2 signed-URL image upload pipeline for facility photos.
- Build Customer Home & Explore UI (mobile-first layout with dark/lime accents):
  - Active vehicle selector pill + `/vehicles` management.
  - Address autocomplete + radius/price/amenity filters.
  - Interactive Mapbox/Google Maps view with floating price pins + bottom-sheet preview card.
  - Popular nearby facilities horizontal/grid cards.

## Phase 3: Floor/Slot Selection, Booking Engine & Payments (Weeks 5–6)
**Goal:** End-to-end transactional booking with double-booking prevention and Stripe payments.
- Implement `Booking` & `Payment` models with PostgreSQL transactional slot locking and 10-minute `HELD` TTL.
- Build interactive **Floor & Slot Selector** UI (`1st Floor`, `2nd Floor`, visual 2D bay grid showing `Available` vs `Occupied` vs `EV` slots).
- Integrate Stripe PaymentIntents + `/api/v1/webhooks/stripe` for idempotent confirmation.
- Build Customer Booking Pass view (QR code token, live countdown, cancel/extend flows, receipts) and post-completion Reviews.

## Phase 4: Attendant Gate Console & Live Occupancy (Week 7)
**Goal:** On-site attendants can check vehicles in/out, handle walk-ins, and manage bay statuses in real time.
- Build `/attendant` mobile/tablet-optimized console:
  - Camera QR scanner + manual booking code / license plate lookup.
  - Check-in & Check-out actions recording `CheckInEvent`.
  - Automated overstay fee calculation & collection.
  - Walk-in vehicle quick-booking and one-tap slot maintenance toggle.

## Phase 5: Provider & Manager Operations Dashboard (Weeks 8–9)
**Goal:** Light-mode SaaS dashboard for lot owners and managers to run operations and track revenue.
- Build `/dashboard` shell (left sidebar, top search, notifications, profile menu).
- **Overview Page:** 4-column KPI cards (Active Bookings, Live Occupancy %, Pending Reviews, Monthly Revenue) + Revenue Overview bar chart + Recent Activity timeline.
- **Facility & Slot Management:** Visual floor layout builder, bulk slot generator, dynamic pricing rules.
- **Staff Management:** Invite/assign `MANAGER` and `ATTENDANT` accounts per facility.
- **Finances:** Booking ledger, commission breakdown, and Stripe Connect payout onboarding.

## Phase 6: Admin Governance, Disputes & Payouts (Week 10)
**Goal:** Platform-wide oversight, KYC approval, dispute resolution, and audit compliance.
- Build `/admin` portal:
  - Provider KYC review & facility approval queue.
  - Platform-wide user & facility moderation (suspend/reactivate).
  - Dispute resolution center with partial/full Stripe refund triggers.
  - Scheduled/manual Provider Payout batches and immutable `AuditLog` viewer.

## Phase 7: Production Hardening, PWA & Observability (Weeks 11–12)
**Goal:** Performance, reliability, and launch readiness.
- Add Upstash Redis rate limiting and automated expired-hold cleanup cron.
- Configure PWA manifest + offline-friendly QR pass caching for underground garages with weak signal.
- Integrate Sentry error tracking, transactional emails (Resend), and SMS gate alerts (Twilio).
- Write Playwright E2E tests for booking concurrency, RBAC boundaries, and Stripe webhook flows.
