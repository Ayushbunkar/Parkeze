# ParkEazy AI & Smart Parking Hardware Architecture

## 1. Architectural Isolation Principle
All AI and IoT modules live behind an optional integration layer (`src/lib/ai-ecosystem.ts`, `src/lib/iot-gateway.ts`, `/api/v1/ai/*`, `/api/v1/iot/*`). **Core booking, payment, and gate pass verification NEVER depend on AI or external IoT hardware.** If any external AI service or IoT device goes offline, ParkEazy continues normal operations using server-side inventory, Razorpay verification, and signed QR/PIN passes.

## 2. AI Capabilities
- **Recommendations** (`recommendParkingOptions`): Filters strictly for `isApproved` and `availableSpaces > 0` so unavailable spaces are never recommended.
- **Demand Forecasting**: Clearly separated from verified real-time occupancy (`src/lib/provider-analytics.ts`).
- **Pricing Assistant** (`/api/v1/ai/pricing-assistant`): Generates rate suggestions clamped within provider-defined `[minAllowed, maxAllowed]` limits and requires explicit provider approval (`PATCH` -> `APPROVED`) before modifying `PropertyPricingRule`.
- **Support Assistant** (`/api/v1/ai/assistant`): Restricted strictly to the authenticated user's own booking, payment, direction, and extension data.

## 3. Hardware Compatibility & Gate Integration
- Supported device types in `IoTDeviceRegistry`: `OCCUPANCY_SENSOR`, `GATE_CONTROLLER`, `ANPR_CAMERA`, `COUNTER`.
- Devices authenticate via per-device hashed secrets (`SHA-256` + `crypto.timingSafeEqual`).
- Gate unlock (`evaluateGateUnlock`) requires a valid HMAC-signed QR token + active `CONFIRMED`/`CHECKED_IN` booking, or an authorized attendant/manager emergency override. Unverified QR codes are always rejected.
- Heartbeat monitoring (`detectOfflineDevices`) flags stale devices without blocking gate check-in/out.

## 4. ANPR Privacy, Legal & Fallback Safeguards
- ANPR cameras remain disabled (`DISABLED_NO_LEGAL_AUTH`) unless `anprLegalAuthorized` is explicitly enabled.
- License plates are masked in event logs (`maskLicensePlate`).
- Low-confidence or unmatched reads always route to **human verification fallback** (`HUMAN_VERIFICATION_REQUIRED`) — ANPR alone never denies vehicle entry.
