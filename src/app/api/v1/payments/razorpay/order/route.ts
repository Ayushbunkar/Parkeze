import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { createRazorpayOrder, getRazorpayPublicKeyId } from "@/lib/razorpay";

const orderSchema = z.object({
  bookingId: z.string().min(1),
  currency: z.string().default("INR"),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = orderSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const booking = await prisma.propertyBooking.findFirst({
    where: {
      id: parsed.data.bookingId,
      customerId: authResult.actor.id,
    },
    include: {
      property: { select: { providerId: true } },
    },
  });

  if (!booking) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Booking not found." } },
      { status: 404 }
    );
  }

  if (
    booking.status !== "TEMPORARILY_HELD" &&
    booking.status !== "PAYMENT_PENDING" &&
    booking.status !== "PAYMENT_FAILED"
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_BOOKING_STATE",
          message: `Cannot initiate payment for booking in state ${booking.status}.`,
        },
      },
      { status: 409 }
    );
  }

  if (booking.holdExpiresAt && booking.holdExpiresAt <= new Date()) {
    await prisma.propertyBooking.update({
      where: { id: booking.id },
      data: { status: "EXPIRED" },
    });
    return NextResponse.json(
      { error: { code: "HOLD_EXPIRED", message: "Reservation hold has expired." } },
      { status: 409 }
    );
  }

  const amountPaise = Math.max(100, Math.round(Number(booking.totalAmount) * 100));
  const order = await createRazorpayOrder({
    amountPaise,
    currency: parsed.data.currency,
    receipt: booking.bookingCode,
    notes: { bookingId: booking.id, customerId: authResult.actor.id },
  });

  const paymentTx = await prisma.$transaction(async (tx) => {
    await tx.propertyBooking.update({
      where: { id: booking.id },
      data: { status: "PAYMENT_PENDING" },
    });

    return tx.paymentTransaction.create({
      data: {
        bookingId: booking.id,
        customerId: authResult.actor.id,
        providerId: booking.property.providerId,
        razorpayOrderId: order.id,
        amount: Number(booking.totalAmount),
        currency: order.currency,
        status: "CREATED",
      },
    });
  });

  return NextResponse.json(
    {
      data: {
        paymentTransactionId: paymentTx.id,
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        keyId: getRazorpayPublicKeyId(),
        mode: order.mode,
      },
    },
    { status: 201 }
  );
}
