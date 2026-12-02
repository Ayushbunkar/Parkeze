import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  BookingEngine,
  BookingEngineError,
  createPrismaBookingStore,
} from "@/lib/booking-engine";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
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
