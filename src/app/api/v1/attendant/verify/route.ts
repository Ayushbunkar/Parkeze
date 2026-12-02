import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { computeOvertimeCharge } from "@/lib/booking-pricing";
import { validateEntryRules, verifySignedQrToken } from "@/lib/gate-pass";

const verifySchema = z.object({
  qrToken: z.string().trim().optional(),
  pinOrCode: z.string().trim().optional(),
  propertyId: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = verifySchema.safeParse(await request.json());
  if (!parsed.success || (!parsed.data.qrToken && !parsed.data.pinOrCode)) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Provide a QR token, 6-digit PIN, or booking code.",
        },
      },
      { status: 400 }
    );
  }

  let bookingIdFromQr: string | undefined;
  if (parsed.data.qrToken) {
    const qrCheck = verifySignedQrToken(parsed.data.qrToken);
    if (qrCheck.valid && qrCheck.bookingId) {
      bookingIdFromQr = qrCheck.bookingId;
    }
  }

  const booking = await prisma.propertyBooking.findFirst({
    where: {
      ...(bookingIdFromQr
        ? { id: bookingIdFromQr }
        : parsed.data.qrToken
        ? { qrToken: parsed.data.qrToken }
        : {
            OR: [
              { entryPin: parsed.data.pinOrCode },
              { bookingCode: parsed.data.pinOrCode?.toUpperCase() },
            ],
          }),
    },
    include: {
      property: {
        include: { pricingRule: true },
      },
      space: { select: { identifier: true, category: true } },
    },
  });

  if (!booking) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "No matching booking pass found." } },
      { status: 404 }
    );
  }

  const entryCheck = validateEntryRules({
    booking,
    targetPropertyId: parsed.data.propertyId || null,
  });

  const overtimePreview =
    booking.status === "CHECKED_IN"
      ? computeOvertimeCharge({
          scheduledEndTime: booking.endTime,
          actualCheckOut: new Date(),
          gracePeriodMinutes: booking.gracePeriodMinutes,
          overtimeHourlyRate: Number(
            booking.property.pricingRule?.overtimeHourlyRate ?? 6.5
          ),
        })
      : null;

  return NextResponse.json({
    data: {
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        customerName: booking.customerName,
        vehiclePlate: booking.vehiclePlate,
        vehicleType: booking.vehicleType,
        propertyId: booking.propertyId,
        propertyName: booking.property.name,
        spaceIdentifier: booking.space?.identifier ?? "Unassigned",
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        status: booking.status,
        totalAmount: Number(booking.totalAmount),
      },
      entryCheck,
      canCheckOut: booking.status === "CHECKED_IN",
      overtimePreview,
    },
  });
}
