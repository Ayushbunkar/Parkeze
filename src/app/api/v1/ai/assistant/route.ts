import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { answerSupportQuestion } from "@/lib/ai-ecosystem";

const assistantSchema = z.object({
  question: z.string().trim().min(2).max(500),
  bookingId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = assistantSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  let bookingContext = null;
  if (parsed.data.bookingId) {
    // Strictly scope to the authenticated user's own booking
    const booking = await prisma.propertyBooking.findFirst({
      where: { id: parsed.data.bookingId, customerId: authResult.actor.id },
      include: {
        property: {
          include: { pricingRule: { select: { cancellationPolicy: true } } },
        },
        payments: {
          select: { status: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    if (booking) {
      bookingContext = {
        bookingCode: booking.bookingCode,
        status: booking.status,
        paymentStatus: booking.payments[0]?.status ?? "NONE",
        propertyName: booking.property.name,
        address: `${booking.property.addressLine1}, ${booking.property.city}`,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        cancellationPolicy:
          booking.property.pricingRule?.cancellationPolicy ?? "Standard policy",
      };
    }
  }

  const reply = answerSupportQuestion({
    question: parsed.data.question,
    booking: bookingContext,
  });

  return NextResponse.json({ data: reply });
}
