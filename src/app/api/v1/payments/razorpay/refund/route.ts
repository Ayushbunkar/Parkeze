import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { createRazorpayRefund } from "@/lib/razorpay";

const refundSchema = z.object({
  paymentTransactionId: z.string().min(1),
  amount: z.coerce.number().positive().optional(),
  reason: z.string().trim().min(3).max(300),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "finance:manage_platform" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = refundSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const paymentTx = await prisma.paymentTransaction.findUnique({
    where: { id: parsed.data.paymentTransactionId },
  });
  if (!paymentTx || !paymentTx.razorpayPaymentId) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_REFUNDABLE",
          message: "Captured Razorpay payment not found.",
        },
      },
      { status: 404 }
    );
  }

  const refundAmount = parsed.data.amount ?? Number(paymentTx.amount);
  const amountPaise = Math.round(refundAmount * 100);

  const rzRefund = await createRazorpayRefund({
    razorpayPaymentId: paymentTx.razorpayPaymentId,
    amountPaise,
    notes: { reason: parsed.data.reason, bookingId: paymentTx.bookingId },
  });

  const refundRecord = await prisma.$transaction(async (tx) => {
    const isFull = refundAmount >= Number(paymentTx.amount);

    const created = await tx.refundTransaction.create({
      data: {
        paymentId: paymentTx.id,
        bookingId: paymentTx.bookingId,
        razorpayRefundId: rzRefund.id,
        amount: refundAmount,
        reason: parsed.data.reason,
        status: rzRefund.status === "processed" ? "PROCESSED" : "PENDING",
      },
    });

    await tx.paymentTransaction.update({
      where: { id: paymentTx.id },
      data: {
        status: isFull ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    });

    await tx.propertyBooking.update({
      where: { id: paymentTx.bookingId },
      data: {
        status: rzRefund.status === "processed" ? "REFUNDED" : "REFUND_PENDING",
      },
    });

    await tx.financialLedgerEntry.create({
      data: {
        bookingId: paymentTx.bookingId,
        paymentId: paymentTx.id,
        providerId: paymentTx.providerId,
        entryType: "REFUND_DEBIT",
        amount: refundAmount,
        currency: paymentTx.currency,
        description: `Refund initiated: ${parsed.data.reason}`,
      },
    });

    return created;
  });

  return NextResponse.json({ data: refundRecord }, { status: 201 });
}
