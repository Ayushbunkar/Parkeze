export interface PerformanceBookingInput {
  id: string;
  propertyId: string;
  status: string;
  startTime: Date;
  endTime: Date;
  actualCheckIn?: Date | null;
  actualCheckOut?: Date | null;
  totalAmount: number;
}

export interface OperationalPerformanceResult {
  totalBookings: number;
  avgCheckInDelayMinutes: number;
  avgCheckOutDelayMinutes: number;
  availabilityAccuracyPercent: number;
  noShowPercent: number;
  cancellationPercent: number;
  bookingUtilizationPercent: number;
  verifiedPhysicalOccupancyPercent: number;
  estimatedBookedOccupancyPercent: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeOperationalPerformance({
  bookings,
  totalAllocatedSpaces,
  verifiedPhysicalOccupiedSpaces,
  estimatedBookedSpaces,
  discrepancyCount,
}: {
  bookings: PerformanceBookingInput[];
  totalAllocatedSpaces: number;
  verifiedPhysicalOccupiedSpaces: number;
  estimatedBookedSpaces: number;
  discrepancyCount: number;
}): OperationalPerformanceResult {
  const totalBookings = bookings.length;
  let checkInDelays: number[] = [];
  let checkOutDelays: number[] = [];
  let noShows = 0;
  let cancellations = 0;
  let fulfilled = 0;

  for (const b of bookings) {
    if (b.status === "NO_SHOW") noShows += 1;
    if (b.status === "CANCELLED" || b.status === "REFUNDED") cancellations += 1;
    if (["CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "COMPLETED"].includes(b.status)) {
      fulfilled += 1;
    }
    if (b.actualCheckIn) {
      const delay = Math.max(
        0,
        (b.actualCheckIn.getTime() - b.startTime.getTime()) / 60_000
      );
      checkInDelays.push(delay);
    }
    if (b.actualCheckOut) {
      const delay = Math.max(
        0,
        (b.actualCheckOut.getTime() - b.endTime.getTime()) / 60_000
      );
      checkOutDelays.push(delay);
    }
  }

  const avgCheckInDelayMinutes =
    checkInDelays.length > 0
      ? round2(checkInDelays.reduce((a, b) => a + b, 0) / checkInDelays.length)
      : 0;
  const avgCheckOutDelayMinutes =
    checkOutDelays.length > 0
      ? round2(checkOutDelays.reduce((a, b) => a + b, 0) / checkOutDelays.length)
      : 0;

  const denom = Math.max(1, totalBookings);
  const noShowPercent = totalBookings > 0 ? round2((noShows / denom) * 100) : 0;
  const cancellationPercent =
    totalBookings > 0 ? round2((cancellations / denom) * 100) : 0;
  const bookingUtilizationPercent =
    totalBookings > 0 ? round2((fulfilled / denom) * 100) : 0;

  const availabilityAccuracyPercent =
    totalBookings > 0
      ? round2(Math.max(0, 100 - (discrepancyCount / denom) * 100))
      : discrepancyCount === 0
        ? 100
        : Math.max(0, 100 - discrepancyCount * 15);

  const spaceDenom = Math.max(1, totalAllocatedSpaces);
  // Keep verified physical occupancy strictly separate from estimated booked occupancy
  const verifiedPhysicalOccupancyPercent =
    totalAllocatedSpaces > 0
      ? round2(Math.min(100, (verifiedPhysicalOccupiedSpaces / spaceDenom) * 100))
      : 0;
  const estimatedBookedOccupancyPercent =
    totalAllocatedSpaces > 0
      ? round2(Math.min(100, (estimatedBookedSpaces / spaceDenom) * 100))
      : 0;

  return {
    totalBookings,
    avgCheckInDelayMinutes,
    avgCheckOutDelayMinutes,
    availabilityAccuracyPercent,
    noShowPercent,
    cancellationPercent,
    bookingUtilizationPercent,
    verifiedPhysicalOccupancyPercent,
    estimatedBookedOccupancyPercent,
  };
}

export function computeCapacityForecast({
  bookings,
  waitlistCount,
}: {
  bookings: Array<{ startTime: Date; status: string }>;
  waitlistCount: number;
}) {
  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    bookingsCount: 0,
  }));

  for (const b of bookings) {
    if (b.status === "CANCELLED" || b.status === "EXPIRED") continue;
    const h = b.startTime.getUTCHours();
    hourlyCounts[h].bookingsCount += 1;
  }

  const sortedDesc = [...hourlyCounts].sort(
    (a, b) => b.bookingsCount - a.bookingsCount || a.hour - b.hour
  );
  const sortedAsc = [...hourlyCounts].sort(
    (a, b) => a.bookingsCount - b.bookingsCount || a.hour - b.hour
  );

  return {
    busyHours: sortedDesc.slice(0, 3).map((x) => x.hour),
    lowDemandHours: sortedAsc.slice(0, 3).map((x) => x.hour),
    hourlyDistribution: hourlyCounts,
    lostDemandCount: waitlistCount,
  };
}

export interface OperationsAlertItem {
  code:
    | "STALE_AVAILABILITY"
    | "SPACE_NOT_RELEASED"
    | "OVERSTAY_ALERT"
    | "UNRESOLVED_BOOKING"
    | "REPEATED_DISCREPANCY"
    | "APPROACHING_CAPACITY_LIMIT";
  severity: "LOW" | "MEDIUM" | "HIGH";
  propertyId: string;
  propertyName: string;
  message: string;
}

export function generateOperationsAlerts({
  properties,
  bookings,
  discrepancyCountsByProperty,
  now = new Date(),
}: {
  properties: Array<{
    id: string;
    name: string;
    allocatedSpaces: number;
    verifiedOccupiedSpaces: number;
    staleMinutes?: number;
    unreleasedSpacesCount?: number;
  }>;
  bookings: Array<{
    id: string;
    propertyId: string;
    status: string;
    endTime: Date;
  }>;
  discrepancyCountsByProperty: Record<string, number>;
  now?: Date;
}): OperationsAlertItem[] {
  const alerts: OperationsAlertItem[] = [];
  const propMap = new Map(properties.map((p) => [p.id, p]));

  for (const p of properties) {
    if ((p.staleMinutes ?? 0) > 60) {
      alerts.push({
        code: "STALE_AVAILABILITY",
        severity: "MEDIUM",
        propertyId: p.id,
        propertyName: p.name,
        message: `Availability feed has not been reconciled for ${p.staleMinutes} minutes.`,
      });
    }
    if ((p.unreleasedSpacesCount ?? 0) > 0) {
      alerts.push({
        code: "SPACE_NOT_RELEASED",
        severity: "HIGH",
        propertyId: p.id,
        propertyName: p.name,
        message: `${p.unreleasedSpacesCount} space(s) remain occupied/held after booking end.`,
      });
    }
    if ((discrepancyCountsByProperty[p.id] ?? 0) >= 2) {
      alerts.push({
        code: "REPEATED_DISCREPANCY",
        severity: "HIGH",
        propertyId: p.id,
        propertyName: p.name,
        message: `${discrepancyCountsByProperty[p.id]} repeated occupancy discrepancies recorded.`,
      });
    }
    if (
      p.allocatedSpaces > 0 &&
      p.verifiedOccupiedSpaces / p.allocatedSpaces >= 0.85
    ) {
      alerts.push({
        code: "APPROACHING_CAPACITY_LIMIT",
        severity: "MEDIUM",
        propertyId: p.id,
        propertyName: p.name,
        message: `Verified occupancy is at ${Math.round((p.verifiedOccupiedSpaces / p.allocatedSpaces) * 100)}% of allocated capacity.`,
      });
    }
  }

  for (const b of bookings) {
    const prop = propMap.get(b.propertyId);
    if (!prop) continue;
    if (b.status === "CHECKED_IN" && b.endTime < now) {
      alerts.push({
        code: "OVERSTAY_ALERT",
        severity: "HIGH",
        propertyId: prop.id,
        propertyName: prop.name,
        message: `Checked-in booking ${b.id} has exceeded its scheduled departure time.`,
      });
    } else if (b.status === "CONFIRMED" && b.endTime < now) {
      alerts.push({
        code: "UNRESOLVED_BOOKING",
        severity: "LOW",
        propertyId: prop.id,
        propertyName: prop.name,
        message: `Confirmed booking ${b.id} passed its end time without check-in/out.`,
      });
    }
  }

  return alerts;
}
