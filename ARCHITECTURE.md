# Parkeazy — System Architecture & Repository Audit

## 1. Repository Audit Summary (Phase 0)

An inspection of `D:\Yash Coding2\Parkeaze` was performed prior to any code generation:

| Audit Area | Current State | Findings & Technical Decision |
| :--- | :--- | :--- |
| **`package.json` & Dependencies** | Not present | The workspace is an empty greenfield directory (`0` files). No existing dependencies to preserve or migrate. |
| **Next.js App Structure** | Not present | No `app/`, `pages/`, or `src/` directory exists. We will scaffold a clean **Next.js (App Router) + TypeScript** project. |
| **Database & Migrations** | Not present | No `prisma/`, `drizzle/`, or SQL migration files exist. We will adopt **PostgreSQL + Prisma ORM** for strict relational integrity and transactional slot locking. |
| **Authentication** | Not present | No auth providers, middleware, or session handlers exist. We will implement **Auth.js (NextAuth v5)** with role-based access control (RBAC) and database sessions/JWT claims. |
| **Reusable Components** | Not present | No UI primitives exist yet. We will build on **Tailwind CSS + shadcn/ui + Lucide React**, tailored to the two design directions (mobile-first lime/dark customer app + clean light SaaS operations dashboard). |
| **Incomplete / Broken Code** | None | Because the repository is empty, there are no broken implementations, dead routes, or legacy files to clean up or replace. |

> **Note on Preservation:** No existing files were deleted or modified during Phase 0. All architecture below establishes the baseline for Phase 1 scaffolding.

---

## 2. Target Technology Stack

- **Framework:** Next.js 15 (App Router, React Server Components, Server Actions, Route Handlers)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (Radix primitives), Lucide icons, Recharts (for revenue/occupancy analytics)
- **Database & ORM:** PostgreSQL 16+ with **Prisma ORM** (using `SELECT ... FOR UPDATE` / serializable transactions for double-booking prevention)
- **Authentication:** Auth.js v5 (Credentials + Google OAuth, extensible to phone/OTP) with HTTP-only session cookies and server-side RBAC guards
- **Validation:** Zod (shared schemas for client forms, Server Actions, and API Route Handlers)
- **Maps & Geospatial:** Mapbox GL JS or Google Maps Platform (custom price-pin markers, distance/ETA calculation, address autocomplete)
- **Payments:** Stripe (PaymentIntents + Stripe Connect for provider payouts + Webhooks) or Razorpay (configurable via payment adapter)
- **Caching & Rate Limiting:** Upstash Redis (API rate limiting, short-lived slot reservation holds)
- **File Storage:** Cloudflare R2 / AWS S3 (facility photos, provider KYC documents, vehicle/QR assets)

---

## 3. Visual & UX Architecture

Based on the product design references, Parkeazy is divided into two cohesive visual surfaces sharing one design system:

1. **Customer Experience (Mobile-First Responsive Web / PWA):**
   - **Theme:** High-contrast crisp white cards, dark charcoal (`#111315`) headers/CTAs, and electric lime (`#D4F637` / `#E2FF32`) primary highlights.
   - **Core Flows:**
     - **Home / Discovery:** Greeting header with active vehicle pill (e.g., plate number), address search bar with filter trigger, and horizontal/grid "Popular nearby places" cards with star ratings, distance, and hourly/free pricing.
     - **Interactive Map View:** Full-bleed map with floating price-pin markers, live user location, route preview, and bottom-sheet facility summary with *"Choose a Place"* CTA.
     - **Floor & Slot Selector:** Multi-floor tabs (`1st Floor`, `2nd Floor`, etc.), visual 2D bay layout showing available vs. occupied slots (e.g., `A03`, `A04`), EV/accessible badges, and instant booking summary.
     - **Digital Pass & Active Session:** QR code entry/exit pass, live timer, extension option, and receipt history.

2. **Operations & Governance Dashboards (Provider, Manager, Attendant, Admin):**
   - **Theme:** Clean light-mode SaaS layout (`#F8FAFC` canvas, `#FFFFFF` cards, soft borders, left sidebar navigation with role-scoped menu items, top search bar, notification bell, and user profile).
   - **Core Views:**
     - **Overview:** 4-column KPI cards (Active Bookings, Occupancy Rate, Pending Reviews/Approvals, Monthly Revenue) with trend pills (`+12%`, etc.).
     - **Analytics & Activity:** Revenue comparison bar charts (monthly/weekly), live facility occupancy progress bars, recent check-in/out activity timeline, and operational task checklists.
     - **Attendant Gate Console:** Fast mobile/tablet-friendly QR scanner, plate lookup, manual check-in/check-out, overstay fee collection, and slot status override.

---

## 4. Role-Based Access Control (RBAC) & Permissions

Parkeazy defines **five** distinct roles. Permissions are enforced at three layers: Next.js Middleware (route-level), Server Components/Actions, and API Route Handlers (resource-ownership checks).

| Capability / Resource | Customer | Attendant | Manager | Provider (Owner) | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Browse & Search Facilities** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Manage Own Vehicles** | ✅ | ❌ | ❌ | ❌ | ✅ (support) |
| **Create / Cancel Own Bookings** | ✅ | ❌ | ❌ | ❌ | ✅ (override) |
| **View Own Passes & Receipts** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Leave Facility Reviews** | ✅ (completed) | ❌ | ❌ | ❌ | ✅ (moderate) |
| **Scan QR / Check-In & Check-Out** | ❌ | ✅ (assigned) | ✅ (assigned) | ✅ (owned) | ✅ |
| **Toggle Slot Maintenance / Block** | ❌ | ✅ (assigned) | ✅ (assigned) | ✅ (owned) | ✅ |
| **Log Walk-In / Offline Vehicles** | ❌ | ✅ (assigned) | ✅ (assigned) | ✅ (owned) | ✅ |
| **Manage Facility Pricing & Hours** | ❌ | ❌ | ✅ (assigned) | ✅ (owned) | ✅ |
| **Manage Floors, Zones & Slots** | ❌ | ❌ | ✅ (assigned) | ✅ (owned) | ✅ |
| **Assign Attendants to Facilities** | ❌ | ❌ | ✅ (assigned) | ✅ (owned) | ✅ |
| **Create / Edit Facility Listings** | ❌ | ❌ | ❌ | ✅ (owned) | ✅ |
| **Assign Managers to Facilities** | ❌ | ❌ | ❌ | ✅ (owned) | ✅ |
| **View Financial Reports & Payouts** | ❌ | ❌ | ✅ (facility-level) | ✅ (org-level) | ✅ (platform) |
| **Request / Configure Payout Bank** | ❌ | ❌ | ❌ | ✅ (owned) | ✅ |
| **Approve / Suspend Providers & Lots** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Resolve Disputes & Issue Refunds** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Manage Platform Fees & Audit Logs** | ❌ | ❌ | ❌ | ❌ | ✅ |

### Scoping Rules
- **Customer:** Scoped strictly to `userId === session.user.id`.
- **Attendant & Manager:** Scoped via `FacilityStaff` assignments (`facilityId IN assignedFacilityIds`). An attendant cannot view revenue totals or edit pricing.
- **Provider:** Scoped via `ProviderOrganization` ownership (`providerId === session.user.providerId`).
- **Admin:** Global platform access; all destructive or financial overrides are recorded in `AuditLog`.

---

## 5. API Architecture

All backend endpoints live under `src/app/api/v1/` (plus Auth.js under `src/app/api/auth/[...nextauth]/`).

### Conventions
- **Request/Response Format:** JSON (`application/json`) with standardized envelope:
  - Success: `{ "data": ..., "meta"?: { "page", "limit", "total" } }`
  - Error: `{ "error": { "code": "SLOT_UNAVAILABLE", "message": "...", "details"?: ... } }`
- **Validation:** Every `POST`/`PATCH`/`PUT` body and query param is parsed with **Zod**; invalid payloads return `400 Bad Request`.
- **Auth & RBAC Middleware:** Reusable `withAuth(allowedRoles, handler)` wrapper checks session, role, and facility/org ownership before executing business logic.
- **Idempotency:** Booking creation and payment confirmation accept an `Idempotency-Key` header to prevent duplicate charges on network retries.
- **Concurrency Control:** Slot reservation executes inside a PostgreSQL transaction checking overlapping `[startTime, endTime]` windows for `status IN ('HELD', 'CONFIRMED', 'CHECKED_IN')`.

### Core Endpoint Groups
- **`/api/v1/health`** — `GET` Liveness & DB readiness check.
- **`/api/v1/facilities`** — `GET` Geospatial search (lat, lng, radius, price, amenities, availability window), `POST` create facility (Provider/Admin).
- **`/api/v1/facilities/[id]`** — `GET` facility details + floors + live slot availability, `PATCH` update (Provider/Manager/Admin).
- **`/api/v1/facilities/[id]/slots`** — `GET` floor/slot grid, `POST` bulk-generate slots, `PATCH` toggle maintenance/status.
- **`/api/v1/vehicles`** — `GET`, `POST`, `DELETE` customer's saved vehicles.
- **`/api/v1/bookings`** — `GET` user/facility bookings, `POST` create booking hold (with 10-min expiry), `GET /[id]`, `PATCH /[id]/cancel`, `PATCH /[id]/extend`.
- **`/api/v1/attendant/check-in`** — `POST` validate QR token or plate number, transition booking to `CHECKED_IN`, log `CheckInEvent`.
- **`/api/v1/attendant/check-out`** — `POST` calculate overstay fees if any, transition booking to `COMPLETED`, free slot.
- **`/api/v1/payments/intent`** — `POST` create Stripe PaymentIntent for a `HELD` booking.
- **`/api/v1/webhooks/stripe`** — `POST` verified webhook handler (`payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`).
- **`/api/v1/provider/analytics`** — `GET` KPIs, monthly revenue series, occupancy rates.
- **`/api/v1/provider/staff`** — `GET`, `POST`, `DELETE` assign/remove Managers and Attendants.
- **`/api/v1/admin/providers`** — `GET`, `PATCH` KYC verification & approval status.
- **`/api/v1/admin/disputes`** — `GET`, `PATCH` dispute resolution & refund triggers.

---

## 6. Target Folder Structure

```text
Parkeaze/
├── prisma/
│   ├── schema.prisma              # Database models, enums, indexes
│   ├── seed.ts                    # Dev seed (roles, sample facilities, floors, slots)
│   └── migrations/                # Versioned SQL migrations
├── public/
│   ├── images/                    # Static brand assets & fallback facility photos
│   └── manifest.json              # PWA manifest for mobile customer experience
├── src/
│   ├── app/
│   │   ├── (auth)/                # /login, /register, /forgot-password
│   │   ├── (customer)/            # /, /explore, /facilities/[id], /bookings, /vehicles, /profile
│   │   ├── (dashboard)/           # /dashboard (Provider & Manager shared shell)
│   │   │   ├── overview/
│   │   │   ├── facilities/
│   │   │   ├── bookings/
│   │   │   ├── staff/
│   │   │   └── finances/
│   │   ├── (attendant)/           # /attendant (Gate scanner, active vehicles, slot board)
│   │   ├── (admin)/               # /admin (Approvals, users, disputes, audit-logs, settings)
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   └── v1/                # Versioned REST endpoints
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                    # shadcn/ui primitives (Button, Card, Dialog, Tabs, etc.)
│   │   ├── customer/              # FacilityCard, MapPricePin, FloorSlotMap, BookingPassQR
│   │   ├── dashboard/             # SidebarNav, KpiCard, RevenueBarChart, ActivityTimeline
│   │   ├── attendant/             # QrScannerPanel, CheckInModal, SlotStatusGrid
│   │   └── shared/                # RoleBadge, EmptyState, LoadingSkeleton
│   ├── lib/
│   │   ├── auth.ts                # Auth.js configuration & session helpers
│   │   ├── db.ts                  # Singleton PrismaClient
│   │   ├── rbac.ts                # Permission matrix & assertion helpers
│   │   ├── env.ts                 # Zod-validated environment variables
│   │   ├── stripe.ts              # Payment & Connect client
│   │   ├── storage.ts             # S3/R2 signed upload helpers
│   │   └── utils.ts               # Formatting, distance/currency/time helpers
│   ├── server/
│   │   ├── services/              # Business logic (booking.service.ts, pricing.service.ts, etc.)
│   │   └── validators/            # Zod schemas shared with API & forms
│   ├── types/                     # Global TypeScript types & NextAuth module augmentation
│   └── middleware.ts              # Route protection & role-based redirects
├── .env.example
├── next.config.ts
├── package.json
└── tsconfig.json
```
