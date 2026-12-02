import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  computeFinancialBiSummary,
  computeFunnelMetrics,
  computeLocationAnalytics,
  type FunnelStageKey,
} from "@/lib/bi-analytics";

const scheduleReportSchema = z.object({
  recipientEmail: z.string().email(),
  reportType: z.enum(["PLATFORM", "FUNNEL", "LOCATION", "FINANCIAL"]),
  cadence: z.enum(["DAILY", "WEEKLY", "MONTHLY"]).default("WEEKLY"),
  filters: z.record(z.string(), z.string()).optional(),
});

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "FINANCE_ADMIN", "SUPPORT_AGENT"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const sp = request.nextUrl.searchParams;
  const startDate = sp.get("startDate") ? new Date(sp.get("startDate")!) : null;
  const endDate = sp.get("endDate") ? new Date(sp.get("endDate")!) : null;
  const cityFilter = sp.get("city")?.trim() || null;
  const providerIdFilter = sp.get("providerId")?.trim() || null;
  const propertyIdFilter = sp.get("propertyId")?.trim() || null;

  const dateWhere =
    startDate || endDate
      ? {
          ...(startDate ? { gte: startDate } : {}),
          ...(endDate ? { lte: endDate } : {}),
        }
      : undefined;

  const propertyWhere = {
    ...(cityFilter ? { city: cityFilter } : {}),
    ...(providerIdFilter ? { providerId: providerIdFilter } : {}),
    ...(propertyIdFilter ? { id: propertyIdFilter } : {}),
  };

  const [
    registeredUsers,
    activeUsers,
    newCustomers30d,
    verifiedProviders,
    properties,
    bookings,
    funnelEvents,
    recentSearches,
    refundsAgg,
    settlementsAgg,
    scheduledReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({
      where: {
        role: "CUSTOMER",
        createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) },
      },
    }),
    prisma.providerProfile.count({ where: { status: "APPROVED" } }),
    prisma.parkingProperty.findMany({
      where: propertyWhere,
      include: { spaces: { select: { currentState: true } } },
    }),
    prisma.propertyBooking.findMany({
      where: {
        ...(dateWhere ? { createdAt: dateWhere } : {}),
        property: propertyWhere,
      },
      select: {
        id: true,
        customerId: true,
        status: true,
        totalAmount: true,
        commissionAmount: true,
        providerEarnings: true,
        platformFee: true,
        property: { select: { city: true } },
      },
    }),
    prisma.analyticsEvent.groupBy({
      by: ["eventName"],
      where: {
        ...(dateWhere ? { createdAt: dateWhere } : {}),
        ...(propertyIdFilter ? { propertyId: propertyIdFilter } : {}),
      },
      _count: { id: true },
    }),
    prisma.recentSearch.findMany({
      where: dateWhere ? { searchedAt: dateWhere } : undefined,
      select: { query: true },
      take: 1000,
    }),
    prisma.refundTransaction.aggregate({
      where: {
        status: "PROCESSED",
        ...(dateWhere ? { createdAt: dateWhere } : {}),
      },
      _sum: { amount: true },
    }),
    prisma.settlementRecord.aggregate({
      where: {
        status: "PAID",
        ...(dateWhere ? { createdAt: dateWhere } : {}),
      },
      _sum: { netAmount: true },
    }),
    prisma.scheduledReportConfig.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const approvedProperties = properties.filter((p) => p.verificationStatus === "APPROVED").length;
  const listedSpaces = properties.reduce((s, p) => s + p.spaces.length, 0);
  const availableCapacity = properties.reduce(
    (s, p) => s + p.spaces.filter((spItem) => spItem.currentState === "AVAILABLE").length,
    0
  );

  const completedBookings = bookings.filter((b) => b.status === "COMPLETED").length;
  const failedBookings = bookings.filter((b) =>
    ["PAYMENT_FAILED", "EXPIRED"].includes(b.status)
  ).length;
  const cancelledBookings = bookings.filter((b) =>
    ["CANCELLED", "REFUNDED"].includes(b.status)
  ).length;
  const cancellationRatePercent =
    bookings.length > 0
      ? Math.round((cancelledBookings / bookings.length) * 10000) / 100
      : 0;

  const customerBookingCounts = new Map<string, number>();
  for (const b of bookings) {
    if (!b.customerId) continue;
    customerBookingCounts.set(
      b.customerId,
      (customerBookingCounts.get(b.customerId) ?? 0) + 1
    );
  }
  const repeatBookingsCount = bookings.filter(
    (b) => b.customerId && (customerBookingCounts.get(b.customerId) ?? 0) > 1
  ).length;

  const confirmedBookings = bookings.filter((b) =>
    ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED"].includes(b.status)
  );
  const grossBookingValue = confirmedBookings.reduce(
    (s, b) => s + Number(b.totalAmount),
    0
  );
  const platformCommission = confirmedBookings.reduce(
    (s, b) => s + Number(b.commissionAmount) + Number(b.platformFee),
    0
  );
  const providerPayable = confirmedBookings.reduce(
    (s, b) => s + Number(b.providerEarnings),
    0
  );

  const funnelCounts: Partial<Record<FunnelStageKey, number>> = {};
  for (const row of funnelEvents) {
    funnelCounts[row.eventName as FunnelStageKey] = row._count.id;
  }
  const funnel = computeFunnelMetrics(funnelCounts);

  const searchesByCity: Record<string, number> = {};
  for (const s of recentSearches) {
    const q = s.query.trim();
    if (q) searchesByCity[q] = (searchesByCity[q] ?? 0) + 1;
  }
  const bookingsByCity: Record<string, number> = {};
  for (const b of confirmedBookings) {
    const c = b.property.city;
    bookingsByCity[c] = (bookingsByCity[c] ?? 0) + 1;
  }

  const location = computeLocationAnalytics({
    searchesByCity,
    bookingsByCity,
    properties: properties.map((p) => ({
      id: p.id,
      name: p.name,
      city: p.city,
      allocatedCapacity: p.marketplaceAllocatedCapacity,
      occupiedOrBookedSpaces: p.spaces.filter((spItem) =>
        ["OCCUPIED", "BOOKED", "HELD"].includes(spItem.currentState)
      ).length,
    })),
  });

  const canViewFinancials = ["SUPER_ADMIN", "FINANCE_ADMIN"].includes(
    authResult.actor.role
  );
  const financial = canViewFinancials
    ? computeFinancialBiSummary({
        grossBookingValue,
        platformCommission,
        providerPayable,
        paymentProcessingCharges: Math.round(grossBookingValue * 0.02 * 100) / 100,
        refundsTotal: Number(refundsAgg._sum.amount ?? 0),
        settlementsTotal: Number(settlementsAgg._sum.netAmount ?? 0),
      })
    : null;

  return NextResponse.json({
    data: {
      platform: {
        registeredUsers,
        activeUsers,
        newCustomers30d,
        verifiedProviders,
        approvedProperties,
        listedSpaces,
        availableCapacity,
        completedBookings,
        failedBookings,
        cancellationRatePercent,
        grossBookingValue: canViewFinancials
          ? Math.round(grossBookingValue * 100) / 100
          : null,
        netPlatformRevenue: financial ? financial.netRevenue : null,
        repeatBookingsCount,
      },
      funnel,
      location,
      financial,
      scheduledReports,
    },
  });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "FINANCE_ADMIN"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = scheduleReportSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const report = await prisma.scheduledReportConfig.create({
    data: {
      recipientEmail: parsed.data.recipientEmail,
      reportType: parsed.data.reportType,
      cadence: parsed.data.cadence,
      filters: parsed.data.filters ?? {},
      createdById: authResult.actor.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "SCHEDULED_REPORT_CREATED",
      targetType: "ScheduledReportConfig",
      targetId: report.id,
      metadata: { reportType: report.reportType, cadence: report.cadence },
    },
  });

  return NextResponse.json({ data: report }, { status: 201 });
}
