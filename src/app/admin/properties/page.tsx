import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminPropertiesClient,
  type AdminPropertyRow,
} from "@/components/admin/admin-properties-client";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/rbac";

export default async function AdminPropertiesPage() {
  const actor = await requirePageRole([
    "SUPER_ADMIN",
    "SUPPORT_AGENT",
    "FINANCE_ADMIN",
  ]);

  const rows = await prisma.parkingProperty.findMany({
    include: { provider: { select: { businessName: true } } },
    orderBy: { createdAt: "desc" },
  });

  const initialProperties: AdminPropertyRow[] = rows.map((p) => ({
    id: p.id,
    name: p.name,
    city: p.city,
    state: p.state,
    category: p.category,
    providerName: p.provider.businessName,
    totalAuthorizedCapacity: p.totalAuthorizedCapacity,
    marketplaceAllocatedCapacity: p.marketplaceAllocatedCapacity,
    verificationStatus: p.verificationStatus,
    isPublished: p.isPublished,
  }));

  return (
    <AdminShell user={actor}>
      <AdminPropertiesClient
        initialProperties={initialProperties}
        canModerate={hasPermission(actor.role, "admin:approve_providers")}
      />
    </AdminShell>
  );
}
