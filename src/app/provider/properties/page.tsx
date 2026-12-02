import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import {
  PropertiesManager,
  type PropertyRecord,
} from "@/components/provider/properties-manager";

export default async function ProviderPropertiesPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);

  const initialProperties: PropertyRecord[] = (profile?.properties ?? []).map(
    (p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      addressLine1: p.addressLine1,
      city: p.city,
      state: p.state,
      postalCode: p.postalCode,
      country: p.country,
      latitude: Number(p.latitude),
      longitude: Number(p.longitude),
      photos: p.photos,
      amenities: p.amenities,
      accessInstructions: p.accessInstructions,
      verificationDocUrl: p.verificationDocUrl,
      verificationStatus: p.verificationStatus,
      totalAuthorizedCapacity: p.totalAuthorizedCapacity,
      providerReservedCapacity: p.providerReservedCapacity,
      marketplaceAllocatedCapacity: p.marketplaceAllocatedCapacity,
    })
  );

  return <PropertiesManager initialProperties={initialProperties} />;
}
