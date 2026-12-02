import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNotificationDedupeKey,
  computeNextRetryAt,
  shouldDeliverByPreferences,
} from "../src/lib/notification-engine";
import { computeProviderTrustIndicators } from "../src/lib/trust-engine";

test("buildNotificationDedupeKey generates deterministic keys to prevent duplicate retries", () => {
  const k1 = buildNotificationDedupeKey({
    audience: "CUSTOMER",
    eventType: "BOOKING_CONFIRMED",
    channel: "EMAIL",
    recipientKey: "user_123",
    entityId: "bkg_456",
  });
  const k2 = buildNotificationDedupeKey({
    audience: "CUSTOMER",
    eventType: "BOOKING_CONFIRMED",
    channel: "EMAIL",
    recipientKey: "user_123",
    entityId: "bkg_456",
  });
  const k3 = buildNotificationDedupeKey({
    audience: "CUSTOMER",
    eventType: "BOOKING_CONFIRMED",
    channel: "SMS",
    recipientKey: "user_123",
    entityId: "bkg_456",
  });

  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test("shouldDeliverByPreferences respects channel toggles and muted events", () => {
  assert.equal(
    shouldDeliverByPreferences({
      channel: "SMS",
      eventType: "BOOKING_CONFIRMED",
      preferences: null,
    }),
    false
  );

  assert.equal(
    shouldDeliverByPreferences({
      channel: "EMAIL",
      eventType: "OVERTIME_REMINDER",
      preferences: {
        inAppEnabled: true,
        emailEnabled: true,
        smsEnabled: true,
        mutedEvents: ["OVERTIME_REMINDER"],
      },
    }),
    false
  );

  assert.equal(
    shouldDeliverByPreferences({
      channel: "SMS",
      eventType: "BOOKING_CONFIRMED",
      preferences: {
        inAppEnabled: true,
        emailEnabled: false,
        smsEnabled: true,
        mutedEvents: [],
      },
    }),
    true
  );
});

test("computeNextRetryAt uses exponential backoff", () => {
  const base = new Date("2026-01-01T00:00:00.000Z");
  const r1 = computeNextRetryAt(1, base);
  const r2 = computeNextRetryAt(2, base);
  const r3 = computeNextRetryAt(3, base);

  assert.equal(r1.getTime() - base.getTime(), 60_000);
  assert.equal(r2.getTime() - base.getTime(), 3 * 60_000);
  assert.equal(r3.getTime() - base.getTime(), 9 * 60_000);
});

test("computeProviderTrustIndicators rewards verified high-rated providers and flags repeated mismatches", () => {
  const platinum = computeProviderTrustIndicators({
    verificationStatus: "APPROVED",
    approvedPropertiesCount: 2,
    totalPropertiesCount: 2,
    averageRating: 4.8,
    verifiedReviewsCount: 15,
    availabilityMismatchCount: 0,
    openDisputesCount: 0,
    incidentCount: 0,
  });

  assert.equal(platinum.tier, "PLATINUM");
  assert.equal(platinum.mismatchRiskLevel, "LOW");
  assert.equal(platinum.shouldAutoFlag, false);
  assert.equal(platinum.trustScore, 100);

  const watchlist = computeProviderTrustIndicators({
    verificationStatus: "APPROVED",
    approvedPropertiesCount: 1,
    totalPropertiesCount: 1,
    averageRating: 3.0,
    verifiedReviewsCount: 4,
    availabilityMismatchCount: 4,
    openDisputesCount: 3,
    incidentCount: 2,
  });

  assert.equal(watchlist.tier, "WATCHLIST");
  assert.equal(watchlist.mismatchRiskLevel, "HIGH");
  assert.equal(watchlist.shouldAutoFlag, true);
  assert.ok(watchlist.trustScore < 40);
});
