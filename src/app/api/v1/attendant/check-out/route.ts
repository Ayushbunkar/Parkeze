import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { computeOvertimeCharge } from "@/lib/booking-pricing";

const checkOutSchema = z.object({
  bookingId: z.string().min(1),
  overtimePaid: z.boolean().default(true),
  notes: z.string().max(300).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = checkOutSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.propertyBooking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { property: { include: { pricingRule: true } } },
    });

    if (!booking) {
      return { error: "Booking not found.", code: "NOT_FOUND", status: 404 };
    }
    if (booking.status !== "CHECKED_IN") {
      return {
        error: `Cannot check out booking in state ${booking.status}.`,
        code: "INVALID_STATE",
        status: 409,
      };
    }

    const overtime = computeOvertimeCharge({
      scheduledEndTime: booking.endTime,
      actualCheckOut: now,
      gracePeriodMinutes: booking.gracePeriodMinutes,
      overtimeHourlyRate: Number(
        booking.property.pricingRule?.overtimeHourlyRate ?? 6.5
      ),
    });

    const newTotal =
      Math.round((Number(booking.totalAmount) + overtime.overtimeAmount) * 100) /
      100;

    const updated = await tx.propertyBooking.update({
      where: { id: booking.id },
      data: {
        status: "COMPLETED",
        actualCheckOut: now,
        overtimeAmount: overtime.overtimeAmount,
        overtimePaid: overtime.overtimeAmount === 0 || parsed.data.overtimePaid,
        totalAmount: newTotal,
      },
    });

    if (booking.spaceId) {
      await tx.parkingSpace.update({
        where: { id: booking.spaceId },
        data: { currentState: "AVAILABLE" },
      });
    }

    const event = await tx.gateEventLog.create({
      data: {
        bookingId: booking.id,
        propertyId: booking.propertyId,
        attendantId: authResult.actor.id,
        eventType: "CHECK_OUT",
        verificationMethod: "MANUAL",
        overtimeAmount: overtime.overtimeAmount,
        notes: parsed.data.notes || null,
      },
    });

    return { booking: updated, overtime, event };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: { code: result.code, message: result.error } },
      { status: result.status }
    );
  }

  return NextResponse.json({ data: result });
}
