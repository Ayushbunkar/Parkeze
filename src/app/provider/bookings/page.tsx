import { CalendarDays } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
} from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderBookingsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const bookings = (profile?.properties ?? []).flatMap((p) =>
    p.bookings.map((b) => ({ ...b, propertyName: p.name }))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="View upcoming, active, completed, and cancelled reservations across your properties."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Bookings" },
        ]}
      />

      {bookings.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No bookings yet"
          description="Driver reservations will appear here once your properties are live."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardContent className="pt-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-[var(--brand-primary)]">
                    {b.bookingCode}
                  </p>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {b.customerName} · {b.vehiclePlate}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {b.propertyName} · {b.startTime.toLocaleString()}
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <Badge variant="teal">{b.status}</Badge>
                  <p className="text-sm font-bold">
                    ${Number(b.totalAmount).toFixed(2)}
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
