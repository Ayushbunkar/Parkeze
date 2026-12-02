import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  BookingEngine,
  BookingEngineError,
  createPrismaBookingStore,
} from "@/lib/booking-engine";

const groupSchema = z.object({
  propertyId: z.string().min(1),
  vehicles: z
    .array(
      z.object({
        vehiclePlate: z.string().trim().min(2).max(20),
        vehicleType: z
          .enum([
            "STANDARD",
            "COMPACT",
            "SUV",
            "EV_CHARGING",
            "ACCESSIBLE",
            "MOTORCYCLE",
          ])
          .default("STANDARD"),
      })
    )
    .min(2)
    .max(20),
  startTime: z.string().min(1),
  durationMinutes: z.coerce.number().int().min(15).max(43200),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = groupSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const engine = new BookingEngine(createPrismaBookingStore(prisma));
  try {
    const bookings = await engine.createGroupReservation({
      propertyId: parsed.data.propertyId,
      customerId: authResult.actor.id,
      customerName: authResult.actor.name,
      vehicles: parsed.data.vehicles,
      startTime: new Date(parsed.data.startTime),
      durationMinutes: parsed.data.durationMinutes,
      mode: "CONFIRM",
    });
    return NextResponse.json({ data: bookings }, { status: 201 });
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
