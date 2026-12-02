import crypto from "crypto";

function getQrSecret(): string {
  return (
    process.env.QR_SIGNING_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    "parkeazy-dev-qr-signing-secret"
  );
}

export function generateEntryPin(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function signBookingQrToken({
  bookingId,
  propertyId,
  nonce = crypto.randomBytes(8).toString("hex"),
}: {
  bookingId: string;
  propertyId: string;
  nonce?: string;
}): string {
  const payload = Buffer.from(
    JSON.stringify({ b: bookingId, p: propertyId, n: nonce })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getQrSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySignedQrToken(
  token: string
): { valid: boolean; bookingId?: string; propertyId?: string; nonce?: string } {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getQrSecret())
    .update(payload)
    .digest("base64url");

  if (sig.length !== expected.length) return { valid: false };
  try {
    if (
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return { valid: false };
    }
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { b?: string; p?: string; n?: string };
    if (!decoded.b || !decoded.p) return { valid: false };
    return {
      valid: true,
      bookingId: decoded.b,
      propertyId: decoded.p,
      nonce: decoded.n,
    };
  } catch {
    return { valid: false };
  }
}

export interface EntryValidationBooking {
  id: string;
  propertyId: string;
  status: string;
  startTime: Date;
  endTime: Date;
  actualCheckIn: Date | null;
  qrConsumedAt: Date | null;
}

export function validateEntryRules({
  booking,
  targetPropertyId,
  now = new Date(),
  earlyArrivalMinutes = 30,
}: {
  booking: EntryValidationBooking;
  targetPropertyId?: string | null;
  now?: Date;
  earlyArrivalMinutes?: number;
}): { allowed: boolean; code?: string; message?: string } {
  if (targetPropertyId && booking.propertyId !== targetPropertyId) {
    return {
      allowed: false,
      code: "PROPERTY_MISMATCH",
      message: "This pass belongs to a different parking property.",
    };
  }

  if (
    booking.status === "CHECKED_IN" ||
    booking.actualCheckIn !== null ||
    booking.qrConsumedAt !== null
  ) {
    return {
      allowed: false,
      code: "DUPLICATE_ENTRY",
      message: "This booking pass has already been used for entry.",
    };
  }

  if (booking.status !== "CONFIRMED") {
    return {
      allowed: false,
      code: "INVALID_BOOKING_STATUS",
      message: `Cannot check in a booking with status ${booking.status}.`,
    };
  }

  const earliestAllowed = new Date(
    booking.startTime.getTime() - earlyArrivalMinutes * 60000
  );
  if (now < earliestAllowed) {
    return {
      allowed: false,
      code: "TOO_EARLY",
      message: `Entry opens ${earlyArrivalMinutes} minutes before scheduled start.`,
    };
  }

  if (now > booking.endTime) {
    return {
      allowed: false,
      code: "BOOKING_WINDOW_PASSED",
      message: "The scheduled booking window has already expired.",
    };
  }

  return { allowed: true };
}
