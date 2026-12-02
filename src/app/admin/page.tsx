import Link from "next/link";
import {
  Activity,
  BadgeDollarSign,
  Building2,
  CalendarDays,
  Landmark,
  ParkingSquare,
  Percent,
  RefreshCcw,
  Shield,
  Users,
} from "lucide-react";
import { Badge, Button, MetricCard, PageHeader } from "@/components/ds";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  UserManagementClient,
  type AdminUserRow,
} from "@/components/admin/user-management-client";
import { requirePageRole } from "@/lib/auth-guard";
import { computeAdminPlatformOverview } from "@/lib/admin-metrics";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/rbac";

export default async function AdminPortalPage() {
  const actor = await requirePageRole([
    "SUPER_ADMIN",
    "SUPPORT_AGENT",
    "FINANCE_ADMIN",
  ]);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [users, properties, bookings, spaces] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        emailVerified: true,
        phoneVerified: true,
        providerProfile: {
          select: {
            id: true,
            businessName: true,
            category: true,
            status: true,
          },
        },
      },
    }),
    prisma.parkingProperty.findMany({
      select: {
        id: true,
        verificationStatus: true,
        isPublished: true,
        totalAuthorizedCapacity: true,
        marketplaceAllocatedCapacity: true,
      },
    }),
    prisma.propertyBooking.findMany({
      select: {
        id: true,
        status: true,
        totalAmount: true,
        commissionAmount: true,
        createdAt: true,
      },
    }),
    prisma.parkingSpace.findMany({
      select: { currentState: true },
    }),
  ]);

  const totalCustomers = users.filter((u) => u.role === "CUSTOMER").length;
  const activeCustomers = users.filter(
    (u) => u.role === "CUSTOMER" && u.isActive
  ).length;
  const totalProviders = users.filter((u) => u.providerProfile !== null).length;
  const approvedProperties = properties.filter(
    (p) => p.verificationStatus === "APPROVED"
  ).length;
  const pendingApprovals =
    users.filter(
      (u) =>
        u.providerProfile?.status === "PENDING_VERIFICATION" ||
        u.providerProfile?.status === "UNDER_REVIEW"
    ).length +
    properties.filter((p) => p.verificationStatus === "PENDING_APPROVAL").length;
  const totalListedCapacity = properties.reduce(
    (s, p) => s + p.totalAuthorizedCapacity,
    0
  );
  const activeParkingListings = properties.filter(
    (p) => p.isPublished && p.verificationStatus === "APPROVED"
  ).length;
  const todaysBookings = bookings.filter((b) => b.createdAt >= startOfDay).length;
  const monthlyBookings = bookings.filter((b) => b.createdAt >= startOfMonth).length;
  const grossBookingValue = bookings.reduce(
    (s, b) => s + Number(b.totalAmount),
    0
  );
  const platformRevenue = bookings.reduce(
    (s, b) => s + Number(b.commissionAmount),
    0
  );
  const cancelledBookings = bookings.filter((b) => b.status === "CANCELLED").length;
  const refundedBookings = bookings.filter(
    (b) => b.status === "REFUNDED" || b.status === "REFUND_PENDING"
  ).length;
  const occupiedSpaces = spaces.filter(
    (s) => s.currentState === "OCCUPIED" || s.currentState === "BOOKED"
  ).length;
  const allocatedSpaces = properties.reduce(
    (s, p) => s + p.marketplaceAllocatedCapacity,
    0
  );

  const overview = computeAdminPlatformOverview({
    totalCustomers,
    activeCustomers,
    totalProviders,
    approvedProperties,
    pendingApprovals,
    totalListedCapacity,
    activeParkingListings,
    todaysBookings,
    monthlyBookings,
    grossBookingValue,
    platformRevenue,
    cancelledBookings,
    refundedBookings,
    totalBookings: bookings.length,
    occupiedSpaces,
    allocatedSpaces,
  });

  return (
    <AdminShell user={actor}>
      <div className="space-y-6">
        <PageHeader
          title="Super Admin Platform Overview"
          description="Live marketplace metrics, user governance, and provider/property approvals."
          breadcrumbs={[{ label: "Admin" }, { label: "Overview" }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/admin/properties">
                <Button size="sm" variant="outline">
                  Properties
                </Button>
              </Link>
              <Link href="/admin/bookings">
                <Button size="sm" variant="outline">
                  Bookings
                </Button>
              </Link>
              <Link href="/admin/finance">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Landmark className="h-3.5 w-3.5" />}
                >
                  Finance
                </Button>
              </Link>
              <Badge variant="teal" dot>
                <Shield className="h-3 w-3" /> {actor.role}
              </Badge>
            </div>
          }
        />

        {/* 14 Platform Overview Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <MetricCard
            title="Total Customers"
            value={overview.totalCustomers}
            subtitle={`${overview.activeCustomers} active`}
            icon={<Users className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Total Providers"
            value={overview.totalProviders}
            subtitle={`${overview.pendingApprovals} pending`}
            icon={<Building2 className="h-4 w-4" />}
            accent="teal"
          />
          <MetricCard
            title="Approved Properties"
            value={overview.approvedProperties}
            subtitle={`${overview.activeParkingListings} active listings`}
            icon={<Building2 className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Listed Capacity"
            value={overview.totalListedCapacity}
            subtitle={`${overview.providerUtilizationPercent}% utilization`}
            icon={<ParkingSquare className="h-4 w-4" />}
            accent="teal"
          />
          <MetricCard
            title="Today / Month Bookings"
            value={`${overview.todaysBookings} / ${overview.monthlyBookings}`}
            icon={<CalendarDays className="h-4 w-4" />}
            accent="blue"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            title="Gross Booking Value"
            value={`₹${overview.grossBookingValue.toFixed(2)}`}
            icon={<BadgeDollarSign className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Platform Revenue"
            value={`₹${overview.platformRevenue.toFixed(2)}`}
            icon={<Percent className="h-4 w-4" />}
            accent="teal"
          />
          <MetricCard
            title="Cancellation Rate"
            value={`${overview.cancellationRatePercent}%`}
            icon={<Activity className="h-4 w-4" />}
            accent="neutral"
          />
          <MetricCard
            title="Refund Rate"
            value={`${overview.refundRatePercent}%`}
            icon={<RefreshCcw className="h-4 w-4" />}
            accent="neutral"
          />
        </div>

        <UserManagementClient
          initialUsers={users as AdminUserRow[]}
          canAssignRoles={hasPermission(actor.role, "admin:assign_roles")}
          canApproveProviders={hasPermission(
            actor.role,
            "admin:approve_providers"
          )}
        />
      </div>
    </AdminShell>
  );
}
