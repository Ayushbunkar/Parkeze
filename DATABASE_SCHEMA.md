# ParkEazy Database Schema Reference

Canonical schema: [`prisma/schema.prisma`](./prisma/schema.prisma) (PostgreSQL via Prisma v7).

## Key Domain Groups

### 1. Identity & Access
- `User`, `Session`, `Account`, `Verification`, `PhoneOtp`
- 7 RBAC roles: `CUSTOMER`, `PROVIDER_OWNER`, `PROVIDER_MANAGER`, `PARKING_ATTENDANT`, `SUPER_ADMIN`, `SUPPORT_AGENT`, `FINANCE_ADMIN`

### 2. Provider & Inventory
- `ProviderProfile`, `ParkingProperty`, `PropertyVerificationLog`
- `ParkingSpace` (with `SpaceOccupancyState`: `AVAILABLE`, `HELD`, `BOOKED`, `OCCUPIED`, `BLOCKED`, `MAINTENANCE`, `INACTIVE`)
- `WalkInSession`, `InventoryDiscrepancyAlert`, `AvailabilityBlock`, `PropertyPricingRule`, `PricingScheduleRule`, `PropertyStaff`, `StaffShift`

### 3. Bookings & Customer Experience
- `PropertyBooking` (lifecycle: `SEARCHED` -> `AVAILABILITY_CHECKED` -> `TEMPORARILY_HELD` -> `PAYMENT_PENDING` -> `CONFIRMED` -> `CHECKED_IN` -> `CHECKED_OUT` -> `COMPLETED` + `CANCELLED`, `EXPIRED`, `PAYMENT_FAILED`, `REFUND_PENDING`, `REFUNDED`, `NO_SHOW`, `DISPUTED`)
- `CustomerVehicle`, `SavedProperty`, `RecentlyViewedProperty`, `RecentSearch`, `BookingWaitlist`, `EventParkingPackage`

### 4. Payments & Financial Ledger
- `PaymentTransaction`, `RefundTransaction`, `WebhookEventLog` (deduped by event ID), `FinancialLedgerEntry`, `SettlementRecord`

### 5. Communications, Trust & Governance
- `CustomerNotification`, `ProviderNotification`, `NotificationPreference`, `NotificationDispatchLog` (`dedupeKey @unique`)
- `SupportTicketRecord`, `SupportTicketMessage`, `SupportTicketHistory` (plus legacy `CustomerSupportTicket`, `SupportTicket`)
- `PropertyReview` (`bookingId @unique`, `isVerifiedBooking`, `moderationStatus`), `DisputeCase`, `IncidentReport`, `GateEventLog`, `FraudAlert`, `AuditLog`

### 6. Growth, Retention & BI
- `PromoCode`, `PromoRedemption`, `LoyaltyLedger`, `ReferralRecord`, `BookingCreditLedger`, `CorporateAccount`, `CorporateMember`, `CorporateInvoice`, `MonthlySubscription`
- `CityConfig`, `FeatureFlag`, `AnalyticsEvent`, `ScheduledReportConfig`
