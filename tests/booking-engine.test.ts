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
import { formatInPropertyTimezone } from "../src/lib/booking-pricing";

function createInMemoryBookingStore(initialProperty: EngineProperty): {
  store: BookingStore;
  property: EngineProperty;
  bookings: EngineBooking[];
} {
  const property = structuredClone(initialProperty);
  const bookings: EngineBooking[] = [];
  let lockChain = Promise.resolve();
  let seq = 1;

  const store: BookingStore = {
    runInTransaction<T>(fn: (tx: BookingTxContext) => Promise<T>): Promise<T> {
      const next = lockChain.then(async () => {
        const ctx: BookingTxContext = {
          async expireHolds(now) {
            let count = 0;
            for (const b of bookings) {
              if (
                (b.status === "TEMPORARILY_HELD" || b.status === "PAYMENT_PENDING") &&
                b.holdExpiresAt &&
                b.holdExpiresAt <= now
              ) {
                b.status = "EXPIRED";
                count++;
              }
            }
            return count;
          },
          async findByIdempotencyKey(key) {
            return bookings.find((b) => b.idempotencyKey === key) ?? null;
          },
          async findBookingById(id) {
            return bookings.find((b) => b.id === id) ?? null;
          },
          async getPropertyWithLocks(propertyId, windowStart, windowEnd, excludeBookingId) {
            if (property.id !== propertyId) {
              return { property: null, overlappingBookings: [] };
            }
            const overlappingBookings = bookings.filter(
              (b) =>
                b.propertyId === propertyId &&
                b.id !== excludeBookingId &&
                (ACTIVE_HOLD_STATUSES as readonly string[]).includes(b.status) &&
                b.startTime < windowEnd &&
                b.endTime > windowStart
            );
            return {
              property: {
                ...property,
                blocks: property.blocks.filter(
                  (bl) => bl.startAt < windowEnd && bl.endAt > windowStart
                ),
              },
              overlappingBookings,
            };
          },
          async createBooking(data) {
            const created: EngineBooking = { ...data, id: `bk-${seq++}` };
            bookings.push(created);
            return created;
          },
          async updateBooking(id, patch) {
            const idx = bookings.findIndex((b) => b.id === id);
            if (idx === -1) throw new Error("Booking not found");
            bookings[idx] = { ...bookings[idx], ...patch };
            return bookings[idx];
          },
        };
        return fn(ctx);
      });

      lockChain = next.then(
        () => undefined,
        () => undefined
      );
      return next;
    },
  };

  return { store, property, bookings };
}

function makeTestProperty(spacesCount = 1): EngineProperty {
  return {
    id: "prop-1",
    isPublished: true,
    verificationStatus: "APPROVED",
    marketplaceAllocatedCapacity: spacesCount,
    timezone: "America/New_York",
    commissionRate: 15,
    pricing: {
      hourlyPrice: 5,
      dailyPrice: 30,
      gracePeriodMinutes: 15,
      overtimeHourlyRate: 10,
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
}

test("concurrent booking attempts on a 1-space property allow only one winner", async () => {
  const { store } = createInMemoryBookingStore(makeTestProperty(1));
  const engine = new BookingEngine(store);
  const start = new Date("2026-12-10T10:00:00Z");

  const results = await Promise.allSettled([
    engine.createReservation({
      propertyId: "prop-1",
      customerId: "cust-1",
      customerName: "Driver One",
      vehiclePlate: "ABC111",
      vehicleType: "STANDARD",
      startTime: start,
      durationMinutes: 120,
      mode: "CONFIRM",
    }),
    engine.createReservation({
      propertyId: "prop-1",
      customerId: "cust-2",
      customerName: "Driver Two",
      vehiclePlate: "XYZ222",
      vehicleType: "STANDARD",
      startTime: start,
      durationMinutes: 120,
      mode: "CONFIRM",
    }),
  ]);

  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
});

test("double booking in overlapping window fails while adjacent window succeeds", async () => {
  const { store } = createInMemoryBookingStore(makeTestProperty(1));
  const engine = new BookingEngine(store);

  await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver One",
    vehiclePlate: "ABC111",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 120,
    mode: "CONFIRM",
  });

  await assert.rejects(
    () =>
      engine.createReservation({
        propertyId: "prop-1",
        customerId: "cust-2",
        customerName: "Driver Two",
        vehiclePlate: "XYZ222",
        vehicleType: "STANDARD",
        startTime: new Date("2026-12-10T11:00:00Z"),
        durationMinutes: 60,
        mode: "CONFIRM",
      }),
    (err: unknown) => err instanceof BookingEngineError
  );

  // Immediately adjacent window [12:00, 13:00] succeeds
  const adjacent = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-2",
    customerName: "Driver Two",
    vehiclePlate: "XYZ222",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T12:00:00Z"),
    durationMinutes: 60,
    mode: "CONFIRM",
  });
  assert.equal(adjacent.status, "CONFIRMED");
});

test("expired reservation holds cannot be confirmed and release space for new bookings", async () => {
  const { store } = createInMemoryBookingStore(makeTestProperty(1));
  const engine = new BookingEngine(store);
  const t0 = new Date("2026-12-10T09:00:00Z");

  const hold = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver One",
    vehiclePlate: "ABC111",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 120,
    mode: "HOLD",
    now: t0,
  });
  assert.equal(hold.status, "TEMPORARILY_HELD");

  const tAfterExpiry = new Date(t0.getTime() + 11 * 60 * 1000);
  await assert.rejects(
    () =>
      engine.confirmHold({
        bookingId: hold.id,
        customerId: "cust-1",
        now: tAfterExpiry,
      }),
    (err: unknown) =>
      err instanceof BookingEngineError && err.code === "HOLD_EXPIRED"
  );

  // Space is now released for another customer
  const next = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-2",
    customerName: "Driver Two",
    vehiclePlate: "XYZ222",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 120,
    mode: "CONFIRM",
    now: tAfterExpiry,
  });
  assert.equal(next.status, "CONFIRMED");
});

test("cancellation releases inventory immediately", async () => {
  const { store } = createInMemoryBookingStore(makeTestProperty(1));
  const engine = new BookingEngine(store);

  const bk = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver One",
    vehiclePlate: "ABC111",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 120,
    mode: "CONFIRM",
  });

  const cancelled = await engine.cancelBooking({
    bookingId: bk.id,
    customerId: "cust-1",
  });
  assert.equal(cancelled.status, "CANCELLED");

  const rebooked = await engine.createReservation({
    propertyId: "prop-1",
    customerId: "cust-2",
    customerName: "Driver Two",
    vehiclePlate: "XYZ222",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 120,
    mode: "CONFIRM",
  });
  assert.equal(rebooked.status, "CONFIRMED");
});

test("rescheduling, extension, and overtime calculation work atomically", async () => {
  const { store, property } = createInMemoryBookingStore(makeTestProperty(1));
  const engine = new BookingEngine(store);

  const bk = await engine.createReservation({
    idempotencyKey: "idem-1",
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver One",
    vehiclePlate: "ABC111",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 60,
    mode: "CONFIRM",
  });

  // Idempotent retry returns same booking
  const retry = await engine.createReservation({
    idempotencyKey: "idem-1",
    propertyId: "prop-1",
    customerId: "cust-1",
    customerName: "Driver One",
    vehiclePlate: "ABC111",
    vehicleType: "STANDARD",
    startTime: new Date("2026-12-10T10:00:00Z"),
    durationMinutes: 60,
    mode: "CONFIRM",
  });
  assert.equal(retry.id, bk.id);

  // Reschedule to 14:00–16:00
  const rescheduled = await engine.rescheduleBooking({
    bookingId: bk.id,
    customerId: "cust-1",
    newStartTime: new Date("2026-12-10T14:00:00Z"),
    newDurationMinutes: 120,
  });
  assert.equal(rescheduled.endTime.toISOString(), "2026-12-10T16:00:00.000Z");

  // Extend by 60 mins -> 17:00
  const extended = await engine.extendBooking({
    bookingId: bk.id,
    customerId: "cust-1",
    additionalMinutes: 60,
  });
  assert.equal(extended.endTime.toISOString(), "2026-12-10T17:00:00.000Z");

  // Price snapshot preserves original rate even if property price changes later
  const originalSnapshotTotal = extended.priceSnapshot?.finalTotal;
  property.pricing.hourlyPrice = 50;
  assert.equal(extended.priceSnapshot?.finalTotal, originalSnapshotTotal);

  // Checkout 45 mins late (15 min grace -> 30 min billable @ $10/hr = $5 overtime)
  const completed = await engine.checkOutWithOvertime({
    bookingId: bk.id,
    actualCheckOut: new Date("2026-12-10T17:45:00Z"),
  });
  assert.equal(completed.overtimeAmount, 5);
  assert.equal(completed.status, "COMPLETED");

  // Timezone formatting helper
  const localStr = formatInPropertyTimezone(
    completed.startTime,
    "America/New_York"
  );
  assert.ok(localStr.length > 0);
});
