import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  BookingEngine,
  BookingEngineError,
  createPrismaBookingStore,
} from "@/lib/booking-engine";

const holdSchema = z.object({
  propertyId: z.string().min(1),
  vehiclePlate: z.string().trim().min(2).max(20),
  vehicleType: z
    .enum(["STANDARD", "COMPACT", "SUV", "EV_CHARGING", "ACCESSIBLE", "MOTORCYCLE"])
    .default("STANDARD"),
  startTime: z.string().min(1),
  durationMinutes: z.coerce.number().int().min(15).max(43200),
  discountCode: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = holdSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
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
      mode: "HOLD",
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
