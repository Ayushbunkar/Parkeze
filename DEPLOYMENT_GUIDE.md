# ParkEazy Deployment Guide

## 1. Prerequisites
- Node.js 20+ LTS
- Managed PostgreSQL 15+ (with PostGIS extension enabled where geospatial indexing is used)
- HTTPS-enabled reverse proxy / hosting platform (e.g., Vercel, Railway, Fly.io, AWS ECS/EC2 with Nginx + TLS)

## 2. Required Environment Variables
See [`ENVIRONMENT_VARIABLES.md`](./ENVIRONMENT_VARIABLES.md) for the full list:
- `DATABASE_URL` (PostgreSQL connection string)
- `BETTER_AUTH_SECRET` (32+ char random secret) & `BETTER_AUTH_URL`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `QR_SIGNING_SECRET` (separate from auth secret)
- Optional: `EMAIL_WEBHOOK_URL`, `SMS_WEBHOOK_URL`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

## 3. Staging & Production Deployment Steps
1. Provision managed PostgreSQL and verify connectivity.
2. Run schema migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
3. Build and verify:
   ```bash
   npm run typecheck
   npx tsx --test tests/*.test.ts
   npm run build
   ```
4. Start production server (`npm run start`) behind HTTPS.
5. Verify `/api/v1/health` returns HTTP `200` with `"database": "connected"`.
6. Configure Razorpay webhook URL (`https://<domain>/api/v1/webhooks/razorpay`) and automated database backups.
