# Parkeazy — Database Schema Plan

## 1. Database Engine & Strategy

- **Engine:** PostgreSQL 16+
- **ORM:** Prisma ORM (`prisma/schema.prisma`)
- **Primary Keys:** `cuid()` or `uuid()` string IDs for external safety and distributed generation.
- **Timestamps:** All core tables include `createdAt` (`DateTime @default(now())`) and `updatedAt` (`DateTime @updatedAt`).
- **Concurrency & Double-Booking Prevention:**
  - Booking creation runs inside `prisma.$transaction(..., { isolationLevel: 'Serializable' })` or uses row-level locking (`SELECT ... FOR UPDATE` on the target `ParkingSlot`) to guarantee two customers cannot reserve the same slot for overlapping `[startTime, endTime]` windows.
  - Short-lived `HELD` bookings expire automatically via `holdExpiresAt` (10 minutes) and are ignored once expired or swept by a scheduled cleanup job.

---

## 2. Entity-Relationship Overview

```text
User ──1:N──> Vehicle
User ──1:1──> ProviderProfile ──1:N──> ParkingFacility
ParkingFacility ──1:N──> FacilityStaff <──N:1── User (Manager / Attendant)
ParkingFacility ──1:N──> ParkingFloor ──1:N──> ParkingSlot
ParkingFacility ──1:N──> PricingRule
ParkingFacility ──1:N──> Review <──N:1── User
Booking ──N:1──> User (Customer)
Booking ──N:1──> Vehicle
Booking ──N:1──> ParkingFacility
Booking ──N:1──> ParkingSlot
Booking ──1:1──> Payment
Booking ──1:N──> CheckInEvent
Booking ──1:1──> Dispute
ProviderProfile ──1:N──> Payout
User ──1:N──> AuditLog
```

---

## 3. Enums

```prisma
enum UserRole {
  CUSTOMER
  ATTENDANT
  MANAGER
  PROVIDER
  ADMIN
}

enum ProviderStatus {
  PENDING_KYC
  APPROVED
  SUSPENDED
  REJECTED
}

enum FacilityStatus {
  DRAFT
  PENDING_APPROVAL
  ACTIVE
  PAUSED
  SUSPENDED
}

enum SlotType {
  STANDARD
  COMPACT
  SUV
  EV_CHARGING
  ACCESSIBLE
  MOTORCYCLE
}

enum SlotStatus {
  AVAILABLE
  MAINTENANCE
  DISABLED
}

enum BookingStatus {
  HELD          // Slot locked awaiting payment (10-min TTL)
  CONFIRMED     // Paid and scheduled
  CHECKED_IN    // Vehicle currently inside facility
  COMPLETED     // Checked out and settled
  CANCELLED     // Cancelled before check-in
  EXPIRED       // Hold timed out or no-show
}

enum PaymentStatus {
  PENDING
  SUCCEEDED
  FAILED
  REFUNDED
  PARTIALLY_REFUNDED
}

enum PayoutStatus {
  PENDING
  PROCESSING
  PAID
  FAILED
}

enum DisputeStatus {
  OPEN
  UNDER_REVIEW
  RESOLVED_REFUND
  RESOLVED_DENIED
}
```

---

## 4. Complete Entity Definitions

### 4.1 `User`
Core identity table for all 5 roles.
- `id` (PK)
- `email` (Unique, indexed)
- `phone` (Unique, nullable)
- `passwordHash` (nullable for OAuth-only users)
- `name`, `avatarUrl`
- `role` (`UserRole`, default `CUSTOMER`)
- `isActive` (`Boolean`, default `true`)
- `emailVerified` (`DateTime?`)
- `createdAt`, `updatedAt`

### 4.2 `Vehicle`
Customer-owned vehicles displayed in the mobile header pill and used for gate plate matching.
- `id` (PK)
- `userId` (FK -> `User.id`, indexed)
- `licensePlate` (String, normalized uppercase)
- `make` (e.g., `"Toyota"`), `model` (e.g., `"Camry"`), `color`
- `vehicleType` (`SlotType`, default `STANDARD`)
- `isDefault` (`Boolean`, default `false`)
- **Constraint:** `@@unique([userId, licensePlate])`

### 4.3 `ProviderProfile`
Business entity for parking lot owners (`PROVIDER` role).
- `id` (PK)
- `userId` (Unique FK -> `User.id`)
- `businessName`, `taxId`, `supportEmail`, `supportPhone`
- `kycDocumentUrl` (S3/R2 key)
- `stripeAccountId` (nullable, for Connect payouts)
- `status` (`ProviderStatus`, default `PENDING_KYC`)
- `commissionRate` (`Decimal(5,2)`, default `15.00` — platform fee %)
- `createdAt`, `updatedAt`

### 4.4 `ParkingFacility`
A physical parking garage, surface lot, or mall parking structure.
- `id` (PK)
- `providerId` (FK -> `ProviderProfile.id`, indexed)
- `name`, `slug` (Unique)
- `description`
- `addressLine1`, `city`, `state`, `postalCode`, `country`
- `latitude` (`Decimal(9,6)`), `longitude` (`Decimal(9,6)`) — indexed for bounding-box geospatial queries
- `images` (`String[]` — ordered gallery URLs)
- `amenities` (`String[]` — e.g., `["CCTV", "EV_CHARGING", "COVERED", "24_7", "VALET"]`)
- `operatingHours` (`Json` — per-day open/close times or `24/7`)
- `baseHourlyRate` (`Decimal(10,2)`), `currency` (`String`, default `"USD"`)
- `freeMinutes` (`Int`, default `0` — e.g., "2 hours free" promo support)
- `ratingAvg` (`Decimal(3,2)`, default `0`), `reviewCount` (`Int`, default `0`)
- `status` (`FacilityStatus`, default `DRAFT`)
- **Index:** `@@index([latitude, longitude, status])`

### 4.5 `FacilityStaff`
Maps `MANAGER` and `ATTENDANT` users to specific facilities.
- `id` (PK)
- `facilityId` (FK -> `ParkingFacility.id`)
- `userId` (FK -> `User.id`)
- `role` (`UserRole` — `MANAGER` or `ATTENDANT`)
- `assignedBy` (`String` — `User.id` of Provider/Admin)
- `isActive` (`Boolean`, default `true`)
- **Constraint:** `@@unique([facilityId, userId])`

### 4.6 `ParkingFloor`
Logical levels within a facility (e.g., `"1st Floor"`, `"2nd Floor"`, `"Basement B1"`).
- `id` (PK)
- `facilityId` (FK -> `ParkingFacility.id`, indexed)
- `name` (e.g., `"1st Floor"`), `levelOrder` (`Int`)
- `layoutConfig` (`Json?` — optional grid dimensions/aisle coordinates for the visual floor map)

### 4.7 `ParkingSlot`
Individual bookable parking bay (e.g., `A03`, `A04`).
- `id` (PK)
- `facilityId` (FK -> `ParkingFacility.id`, indexed)
- `floorId` (FK -> `ParkingFloor.id`, indexed)
- `slotCode` (String, e.g., `"A04"`)
- `slotType` (`SlotType`, default `STANDARD`)
- `status` (`SlotStatus`, default `AVAILABLE`)
- `gridX` (`Int?`), `gridY` (`Int?`) — visual placement on floor map
- **Constraint:** `@@unique([floorId, slotCode])`

### 4.8 `PricingRule`
Dynamic or tiered pricing overrides per facility.
- `id` (PK)
- `facilityId` (FK -> `ParkingFacility.id`, indexed)
- `name` (e.g., `"Weekend Peak"`, `"EV Bay Surcharge"`, `"Overnight Flat"`)
- `slotType` (`SlotType?` — null applies to all types)
- `hourlyRate` (`Decimal(10,2)`), `dailyMaxRate` (`Decimal(10,2)?`)
- `overstayHourlyRate` (`Decimal(10,2)?`)
- `daysOfWeek` (`Int[]` — `0-6`), `startHour` (`Int?`), `endHour` (`Int?`)
- `isActive` (`Boolean`, default `true`)

### 4.9 `Booking`
Core reservation & parking session record.
- `id` (PK)
- `bookingCode` (Unique, short human-readable code e.g. `PKZ-849201`)
- `customerId` (FK -> `User.id`, indexed)
- `vehicleId` (FK -> `Vehicle.id`)
- `facilityId` (FK -> `ParkingFacility.id`, indexed)
- `slotId` (FK -> `ParkingSlot.id`, indexed)
- `startTime` (`DateTime`), `endTime` (`DateTime`)
- `actualCheckIn` (`DateTime?`), `actualCheckOut` (`DateTime?`)
- `holdExpiresAt` (`DateTime?`)
- `qrToken` (Unique signed token for gate scanning)
- `baseAmount` (`Decimal(10,2)`), `taxAmount` (`Decimal(10,2)`), `platformFee` (`Decimal(10,2)`), `overstayAmount` (`Decimal(10,2)`, default `0`), `totalAmount` (`Decimal(10,2)`)
- `status` (`BookingStatus`, default `HELD`)
- `isWalkIn` (`Boolean`, default `false` — for attendant-logged walk-ins)
- **Indexes:**
  - `@@index([slotId, status, startTime, endTime])` (critical for overlap queries)
  - `@@index([customerId, status])`

### 4.10 `Payment`
Tracks payment intents, captures, and refunds.
- `id` (PK)
- `bookingId` (Unique FK -> `Booking.id`)
- `provider` (String, e.g., `"STRIPE"`)
- `externalIntentId` (Unique String)
- `amount` (`Decimal(10,2)`), `currency` (`String`)
- `refundedAmount` (`Decimal(10,2)`, default `0`)
- `status` (`PaymentStatus`, default `PENDING`)
- `paidAt` (`DateTime?`)

### 4.11 `CheckInEvent`
Immutable gate activity log for attendant audits and live dashboard timelines.
- `id` (PK)
- `bookingId` (FK -> `Booking.id`, indexed)
- `attendantId` (FK -> `User.id`)
- `eventType` (String: `"CHECK_IN" | "CHECK_OUT" | "OVERSTAY_COLLECTED" | "MANUAL_OVERRIDE"`)
- `notes` (`String?`)
- `occurredAt` (`DateTime @default(now())`)

### 4.12 `Review`
Customer ratings & feedback after a `COMPLETED` booking.
- `id` (PK)
- `facilityId` (FK -> `ParkingFacility.id`, indexed)
- `customerId` (FK -> `User.id`)
- `bookingId` (Unique FK -> `Booking.id`)
- `rating` (`Int` — 1 to 5)
- `comment` (`String?`)
- `createdAt` (`DateTime @default(now())`)

### 4.13 `Payout`
Provider settlement batches.
- `id` (PK)
- `providerId` (FK -> `ProviderProfile.id`, indexed)
- `periodStart` (`DateTime`), `periodEnd` (`DateTime`)
- `grossAmount` (`Decimal(12,2)`), `platformFee` (`Decimal(12,2)`), `netAmount` (`Decimal(12,2)`)
- `status` (`PayoutStatus`, default `PENDING`)
- `externalTransferId` (`String?`)
- `paidAt` (`DateTime?`)

### 4.14 `Dispute`
Customer/Provider issue resolution managed by Admins.
- `id` (PK)
- `bookingId` (Unique FK -> `Booking.id`)
- `openedById` (FK -> `User.id`)
- `reason` (`String`), `description` (`String`)
- `status` (`DisputeStatus`, default `OPEN`)
- `resolutionNotes` (`String?`)
- `resolvedById` (`String?`)

### 4.15 `AuditLog`
Platform-wide compliance and security trail.
- `id` (PK)
- `actorId` (FK -> `User.id`, indexed)
- `action` (String, e.g., `"PROVIDER_APPROVED"`, `"BOOKING_REFUNDED"`, `"SLOT_DISABLED"`)
- `targetType` (`String`), `targetId` (`String`)
- `metadata` (`Json?`)
- `createdAt` (`DateTime @default(now())`)
