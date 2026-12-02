import type { Prisma } from "@prisma/client";

export async function recordCapturedPaymentInTx(
  tx: Prisma.TransactionClient,
  paymentId: string
) {
  const payment = await tx.paymentTransaction.findUnique({
    where: { id: paymentId },
    include: {
      booking: {
        include: {
          property: { select: { providerId: true } },
        },
      },
    },
  });
  if (!payment) return;

  const existingGross = await tx.financialLedgerEntry.findFirst({
    where: { paymentId: payment.id, entryType: "BOOKING_GROSS" },
  });
  if (existingGross) return; // Idempotent ledger recording

  const gross = Number(payment.amount);
  const commission = Number(payment.booking.commissionAmount);
  const providerShare = Number(payment.booking.providerEarnings);
  const gatewayFee = Math.round(gross * 0.02 * 100) / 100; // ~2% Razorpay fee
  const providerId = payment.providerId ?? payment.booking.property.providerId;

  await tx.paymentTransaction.update({
    where: { id: payment.id },
    data: { paymentFee: gatewayFee },
  });

  await tx.financialLedgerEntry.createMany({
    data: [
      {
        bookingId: payment.bookingId,
        paymentId: payment.id,
        providerId,
        entryType: "BOOKING_GROSS",
        amount: gross,
        currency: payment.currency,
        description: `Gross booking payment (${payment.booking.bookingCode})`,
      },
      {
        bookingId: payment.bookingId,
        paymentId: payment.id,
        providerId,
        entryType: "PLATFORM_COMMISSION",
        amount: commission,
        currency: payment.currency,
        description: `Platform commission (${payment.booking.bookingCode})`,
      },
      {
        bookingId: payment.bookingId,
        paymentId: payment.id,
        providerId,
        entryType: "PROVIDER_SHARE",
        amount: providerShare,
        currency: payment.currency,
        description: `Provider share pending manual settlement (${payment.booking.bookingCode})`,
      },
      {
        bookingId: payment.bookingId,
        paymentId: payment.id,
        providerId,
        entryType: "PAYMENT_GATEWAY_FEE",
        amount: gatewayFee,
        currency: payment.currency,
        description: `Razorpay processing fee (${payment.razorpayOrderId})`,
      },
    ],
  });

  await tx.propertyBooking.update({
    where: { id: payment.bookingId },
    data: { status: "CONFIRMED", holdExpiresAt: null },
  });
}
