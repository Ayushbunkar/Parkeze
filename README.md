# ParkEazy — Production Parking Marketplace Platform

ParkEazy connects unused parking capacity (hotels, residential societies, offices, commercial buildings, and authorized private owners) with customers needing verified nearby parking, complete with Provider Operations, Gate Attendant QR/PIN verification, and Super Admin governance.

## Core Experiences
1. **Customer App & Public SEO Site**: `/`, `/explore`, `/cities`, `/customer`, `/customer/search`, `/customer/account`
2. **Parking Provider Portal**: `/provider`, `/provider/properties`, `/provider/spaces`, `/provider/calendar`, `/provider/bookings`, `/provider/operations`, `/provider/pricing`, `/provider/staff`, `/provider/earnings`, `/provider/settlements`, `/provider/reviews`, `/provider/support`
3. **Gate Attendant Mobile App**: `/attendant`, `/attendant/login` (QR scanning, manual PIN verification, check-in/out, overtime, incident reporting)
4. **Super Admin & Finance/Support Console**: `/admin`, `/admin/properties`, `/admin/bookings`, `/admin/finance`, `/admin/governance`, `/admin/support`, `/admin/analytics`, `/admin/audit`

## Tech Stack
- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Database & ORM**: PostgreSQL + Prisma ORM (`prisma/schema.prisma`)
- **Auth**: Better Auth + RBAC (`src/lib/rbac.ts`, `src/lib/auth-guard.ts`)
- **Payments**: Razorpay Orders, Server Signature Verification, Idempotent Webhooks & Refunds (`src/lib/razorpay.ts`)
- **Charts & PWA**: Recharts (`recharts`), Web App Manifest (`public/manifest.json`), Service Worker (`public/sw.js`)

## Quick Start
```bash
npm install
npx prisma generate
npx prisma db push
npm run typecheck
npx tsx --test tests/*.test.ts
npm run build
```

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) and [PRODUCTION_LAUNCH_CHECKLIST.md](./PRODUCTION_LAUNCH_CHECKLIST.md) before going live.
