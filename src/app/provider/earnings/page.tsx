import { BadgeDollarSign, Percent, Wallet } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  MetricCard,
  PageHeader,
} from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderEarningsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const bookings = (profile?.properties ?? []).flatMap((p) => p.bookings);

  const gross = bookings.reduce((s, b) => s + Number(b.totalAmount), 0);
  const commission = bookings.reduce((s, b) => s + Number(b.commissionAmount), 0);
  const net = bookings.reduce((s, b) => s + Number(b.providerEarnings), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Earnings"
        description="Booking revenue, platform commission deductions, and net provider earnings."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Earnings" },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title="Total Booking Revenue"
          value={`$${gross.toFixed(2)}`}
          icon={<BadgeDollarSign className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Platform Commission"
          value={`$${commission.toFixed(2)}`}
          subtitle={`${Number(profile?.commissionRate ?? 15)}% standard rate`}
          icon={<Percent className="h-4 w-4" />}
          accent="neutral"
        />
        <MetricCard
          title="Estimated Net Earnings"
          value={`$${net.toFixed(2)}`}
          icon={<Wallet className="h-4 w-4" />}
          accent="teal"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Earnings Policy</CardTitle>
          <CardDescription>
            Net earnings are settled automatically on your configured payout schedule after completed stays.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[var(--text-muted)]">
          Completed bookings: {bookings.filter((b) => b.status === "COMPLETED").length}
        </CardContent>
      </Card>
    </div>
  );
}
