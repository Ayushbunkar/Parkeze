# ParkEazy Security Checklist

- [x] **RBAC & Least Privilege**: 7 distinct roles enforced server-side via `requireApiAuth` / `requirePageRole` (`src/lib/rbac.ts`, `src/lib/auth-guard.ts`).
- [x] **IDOR Protection**: Customer bookings, provider properties, and attendant gate actions validate ownership/assignment (`src/lib/scope-guards.ts`).
- [x] **Payment & Webhook Integrity**: Razorpay payment & raw-body webhook HMAC-SHA256 verification (`src/lib/razorpay.ts`), idempotent `WebhookEventLog`.
- [x] **Signed QR Passes**: HMAC-signed QR tokens with expiry and tampering rejection (`src/lib/gate-pass.ts`).
- [x] **HTTP Security Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `poweredByHeader: false` (`next.config.ts`).
- [x] **Upload Validation**: MIME allowlist (JPEG/PNG/WEBP/PDF; blocks SVG/HTML/executables) and 5MB cap (`src/lib/storage.ts`).
- [x] **PWA Cache Isolation**: Service worker (`public/sw.js`) excludes `/api/`, `/admin`, `/provider`, `/attendant`, `/bookings`, `/payments`, `/login`, and `/register`.
- [x] **Rate Limiting & Brute-Force Lockout**: Sliding-window rate limiter (`src/lib/rate-limit.ts`) and 5-attempt login lockout (`src/lib/login-protection.ts`).
- [ ] **Production Secrets Rotation**: Ensure unique production `BETTER_AUTH_SECRET`, `QR_SIGNING_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are set in the hosting environment.
