import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { validateEntryRules } from "@/lib/gate-pass";

const checkInSchema = z.object({
  bookingId: z.string().min(1),
  propertyId: z.string().optional(),
  verificationMethod: z.enum(["QR", "PIN", "MANUAL"]).default("PIN"),
  notes: z.string().max(300).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = checkInSchema.safeParse(await request.json());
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
    });
    if (!booking) {
      return { error: "Booking not found.", code: "NOT_FOUND", status: 404 };
    }

    const check = validateEntryRules({
      booking,
      targetPropertyId: parsed.data.propertyId || null,
      now,
    });
    if (!check.allowed) {
      return {
        error: check.message ?? "Entry denied.",
        code: check.code ?? "ENTRY_DENIED",
        status: 409,
      };
    }

    const updated = await tx.propertyBooking.update({
      where: { id: booking.id },
      data: {
        status: "CHECKED_IN",
        actualCheckIn: now,
        qrConsumedAt: now,
      },
    });

    if (booking.spaceId) {
      await tx.parkingSpace.update({
        where: { id: booking.spaceId },
        data: { currentState: "OCCUPIED" },
      });
    }

    const event = await tx.gateEventLog.create({
      data: {
        bookingId: booking.id,
        propertyId: booking.propertyId,
        attendantId: authResult.actor.id,
        eventType: "CHECK_IN",
        verificationMethod: parsed.data.verificationMethod,
        notes: parsed.data.notes || null,
      },
    });

    return { booking: updated, event };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: { code: result.code, message: result.error } },
      { status: result.status }
    );
  }

  return NextResponse.json({ data: result });
}
