import test from "node:test";
import assert from "node:assert/strict";
import {
  signBookingQrToken,
  validateEntryRules,
  verifySignedQrToken,
} from "../src/lib/gate-pass";

test("signed QR tokens verify cleanly and reject tampering", () => {
  const token = signBookingQrToken({
    bookingId: "bk-123",
    propertyId: "prop-9",
    nonce: "abc123",
  });

  const valid = verifySignedQrToken(token);
  assert.equal(valid.valid, true);
  assert.equal(valid.bookingId, "bk-123");
  assert.equal(valid.propertyId, "prop-9");

  const tampered = verifySignedQrToken(token.slice(0, -4) + "zzzz");
  assert.equal(tampered.valid, false);
});

test("entry rules prevent duplicate entry, property mismatch, and invalid statuses", () => {
  const now = new Date("2026-12-10T10:15:00Z");
  const base = {
    id: "bk-1",
    propertyId: "prop-1",
    status: "CONFIRMED",
    startTime: new Date("2026-12-10T10:00:00Z"),
    endTime: new Date("2026-12-10T12:00:00Z"),
    actualCheckIn: null,
    qrConsumedAt: null,
  };

  assert.equal(
    validateEntryRules({ booking: base, targetPropertyId: "prop-1", now }).allowed,
    true
  );

  // Duplicate entry via consumed QR or CHECKED_IN status
  const dup = validateEntryRules({
    booking: { ...base, status: "CHECKED_IN", qrConsumedAt: now },
    targetPropertyId: "prop-1",
    now,
  });
  assert.equal(dup.allowed, false);
  assert.equal(dup.code, "DUPLICATE_ENTRY");

  // Wrong property
  const mismatch = validateEntryRules({
    booking: base,
    targetPropertyId: "prop-2",
    now,
  });
  assert.equal(mismatch.allowed, false);
  assert.equal(mismatch.code, "PROPERTY_MISMATCH");

  // Cancelled booking
  const cancelled = validateEntryRules({
    booking: { ...base, status: "CANCELLED" },
    targetPropertyId: "prop-1",
    now,
  });
  assert.equal(cancelled.allowed, false);
  assert.equal(cancelled.code, "INVALID_BOOKING_STATUS");
});
