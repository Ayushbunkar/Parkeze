import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { recordCapturedPaymentInTx } from "@/lib/payment-settlement";

const verifySchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = verifySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

  const isValidSignature = verifyRazorpayPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!isValidSignature) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PAYMENT_SIGNATURE",
          message: "Payment signature verification failed.",
        },
      },
      { status: 400 }
    );
  }

  const paymentTx = await prisma.paymentTransaction.findUnique({
    where: { razorpayOrderId },
  });
  if (!paymentTx || paymentTx.customerId !== authResult.actor.id) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Payment order not found." } },
      { status: 404 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.paymentTransaction.update({
      where: { id: paymentTx.id },
      data: {
        razorpayPaymentId,
        razorpaySignature,
        signatureVerified: true,
        status: paymentTx.webhookConfirmed ? "CAPTURED" : "AUTHORIZED",
      },
    });

    // Only confirm immediately if webhook already confirmed or synchronous capture is enabled
    if (saved.webhookConfirmed) {
      await recordCapturedPaymentInTx(tx, saved.id);
    }

    return saved;
  });

  return NextResponse.json({
    data: {
      verified: true,
      status: updated.status,
      webhookConfirmed: updated.webhookConfirmed,
      bookingId: updated.bookingId,
    },
  });
}
