# ParkEazy — Production Engineering & Operations Runbook

## 1. Environments (Staging vs. Production)
- **Staging:** Deploy from `staging` branch with isolated PostgreSQL database, Razorpay Test Mode keys (`rzp_test_*`), and `NEXT_PUBLIC_APP_URL=https://staging.parkeazy.app`.
- **Production:** Deploy from `main` branch with managed PostgreSQL (PITR enabled), Razorpay Live Mode keys (`rzp_live_*`), unique `BETTER_AUTH_SECRET` & `QR_SIGNING_SECRET`, and `NODE_ENV=production`.

## 2. Database Migrations & Exclusion Constraint
1. Run `npx prisma migrate deploy` during CI/CD release step before starting new application instances.
2. Ensure `prisma/migrations/0005_booking_exclusion_constraint.sql` (`btree_gist` + `no_overlapping_active_space_bookings`) is applied on PostgreSQL.

## 3. Automated Backups & Restore Procedure
- **Automated Backups:** Configure daily snapshots + continuous WAL archiving (Point-in-Time Recovery) on managed PostgreSQL (Neon / RDS / Supabase) with 30-day retention.
- **Logical Backup Command:**
  ```sh
  pg_dump --format=custom --no-owner --dbname="$DATABASE_URL" --file="parkeazy-$(date +%F).dump"
  ```
- **Restore Procedure:**
  1. Provision a clean target database and enable `btree_gist`.
  2. Restore: `pg_restore --clean --if-exists --dbname="$TARGET_DATABASE_URL" parkeazy-YYYY-MM-DD.dump`.
  3. Verify `GET /api/v1/health` returns `200 OK` (`database: "connected"`).

## 4. Monitoring, Rate Limiting & Webhook Recovery
- **Health Check:** Poll `GET /api/v1/health` every 30s from uptime monitor.
- **Rate Limiting:** `src/lib/rate-limit.ts` protects retention/OTP endpoints; pair with Upstash Redis in multi-region deployments.
- **Webhook Idempotency:** `WebhookEventLog.eventId` deduplicates Razorpay retries. If a webhook fails downstream, safely replay from Razorpay Dashboard after resolving the incident.
