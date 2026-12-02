import test from "node:test";
import assert from "node:assert/strict";
import {
  answerSupportQuestion,
  recommendParkingOptions,
  suggestProviderHourlyRate,
} from "../src/lib/ai-ecosystem";
import {
  detectOfflineDevices,
  evaluateAnprAccess,
  evaluateGateUnlock,
  hashDeviceSecret,
  verifyDeviceSecret,
} from "../src/lib/iot-gateway";
import { signBookingQrToken } from "../src/lib/gate-pass";

test("recommendParkingOptions never recommends unavailable or unapproved spaces", () => {
  const recs = recommendParkingOptions({
    candidates: [
      {
        id: "full_lot",
        name: "Full Lot",
        city: "Bengaluru",
        distanceKm: 0.2,
        hourlyPrice: 5,
        availableSpaces: 0,
        isApproved: true,
        acceptedVehicleTypes: ["STANDARD"],
      },
      {
        id: "draft_lot",
        name: "Draft Lot",
        city: "Bengaluru",
        distanceKm: 0.3,
        hourlyPrice: 4,
        availableSpaces: 10,
        isApproved: false,
        acceptedVehicleTypes: ["STANDARD"],
      },
      {
        id: "good_lot",
        name: "Good Lot",
        city: "Bengaluru",
        distanceKm: 1.0,
        hourlyPrice: 8,
        availableSpaces: 6,
        isApproved: true,
        acceptedVehicleTypes: ["STANDARD"],
      },
    ],
    radiusKm: 5,
    durationMinutes: 120,
    vehicleType: "STANDARD",
    preferredPropertyIds: ["good_lot"],
  });

  assert.equal(recs.length, 1);
  assert.equal(recs[0].propertyId, "good_lot");
  assert.equal(recs[0].estimatedTotalPrice, 16);
});

test("suggestProviderHourlyRate clamps within provider bounds and requires approval", () => {
  const suggestion = suggestProviderHourlyRate({
    currentHourly: 10,
    minAllowed: 8,
    maxAllowed: 12,
    occupancyPercent: 90,
    isWeekend: true,
    isPeakHour: true,
  });

  assert.equal(suggestion.requiresProviderApproval, true);
  assert.equal(suggestion.suggestedHourly, 12); // clamped to maxAllowed
});

test("answerSupportQuestion responds using permitted booking context", () => {
  const res = answerSupportQuestion({
    question: "What is my cancellation policy?",
    booking: {
      bookingCode: "PKZ-9001",
      status: "CONFIRMED",
      paymentStatus: "CAPTURED",
      propertyName: "Metro Plaza",
      address: "100 MG Road, Bengaluru",
      startTime: "2026-06-01T10:00:00Z",
      endTime: "2026-06-01T12:00:00Z",
      cancellationPolicy: "Free cancellation up to 2 hours before arrival",
    },
  });

  assert.equal(res.topic, "CANCELLATION_POLICY");
  assert.ok(res.answer.includes("PKZ-9001"));
});

test("evaluateAnprAccess enforces legal authorization, privacy masking, and human fallback", () => {
  const disabled = evaluateAnprAccess({
    legalAuthorized: false,
    plate: "KA01AB1234",
    confidence: 0.99,
    matchedBookingStatus: "CONFIRMED",
  });
  assert.equal(disabled.allowedToProcess, false);
  assert.equal(disabled.denyAccessAutomatically, false);

  const lowConf = evaluateAnprAccess({
    legalAuthorized: true,
    plate: "KA01AB1234",
    confidence: 0.72,
    matchedBookingStatus: "CONFIRMED",
  });
  assert.equal(lowConf.decision, "HUMAN_VERIFICATION_REQUIRED");
  assert.equal(lowConf.denyAccessAutomatically, false);
  assert.equal(lowConf.maskedPlate, "KA***34");
});

test("evaluateGateUnlock rejects unverified QR tokens and allows verified active bookings", () => {
  const unverified = evaluateGateUnlock({
    qrToken: "fake.qr.token",
    propertyId: "prop_1",
    bookingStatus: "CONFIRMED",
  });
  assert.equal(unverified.unlock, false);

  const validToken = signBookingQrToken({
    bookingId: "bkg_1",
    propertyId: "prop_1",
  });
  const verified = evaluateGateUnlock({
    qrToken: validToken,
    propertyId: "prop_1",
    bookingStatus: "CONFIRMED",
  });
  assert.equal(verified.unlock, true);

  const secretHash = hashDeviceSecret("sensor-secret-xyz");
  assert.equal(verifyDeviceSecret("sensor-secret-xyz", secretHash), true);
  assert.equal(verifyDeviceSecret("wrong-secret", secretHash), false);

  const offline = detectOfflineDevices(
    [
      {
        id: "d1",
        deviceSerial: "SN-1",
        deviceType: "OCCUPANCY_SENSOR",
        lastHeartbeatAt: new Date("2026-06-01T09:00:00Z"),
        isActive: true,
      },
    ],
    new Date("2026-06-01T10:00:00Z"),
    15
  );
  assert.equal(offline.length, 1);
});
