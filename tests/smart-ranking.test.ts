import test from "node:test";
import assert from "node:assert/strict";
import {
  buildEntranceDirectionsUrl,
  isAvailabilityFresh,
  rankParkingResults,
} from "../src/lib/smart-ranking";

test("rankParkingResults prioritizes available, fresh, verified, closer properties", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const stale = new Date("2026-12-08T00:00:00Z");

  const ranked = rankParkingResults(
    [
      {
        id: "stale-far",
        availableCapacity: 10,
        distanceKm: 12,
        hourlyPrice: 8,
        ratingAvg: 4.0,
        verificationStatus: "APPROVED",
        lastAvailabilityUpdatedAt: stale,
      },
      {
        id: "fresh-close",
        availableCapacity: 5,
        distanceKm: 1.2,
        hourlyPrice: 4.5,
        ratingAvg: 4.8,
        verificationStatus: "APPROVED",
        lastAvailabilityUpdatedAt: now,
      },
    ],
    now
  );

  assert.equal(ranked[0].id, "fresh-close");
  assert.equal(ranked[0].isFreshAvailability, true);
  assert.equal(ranked[1].isFreshAvailability, false);
  assert.equal(isAvailabilityFresh(stale, now), false);

  const dir = buildEntranceDirectionsUrl(40.7589, -73.9851);
  assert.ok(dir.includes("40.7589,-73.9851"));
});
