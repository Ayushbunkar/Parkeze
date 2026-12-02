export interface PromoRuleInput {
  code: string;
  discountType: "FIXED" | "PERCENT" | string;
  discountValue: number;
  maxDiscount?: number | null;
  minBookingAmount: number;
  usageLimit?: number | null;
  usedCount: number;
  validFrom: Date;
  validUntil?: Date | null;
  isActive: boolean;
  firstBookingOnly?: boolean;
  providerId?: string | null;
  citySlug?: string | null;
  perCustomerLimit?: number | null;
  stackable?: boolean;
}

export function evaluatePromoCode({
  promo,
  bookingSubtotal,
  now = new Date(),
  isFirstBooking = true,
  propertyProviderId,
  propertyCitySlug,
  customerRedemptionCount = 0,
  alreadyAppliedCodes = [],
}: {
  promo: PromoRuleInput;
  bookingSubtotal: number;
  now?: Date;
  isFirstBooking?: boolean;
  propertyProviderId?: string | null;
  propertyCitySlug?: string | null;
  customerRedemptionCount?: number;
  alreadyAppliedCodes?: string[];
}): { valid: boolean; discountAmount: number; reason?: string } {
  if (!promo.isActive) {
    return { valid: false, discountAmount: 0, reason: "Promo code is inactive." };
  }
  if (now < promo.validFrom) {
    return { valid: false, discountAmount: 0, reason: "Promo code is not active yet." };
  }
  if (promo.validUntil && now > promo.validUntil) {
    return { valid: false, discountAmount: 0, reason: "Promo code has expired." };
  }
  if (
    promo.usageLimit !== null &&
    promo.usageLimit !== undefined &&
    promo.usedCount >= promo.usageLimit
  ) {
    return { valid: false, discountAmount: 0, reason: "Promo usage limit reached." };
  }
  if (
    promo.perCustomerLimit !== null &&
    promo.perCustomerLimit !== undefined &&
    customerRedemptionCount >= promo.perCustomerLimit
  ) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "You have reached the redemption limit for this promo code.",
    };
  }
  if (promo.firstBookingOnly && !isFirstBooking) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "This promo code is valid on your first booking only.",
    };
  }
  if (promo.providerId && propertyProviderId && promo.providerId !== propertyProviderId) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "This promo code is not valid for the selected parking provider.",
    };
  }
  if (
    promo.citySlug &&
    propertyCitySlug &&
    promo.citySlug.toLowerCase() !== propertyCitySlug.toLowerCase()
  ) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "This promo code is not valid in this city.",
    };
  }
  if (alreadyAppliedCodes.includes(promo.code.toUpperCase())) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "Duplicate coupon redemption is not allowed.",
    };
  }
  if (!promo.stackable && alreadyAppliedCodes.length > 0) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "This promo code cannot be combined with other discounts.",
    };
  }
  if (bookingSubtotal < promo.minBookingAmount) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum booking amount of ${promo.minBookingAmount} required.`,
    };
  }

  let discount =
    promo.discountType === "PERCENT"
      ? (bookingSubtotal * promo.discountValue) / 100
      : promo.discountValue;

  if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
    discount = Math.min(discount, promo.maxDiscount);
  }
  discount = Math.min(bookingSubtotal, Math.max(0, Math.round(discount * 100) / 100));

  return { valid: true, discountAmount: discount };
}

export function calculateLoyaltyPoints(totalAmount: number): number {
  if (totalAmount <= 0) return 0;
  return Math.floor(totalAmount * 10);
}

export function computeCustomerLoyaltyTier(lifetimePoints: number): {
  tier: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
  earnMultiplier: number;
  pointsPerDollar: number;
} {
  if (lifetimePoints >= 10000) {
    return { tier: "PLATINUM", earnMultiplier: 1.5, pointsPerDollar: 100 };
  }
  if (lifetimePoints >= 5000) {
    return { tier: "GOLD", earnMultiplier: 1.25, pointsPerDollar: 100 };
  }
  if (lifetimePoints >= 1500) {
    return { tier: "SILVER", earnMultiplier: 1.1, pointsPerDollar: 100 };
  }
  return { tier: "BRONZE", earnMultiplier: 1.0, pointsPerDollar: 100 };
}

export function evaluateReferralEligibility({
  referrerEmail,
  referredEmail,
  referredHasCompletedBooking,
  recentReferralsLast24h,
}: {
  referrerEmail?: string | null;
  referredEmail: string;
  referredHasCompletedBooking: boolean;
  recentReferralsLast24h: number;
}): {
  eligibleForReward: boolean;
  suspicious: boolean;
  suspiciousReason?: string;
  status: "PENDING" | "QUALIFIED" | "REWARDED" | "REJECTED_FRAUD";
} {
  const normalizedReferred = referredEmail.trim().toLowerCase();
  const normalizedReferrer = referrerEmail?.trim().toLowerCase();

  if (normalizedReferrer && normalizedReferrer === normalizedReferred) {
    return {
      eligibleForReward: false,
      suspicious: true,
      suspiciousReason: "Self-referral attempt detected.",
      status: "REJECTED_FRAUD",
    };
  }

  if (recentReferralsLast24h >= 10) {
    return {
      eligibleForReward: false,
      suspicious: true,
      suspiciousReason: "Excessive referral invite velocity within 24 hours.",
      status: "REJECTED_FRAUD",
    };
  }

  if (!referredHasCompletedBooking) {
    return {
      eligibleForReward: false,
      suspicious: false,
      status: "PENDING",
    };
  }

  return {
    eligibleForReward: true,
    suspicious: false,
    status: "REWARDED",
  };
}

export function computeCreditBalances(
  entries: Array<{
    amountDelta: number;
    isPromotional: boolean;
    expiresAt?: Date | null;
  }>,
  now = new Date()
): {
  promotionalBalance: number;
  cashRefundBalance: number;
  totalAvailableCredit: number;
} {
  let promotionalBalance = 0;
  let cashRefundBalance = 0;

  for (const entry of entries) {
    if (entry.expiresAt && entry.expiresAt < now && entry.amountDelta > 0) {
      continue;
    }
    if (entry.isPromotional) {
      promotionalBalance += entry.amountDelta;
    } else {
      cashRefundBalance += entry.amountDelta;
    }
  }

  promotionalBalance = Math.max(0, Math.round(promotionalBalance * 100) / 100);
  cashRefundBalance = Math.max(0, Math.round(cashRefundBalance * 100) / 100);

  return {
    promotionalBalance,
    cashRefundBalance,
    totalAvailableCredit: Math.round((promotionalBalance + cashRefundBalance) * 100) / 100,
  };
}

export function detectSuspiciousBooking({
  recentBookingsLast15Min,
  unpaidHoldsCount,
}: {
  recentBookingsLast15Min: number;
  unpaidHoldsCount: number;
}): { flagged: boolean; alertType?: string; severity?: "LOW" | "MEDIUM" | "HIGH"; reason?: string } {
  if (unpaidHoldsCount >= 5) {
    return {
      flagged: true,
      alertType: "EXCESSIVE_UNPAID_HOLDS",
      severity: "HIGH",
      reason: "Customer has 5 or more concurrent unpaid reservation holds.",
    };
  }
  if (recentBookingsLast15Min >= 6) {
    return {
      flagged: true,
      alertType: "RAPID_BOOKING_VELOCITY",
      severity: "MEDIUM",
      reason: "Unusually high booking velocity detected within 15 minutes.",
    };
  }
  return { flagged: false };
}
