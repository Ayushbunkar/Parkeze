import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTIVE_HOLD_STATUSES,
  BookingEngine,
  BookingEngineError,
  type BookingStore,
  type BookingTxContext,
  type EngineBooking,
  type EngineProperty,
} from "../src/lib/booking-engine";
import {
  calculateServerPriceSnapshot,
  formatInPropertyTimezone,
} from "../src/lib/booking-pricing";

function createTestStore(spacesCount: number) {
  const property: EngineProperty = {
    id: "prop-1",
    isPublished: true,
    verificationStatus: "APPROVED",
    marketplaceAllocatedCapacity: spacesCount,
    timezone: "Asia/Kolkata",
    commissionRate: 15,
    pricing: {
      hourlyPrice: 100,
      dailyPrice: 600,
      gracePeriodMinutes: 15,
      overtimeHourlyRate: 150,
      vehicleCategoryRates: {},
    },
    spaces: Array.from({ length: spacesCount }, (_, i) => ({
      id: `sp-${i + 1}`,
      category: "STANDARD",
      isActive: true,
      currentState: "AVAILABLE",
    })),
    blocks: [],
  };
  const bookings: EngineBooking[] = [];
  let seq = 1;

  const store: BookingStore = {
    async runInTransaction<T>(fn: (tx: BookingTxContext) => Promise<T>) {
      const ctx: BookingTxContext = {
        async expireHolds() {
          return 0;
        },
        async findByIdempotencyKey() {
          return null;
        },
        async findBookingById(id) {
          return bookings.find((b) => b.id === id) ?? null;
        },
        async getPropertyWithLocks(_pid, start, end, excludeId) {
          const overlapping = bookings.filter(
            (b) =>
              b.id !== excludeId &&
              (ACTIVE_HOLD_STATUSES as readonly string[]).includes(b.status) &&
              b.startTime < end &&
              b.endTime > start
          );
          return { property, overlappingBookings: overlapping };
        },
        async createBooking(data) {
          const b = { ...data, id: `bk-${seq++}` };
          bookings.push(b);
          return b;
        },
        async updateBooking(id, patch) {
          const idx = bookings.findIndex((b) => b.id === id);
          bookings[idx] = { ...bookings[idx], ...patch };
          return bookings[idx];
        },
      };
      return fn(ctx);
    },
  };

  return { store, bookings };
}

test("group booking rolls back with zero partial allocation when capacity is insufficient", async () => {
  const { store, bookings } = createTestStore(2);
  const engine = new BookingEngine(store);

  await assert.rejects(
    () =>
      engine.createGroupReservation({
        propertyId: "prop-1",
        customerId: "cust-1",
        customerName: "Group Lead",
        vehicles: [
          { vehiclePlate: "MH01AA1111", vehicleType: "STANDARD" },
          { vehiclePlate: "MH01AA2222", vehicleType: "STANDARD" },
          { vehiclePlate: "MH01AA3333", vehicleType: "STANDARD" },
        ],
        startTime: new Date("2026-12-15T10:00:00Z"),
        durationMinutes: 120,
      }),
    (err: unknown) =>
      err instanceof BookingEngineError &&
      err.code === "GROUP_CAPACITY_INSUFFICIENT"
  );

  // Zero partial allocations occurred
  assert.equal(bookings.length, 0);

  // Requesting 2 spaces succeeds atomically
  const group = await engine.createGroupReservation({
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Group Lead",
    vehicles: [
      { vehiclePlate: "MH01AA1111", vehicleType: "STANDARD" },
      { vehiclePlate: "MH01AA2222", vehicleType: "STANDARD" },
    ],
    startTime: new Date("2026-12-15T10:00:00Z"),
    durationMinutes: 120,
  });
  assert.equal(group.length, 2);
});

test("payment failure and no-show release inventory immediately", async () => {
  const { store } = createTestStore(1);
  const engine = new BookingEngine(store);
  const start = new Date("2026-12-15T10:00:00Z");

  const held = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver 1",
    vehiclePlate: "DL01AB1234",
    vehicleType: "STANDARD",
    startTime: start,
    durationMinutes: 60,
    mode: "HOLD",
  });

  const failed = await engine.markPaymentFailed({
    bookingId: held.id,
    customerId: "cust-1",
  });
  assert.equal(failed.status, "PAYMENT_FAILED");

  // Space is now free for Driver 2
  const confirmed = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-2",
    customerName: "Driver 2",
    vehiclePlate: "DL01CD5678",
    vehicleType: "STANDARD",
    startTime: start,
    durationMinutes: 60,
    mode: "CONFIRM",
  });
  assert.equal(confirmed.status, "CONFIRMED");

  // Mark NO_SHOW after 35 mins past start
  const noShow = await engine.markNoShow({
    bookingId: confirmed.id,
    now: new Date(start.getTime() + 35 * 60000),
    noShowGraceMinutes: 30,
  });
  assert.equal(noShow.status, "NO_SHOW");
});

test("server pricing supports weekend/peak/event multipliers and Asia/Kolkata timezone", () => {
  const snap = calculateServerPriceSnapshot({
    hourlyPrice: 100,
    dailyPrice: 600,
    gracePeriodMinutes: 15,
    overtimeHourlyRate: 150,
    durationMinutes: 120,
    isWeekend: true,
    isPeakHour: true,
    timezone: "Asia/Kolkata",
  });

  // 100 * 1.15 * 1.20 = 138/hr * 2h = 276 base
  assert.equal(snap.baseAmount, 276);
  assert.equal(snap.timezone, "Asia/Kolkata");

  const istDisplay = formatInPropertyTimezone(
    new Date("2026-12-15T10:00:00Z"),
    "Asia/Kolkata"
  );
  assert.ok(istDisplay.includes("3:30")); // 10:00 UTC == 15:30 IST
});
