# Parkeazy — External Services & Environment Variables

All environment variables must be validated at startup via `src/lib/env.ts` using **Zod** so missing or malformed secrets fail fast during build/boot.

---

## 1. Required External Services

| Service Category | Recommended Provider | Purpose |
| :--- | :--- | :--- |
| **Database** | PostgreSQL (Neon, Supabase, or RDS) | Primary relational store + transactional slot locking |
| **Authentication** | Auth.js v5 + Google OAuth | Session management, credentials & social login |
| **Maps & Geocoding** | Mapbox or Google Maps Platform | Interactive price-pin map, address autocomplete, distance/ETA |
| **Payments & Payouts** | Stripe + Stripe Connect | Customer checkout, refunds, webhooks, provider payouts |
| **Object Storage** | Cloudflare R2 or AWS S3 | Facility photos, provider KYC documents |
| **Cache / Rate Limit** | Upstash Redis | API rate limiting, short-lived slot hold tracking |
| **Transactional Email** | Resend | Booking confirmations, receipts, staff invites, KYC updates |
| **SMS / OTP (Optional)** | Twilio | Gate arrival alerts, phone verification |
| **Error Monitoring** | Sentry | Client & server exception tracking |

---

## 2. `.env.example` Template

```env
# ==========================================
# APP & RUNTIME
# ==========================================
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# ==========================================
# DATABASE (PostgreSQL + Prisma)
# ==========================================
DATABASE_URL="postgresql://postgres:password@localhost:5432/parkeaze?schema=public"
DIRECT_URL="postgresql://postgres:password@localhost:5432/parkeaze?schema=public"

# ==========================================
# AUTHENTICATION (Auth.js v5)
# ==========================================
AUTH_SECRET="replace-with-openssl-rand-base64-32"
AUTH_URL="http://localhost:3000"
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""

# QR Pass Signing Secret (HMAC-SHA256)
QR_SIGNING_SECRET="replace-with-32-char-secret"

# ==========================================
# MAPS & GEOLOCATION
# ==========================================
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=""
# Alternative if using Google Maps:
# NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=""

# ==========================================
# PAYMENTS (Stripe + Connect)
# ==========================================
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_CONNECT_CLIENT_ID="ca_..."

# ==========================================
# OBJECT STORAGE (Cloudflare R2 / AWS S3)
# ==========================================
S3_BUCKET_NAME="parkeaze-assets"
S3_REGION="auto"
S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""
NEXT_PUBLIC_CDN_URL="https://cdn.parkeaze.app"

# ==========================================
# REDIS (Upstash — Rate Limiting & Holds)
# ==========================================
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""

# ==========================================
# NOTIFICATIONS & MONITORING
# ==========================================
RESEND_API_KEY="re_..."
EMAIL_FROM="Parkeazy <no-reply@parkeaze.app>"
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_PHONE_NUMBER=""
SENTRY_DSN=""
```

---

## 3. Security Rules for Environment Variables
1. Never prefix server secrets (`DATABASE_URL`, `AUTH_SECRET`, `STRIPE_SECRET_KEY`, `QR_SIGNING_SECRET`, `S3_SECRET_ACCESS_KEY`) with `NEXT_PUBLIC_`.
2. Commit `.env.example` only; keep `.env` and `.env.local` in `.gitignore`.
3. Rotate `AUTH_SECRET` and `QR_SIGNING_SECRET` independently per environment (`development`, `staging`, `production`).
