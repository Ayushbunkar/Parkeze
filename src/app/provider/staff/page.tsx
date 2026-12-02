import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import { StaffManager, type StaffRecord } from "@/components/provider/staff-manager";

export default async function ProviderStaffPage() {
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

  const initialStaff: StaffRecord[] = (profile?.properties ?? []).flatMap(
    (p) =>
      p.staff.map((s) => ({
        id: s.id,
        propertyId: p.id,
        propertyName: p.name,
        name: s.name,
        email: s.email,
        phone: s.phone,
        role: s.role,
        isActive: s.isActive,
      }))
  );

  return <StaffManager properties={properties} initialStaff={initialStaff} />;
}
