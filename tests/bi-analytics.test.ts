import test from "node:test";
import assert from "node:assert/strict";
import {
  computeFinancialBiSummary,
  computeFunnelMetrics,
  computeLocationAnalytics,
} from "../src/lib/bi-analytics";

test("computeFunnelMetrics computes step-to-step and overall conversion rates with explicit denominators", () => {
  const funnel = computeFunnelMetrics({
    website_visit: 1000,
    search_initiated: 600,
    search_results_displayed: 540,
    listing_opened: 270,
    booking_started: 135,
    payment_initiated: 90,
    booking_confirmed: 75,
  });

  assert.equal(funnel.length, 7);
  assert.equal(funnel[0].stepConversionPercent, 100);
  assert.equal(funnel[1].denominatorStage, "website_visit");
  assert.equal(funnel[1].stepConversionPercent, 60);
  assert.equal(funnel[2].stepConversionPercent, 90);
  assert.equal(funnel[6].overallConversionPercent, 7.5);

  const empty = computeFunnelMetrics({});
  assert.equal(empty[0].stepConversionPercent, null);
  assert.equal(empty[6].overallConversionPercent, null);
});

test("computeLocationAnalytics separates search volume from confirmed booking demand", () => {
  const loc = computeLocationAnalytics({
    searchesByCity: { Bengaluru: 500, Mumbai: 300 },
    bookingsByCity: { Bengaluru: 40, Mumbai: 5 },
    properties: [
      {
        id: "p1",
        name: "Indiranagar Hub",
        city: "Bengaluru",
        allocatedCapacity: 20,
        occupiedOrBookedSpaces: 15,
      },
      {
        id: "p2",
        name: "Bandra Lot",
        city: "Mumbai",
        allocatedCapacity: 40,
        occupiedOrBookedSpaces: 4,
      },
    ],
  });

  const blr = loc.cityBreakdown.find((c) => c.city === "Bengaluru");
  assert.equal(blr?.searchDensity, 500);
  assert.equal(blr?.confirmedBookingDensity, 40);
  assert.equal(blr?.availableInventory, 5);
  assert.equal(loc.lowUtilizationProperties[0].propertyId, "p2");
  assert.equal(loc.lowUtilizationProperties[0].utilizationPercent, 10);
});

test("computeFinancialBiSummary computes net revenue and preserves all financial fields", () => {
  const summary = computeFinancialBiSummary({
    grossBookingValue: 10000,
    platformCommission: 1500,
    providerPayable: 8500,
    paymentProcessingCharges: 200,
    refundsTotal: 300,
    settlementsTotal: 7000,
  });

  assert.equal(summary.grossBookingValue, 10000);
  assert.equal(summary.netRevenue, 1300);
  assert.equal(summary.settlementsTotal, 7000);
});
