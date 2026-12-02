import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  BookingEngine,
  BookingEngineError,
  createPrismaBookingStore,
} from "@/lib/booking-engine";

const rescheduleSchema = z.object({
  newStartTime: z.string().min(1),
  newDurationMinutes: z.coerce.number().int().min(15).max(43200),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = rescheduleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const engine = new BookingEngine(createPrismaBookingStore(prisma));

  try {
    const booking = await engine.rescheduleBooking({
      bookingId: id,
      customerId: authResult.actor.id,
      newStartTime: new Date(parsed.data.newStartTime),
      newDurationMinutes: parsed.data.newDurationMinutes,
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
