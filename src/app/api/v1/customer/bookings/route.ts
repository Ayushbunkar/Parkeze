import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  BookingEngine,
  BookingEngineError,
  createPrismaBookingStore,
} from "@/lib/booking-engine";

const createBookingSchema = z.object({
  propertyId: z.string().min(1),
  vehiclePlate: z.string().trim().min(2).max(20),
  vehicleType: z
    .enum(["STANDARD", "COMPACT", "SUV", "EV_CHARGING", "ACCESSIBLE", "MOTORCYCLE"])
    .default("STANDARD"),
  startTime: z.string().min(1),
  durationMinutes: z.coerce.number().int().min(15).max(43200),
  discountCode: z.string().trim().optional(),
});

export async function GET() {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const bookings = await prisma.propertyBooking.findMany({
    where: { customerId: authResult.actor.id },
    include: {
      property: {
        select: { id: true, name: true, addressLine1: true, city: true, photos: true },
      },
      space: { select: { identifier: true, category: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: bookings });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = createBookingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid booking request",
        },
      },
      { status: 400 }
    );
  }

  const engine = new BookingEngine(createPrismaBookingStore(prisma));
  const idempotencyKey = request.headers.get("Idempotency-Key") ?? undefined;

  try {
    const booking = await engine.createReservation({
      idempotencyKey,
      propertyId: parsed.data.propertyId,
      customerId: authResult.actor.id,
      customerName: authResult.actor.name,
      vehiclePlate: parsed.data.vehiclePlate,
      vehicleType: parsed.data.vehicleType,
      startTime: new Date(parsed.data.startTime),
      durationMinutes: parsed.data.durationMinutes,
      discountCode: parsed.data.discountCode,
      mode: "CONFIRM",
    });

    return NextResponse.json({ data: booking }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingEngineError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.statusCode }
      );
    }
    throw err;
  }
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = (await request.json()) as { id?: string };
  if (!id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Booking ID required" } },
      { status: 400 }
    );
  }

  const engine = new BookingEngine(createPrismaBookingStore(prisma));
  try {
    const booking = await engine.cancelBooking({
      bookingId: id,
      customerId: authResult.actor.id,
    });
    return NextResponse.json({ data: booking });
  } catch (err) {
    if (err instanceof BookingEngineError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.statusCode }
      );
    }
    throw err;
  }
}
