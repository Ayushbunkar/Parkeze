import crypto from "crypto";
import type { PrismaClient } from "@prisma/client";
import {
  calculateServerPriceSnapshot,
  computeOvertimeCharge,
  type ServerPriceSnapshot,
} from "./booking-pricing";

export const ACTIVE_HOLD_STATUSES = [
  "TEMPORARILY_HELD",
  "PAYMENT_PENDING",
  "CONFIRMED",
  "CHECKED_IN",
] as const;

export type BookingLifecycleStatus =
  | "SEARCHED"
  | "AVAILABILITY_CHECKED"
  | "TEMPORARILY_HELD"
  | "PAYMENT_PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "PAYMENT_FAILED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "DISPUTED"
  | "NO_SHOW";

export interface EngineProperty {
  id: string;
  isPublished: boolean;
  verificationStatus: string;
  marketplaceAllocatedCapacity: number;
  timezone: string;
  commissionRate: number;
  pricing: {
    hourlyPrice: number;
    dailyPrice: number;
    gracePeriodMinutes: number;
    overtimeHourlyRate: number;
    vehicleCategoryRates: Record<string, number>;
  };
  spaces: { id: string; category: string; isActive: boolean; currentState: string }[];
  blocks: { spaceId: string | null; blockType: string; startAt: Date; endAt: Date }[];
}

export interface EngineBooking {
  id: string;
  bookingCode: string;
  idempotencyKey: string | null;
  propertyId: string;
  spaceId: string | null;
  customerId: string | null;
  customerName: string;
  vehiclePlate: string;
  vehicleType: string | null;
  startTime: Date;
  endTime: Date;
  actualCheckIn: Date | null;
  actualCheckOut: Date | null;
  holdExpiresAt: Date | null;
  gracePeriodMinutes: number;
  baseAmount: number;
  overtimeAmount: number;
  platformFee: number;
  taxAmount: number;
  discountAmount: number;
  refundableAmount: number;
  nonRefundableAmount: number;
  totalAmount: number;
  commissionAmount: number;
  providerEarnings: number;
  priceSnapshot: ServerPriceSnapshot | null;
  qrToken: string | null;
  status: BookingLifecycleStatus;
}

export class BookingEngineError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
  }
}

export interface BookingTxContext {
  expireHolds(now: Date): Promise<number>;
  findByIdempotencyKey(key: string): Promise<EngineBooking | null>;
  findBookingById(id: string): Promise<EngineBooking | null>;
  getPropertyWithLocks(
    propertyId: string,
    windowStart: Date,
    windowEnd: Date,
    excludeBookingId?: string
  ): Promise<{
    property: EngineProperty | null;
    overlappingBookings: EngineBooking[];
  }>;
  createBooking(data: Omit<EngineBooking, "id">): Promise<EngineBooking>;
  updateBooking(
    id: string,
    patch: Partial<EngineBooking>
  ): Promise<EngineBooking>;
}

export interface BookingStore {
  runInTransaction<T>(fn: (tx: BookingTxContext) => Promise<T>): Promise<T>;
}

const HOLD_TTL_MS = 10 * 60 * 1000;

export class BookingEngine {
  constructor(private readonly store: BookingStore) {}

  async createReservation(input: {
    idempotencyKey?: string;
    propertyId: string;
    customerId: string;
    customerName: string;
    vehiclePlate: string;
    vehicleType: string;
    startTime: Date;
    durationMinutes: number;
    discountCode?: string;
    mode?: "HOLD" | "CONFIRM";
    now?: Date;
  }): Promise<EngineBooking> {
    const now = input.now ?? new Date();
    const endTime = new Date(
      input.startTime.getTime() + input.durationMinutes * 60 * 1000
    );

    if (
      Number.isNaN(input.startTime.getTime()) ||
      input.durationMinutes < 15
    ) {
      throw new BookingEngineError(
        "INVALID_WINDOW",
        "Invalid reservation start time or duration.",
        400
      );
    }

    return this.store.runInTransaction(async (tx) => {
      await tx.expireHolds(now);

      if (input.idempotencyKey) {
        const existing = await tx.findByIdempotencyKey(input.idempotencyKey);
        if (existing) return existing;
      }

      const { property, overlappingBookings } = await tx.getPropertyWithLocks(
        input.propertyId,
        input.startTime,
        endTime
      );

      if (
        !property ||
        !property.isPublished ||
        property.verificationStatus !== "APPROVED"
      ) {
        throw new BookingEngineError(
          "PROPERTY_UNAVAILABLE",
          "Parking property is not published or approved.",
          404
        );
      }

      const propertyClosed = property.blocks.some(
        (b) =>
          b.spaceId === null &&
          (b.blockType === "TEMPORARY_CLOSURE" || b.blockType === "HOLIDAY")
      );
      if (propertyClosed) {
        throw new BookingEngineError(
          "PROPERTY_CLOSED",
          "Property is closed during the requested window.",
          409
        );
      }

      if (overlappingBookings.length >= property.marketplaceAllocatedCapacity) {
        throw new BookingEngineError(
          "CAPACITY_FULL",
          "No marketplace capacity remaining for this time window.",
          409
        );
      }

      const bookedSpaceIds = new Set(
        overlappingBookings.map((b) => b.spaceId).filter(Boolean)
      );
      const blockedSpaceIds = new Set(
        property.blocks.map((b) => b.spaceId).filter(Boolean)
      );

      const availableSpaces = property.spaces.filter(
        (s) =>
          s.isActive &&
          s.currentState === "AVAILABLE" &&
          !bookedSpaceIds.has(s.id) &&
          !blockedSpaceIds.has(s.id)
      );

      const chosenSpace =
        availableSpaces.find((s) => s.category === input.vehicleType) ??
        availableSpaces[0];

      if (property.spaces.length > 0 && !chosenSpace) {
        throw new BookingEngineError(
          "NO_SPACE_AVAILABLE",
          "All compatible spaces are reserved or blocked for this window.",
          409
        );
      }

      const hourlyRate = Number(
        property.pricing.vehicleCategoryRates[input.vehicleType] ??
          property.pricing.hourlyPrice
      );
      const discountAmount =
        input.discountCode?.toUpperCase() === "PARKEAZY10" ? 2.0 : 0;

      const snapshot = calculateServerPriceSnapshot({
        hourlyPrice: hourlyRate,
        dailyPrice: property.pricing.dailyPrice,
        gracePeriodMinutes: property.pricing.gracePeriodMinutes,
        overtimeHourlyRate: property.pricing.overtimeHourlyRate,
        durationMinutes: input.durationMinutes,
        discountAmount,
        commissionRate: property.commissionRate / 100,
        timezone: property.timezone,
      });

      const isHold = (input.mode ?? "HOLD") === "HOLD";
      const bookingCode = `PKZ-${crypto.randomInt(100000, 999999)}`;
      const qrToken = crypto.randomBytes(16).toString("hex");

      return tx.createBooking({
        bookingCode,
        idempotencyKey: input.idempotencyKey ?? null,
        propertyId: property.id,
        spaceId: chosenSpace?.id ?? null,
        customerId: input.customerId,
        customerName: input.customerName,
        vehiclePlate: input.vehiclePlate.toUpperCase(),
        vehicleType: input.vehicleType,
        startTime: input.startTime,
        endTime,
        actualCheckIn: null,
        actualCheckOut: null,
        holdExpiresAt: isHold ? new Date(now.getTime() + HOLD_TTL_MS) : null,
        gracePeriodMinutes: property.pricing.gracePeriodMinutes,
        baseAmount: snapshot.baseAmount,
        overtimeAmount: 0,
        platformFee: snapshot.platformFee,
        taxAmount: snapshot.taxAmount,
        discountAmount: snapshot.discountAmount,
        refundableAmount: snapshot.refundableAmount,
        nonRefundableAmount: snapshot.nonRefundableAmount,
        totalAmount: snapshot.finalTotal,
        commissionAmount: snapshot.commissionAmount,
        providerEarnings: snapshot.providerEarnings,
        priceSnapshot: snapshot,
        qrToken,
        status: isHold ? "TEMPORARILY_HELD" : "CONFIRMED",
      });
    });
  }

  async confirmHold(input: {
    bookingId: string;
    customerId: string;
    now?: Date;
  }): Promise<EngineBooking> {
    const now = input.now ?? new Date();
    return this.store.runInTransaction(async (tx) => {
      await tx.expireHolds(now);
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.customerId !== input.customerId) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }
      if (booking.status === "CONFIRMED") {
        return booking; // Idempotent confirm
      }
      if (booking.status === "EXPIRED") {
        throw new BookingEngineError(
          "HOLD_EXPIRED",
          "Reservation hold has expired. Please start a new search.",
          409
        );
      }
      if (
        booking.status !== "TEMPORARILY_HELD" &&
        booking.status !== "PAYMENT_PENDING"
      ) {
        throw new BookingEngineError(
          "INVALID_TRANSITION",
          `Cannot confirm booking in state ${booking.status}.`,
          409
        );
      }

      return tx.updateBooking(booking.id, {
        status: "CONFIRMED",
        holdExpiresAt: null,
      });
    });
  }

  async cancelBooking(input: {
    bookingId: string;
    customerId: string;
  }): Promise<EngineBooking> {
    return this.store.runInTransaction(async (tx) => {
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.customerId !== input.customerId) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }
      if (booking.status === "CANCELLED") {
        return booking; // Idempotent cancel
      }
      if (
        booking.status !== "TEMPORARILY_HELD" &&
        booking.status !== "PAYMENT_PENDING" &&
        booking.status !== "CONFIRMED"
      ) {
        throw new BookingEngineError(
          "CANNOT_CANCEL",
          `Cannot cancel booking in state ${booking.status}.`,
          409
        );
      }
      return tx.updateBooking(booking.id, {
        status: "CANCELLED",
        holdExpiresAt: null,
      });
    });
  }

  async rescheduleBooking(input: {
    bookingId: string;
    customerId: string;
    newStartTime: Date;
    newDurationMinutes: number;
    now?: Date;
  }): Promise<EngineBooking> {
    const now = input.now ?? new Date();
    const newEndTime = new Date(
      input.newStartTime.getTime() + input.newDurationMinutes * 60 * 1000
    );

    return this.store.runInTransaction(async (tx) => {
      await tx.expireHolds(now);
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.customerId !== input.customerId) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }
      if (booking.status !== "CONFIRMED" && booking.status !== "TEMPORARILY_HELD") {
        throw new BookingEngineError(
          "INVALID_TRANSITION",
          `Cannot reschedule booking in state ${booking.status}.`,
          409
        );
      }

      const { property, overlappingBookings } = await tx.getPropertyWithLocks(
        booking.propertyId,
        input.newStartTime,
        newEndTime,
        booking.id
      );
      if (!property) {
        throw new BookingEngineError("NOT_FOUND", "Property not found.", 404);
      }

      const bookedIds = new Set(
        overlappingBookings.map((b) => b.spaceId).filter(Boolean)
      );
      if (
        overlappingBookings.length >= property.marketplaceAllocatedCapacity ||
        (booking.spaceId && bookedIds.has(booking.spaceId))
      ) {
        throw new BookingEngineError(
          "RESCHEDULE_CONFLICT",
          "Selected space or capacity is unavailable for the new schedule.",
          409
        );
      }

      const snapshot = calculateServerPriceSnapshot({
        hourlyPrice: property.pricing.hourlyPrice,
        dailyPrice: property.pricing.dailyPrice,
        gracePeriodMinutes: property.pricing.gracePeriodMinutes,
        overtimeHourlyRate: property.pricing.overtimeHourlyRate,
        durationMinutes: input.newDurationMinutes,
        discountAmount: booking.discountAmount,
        commissionRate: property.commissionRate / 100,
        timezone: property.timezone,
      });

      return tx.updateBooking(booking.id, {
        startTime: input.newStartTime,
        endTime: newEndTime,
        baseAmount: snapshot.baseAmount,
        platformFee: snapshot.platformFee,
        taxAmount: snapshot.taxAmount,
        refundableAmount: snapshot.refundableAmount,
        nonRefundableAmount: snapshot.nonRefundableAmount,
        totalAmount: snapshot.finalTotal,
        commissionAmount: snapshot.commissionAmount,
        providerEarnings: snapshot.providerEarnings,
        priceSnapshot: snapshot,
      });
    });
  }

  async extendBooking(input: {
    bookingId: string;
    customerId: string;
    additionalMinutes: number;
    now?: Date;
  }): Promise<EngineBooking> {
    const now = input.now ?? new Date();
    return this.store.runInTransaction(async (tx) => {
      await tx.expireHolds(now);
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.customerId !== input.customerId) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }
      if (booking.status !== "CONFIRMED" && booking.status !== "CHECKED_IN") {
        throw new BookingEngineError(
          "INVALID_TRANSITION",
          `Cannot extend booking in state ${booking.status}.`,
          409
        );
      }

      const newEndTime = new Date(
        booking.endTime.getTime() + input.additionalMinutes * 60 * 1000
      );
      const { property, overlappingBookings } = await tx.getPropertyWithLocks(
        booking.propertyId,
        booking.endTime,
        newEndTime,
        booking.id
      );
      if (!property) {
        throw new BookingEngineError("NOT_FOUND", "Property not found.", 404);
      }

      const bookedIds = new Set(
        overlappingBookings.map((b) => b.spaceId).filter(Boolean)
      );
      if (booking.spaceId && bookedIds.has(booking.spaceId)) {
        throw new BookingEngineError(
          "EXTENSION_CONFLICT",
          "Cannot extend: another reservation follows immediately on this space.",
          409
        );
      }

      const newDurationMinutes = Math.round(
        (newEndTime.getTime() - booking.startTime.getTime()) / 60000
      );
      const snapshot = calculateServerPriceSnapshot({
        hourlyPrice: property.pricing.hourlyPrice,
        dailyPrice: property.pricing.dailyPrice,
        gracePeriodMinutes: property.pricing.gracePeriodMinutes,
        overtimeHourlyRate: property.pricing.overtimeHourlyRate,
        durationMinutes: newDurationMinutes,
        discountAmount: booking.discountAmount,
        commissionRate: property.commissionRate / 100,
        timezone: property.timezone,
      });

      return tx.updateBooking(booking.id, {
        endTime: newEndTime,
        baseAmount: snapshot.baseAmount,
        platformFee: snapshot.platformFee,
        taxAmount: snapshot.taxAmount,
        totalAmount: snapshot.finalTotal,
        commissionAmount: snapshot.commissionAmount,
        providerEarnings: snapshot.providerEarnings,
        priceSnapshot: snapshot,
      });
    });
  }

  async checkOutWithOvertime(input: {
    bookingId: string;
    actualCheckOut?: Date;
  }): Promise<EngineBooking> {
    const checkOutAt = input.actualCheckOut ?? new Date();
    return this.store.runInTransaction(async (tx) => {
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }

      const { property } = await tx.getPropertyWithLocks(
        booking.propertyId,
        booking.startTime,
        booking.endTime,
        booking.id
      );
      const overtimeRate = property?.pricing.overtimeHourlyRate ?? 6.5;

      const overtime = computeOvertimeCharge({
        scheduledEndTime: booking.endTime,
        actualCheckOut: checkOutAt,
        gracePeriodMinutes: booking.gracePeriodMinutes,
        overtimeHourlyRate: overtimeRate,
      });

      const newTotal =
        Math.round((booking.totalAmount + overtime.overtimeAmount) * 100) / 100;

      return tx.updateBooking(booking.id, {
        actualCheckOut: checkOutAt,
        overtimeAmount: overtime.overtimeAmount,
        totalAmount: newTotal,
        status: "COMPLETED",
      });
    });
  }

  async createGroupReservation(input: {
    propertyId: string;
    customerId: string;
    customerName: string;
    vehicles: { vehiclePlate: string; vehicleType: string }[];
    startTime: Date;
    durationMinutes: number;
    bufferMinutes?: number;
    mode?: "HOLD" | "CONFIRM";
    now?: Date;
  }): Promise<EngineBooking[]> {
    const now = input.now ?? new Date();
    const bufMs = (input.bufferMinutes ?? 0) * 60000;
    const windowStart = new Date(input.startTime.getTime() - bufMs);
    const endTime = new Date(
      input.startTime.getTime() + input.durationMinutes * 60000
    );
    const windowEnd = new Date(endTime.getTime() + bufMs);

    return this.store.runInTransaction(async (tx) => {
      await tx.expireHolds(now);

      const { property, overlappingBookings } = await tx.getPropertyWithLocks(
        input.propertyId,
        windowStart,
        windowEnd
      );

      if (
        !property ||
        !property.isPublished ||
        property.verificationStatus !== "APPROVED"
      ) {
        throw new BookingEngineError(
          "PROPERTY_UNAVAILABLE",
          "Parking property is unavailable.",
          404
        );
      }

      const remainingCapacity =
        property.marketplaceAllocatedCapacity - overlappingBookings.length;
      if (remainingCapacity < input.vehicles.length) {
        throw new BookingEngineError(
          "GROUP_CAPACITY_INSUFFICIENT",
          `Requested ${input.vehicles.length} spaces, but only ${Math.max(0, remainingCapacity)} available.`,
          409
        );
      }

      const bookedIds = new Set(
        overlappingBookings.map((b) => b.spaceId).filter(Boolean)
      );
      const blockedIds = new Set(
        property.blocks.map((b) => b.spaceId).filter(Boolean)
      );
      const freeSpaces = property.spaces.filter(
        (s) =>
          s.isActive &&
          s.currentState === "AVAILABLE" &&
          !bookedIds.has(s.id) &&
          !blockedIds.has(s.id)
      );

      if (property.spaces.length > 0 && freeSpaces.length < input.vehicles.length) {
        throw new BookingEngineError(
          "GROUP_SPACES_UNAVAILABLE",
          "Not enough individual spaces available for group booking.",
          409
        );
      }

      const created: EngineBooking[] = [];
      for (let i = 0; i < input.vehicles.length; i++) {
        const veh = input.vehicles[i];
        const chosen = freeSpaces[i];
        const snapshot = calculateServerPriceSnapshot({
          hourlyPrice: property.pricing.hourlyPrice,
          dailyPrice: property.pricing.dailyPrice,
          gracePeriodMinutes: property.pricing.gracePeriodMinutes,
          overtimeHourlyRate: property.pricing.overtimeHourlyRate,
          durationMinutes: input.durationMinutes,
          commissionRate: property.commissionRate / 100,
          timezone: property.timezone,
        });

        const isHold = (input.mode ?? "CONFIRM") === "HOLD";
        const bk = await tx.createBooking({
          bookingCode: `PKZ-${crypto.randomInt(100000, 999999)}`,
          idempotencyKey: null,
          propertyId: property.id,
          spaceId: chosen?.id ?? null,
          customerId: input.customerId,
          customerName: input.customerName,
          vehiclePlate: veh.vehiclePlate.toUpperCase(),
          vehicleType: veh.vehicleType,
          startTime: input.startTime,
          endTime,
          actualCheckIn: null,
          actualCheckOut: null,
          holdExpiresAt: isHold ? new Date(now.getTime() + HOLD_TTL_MS) : null,
          gracePeriodMinutes: property.pricing.gracePeriodMinutes,
          baseAmount: snapshot.baseAmount,
          overtimeAmount: 0,
          platformFee: snapshot.platformFee,
          taxAmount: snapshot.taxAmount,
          discountAmount: snapshot.discountAmount,
          refundableAmount: snapshot.refundableAmount,
          nonRefundableAmount: snapshot.nonRefundableAmount,
          totalAmount: snapshot.finalTotal,
          commissionAmount: snapshot.commissionAmount,
          providerEarnings: snapshot.providerEarnings,
          priceSnapshot: snapshot,
          qrToken: crypto.randomBytes(16).toString("hex"),
          status: isHold ? "TEMPORARILY_HELD" : "CONFIRMED",
        });
        created.push(bk);
      }

      return created;
    });
  }

  async markPaymentFailed(input: {
    bookingId: string;
    customerId: string;
  }): Promise<EngineBooking> {
    return this.store.runInTransaction(async (tx) => {
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.customerId !== input.customerId) {
        throw new BookingEngineError("NOT_FOUND", "Booking not found.", 404);
      }
      return tx.updateBooking(booking.id, {
        status: "PAYMENT_FAILED",
        holdExpiresAt: null,
      });
    });
  }

  async earlyExitBooking(input: {
    bookingId: string;
    actualCheckOut?: Date;
  }): Promise<EngineBooking> {
    const exitAt = input.actualCheckOut ?? new Date();
    return this.store.runInTransaction(async (tx) => {
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.status !== "CHECKED_IN") {
        throw new BookingEngineError(
          "INVALID_STATE",
          "Booking must be CHECKED_IN for early exit.",
          409
        );
      }
      return tx.updateBooking(booking.id, {
        actualCheckOut: exitAt,
        status: "COMPLETED",
      });
    });
  }

  async markNoShow(input: {
    bookingId: string;
    now?: Date;
    noShowGraceMinutes?: number;
  }): Promise<EngineBooking> {
    const now = input.now ?? new Date();
    const graceMs = (input.noShowGraceMinutes ?? 30) * 60000;
    return this.store.runInTransaction(async (tx) => {
      const booking = await tx.findBookingById(input.bookingId);
      if (!booking || booking.status !== "CONFIRMED") {
        throw new BookingEngineError(
          "INVALID_STATE",
          "Only CONFIRMED bookings can be marked NO_SHOW.",
          409
        );
      }
      if (now.getTime() < booking.startTime.getTime() + graceMs) {
        throw new BookingEngineError(
          "NO_SHOW_GRACE_ACTIVE",
          "Cannot mark NO_SHOW before arrival grace period expires.",
          409
        );
      }
      return tx.updateBooking(booking.id, { status: "NO_SHOW" });
    });
  }
}

function mapPrismaBooking(b: {
  id: string;
  bookingCode: string;
  idempotencyKey: string | null;
  propertyId: string;
  spaceId: string | null;
  customerId: string | null;
  customerName: string;
  vehiclePlate: string;
  vehicleType: string | null;
  startTime: Date;
  endTime: Date;
  actualCheckIn: Date | null;
  actualCheckOut: Date | null;
  holdExpiresAt: Date | null;
  gracePeriodMinutes: number;
  baseAmount: unknown;
  overtimeAmount: unknown;
  platformFee: unknown;
  taxAmount: unknown;
  discountAmount: unknown;
  refundableAmount: unknown;
  nonRefundableAmount: unknown;
  totalAmount: unknown;
  commissionAmount: unknown;
  providerEarnings: unknown;
  priceSnapshot: unknown;
  qrToken: string | null;
  status: string;
}): EngineBooking {
  return {
    ...b,
    baseAmount: Number(b.baseAmount),
    overtimeAmount: Number(b.overtimeAmount),
    platformFee: Number(b.platformFee),
    taxAmount: Number(b.taxAmount),
    discountAmount: Number(b.discountAmount),
    refundableAmount: Number(b.refundableAmount),
    nonRefundableAmount: Number(b.nonRefundableAmount),
    totalAmount: Number(b.totalAmount),
    commissionAmount: Number(b.commissionAmount),
    providerEarnings: Number(b.providerEarnings),
    priceSnapshot: (b.priceSnapshot as ServerPriceSnapshot) ?? null,
    status: b.status as BookingLifecycleStatus,
  };
}

export function createPrismaBookingStore(prisma: PrismaClient): BookingStore {
  return {
    async runInTransaction(fn) {
      return prisma.$transaction(
        async (tx) => {
          const ctx: BookingTxContext = {
            async expireHolds(now) {
              const res = await tx.propertyBooking.updateMany({
                where: {
                  status: { in: ["TEMPORARILY_HELD", "PAYMENT_PENDING"] },
                  holdExpiresAt: { lte: now },
                },
                data: { status: "EXPIRED" },
              });
              return res.count;
            },
            async findByIdempotencyKey(key) {
              const b = await tx.propertyBooking.findUnique({
                where: { idempotencyKey: key },
              });
              return b ? mapPrismaBooking(b) : null;
            },
            async findBookingById(id) {
              const b = await tx.propertyBooking.findUnique({ where: { id } });
              return b ? mapPrismaBooking(b) : null;
            },
            async getPropertyWithLocks(
              propertyId,
              windowStart,
              windowEnd,
              excludeBookingId
            ) {
              // Row-level lock on property to serialize concurrent capacity allocation
              await tx.$queryRaw`SELECT id FROM "ParkingProperty" WHERE id = ${propertyId} FOR UPDATE`;

              const p = await tx.parkingProperty.findUnique({
                where: { id: propertyId },
                include: {
                  provider: { select: { commissionRate: true } },
                  pricingRule: true,
                  spaces: true,
                  availabilityBlocks: {
                    where: {
                      startAt: { lt: windowEnd },
                      endAt: { gt: windowStart },
                    },
                  },
                },
              });

              const overlapping = await tx.propertyBooking.findMany({
                where: {
                  propertyId,
                  ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
                  status: { in: [...ACTIVE_HOLD_STATUSES] },
                  startTime: { lt: windowEnd },
                  endTime: { gt: windowStart },
                },
              });

              if (!p) return { property: null, overlappingBookings: [] };

              return {
                property: {
                  id: p.id,
                  isPublished: p.isPublished,
                  verificationStatus: p.verificationStatus,
                  marketplaceAllocatedCapacity: p.marketplaceAllocatedCapacity,
                  timezone: p.timezone,
                  commissionRate: Number(p.provider.commissionRate ?? 15),
                  pricing: {
                    hourlyPrice: Number(p.pricingRule?.hourlyPrice ?? 4.5),
                    dailyPrice: Number(p.pricingRule?.dailyPrice ?? 28),
                    gracePeriodMinutes: p.pricingRule?.gracePeriodMinutes ?? 15,
                    overtimeHourlyRate: Number(
                      p.pricingRule?.overtimeHourlyRate ?? 6.5
                    ),
                    vehicleCategoryRates: (p.pricingRule?.vehicleCategoryRates ??
                      {}) as Record<string, number>,
                  },
                  spaces: p.spaces.map((s) => ({
                    id: s.id,
                    category: s.category,
                    isActive: s.isActive,
                    currentState: s.currentState,
                  })),
                  blocks: p.availabilityBlocks.map((b) => ({
                    spaceId: b.spaceId,
                    blockType: b.blockType,
                    startAt: b.startAt,
                    endAt: b.endAt,
                  })),
                },
                overlappingBookings: overlapping.map(mapPrismaBooking),
              };
            },
            async createBooking(data) {
              const created = await tx.propertyBooking.create({
                data: {
                  bookingCode: data.bookingCode,
                  idempotencyKey: data.idempotencyKey,
                  propertyId: data.propertyId,
                  spaceId: data.spaceId,
                  customerId: data.customerId,
                  customerName: data.customerName,
                  vehiclePlate: data.vehiclePlate,
                  vehicleType: data.vehicleType as never,
                  startTime: data.startTime,
                  endTime: data.endTime,
                  holdExpiresAt: data.holdExpiresAt,
                  gracePeriodMinutes: data.gracePeriodMinutes,
                  baseAmount: data.baseAmount,
                  overtimeAmount: data.overtimeAmount,
                  platformFee: data.platformFee,
                  taxAmount: data.taxAmount,
                  discountAmount: data.discountAmount,
                  refundableAmount: data.refundableAmount,
                  nonRefundableAmount: data.nonRefundableAmount,
                  totalAmount: data.totalAmount,
                  commissionAmount: data.commissionAmount,
                  providerEarnings: data.providerEarnings,
                  priceSnapshot: data.priceSnapshot as object,
                  qrToken: data.qrToken,
                  status: data.status as never,
                },
              });
              return mapPrismaBooking(created);
            },
            async updateBooking(id, patch) {
              const updated = await tx.propertyBooking.update({
                where: { id },
                data: {
                  ...(patch.startTime ? { startTime: patch.startTime } : {}),
                  ...(patch.endTime ? { endTime: patch.endTime } : {}),
                  ...(patch.actualCheckOut !== undefined
                    ? { actualCheckOut: patch.actualCheckOut }
                    : {}),
                  ...(patch.holdExpiresAt !== undefined
                    ? { holdExpiresAt: patch.holdExpiresAt }
                    : {}),
                  ...(patch.baseAmount !== undefined
                    ? { baseAmount: patch.baseAmount }
                    : {}),
                  ...(patch.overtimeAmount !== undefined
                    ? { overtimeAmount: patch.overtimeAmount }
                    : {}),
                  ...(patch.platformFee !== undefined
                    ? { platformFee: patch.platformFee }
                    : {}),
                  ...(patch.taxAmount !== undefined
                    ? { taxAmount: patch.taxAmount }
                    : {}),
                  ...(patch.refundableAmount !== undefined
                    ? { refundableAmount: patch.refundableAmount }
                    : {}),
                  ...(patch.nonRefundableAmount !== undefined
                    ? { nonRefundableAmount: patch.nonRefundableAmount }
                    : {}),
                  ...(patch.totalAmount !== undefined
                    ? { totalAmount: patch.totalAmount }
                    : {}),
                  ...(patch.commissionAmount !== undefined
                    ? { commissionAmount: patch.commissionAmount }
                    : {}),
                  ...(patch.providerEarnings !== undefined
                    ? { providerEarnings: patch.providerEarnings }
                    : {}),
                  ...(patch.priceSnapshot !== undefined
                    ? { priceSnapshot: patch.priceSnapshot as object }
                    : {}),
                  ...(patch.status ? { status: patch.status as never } : {}),
                },
              });
              return mapPrismaBooking(updated);
            },
          };

          return fn(ctx);
        },
        { isolationLevel: "Serializable" }
      );
    },
  };
}
