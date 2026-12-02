import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BadgeDollarSign,
  Building2,
  CalendarClock,
  CarFront,
  ParkingSquare,
  Percent,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartCard,
  MetricCard,
  PageHeader,
  ParkAreaChart,
  ParkBarChart,
} from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { computeCapacitySummary } from "@/lib/capacity";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import { canPublishPublicListing } from "@/lib/rbac";

export default async function ProviderOverviewPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);

  const profile = await getProviderWorkspaceData(actor);
  const properties = profile?.properties ?? [];

  const totalAuthorizedCapacity = properties.reduce(
    (s, p) => s + p.totalAuthorizedCapacity,
    0
  );
  const providerReservedCapacity = properties.reduce(
    (s, p) => s + p.providerReservedCapacity,
    0
  );
  const marketplaceAllocatedCapacity = properties.reduce(
    (s, p) => s + p.marketplaceAllocatedCapacity,
    0
  );
  const allSpaces = properties.flatMap((p) => p.spaces);
  const blockedCapacity = allSpaces.filter((s) => s.currentState === "BLOCKED").length;
  const occupiedCapacity = allSpaces.filter((s) => s.currentState === "OCCUPIED").length;

  const cap = computeCapacitySummary({
    totalAuthorizedCapacity,
    providerReservedCapacity,
    marketplaceAllocatedCapacity,
    blockedCapacity,
    occupiedCapacity,
  });

  const allBookings = properties.flatMap((p) => p.bookings);
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const upcomingReservations = allBookings.filter(
    (b) => b.status === "CONFIRMED"
  ).length;
  const todaysBookings = allBookings.filter(
    (b) => b.startTime >= startOfDay && b.startTime < endOfDay
  ).length;

  const totalBookingRevenue = allBookings.reduce(
    (s, b) => s + Number(b.totalAmount),
    0
  );
  const platformCommission = allBookings.reduce(
    (s, b) => s + Number(b.commissionAmount),
    0
  );
  const estimatedProviderEarnings = allBookings.reduce(
    (s, b) => s + Number(b.providerEarnings),
    0
  );

  const canPublish = canPublishPublicListing(actor.role, actor.providerStatus);

  const chartSeries = properties.slice(0, 6).map((p) => ({
    name: p.name.slice(0, 14),
    allocated: p.marketplaceAllocatedCapacity,
    occupied: p.spaces.filter((s) => s.currentState === "OCCUPIED").length,
  }));

  const fallbackChart =
    chartSeries.length > 0
      ? chartSeries
      : [{ name: "No Properties", allocated: 0, occupied: 0 }];

  const revenueTrend = [
    { label: "Gross", amount: Math.round(totalBookingRevenue) },
    { label: "Commission", amount: Math.round(platformCommission) },
    { label: "Net", amount: Math.round(estimatedProviderEarnings) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Overview"
        description="Real-time capacity, reservations, and earnings across your parking portfolio."
        breadcrumbs={[{ label: "Provider", href: "/provider" }, { label: "Overview" }]}
        actions={
          <>
            <Link href="/provider/properties">
              <Button variant="primary" leftIcon={<Building2 className="h-4 w-4" />}>
                Manage Properties
              </Button>
            </Link>
            <Link href="/provider/operations">
              <Button variant="outline" leftIcon={<Activity className="h-4 w-4" />}>
                Live Operations
              </Button>
            </Link>
          </>
        }
      />

      {!canPublish && (
        <Card className="border-[var(--status-warning)] bg-[var(--status-warning-soft)]/30">
          <CardHeader className="py-4">
            <CardTitle className="flex items-center gap-2 text-sm text-[var(--status-warning)]">
              <AlertTriangle className="h-4 w-4" />
              Verification Pending ({actor.providerStatus ?? "NOT_SUBMITTED"})
            </CardTitle>
            <CardDescription>
              You can configure properties, spaces, and pricing now. Public marketplace publishing activates once an administrator approves your onboarding.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* 10 Required Overview Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          title="Total Capacity"
          value={cap.totalAuthorizedCapacity}
          subtitle="Authorized bays"
          icon={<ParkingSquare className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Marketplace Allocated"
          value={cap.marketplaceAllocatedCapacity}
          subtitle={`Max allowed: ${cap.maxMarketplaceAllowed}`}
          icon={<Building2 className="h-4 w-4" />}
          accent="teal"
        />
        <MetricCard
          title="Available Spaces"
          value={cap.availableMarketplaceCapacity}
          subtitle="Ready for booking"
          icon={<CarFront className="h-4 w-4" />}
          accent="teal"
        />
        <MetricCard
          title="Currently Occupied"
          value={cap.occupiedCapacity}
          subtitle={`${cap.blockedCapacity} blocked`}
          icon={<Activity className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Utilization"
          value={`${cap.utilizationPercent}%`}
          subtitle="Occupied / Allocated"
          icon={<Percent className="h-4 w-4" />}
          accent="teal"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          title="Upcoming Reservations"
          value={upcomingReservations}
          subtitle="Scheduled arrivals"
          icon={<CalendarClock className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Today's Bookings"
          value={todaysBookings}
          subtitle="Starting today"
          icon={<CalendarClock className="h-4 w-4" />}
          accent="teal"
        />
        <MetricCard
          title="Total Booking Revenue"
          value={`$${totalBookingRevenue.toFixed(2)}`}
          subtitle="Gross bookings"
          icon={<BadgeDollarSign className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Platform Commission"
          value={`$${platformCommission.toFixed(2)}`}
          subtitle={`${Number(profile?.commissionRate ?? 15)}% fee`}
          icon={<Percent className="h-4 w-4" />}
          accent="neutral"
        />
        <MetricCard
          title="Estimated Earnings"
          value={`$${estimatedProviderEarnings.toFixed(2)}`}
          subtitle="Net provider payout"
          icon={<Wallet className="h-4 w-4" />}
          accent="teal"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="Capacity Allocation vs Occupancy"
          description="Marketplace-allocated vs currently occupied bays per property"
          className="lg:col-span-7"
          action={<Badge variant="teal">{properties.length} Properties</Badge>}
        >
          <ParkBarChart
            data={fallbackChart}
            xKey="name"
            series={[
              { key: "allocated", label: "Allocated", colorVar: "var(--chart-1)" },
              { key: "occupied", label: "Occupied", colorVar: "var(--chart-2)" },
            ]}
          />
        </ChartCard>

        <ChartCard
          title="Revenue Breakdown"
          description="Gross revenue, commission, and net provider earnings"
          className="lg:col-span-5"
        >
          <ParkAreaChart
            data={revenueTrend}
            xKey="label"
            yKey="amount"
            label="USD ($)"
          />
        </ChartCard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Capacity Control Summary</CardTitle>
          <CardDescription>
            Marketplace allocation is strictly capped by authorized capacity minus reserved and blocked bays.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 text-sm">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Authorized</p>
            <p className="text-lg font-bold">{cap.totalAuthorizedCapacity}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Provider Reserved</p>
            <p className="text-lg font-bold">{cap.providerReservedCapacity}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Marketplace Allocated</p>
            <p className="text-lg font-bold text-[var(--brand-primary)]">
              {cap.marketplaceAllocatedCapacity}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Blocked</p>
            <p className="text-lg font-bold text-[var(--status-warning)]">
              {cap.blockedCapacity}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Occupied</p>
            <p className="text-lg font-bold">{cap.occupiedCapacity}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Available Marketplace</p>
            <p className="text-lg font-bold text-[var(--brand-teal)]">
              {cap.availableMarketplaceCapacity}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
