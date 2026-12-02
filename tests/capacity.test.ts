import test from "node:test";
import assert from "node:assert/strict";
import {
  computeCapacitySummary,
  validateMarketplaceCapacity,
} from "../src/lib/capacity";

test("marketplace capacity cannot exceed authorized minus reserved and blocked capacity", () => {
  const valid = validateMarketplaceCapacity({
    totalAuthorizedCapacity: 100,
    providerReservedCapacity: 20,
    marketplaceAllocatedCapacity: 70,
    blockedCapacity: 10,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.maxAllowed, 70);

  const invalid = validateMarketplaceCapacity({
    totalAuthorizedCapacity: 100,
    providerReservedCapacity: 20,
    marketplaceAllocatedCapacity: 75,
    blockedCapacity: 10,
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.maxAllowed, 70);
});

test("computeCapacitySummary calculates available marketplace capacity and utilization", () => {
  const summary = computeCapacitySummary({
    totalAuthorizedCapacity: 200,
    providerReservedCapacity: 40,
    marketplaceAllocatedCapacity: 150,
    blockedCapacity: 10,
    occupiedCapacity: 75,
  });

  assert.equal(summary.maxMarketplaceAllowed, 150);
  assert.equal(summary.availableMarketplaceCapacity, 75);
  assert.equal(summary.utilizationPercent, 50);
});
