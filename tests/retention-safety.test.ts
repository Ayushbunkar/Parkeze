import test from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../src/lib/rate-limit";
import {
  calculateLoyaltyPoints,
  computeCreditBalances,
  computeCustomerLoyaltyTier,
  detectSuspiciousBooking,
  evaluatePromoCode,
  evaluateReferralEligibility,
} from "../src/lib/retention";

test("evaluatePromoCode validates active window, min spend, and caps", () => {
  const promo = {
    code: "SAVE20",
    discountType: "PERCENT",
    discountValue: 20,
    maxDiscount: 10,
    minBookingAmount: 15,
    usageLimit: 100,
    usedCount: 5,
    validFrom: new Date("2026-01-01T00:00:00Z"),
    validUntil: new Date("2026-12-31T23:59:59Z"),
    isActive: true,
  };

  const tooLow = evaluatePromoCode({
    promo,
    bookingSubtotal: 10,
    now: new Date("2026-06-01T00:00:00Z"),
  });
  assert.equal(tooLow.valid, false);

  const valid = evaluatePromoCode({
    promo,
    bookingSubtotal: 100,
    now: new Date("2026-06-01T00:00:00Z"),
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.discountAmount, 10); // capped at maxDiscount
});

test("calculateLoyaltyPoints and detectSuspiciousBooking enforce retention and fraud rules", () => {
  assert.equal(calculateLoyaltyPoints(24.5), 245);

  const ok = detectSuspiciousBooking({
    recentBookingsLast15Min: 1,
    unpaidHoldsCount: 1,
  });
  assert.equal(ok.flagged, false);

  const suspicious = detectSuspiciousBooking({
    recentBookingsLast15Min: 2,
    unpaidHoldsCount: 5,
  });
  assert.equal(suspicious.flagged, true);
  assert.equal(suspicious.severity, "HIGH");
});

test("checkRateLimit enforces sliding window limits", () => {
  const key = "test-user-1";
  const now = 1_000_000;
  assert.equal(checkRateLimit({ key, limit: 2, windowMs: 1000, now }).allowed, true);
  assert.equal(checkRateLimit({ key, limit: 2, windowMs: 1000, now }).allowed, true);
  assert.equal(checkRateLimit({ key, limit: 2, windowMs: 1000, now }).allowed, false);
  assert.equal(
    checkRateLimit({ key, limit: 2, windowMs: 1000, now: now + 1500 }).allowed,
    true
  );
});

test("evaluatePromoCode enforces first-booking, city/provider scope, per-customer limits, and no stacking", () => {
  const promo = {
    code: "WELCOME50",
    discountType: "FIXED",
    discountValue: 50,
    minBookingAmount: 20,
    usedCount: 0,
    validFrom: new Date("2026-01-01T00:00:00Z"),
    isActive: true,
    firstBookingOnly: true,
    citySlug: "bengaluru",
    perCustomerLimit: 1,
    stackable: false,
  };

  assert.equal(
    evaluatePromoCode({
      promo,
      bookingSubtotal: 100,
      now: new Date("2026-06-01T00:00:00Z"),
      isFirstBooking: false,
      propertyCitySlug: "bengaluru",
    }).valid,
    false
  );

  assert.equal(
    evaluatePromoCode({
      promo,
      bookingSubtotal: 100,
      now: new Date("2026-06-01T00:00:00Z"),
      isFirstBooking: true,
      propertyCitySlug: "mumbai",
    }).valid,
    false
  );

  assert.equal(
    evaluatePromoCode({
      promo,
      bookingSubtotal: 100,
      now: new Date("2026-06-01T00:00:00Z"),
      isFirstBooking: true,
      propertyCitySlug: "bengaluru",
      alreadyAppliedCodes: ["OTHER10"],
    }).valid,
    false
  );

  const ok = evaluatePromoCode({
    promo,
    bookingSubtotal: 100,
    now: new Date("2026-06-01T00:00:00Z"),
    isFirstBooking: true,
    propertyCitySlug: "bengaluru",
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.discountAmount, 50);
});

test("evaluateReferralEligibility blocks self-referrals, velocity abuse, and uncompleted bookings", () => {
  const selfRef = evaluateReferralEligibility({
    referrerEmail: "alex@example.com",
    referredEmail: "ALEX@example.com",
    referredHasCompletedBooking: true,
    recentReferralsLast24h: 0,
  });
  assert.equal(selfRef.suspicious, true);
  assert.equal(selfRef.eligibleForReward, false);

  const pending = evaluateReferralEligibility({
    referrerEmail: "alex@example.com",
    referredEmail: "friend@example.com",
    referredHasCompletedBooking: false,
    recentReferralsLast24h: 1,
  });
  assert.equal(pending.eligibleForReward, false);
  assert.equal(pending.status, "PENDING");

  const rewarded = evaluateReferralEligibility({
    referrerEmail: "alex@example.com",
    referredEmail: "friend@example.com",
    referredHasCompletedBooking: true,
    recentReferralsLast24h: 1,
  });
  assert.equal(rewarded.eligibleForReward, true);
  assert.equal(rewarded.status, "REWARDED");
});

test("computeCustomerLoyaltyTier and computeCreditBalances separate promotional credits from cash refunds", () => {
  assert.equal(computeCustomerLoyaltyTier(200).tier, "BRONZE");
  assert.equal(computeCustomerLoyaltyTier(2000).tier, "SILVER");
  assert.equal(computeCustomerLoyaltyTier(6000).tier, "GOLD");
  assert.equal(computeCustomerLoyaltyTier(12000).tier, "PLATINUM");

  const now = new Date("2026-06-01T00:00:00Z");
  const balances = computeCreditBalances(
    [
      { amountDelta: 25, isPromotional: true, expiresAt: new Date("2026-12-31T00:00:00Z") },
      { amountDelta: 100, isPromotional: true, expiresAt: new Date("2026-01-01T00:00:00Z") }, // expired
      { amountDelta: 40, isPromotional: false }, // cash refund credit
    ],
    now
  );

  assert.equal(balances.promotionalBalance, 25);
  assert.equal(balances.cashRefundBalance, 40);
  assert.equal(balances.totalAvailableCredit, 65);
});
