import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import {
  computeCapacityForecast,
  computeOperationalPerformance,
  generateOperationsAlerts,
} from "@/lib/provider-analytics";

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const selectedPropertyId = request.nextUrl.searchParams.get("propertyId");
  const properties = await prisma.parkingProperty.findMany({
    where: {
      providerId: profile.id,
      ...(selectedPropertyId && selectedPropertyId !== "ALL"
        ? { id: selectedPropertyId }
        : {}),
    },
    include: {
      spaces: { select: { id: true, currentState: true } },
    },
    orderBy: { name: "asc" },
  });

  const propertyIds = properties.map((p) => p.id);
  const [bookings, discrepancies, waitlistCount] = await Promise.all([
    propertyIds.length > 0
      ? prisma.propertyBooking.findMany({
          where: { propertyId: { in: propertyIds } },
          select: {
            id: true,
            propertyId: true,
            status: true,
            startTime: true,
            endTime: true,
            actualCheckIn: true,
            actualCheckOut: true,
            totalAmount: true,
          },
          orderBy: { createdAt: "desc" },
          take: 500,
        })
      : Promise.resolve([]),
    propertyIds.length > 0
      ? prisma.inventoryDiscrepancyAlert.findMany({
          where: { propertyId: { in: propertyIds }, status: "OPEN" },
          select: { propertyId: true },
        })
      : Promise.resolve([]),
    propertyIds.length > 0
      ? prisma.bookingWaitlist.count({ where: { propertyId: { in: propertyIds } } })
      : Promise.resolve(0),
  ]);

  const discrepancyCountsByProperty: Record<string, number> = {};
  for (const d of discrepancies) {
    discrepancyCountsByProperty[d.propertyId] =
      (discrepancyCountsByProperty[d.propertyId] ?? 0) + 1;
  }

  const normalizedBookings = bookings.map((b) => ({
    ...b,
    totalAmount: Number(b.totalAmount),
  }));

  const totalAllocatedSpaces = properties.reduce(
    (sum, p) => sum + p.marketplaceAllocatedCapacity,
    0
  );
  const verifiedPhysicalOccupiedSpaces = properties.reduce(
    (sum, p) => sum + p.spaces.filter((s) => s.currentState === "OCCUPIED").length,
    0
  );
  const estimatedBookedSpaces = properties.reduce(
    (sum, p) =>
      sum +
      p.spaces.filter((s) => s.currentState === "BOOKED" || s.currentState === "HELD")
        .length,
    0
  );

  const consolidatedRevenue = normalizedBookings
    .filter((b) => ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED"].includes(b.status))
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const performance = computeOperationalPerformance({
    bookings: normalizedBookings,
    totalAllocatedSpaces,
    verifiedPhysicalOccupiedSpaces,
    estimatedBookedSpaces,
    discrepancyCount: discrepancies.length,
  });

  const forecast = computeCapacityForecast({
    bookings: normalizedBookings,
    waitlistCount,
  });

  const alerts = generateOperationsAlerts({
    properties: properties.map((p) => ({
      id: p.id,
      name: p.name,
      allocatedSpaces: p.marketplaceAllocatedCapacity,
      verifiedOccupiedSpaces: p.spaces.filter((s) => s.currentState === "OCCUPIED")
        .length,
    })),
    bookings: normalizedBookings,
    discrepancyCountsByProperty,
  });

  const locationComparison = properties.map((p) => {
    const pBookings = normalizedBookings.filter((b) => b.propertyId === p.id);
    const revenue = pBookings
      .filter((b) =>
        ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED"].includes(b.status)
      )
      .reduce((s, b) => s + b.totalAmount, 0);
    const verifiedOccupied = p.spaces.filter(
      (s) => s.currentState === "OCCUPIED"
    ).length;
    return {
      propertyId: p.id,
      name: p.name,
      city: p.city,
      allocatedSpaces: p.marketplaceAllocatedCapacity,
      verifiedOccupied,
      verifiedOccupancyPercent:
        p.marketplaceAllocatedCapacity > 0
          ? Math.round((verifiedOccupied / p.marketplaceAllocatedCapacity) * 100)
          : 0,
      bookingsCount: pBookings.length,
      revenue: Math.round(revenue * 100) / 100,
    };
  });

  return NextResponse.json({
    data: {
      consolidatedRevenue: Math.round(consolidatedRevenue * 100) / 100,
      propertyCount: properties.length,
      performance,
      forecast,
      alerts,
      locationComparison,
    },
  });
}
