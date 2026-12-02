import test from "node:test";
import assert from "node:assert/strict";
import {
  SPACE_STATES,
  canTransitionSpaceState,
  reconcilePropertyInventory,
} from "../src/lib/inventory-state";

test("space state machine prevents invalid status transitions", () => {
  assert.equal(SPACE_STATES.length, 7);
  assert.equal(canTransitionSpaceState("AVAILABLE", "HELD"), true);
  assert.equal(canTransitionSpaceState("HELD", "BOOKED"), true);
  assert.equal(canTransitionSpaceState("BOOKED", "OCCUPIED"), true);
  assert.equal(canTransitionSpaceState("OCCUPIED", "AVAILABLE"), true);

  // Invalid transitions
  assert.equal(canTransitionSpaceState("INACTIVE", "OCCUPIED"), false);
  assert.equal(canTransitionSpaceState("INACTIVE", "BOOKED"), false);
  assert.equal(canTransitionSpaceState("OCCUPIED", "HELD"), false);
});

test("reconcilePropertyInventory flags stale availability and capacity mismatches", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const staleTime = new Date("2026-12-08T00:00:00Z"); // 60h old

  const res = reconcilePropertyInventory({
    totalAuthorizedCapacity: 10,
    providerReservedCapacity: 2,
    marketplaceAllocatedCapacity: 9, // exceeds maxAllowed (10 - 2 - 1 = 7)
    lastAvailabilityUpdatedAt: staleTime,
    now,
    spaces: [
      { id: "1", isActive: true, currentState: "AVAILABLE" },
      { id: "2", isActive: true, currentState: "OCCUPIED" },
      { id: "3", isActive: true, currentState: "MAINTENANCE" },
    ],
  });

  assert.equal(res.autoPauseListing, true);
  assert.equal(res.blockedSpaces, 1);
  assert.equal(res.occupiedSpaces, 1);
  assert.equal(res.availableSpaces, 1);
  assert.ok(res.alerts.some((a) => a.alertType === "STALE_AVAILABILITY"));
  assert.ok(res.alerts.some((a) => a.alertType === "CAPACITY_MISMATCH"));
});
