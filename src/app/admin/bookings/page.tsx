import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminBookingsClient,
  type AdminBookingRow,
} from "@/components/admin/admin-bookings-client";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

export default async function AdminBookingsPage() {
  const actor = await requirePageRole([
    "SUPER_ADMIN",
    "SUPPORT_AGENT",
    "FINANCE_ADMIN",
  ]);

  const rows = await prisma.propertyBooking.findMany({
    include: {
      payments: {
        select: { status: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      property: {
        select: {
          name: true,
          city: true,
          provider: { select: { businessName: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const bookings: AdminBookingRow[] = rows.map((b) => ({
    id: b.id,
    bookingCode: b.bookingCode,
    customerName: b.customerName,
    vehiclePlate: b.vehiclePlate,
    propertyName: b.property.name,
    city: b.property.city,
    providerName: b.property.provider.businessName,
    startTime: b.startTime.toISOString(),
    totalAmount: Number(b.totalAmount),
    paymentStatus: b.payments[0]?.status ?? "PENDING",
    status: b.status,
  }));

  return (
    <AdminShell user={actor}>
      <AdminBookingsClient bookings={bookings} />
    </AdminShell>
  );
}
