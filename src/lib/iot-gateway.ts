import crypto from "crypto";
import { verifySignedQrToken } from "@/lib/gate-pass";

export function hashDeviceSecret(secret: string): string {
  return crypto.createHash("sha256").update(secret).digest("hex");
}

export function verifyDeviceSecret(secret: string, expectedHash: string): boolean {
  const actual = hashDeviceSecret(secret);
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function maskLicensePlate(plate: string): string {
  const cleaned = plate.trim().toUpperCase();
  if (cleaned.length <= 4) return "****";
  return `${cleaned.slice(0, 2)}***${cleaned.slice(-2)}`;
}

export function evaluateAnprAccess({
  legalAuthorized,
  plate,
  confidence,
  matchedBookingStatus,
}: {
  legalAuthorized: boolean;
  plate: string;
  confidence: number;
  matchedBookingStatus?: string | null;
}): {
  allowedToProcess: boolean;
  decision: "AUTO_MATCHED" | "HUMAN_VERIFICATION_REQUIRED" | "DISABLED_NO_LEGAL_AUTH";
  requiresHumanVerification: boolean;
  denyAccessAutomatically: false;
  maskedPlate: string;
  reason: string;
} {
  const maskedPlate = maskLicensePlate(plate);

  if (!legalAuthorized) {
    return {
      allowedToProcess: false,
      decision: "DISABLED_NO_LEGAL_AUTH",
      requiresHumanVerification: true,
      denyAccessAutomatically: false,
      maskedPlate,
      reason: "ANPR is disabled until legal authorization is recorded for this camera.",
    };
  }

  // Never automatically deny access via ANPR alone; always fall back to human verification
  if (confidence < 0.9 || matchedBookingStatus !== "CONFIRMED") {
    return {
      allowedToProcess: true,
      decision: "HUMAN_VERIFICATION_REQUIRED",
      requiresHumanVerification: true,
      denyAccessAutomatically: false,
      maskedPlate,
      reason:
        confidence < 0.9
          ? "Low ANPR confidence; route to attendant QR/PIN verification."
          : "No confirmed booking match via plate; route to attendant QR/PIN verification.",
    };
  }

  return {
    allowedToProcess: true,
    decision: "AUTO_MATCHED",
    requiresHumanVerification: false,
    denyAccessAutomatically: false,
    maskedPlate,
    reason: "High-confidence plate match against confirmed booking.",
  };
}

export function evaluateGateUnlock({
  qrToken,
  propertyId,
  bookingStatus,
  isEmergencyOverride = false,
}: {
  qrToken?: string | null;
  propertyId: string;
  bookingStatus?: string | null;
  isEmergencyOverride?: boolean;
}): { unlock: boolean; reason: string } {
  if (isEmergencyOverride) {
    return {
      unlock: true,
      reason: "Authorized manual/emergency override.",
    };
  }

  if (!qrToken) {
    return {
      unlock: false,
      reason: "Verified QR token is required to unlock gate.",
    };
  }

  const verified = verifySignedQrToken(qrToken);
  if (!verified.valid || !verified.propertyId) {
    return {
      unlock: false,
      reason: "Rejected unverified or tampered QR token.",
    };
  }

  if (verified.propertyId !== propertyId) {
    return {
      unlock: false,
      reason: "QR token belongs to a different property.",
    };
  }

  if (!bookingStatus || !["CONFIRMED", "CHECKED_IN"].includes(bookingStatus)) {
    return {
      unlock: false,
      reason: `Booking status (${bookingStatus ?? "UNKNOWN"}) is not eligible for gate unlock.`,
    };
  }

  return {
    unlock: true,
    reason: "Verified QR token and active booking confirmed.",
  };
}

export function detectOfflineDevices(
  devices: Array<{
    id: string;
    deviceSerial: string;
    deviceType: string;
    lastHeartbeatAt: Date | null;
    isActive: boolean;
  }>,
  now = new Date(),
  staleThresholdMinutes = 15
) {
  const cutoff = now.getTime() - staleThresholdMinutes * 60_000;
  return devices.filter(
    (d) =>
      d.isActive &&
      (!d.lastHeartbeatAt || d.lastHeartbeatAt.getTime() < cutoff)
  );
}
