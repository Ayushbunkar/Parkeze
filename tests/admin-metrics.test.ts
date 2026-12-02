import test from "node:test";
import assert from "node:assert/strict";
import { computeAdminPlatformOverview } from "../src/lib/admin-metrics";

test("computeAdminPlatformOverview computes cancellation, refund, and utilization rates", () => {
  const res = computeAdminPlatformOverview({
    totalCustomers: 120,
    activeCustomers: 115,
    totalProviders: 12,
    approvedProperties: 18,
    pendingApprovals: 3,
    totalListedCapacity: 1500,
    activeParkingListings: 16,
    todaysBookings: 45,
    monthlyBookings: 620,
    grossBookingValue: 185000,
    platformRevenue: 27750,
    cancelledBookings: 50,
    refundedBookings: 25,
    totalBookings: 1000,
    occupiedSpaces: 450,
    allocatedSpaces: 1000,
  });

  assert.equal(res.cancellationRatePercent, 5);
  assert.equal(res.refundRatePercent, 2.5);
  assert.equal(res.providerUtilizationPercent, 45);
});
