import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import {
  SpacesManager,
  type SpaceRecord,
} from "@/components/provider/spaces-manager";

export default async function ProviderSpacesPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const properties = (profile?.properties ?? []).map((p) => ({
    id: p.id,
    name: p.name,
  }));

  const initialSpaces: SpaceRecord[] = (profile?.properties ?? []).flatMap(
    (p) =>
      p.spaces.map((s) => ({
        id: s.id,
        propertyId: p.id,
        propertyName: p.name,
        identifier: s.identifier,
        category: s.category,
        vehicleCompatibility: s.vehicleCompatibility,
        isCovered: s.isCovered,
        facilities: s.facilities,
        isActive: s.isActive,
        currentState: s.currentState,
      }))
  );

  return (
    <SpacesManager properties={properties} initialSpaces={initialSpaces} />
  );
}
