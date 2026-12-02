-- PostgreSQL Database-Level Exclusion Constraint for Double-Booking Prevention
-- Apply after Prisma schema push/migrate on PostgreSQL:
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "PropertyBooking"
  DROP CONSTRAINT IF EXISTS "no_overlapping_active_space_bookings";

ALTER TABLE "PropertyBooking"
  ADD CONSTRAINT "no_overlapping_active_space_bookings"
  EXCLUDE USING gist (
    "spaceId" WITH =,
    tsrange("startTime", "endTime", '[)') WITH &&
  )
  WHERE (
    "spaceId" IS NOT NULL
    AND "status" IN ('TEMPORARILY_HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'CHECKED_IN')
  );
