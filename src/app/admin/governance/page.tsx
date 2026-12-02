import { AdminShell } from "@/components/admin/admin-shell";
import {
  GovernanceClient,
  type CityItem,
  type DisputeItem,
  type FlagItem,
  type PromoItem,
} from "@/components/admin/governance-client";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

export default async function AdminGovernancePage() {
  const actor = await requirePageRole(["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"]);

  const [cities, flags, promos, disputes] = await Promise.all([
    prisma.cityConfig.findMany({ orderBy: { name: "asc" } }),
    prisma.featureFlag.findMany({ orderBy: { key: "asc" } }),
    prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.disputeCase.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const initialCities: CityItem[] = cities.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    state: c.state,
    country: c.country,
    taxRate: Number(c.taxRate),
    platformFeeRate: Number(c.platformFeeRate),
    isActive: c.isActive,
  }));

  const initialFlags: FlagItem[] = flags.map((f) => ({
    id: f.id,
    key: f.key,
    description: f.description,
    enabled: f.enabled,
  }));

  const initialPromos: PromoItem[] = promos.map((p) => ({
    id: p.id,
    code: p.code,
    discountType: p.discountType,
    discountValue: Number(p.discountValue),
    usedCount: p.usedCount,
    isActive: p.isActive,
  }));

  const initialDisputes: DisputeItem[] = disputes.map((d) => ({
    id: d.id,
    bookingId: d.bookingId,
    reason: d.reason,
    description: d.description,
    status: d.status,
  }));

  return (
    <AdminShell user={actor}>
      <GovernanceClient
        initialCities={initialCities}
        initialFlags={initialFlags}
        initialPromos={initialPromos}
        initialDisputes={initialDisputes}
      />
    </AdminShell>
  );
}
