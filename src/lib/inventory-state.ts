export const SPACE_STATES = [
  "AVAILABLE",
  "HELD",
  "BOOKED",
  "OCCUPIED",
  "BLOCKED",
  "MAINTENANCE",
  "INACTIVE",
] as const;

export type SpaceOccupancyState = (typeof SPACE_STATES)[number];

const ALLOWED_TRANSITIONS: Record<
  SpaceOccupancyState,
  readonly SpaceOccupancyState[]
> = {
  AVAILABLE: ["AVAILABLE", "HELD", "BOOKED", "OCCUPIED", "BLOCKED", "MAINTENANCE", "INACTIVE"],
  HELD: ["HELD", "BOOKED", "AVAILABLE", "BLOCKED"],
  BOOKED: ["BOOKED", "OCCUPIED", "AVAILABLE", "BLOCKED"],
  OCCUPIED: ["OCCUPIED", "AVAILABLE", "MAINTENANCE"],
  BLOCKED: ["BLOCKED", "AVAILABLE", "MAINTENANCE", "INACTIVE"],
  MAINTENANCE: ["MAINTENANCE", "AVAILABLE", "BLOCKED", "INACTIVE"],
  INACTIVE: ["INACTIVE", "AVAILABLE", "MAINTENANCE"],
};

export function canTransitionSpaceState(
  from: SpaceOccupancyState,
  to: SpaceOccupancyState
): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface ReconcileSpaceInput {
  id: string;
  isActive: boolean;
  currentState: SpaceOccupancyState;
}

export interface ReconciliationResult {
  totalAuthorizedCapacity: number;
  providerReservedSpaces: number;
  marketplaceAllocatedSpaces: number;
  blockedSpaces: number;
  activeSpaces: number;
  occupiedSpaces: number;
  availableSpaces: number;
  alerts: { alertType: string; details: string }[];
  autoPauseListing: boolean;
}

export function reconcilePropertyInventory({
  totalAuthorizedCapacity,
  providerReservedCapacity,
  marketplaceAllocatedCapacity,
  lastAvailabilityUpdatedAt,
  spaces,
  now = new Date(),
  staleThresholdHours = 24,
}: {
  totalAuthorizedCapacity: number;
  providerReservedCapacity: number;
  marketplaceAllocatedCapacity: number;
  lastAvailabilityUpdatedAt: Date;
  spaces: ReconcileSpaceInput[];
  now?: Date;
  staleThresholdHours?: number;
}): ReconciliationResult {
  const activeSpaces = spaces.filter(
    (s) => s.isActive && s.currentState !== "INACTIVE"
  ).length;
  const blockedSpaces = spaces.filter(
    (s) => s.currentState === "BLOCKED" || s.currentState === "MAINTENANCE"
  ).length;
  const occupiedSpaces = spaces.filter(
    (s) =>
      s.currentState === "OCCUPIED" ||
      s.currentState === "BOOKED" ||
      s.currentState === "HELD"
  ).length;
  const availableSpaces = spaces.filter(
    (s) => s.isActive && s.currentState === "AVAILABLE"
  ).length;

  const alerts: { alertType: string; details: string }[] = [];
  let autoPauseListing = false;

  const hoursSinceUpdate =
    (now.getTime() - lastAvailabilityUpdatedAt.getTime()) / (1000 * 60 * 60);
  if (hoursSinceUpdate > staleThresholdHours) {
    alerts.push({
      alertType: "STALE_AVAILABILITY",
      details: `Availability has not been updated in ${Math.round(hoursSinceUpdate)} hours.`,
    });
    autoPauseListing = true;
  }

  const maxAllowed = Math.max(
    0,
    totalAuthorizedCapacity - providerReservedCapacity - blockedSpaces
  );
  if (marketplaceAllocatedCapacity > maxAllowed) {
    alerts.push({
      alertType: "CAPACITY_MISMATCH",
      details: `Marketplace allocation (${marketplaceAllocatedCapacity}) exceeds authorized available capacity (${maxAllowed}).`,
    });
    autoPauseListing = true;
  }

  if (occupiedSpaces > totalAuthorizedCapacity) {
    alerts.push({
      alertType: "OCCUPANCY_DISCREPANCY",
      details: `Occupied spaces (${occupiedSpaces}) exceed total authorized capacity (${totalAuthorizedCapacity}).`,
    });
    autoPauseListing = true;
  }

  return {
    totalAuthorizedCapacity,
    providerReservedSpaces: providerReservedCapacity,
    marketplaceAllocatedSpaces: marketplaceAllocatedCapacity,
    blockedSpaces,
    activeSpaces,
    occupiedSpaces,
    availableSpaces,
    alerts,
    autoPauseListing,
  };
}
