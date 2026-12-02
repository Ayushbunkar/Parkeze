import { Landmark } from "lucide-react";
import { Badge, Card, CardContent, EmptyState, PageHeader } from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderSettlementsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const settlements = profile?.settlements ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settlements"
        description="Track payout batches, bank transfers, and settlement periods."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Settlements" },
        ]}
      />

      {settlements.length === 0 ? (
        <EmptyState
          icon={<Landmark className="h-6 w-6" />}
          title="No settlements yet"
          description="Settlement records will appear here once your completed bookings are batched for payout."
        />
      ) : (
        <div className="space-y-3">
          {settlements.map((s) => (
            <Card key={s.id}>
              <CardContent className="pt-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{s.periodLabel}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Gross ${Number(s.grossAmount).toFixed(2)} · Fee $
                    {Number(s.commissionAmount).toFixed(2)}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <Badge variant={s.status === "PAID" ? "teal" : "warning"}>
                    {s.status}
                  </Badge>
                  <p className="text-sm font-bold">
                    ${Number(s.netAmount).toFixed(2)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
