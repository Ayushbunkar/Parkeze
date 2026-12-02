import crypto from "crypto";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
}

export function getRazorpayPublicKeyId(): string {
  return process.env.RAZORPAY_KEY_ID || "rzp_test_parkeazy_dev";
}

function getKeySecret(): string {
  return process.env.RAZORPAY_KEY_SECRET || "parkeazy-dev-razorpay-secret";
}

function getWebhookSecret(): string {
  return process.env.RAZORPAY_WEBHOOK_SECRET || getKeySecret();
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export function verifyRazorpayPaymentSignature({
  orderId,
  paymentId,
  signature,
  secret = getKeySecret(),
}: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return timingSafeHexEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature({
  rawBody,
  signature,
  secret = getWebhookSecret(),
}: {
  rawBody: string;
  signature: string;
  secret?: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return timingSafeHexEqual(expected, signature);
}

export async function createRazorpayOrder({
  amountPaise,
  currency = "INR",
  receipt,
  notes,
}: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; mode: "live" | "dev" }> {
  if (isRazorpayConfigured()) {
    const authHeader = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        receipt,
        notes,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Razorpay order creation failed (${res.status}): ${text}`);
    }

    const data = (await res.json()) as {
      id: string;
      amount: number;
      currency: string;
    };
    return { ...data, mode: "live" };
  }

  return {
    id: `order_dev_${crypto.randomBytes(8).toString("hex")}`,
    amount: amountPaise,
    currency,
    mode: "dev",
  };
}

export async function createRazorpayRefund({
  razorpayPaymentId,
  amountPaise,
  notes,
}: {
  razorpayPaymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}): Promise<{ id: string; status: string }> {
  if (isRazorpayConfigured()) {
    const authHeader = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${razorpayPaymentId}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount: amountPaise, notes }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Razorpay refund failed (${res.status}): ${text}`);
    }

    return (await res.json()) as { id: string; status: string };
  }

  return {
    id: `rfnd_dev_${crypto.randomBytes(8).toString("hex")}`,
    status: "processed",
  };
}
