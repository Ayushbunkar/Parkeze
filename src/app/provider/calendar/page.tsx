import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import {
  CalendarManager,
  type CalendarBlockRecord,
} from "@/components/provider/calendar-manager";

export default async function ProviderCalendarPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);

  const properties = (profile?.properties ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    spaces: p.spaces.map((s) => ({ id: s.id, identifier: s.identifier })),
  }));

  const initialBlocks: CalendarBlockRecord[] = (profile?.properties ?? []).flatMap(
    (p) =>
      p.availabilityBlocks.map((b) => ({
        id: b.id,
        propertyId: p.id,
        propertyName: p.name,
        spaceId: b.spaceId,
        blockType: b.blockType,
        title: b.title,
        startAt: b.startAt.toISOString(),
        endAt: b.endAt.toISOString(),
      }))
  );

  return (
    <CalendarManager properties={properties} initialBlocks={initialBlocks} />
  );
}
