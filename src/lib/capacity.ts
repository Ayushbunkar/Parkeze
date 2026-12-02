export interface CapacityInput {
  totalAuthorizedCapacity: number;
  providerReservedCapacity: number;
  marketplaceAllocatedCapacity: number;
  blockedCapacity: number;
  occupiedCapacity: number;
}

export interface CapacitySummary extends CapacityInput {
  maxMarketplaceAllowed: number;
  availableMarketplaceCapacity: number;
  utilizationPercent: number;
}

export function validateMarketplaceCapacity({
  totalAuthorizedCapacity,
  providerReservedCapacity,
  marketplaceAllocatedCapacity,
  blockedCapacity = 0,
}: {
  totalAuthorizedCapacity: number;
  providerReservedCapacity: number;
  marketplaceAllocatedCapacity: number;
  blockedCapacity?: number;
}): { valid: boolean; maxAllowed: number; reason?: string } {
  if (totalAuthorizedCapacity < 0 || providerReservedCapacity < 0 || marketplaceAllocatedCapacity < 0) {
    return {
      valid: false,
      maxAllowed: 0,
      reason: "Capacity values cannot be negative.",
    };
  }

  const maxAllowed = Math.max(
    0,
    totalAuthorizedCapacity - providerReservedCapacity - blockedCapacity
  );

  if (marketplaceAllocatedCapacity > maxAllowed) {
    return {
      valid: false,
      maxAllowed,
      reason: `Marketplace capacity (${marketplaceAllocatedCapacity}) cannot exceed authorized available capacity (${maxAllowed}).`,
    };
  }

  return { valid: true, maxAllowed };
}

export function computeCapacitySummary(input: CapacityInput): CapacitySummary {
  const maxMarketplaceAllowed = Math.max(
    0,
    input.totalAuthorizedCapacity -
      input.providerReservedCapacity -
      input.blockedCapacity
  );
  const availableMarketplaceCapacity = Math.max(
    0,
    input.marketplaceAllocatedCapacity - input.occupiedCapacity
  );
  const utilizationPercent =
    input.marketplaceAllocatedCapacity > 0
      ? Math.min(
          100,
          Math.round(
            (input.occupiedCapacity / input.marketplaceAllocatedCapacity) * 100
          )
        )
      : 0;

  return {
    ...input,
    maxMarketplaceAllowed,
    availableMarketplaceCapacity,
    utilizationPercent,
  };
}
