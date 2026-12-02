import test from "node:test";
import assert from "node:assert/strict";
import {
  computeCapacityForecast,
  computeOperationalPerformance,
  generateOperationsAlerts,
} from "../src/lib/provider-analytics";

test("computeOperationalPerformance separates verified physical occupancy from estimated booked occupancy", () => {
  const perf = computeOperationalPerformance({
    bookings: [
      {
        id: "b1",
        propertyId: "p1",
        status: "COMPLETED",
        startTime: new Date("2026-06-01T10:00:00Z"),
        endTime: new Date("2026-06-01T12:00:00Z"),
        actualCheckIn: new Date("2026-06-01T10:15:00Z"),
        actualCheckOut: new Date("2026-06-01T12:30:00Z"),
        totalAmount: 40,
      },
      {
        id: "b2",
        propertyId: "p1",
        status: "NO_SHOW",
        startTime: new Date("2026-06-01T14:00:00Z"),
        endTime: new Date("2026-06-01T16:00:00Z"),
        totalAmount: 25,
      },
      {
        id: "b3",
        propertyId: "p1",
        status: "CANCELLED",
        startTime: new Date("2026-06-01T18:00:00Z"),
        endTime: new Date("2026-06-01T20:00:00Z"),
        totalAmount: 30,
      },
    ],
    totalAllocatedSpaces: 10,
    verifiedPhysicalOccupiedSpaces: 3,
    estimatedBookedSpaces: 7,
    discrepancyCount: 0,
  });

  assert.equal(perf.avgCheckInDelayMinutes, 15);
  assert.equal(perf.avgCheckOutDelayMinutes, 30);
  assert.equal(perf.noShowPercent, 33.33);
  assert.equal(perf.cancellationPercent, 33.33);
  assert.equal(perf.verifiedPhysicalOccupancyPercent, 30);
  assert.equal(perf.estimatedBookedOccupancyPercent, 70);
});

test("computeCapacityForecast identifies busy hours and lost demand", () => {
  const forecast = computeCapacityForecast({
    bookings: [
      { startTime: new Date("2026-06-01T09:00:00Z"), status: "CONFIRMED" },
      { startTime: new Date("2026-06-01T09:30:00Z"), status: "COMPLETED" },
      { startTime: new Date("2026-06-01T14:00:00Z"), status: "CONFIRMED" },
    ],
    waitlistCount: 4,
  });

  assert.equal(forecast.busyHours[0], 9);
  assert.equal(forecast.lostDemandCount, 4);
});

test("generateOperationsAlerts flags overstays, stale feeds, and repeated discrepancies", () => {
  const now = new Date("2026-06-01T15:00:00Z");
  const alerts = generateOperationsAlerts({
    properties: [
      {
        id: "p1",
        name: "Central Plaza",
        allocatedSpaces: 10,
        verifiedOccupiedSpaces: 9,
        staleMinutes: 90,
        unreleasedSpacesCount: 1,
      },
    ],
    bookings: [
      {
        id: "b_overstay",
        propertyId: "p1",
        status: "CHECKED_IN",
        endTime: new Date("2026-06-01T14:00:00Z"),
      },
    ],
    discrepancyCountsByProperty: { p1: 3 },
    now,
  });

  const codes = alerts.map((a) => a.code);
  assert.ok(codes.includes("STALE_AVAILABILITY"));
  assert.ok(codes.includes("SPACE_NOT_RELEASED"));
  assert.ok(codes.includes("REPEATED_DISCREPANCY"));
  assert.ok(codes.includes("APPROACHING_CAPACITY_LIMIT"));
  assert.ok(codes.includes("OVERSTAY_ALERT"));
});
