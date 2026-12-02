import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  computeCreditBalances,
  computeCustomerLoyaltyTier,
  evaluatePromoCode,
  evaluateReferralEligibility,
} from "@/lib/retention";
import { checkRateLimit } from "@/lib/rate-limit";

const grantCreditSchema = z.object({
  action: z.literal("grant_credit"),
  targetUserId: z.string().min(1),
  amount: z.coerce.number().positive().max(5000),
  creditType: z.enum([
    "PROMOTIONAL_CREDIT",
    "COMPENSATION",
    "REFUND_CREDIT",
    "CAMPAIGN_REWARD",
  ]),
  reason: z.string().trim().min(3).max(300),
  bookingId: z.string().optional(),
});

export async function GET() {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const userId = authResult.actor.id;

  const [
    ledger,
    creditEntries,
    referrals,
    subscriptions,
    savedProperties,
    recentSearches,
    recentBookings,
  ] = await Promise.all([
    prisma.loyaltyLedger.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.bookingCreditLedger.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.referralRecord.findMany({
      where: { referrerId: userId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.monthlySubscription.findMany({
      where: { userId },
      orderBy: { startAt: "desc" },
    }),
    prisma.savedProperty.findMany({
      where: { userId },
      include: {
        property: {
          select: { id: true, name: true, city: true, hourlyRate: true },
        },
      },
      take: 10,
    }),
    prisma.recentSearch.findMany({
      where: { userId },
      orderBy: { searchedAt: "desc" },
      take: 10,
    }),
    prisma.propertyBooking.findMany({
      where: { customerId: userId, status: { in: ["COMPLETED", "CONFIRMED"] } },
      include: {
        property: { select: { id: true, name: true, city: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const pointsBalance = ledger.reduce((s, r) => s + r.pointsDelta, 0);
  const lifetimeEarned = ledger
    .filter((r) => r.pointsDelta > 0)
    .reduce((s, r) => s + r.pointsDelta, 0);
  const tier = computeCustomerLoyaltyTier(lifetimeEarned);
  const creditBalances = computeCreditBalances(
    creditEntries.map((c) => ({
      amountDelta: Number(c.amountDelta),
      isPromotional: c.isPromotional,
      expiresAt: c.expiresAt,
    }))
  );

  return NextResponse.json({
    data: {
      pointsBalance,
      tier,
      loyaltyHistory: ledger,
      creditBalances,
      creditLedger: creditEntries,
      referralCode: `PKZ-${userId.slice(-6).toUpperCase()}`,
      referrals,
      subscriptions,
      savedProperties,
      recentSearches,
      bookAgainSuggestions: recentBookings,
    },
  });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const rl = checkRateLimit({
    key: `retention:${authResult.actor.id}`,
    limit: 25,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests." } },
      { status: 429 }
    );
  }

  const body = (await request.json()) as {
    action:
      | "validate_promo"
      | "refer_friend"
      | "redeem_points"
      | "grant_credit";
    code?: string;
    bookingSubtotal?: number;
    propertyId?: string;
    alreadyAppliedCodes?: string[];
    referredEmail?: string;
    pointsToRedeem?: number;
  };

  if (body.action === "validate_promo" && body.code) {
    const code = body.code.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo) {
      return NextResponse.json(
        { error: { code: "PROMO_NOT_FOUND", message: "Invalid promo code." } },
        { status: 404 }
      );
    }

    const [customerBookingsCount, customerRedemptionCount, property] =
      await Promise.all([
        prisma.propertyBooking.count({
          where: {
            customerId: authResult.actor.id,
            status: { in: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED"] },
          },
        }),
        prisma.promoRedemption.count({
          where: { promoId: promo.id, userId: authResult.actor.id },
        }),
        body.propertyId
          ? prisma.parkingProperty.findUnique({
              where: { id: body.propertyId },
              select: { providerId: true, city: true },
            })
          : Promise.resolve(null),
      ]);

    const result = evaluatePromoCode({
      promo: {
        ...promo,
        discountValue: Number(promo.discountValue),
        maxDiscount: promo.maxDiscount ? Number(promo.maxDiscount) : null,
        minBookingAmount: Number(promo.minBookingAmount),
      },
      bookingSubtotal: Number(body.bookingSubtotal ?? 0),
      isFirstBooking: customerBookingsCount === 0,
      propertyProviderId: property?.providerId,
      propertyCitySlug: property?.city?.toLowerCase().replace(/\s+/g, "-"),
      customerRedemptionCount,
      alreadyAppliedCodes: (body.alreadyAppliedCodes ?? []).map((c) =>
        c.trim().toUpperCase()
      ),
    });
    return NextResponse.json({ data: result });
  }

  if (body.action === "refer_friend" && body.referredEmail) {
    const since24h = new Date(Date.now() - 24 * 60 * 60_000);
    const recentCount = await prisma.referralRecord.count({
      where: { referrerId: authResult.actor.id, createdAt: { gte: since24h } },
    });

    const evalResult = evaluateReferralEligibility({
      referrerEmail: authResult.actor.email,
      referredEmail: body.referredEmail,
      referredHasCompletedBooking: false,
      recentReferralsLast24h: recentCount,
    });

    const ref = await prisma.referralRecord.create({
      data: {
        referrerId: authResult.actor.id,
        referralCode: `PKZ-${authResult.actor.id.slice(-6).toUpperCase()}`,
        referredEmail: body.referredEmail.trim().toLowerCase(),
        rewardPoints: 100,
        status: evalResult.status,
        suspiciousFlag: evalResult.suspicious,
        suspiciousReason: evalResult.suspiciousReason ?? null,
      },
    });

    if (evalResult.suspicious) {
      await prisma.fraudAlert.create({
        data: {
          userId: authResult.actor.id,
          alertType: "SUSPICIOUS_REFERRAL",
          severity: "MEDIUM",
          details: evalResult.suspiciousReason ?? "Suspicious referral pattern",
        },
      });
    }

    return NextResponse.json({ data: ref }, { status: 201 });
  }

  if (body.action === "redeem_points") {
    const points = Math.floor(Number(body.pointsToRedeem ?? 0));
    if (points < 100) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Minimum 100 points required for redemption.",
          },
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const entries = await tx.loyaltyLedger.findMany({
        where: { userId: authResult.actor.id },
      });
      const balance = entries.reduce((sum, e) => sum + e.pointsDelta, 0);
      if (balance < points) {
        return null;
      }

      const creditValue = Math.round((points / 100) * 100) / 100;
      const debit = await tx.loyaltyLedger.create({
        data: {
          userId: authResult.actor.id,
          pointsDelta: -points,
          sourceType: "REDEMPTION",
          reason: `Redeemed ${points} points for $${creditValue.toFixed(2)} promotional credit`,
        },
      });

      const credit = await tx.bookingCreditLedger.create({
        data: {
          userId: authResult.actor.id,
          amountDelta: creditValue,
          creditType: "CAMPAIGN_REWARD",
          isPromotional: true,
          reason: `Loyalty redemption (${points} pts)`,
        },
      });

      return { debit, credit };
    });

    if (!result) {
      return NextResponse.json(
        { error: { code: "INSUFFICIENT_POINTS", message: "Insufficient loyalty points." } },
        { status: 409 }
      );
    }

    return NextResponse.json({ data: result }, { status: 201 });
  }

  if (body.action === "grant_credit") {
    if (!["SUPER_ADMIN", "FINANCE_ADMIN"].includes(authResult.actor.role)) {
      return NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "Only Finance Admin or Super Admin can grant credits.",
          },
        },
        { status: 403 }
      );
    }
    const parsed = grantCreditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }

    const isPromotional = parsed.data.creditType !== "REFUND_CREDIT";
    const entry = await prisma.bookingCreditLedger.create({
      data: {
        userId: parsed.data.targetUserId,
        amountDelta: parsed.data.amount,
        creditType: parsed.data.creditType,
        isPromotional,
        reason: parsed.data.reason,
        bookingId: parsed.data.bookingId || null,
        approvedById: authResult.actor.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: authResult.actor.id,
        action: `CREDIT_GRANTED_${parsed.data.creditType}`,
        targetType: "BookingCreditLedger",
        targetId: entry.id,
        metadata: {
          targetUserId: parsed.data.targetUserId,
          amount: parsed.data.amount,
          isPromotional,
        },
      },
    });

    return NextResponse.json({ data: entry }, { status: 201 });
  }

  return NextResponse.json(
    { error: { code: "INVALID_ACTION", message: "Unsupported retention action." } },
    { status: 400 }
  );
}
