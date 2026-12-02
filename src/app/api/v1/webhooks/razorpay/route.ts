import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { recordCapturedPaymentInTx } from "@/lib/payment-settlement";

interface RazorpayWebhookPayload {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
    return NextResponse.json(
      { error: { code: "INVALID_WEBHOOK_SIGNATURE", message: "Unauthorized webhook." } },
      { status: 401 }
    );
  }

  const body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  const eventType = body.event;
  const entityId =
    body.payload?.payment?.entity?.id ??
    body.payload?.refund?.entity?.id ??
    "unknown";
  const eventId =
    request.headers.get("x-razorpay-event-id") || `${eventType}:${entityId}`;

  // Duplicate webhook protection
  const alreadyProcessed = await prisma.webhookEventLog.findUnique({
    where: { eventId },
  });
  if (alreadyProcessed) {
    return NextResponse.json({ data: { duplicate: true, eventId } });
  }

  await prisma.$transaction(async (tx) => {
    await tx.webhookEventLog.create({
      data: {
        eventId,
        eventType,
        payload: body as object,
      },
    });

    if (eventType === "payment.captured") {
      const orderId = body.payload?.payment?.entity?.order_id;
      const paymentId = body.payload?.payment?.entity?.id;
      if (orderId) {
        const paymentTx = await tx.paymentTransaction.findUnique({
          where: { razorpayOrderId: orderId },
        });
        if (paymentTx) {
          await tx.paymentTransaction.update({
            where: { id: paymentTx.id },
            data: {
              razorpayPaymentId: paymentId ?? paymentTx.razorpayPaymentId,
              webhookConfirmed: true,
              status: "CAPTURED",
            },
          });
          await recordCapturedPaymentInTx(tx, paymentTx.id);
        }
      }
    } else if (eventType === "payment.failed") {
      const orderId = body.payload?.payment?.entity?.order_id;
      const reason =
        body.payload?.payment?.entity?.error_description ?? "Payment failed";
      if (orderId) {
        const paymentTx = await tx.paymentTransaction.findUnique({
          where: { razorpayOrderId: orderId },
        });
        if (paymentTx) {
          await tx.paymentTransaction.update({
            where: { id: paymentTx.id },
            data: {
              status: "FAILED",
              failureReason: reason,
              webhookConfirmed: true,
            },
          });
          await tx.propertyBooking.update({
            where: { id: paymentTx.bookingId },
            data: { status: "PAYMENT_FAILED" },
          });
        }
      }
    } else if (eventType === "refund.processed") {
      const refundId = body.payload?.refund?.entity?.id;
      if (refundId) {
        const refund = await tx.refundTransaction.findUnique({
          where: { razorpayRefundId: refundId },
        });
        if (refund) {
          await tx.refundTransaction.update({
            where: { id: refund.id },
            data: { status: "PROCESSED" },
          });
          await tx.propertyBooking.update({
            where: { id: refund.bookingId },
            data: { status: "REFUNDED" },
          });
        }
      }
    }
  });

  return NextResponse.json({ data: { processed: true, eventId } });
}
