export const FUNNEL_STAGES = [
  { key: "website_visit", label: "Website Visits" },
  { key: "search_initiated", label: "Search Initiated" },
  { key: "search_results_displayed", label: "Search Results Displayed" },
  { key: "listing_opened", label: "Property Viewed" },
  { key: "booking_started", label: "Booking Started" },
  { key: "payment_initiated", label: "Payment Initiated" },
  { key: "booking_confirmed", label: "Booking Confirmed" },
] as const;

export type FunnelStageKey = (typeof FUNNEL_STAGES)[number]["key"];

export interface FunnelStepMetric {
  stage: FunnelStageKey;
  label: string;
  count: number;
  denominatorStage: FunnelStageKey | null;
  stepConversionPercent: number | null;
  overallConversionPercent: number | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeFunnelMetrics(
  counts: Partial<Record<FunnelStageKey, number>>
): FunnelStepMetric[] {
  const visitCount = counts.website_visit ?? 0;

  return FUNNEL_STAGES.map((stage, idx) => {
    const count = counts[stage.key] ?? 0;
    const prevStage = idx > 0 ? FUNNEL_STAGES[idx - 1] : null;
    const prevCount = prevStage ? (counts[prevStage.key] ?? 0) : 0;

    const stepConversionPercent =
      idx === 0
        ? count > 0
          ? 100
          : null
        : prevCount > 0
          ? round2((count / prevCount) * 100)
          : null;

    const overallConversionPercent =
      visitCount > 0 ? round2((count / visitCount) * 100) : null;

    return {
      stage: stage.key,
      label: stage.label,
      count,
      denominatorStage: prevStage ? prevStage.key : null,
      stepConversionPercent,
      overallConversionPercent,
    };
  });
}

export interface LocationDemandRow {
  city: string;
  searchDensity: number;
  confirmedBookingDensity: number;
  availableInventory: number;
  propertyCount: number;
}

export function computeLocationAnalytics({
  searchesByCity,
  bookingsByCity,
  properties,
}: {
  searchesByCity: Record<string, number>;
  bookingsByCity: Record<string, number>;
  properties: Array<{
    id: string;
    name: string;
    city: string;
    allocatedCapacity: number;
    occupiedOrBookedSpaces: number;
  }>;
}): {
  cityBreakdown: LocationDemandRow[];
  highDemandAreas: LocationDemandRow[];
  lowUtilizationProperties: Array<{
    propertyId: string;
    name: string;
    city: string;
    utilizationPercent: number;
  }>;
} {
  const cities = new Set<string>([
    ...Object.keys(searchesByCity),
    ...Object.keys(bookingsByCity),
    ...properties.map((p) => p.city),
  ]);

  const cityBreakdown: LocationDemandRow[] = Array.from(cities)
    .filter(Boolean)
    .map((city) => {
      const cityProps = properties.filter((p) => p.city === city);
      const availableInventory = cityProps.reduce(
        (sum, p) => sum + Math.max(0, p.allocatedCapacity - p.occupiedOrBookedSpaces),
        0
      );
      return {
        city,
        // Keep search volume strictly separate from confirmed booking demand
        searchDensity: searchesByCity[city] ?? 0,
        confirmedBookingDensity: bookingsByCity[city] ?? 0,
        availableInventory,
        propertyCount: cityProps.length,
      };
    })
    .sort((a, b) => b.confirmedBookingDensity - a.confirmedBookingDensity);

  const highDemandAreas = cityBreakdown
    .filter((c) => c.confirmedBookingDensity > 0)
    .slice(0, 5);

  const lowUtilizationProperties = properties
    .map((p) => {
      const utilizationPercent =
        p.allocatedCapacity > 0
          ? round2((p.occupiedOrBookedSpaces / p.allocatedCapacity) * 100)
          : 0;
      return {
        propertyId: p.id,
        name: p.name,
        city: p.city,
        utilizationPercent,
      };
    })
    .filter((p) => p.utilizationPercent < 25)
    .sort((a, b) => a.utilizationPercent - b.utilizationPercent);

  return {
    cityBreakdown,
    highDemandAreas,
    lowUtilizationProperties,
  };
}

export function computeFinancialBiSummary({
  grossBookingValue,
  platformCommission,
  providerPayable,
  paymentProcessingCharges,
  refundsTotal,
  settlementsTotal,
}: {
  grossBookingValue: number;
  platformCommission: number;
  providerPayable: number;
  paymentProcessingCharges: number;
  refundsTotal: number;
  settlementsTotal: number;
}) {
  const netRevenue = round2(platformCommission - paymentProcessingCharges);
  return {
    grossBookingValue: round2(grossBookingValue),
    platformCommission: round2(platformCommission),
    providerPayable: round2(providerPayable),
    paymentProcessingCharges: round2(paymentProcessingCharges),
    refundsTotal: round2(refundsTotal),
    settlementsTotal: round2(settlementsTotal),
    netRevenue,
  };
}
