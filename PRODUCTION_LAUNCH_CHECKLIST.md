# ParkEazy Production Launch Checklist

## Application & Build
- [x] `npm run typecheck` passes with 0 errors
- [x] `npx tsx --test tests/*.test.ts` passes all automated tests
- [x] `npm run build` compiles all 106 routes cleanly
- [x] Light and dark themes supported across components
- [x] Standalone PWA manifest (`public/manifest.json`) and secure service worker (`public/sw.js`) configured

## Infrastructure & Launch Blockers (Must Complete in Target Environment)
- [ ] **Managed PostgreSQL**: Provision production PostgreSQL + PostGIS, set `DATABASE_URL`, and run `npx prisma migrate deploy`.
- [ ] **Live Credentials**: Configure `BETTER_AUTH_SECRET`, `QR_SIGNING_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and optional `EMAIL_WEBHOOK_URL` / `SMS_WEBHOOK_URL`.
- [ ] **Backups & Monitoring**: Enable automated PITR database backups, off-region snapshot copies, and uptime alerts on `GET /api/v1/health`.
- [ ] **Legal Review**: Have qualified legal counsel review `/terms`, `/privacy`, `/refund-policy`, provider agreements, and data retention rules before public launch.
- [ ] **Live Staging E2E**: Execute end-to-end checkout, webhook, refund, and mobile device (320px/375px/414px) verification against staging PostgreSQL.
