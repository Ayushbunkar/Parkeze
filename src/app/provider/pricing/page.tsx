import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import {
  PricingManager,
  type PricingPropertyItem,
} from "@/components/provider/pricing-manager";

export default async function ProviderPricingPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);

  const properties: PricingPropertyItem[] = (profile?.properties ?? []).map(
    (p) => ({
      id: p.id,
      name: p.name,
      rule: p.pricingRule
        ? {
            hourlyPrice: Number(p.pricingRule.hourlyPrice),
            dailyPrice: Number(p.pricingRule.dailyPrice),
            minDurationMinutes: p.pricingRule.minDurationMinutes,
            maxDurationMinutes: p.pricingRule.maxDurationMinutes,
            gracePeriodMinutes: p.pricingRule.gracePeriodMinutes,
            overtimeHourlyRate: Number(p.pricingRule.overtimeHourlyRate),
            overnightPrice: Number(p.pricingRule.overnightPrice),
            vehicleCategoryRates: (p.pricingRule.vehicleCategoryRates ??
              {}) as Record<string, number>,
            cancellationPolicy: p.pricingRule.cancellationPolicy,
          }
        : null,
    })
  );

  return <PricingManager properties={properties} />;
}
