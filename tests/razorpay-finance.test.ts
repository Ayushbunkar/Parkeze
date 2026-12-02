import crypto from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../src/lib/razorpay";
import { computeFinanceSummary } from "../src/lib/finance-ledger";

test("verifyRazorpayPaymentSignature validates authentic HMAC-SHA256 signatures and rejects tampered ones", () => {
  const secret = "test_rzp_secret_123";
  const orderId = "order_9A33XWu170gUtm";
  const paymentId = "pay_29QQoUBi66xm2f";

  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpayPaymentSignature({
      orderId,
      paymentId,
      signature: validSig,
      secret,
    }),
    true
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      orderId,
      paymentId,
      signature: "0".repeat(64),
      secret,
    }),
    false
  );
});

test("verifyRazorpayWebhookSignature validates raw body HMAC signature", () => {
  const secret = "whsec_test_secret";
  const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
  const sig = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  assert.equal(
    verifyRazorpayWebhookSignature({ rawBody, signature: sig, secret }),
    true
  );
  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: rawBody + " ",
      signature: sig,
      secret,
    }),
    false
  );
});

test("computeFinanceSummary aggregates all 7 required financial KPIs", () => {
  const summary = computeFinanceSummary({
    ledgerEntries: [
      { entryType: "BOOKING_GROSS", amount: 1000 },
      { entryType: "PLATFORM_COMMISSION", amount: 150 },
      { entryType: "PROVIDER_SHARE", amount: 850 },
      { entryType: "PAYMENT_GATEWAY_FEE", amount: 20 },
      { entryType: "REFUND_DEBIT", amount: 100 },
    ],
    settlements: [
      { netAmount: 500, status: "PENDING" },
      { netAmount: 350, status: "PAID" },
    ],
  });

  assert.equal(summary.grossBookingValue, 1000);
  assert.equal(summary.platformCommission, 150);
  assert.equal(summary.providerShare, 850);
  assert.equal(summary.refunds, 100);
  assert.equal(summary.paymentFees, 20);
  assert.equal(summary.pendingSettlements, 500);
  assert.equal(summary.completedSettlements, 350);
});
