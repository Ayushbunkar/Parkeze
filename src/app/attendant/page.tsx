import { RolePortalShell } from "@/components/portals/role-portal-shell";
import {
  AttendantConsoleClient,
  type AttendantBookingRow,
  type GateEventItem,
  type IncidentItem,
} from "@/components/attendant/attendant-console-client";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

export default async function AttendantPortalPage() {
  const actor = await requirePageRole([
    "PARKING_ATTENDANT",
    "PROVIDER_MANAGER",
    "PROVIDER_OWNER",
    "SUPER_ADMIN",
  ]);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const [properties, bookings, events, incidents] = await Promise.all([
    prisma.parkingProperty.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.propertyBooking.findMany({
      where: {
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
      },
      include: {
        property: { select: { name: true } },
        space: { select: { identifier: true } },
      },
      orderBy: { startTime: "asc" },
      take: 50,
    }),
    prisma.gateEventLog.findMany({
      include: {
        booking: { select: { bookingCode: true, vehiclePlate: true } },
      },
      orderBy: { occurredAt: "desc" },
      take: 40,
    }),
    prisma.incidentReport.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const todaysArrivals = bookings.filter(
    (b) => b.startTime >= startOfDay && b.startTime < endOfDay
  ).length;
  const expectedDepartures = bookings.filter(
    (b) => b.status === "CHECKED_IN" && b.endTime >= startOfDay && b.endTime < endOfDay
  ).length;
  const activeParking = bookings.filter((b) => b.status === "CHECKED_IN").length;
  const lateDepartures = bookings.filter(
    (b) => b.status === "CHECKED_IN" && b.endTime < now
  ).length;

  const activeBookings: AttendantBookingRow[] = bookings
    .filter((b) => b.status === "CHECKED_IN")
    .map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      customerName: b.customerName,
      vehiclePlate: b.vehiclePlate,
      propertyName: b.property.name,
      spaceIdentifier: b.space?.identifier ?? "Unassigned",
      startTime: b.startTime.toISOString(),
      endTime: b.endTime.toISOString(),
      status: b.status,
    }));

  const recentEvents: GateEventItem[] = events.map((e) => ({
    id: e.id,
    bookingCode: e.booking.bookingCode,
    vehiclePlate: e.booking.vehiclePlate,
    eventType: e.eventType,
    verificationMethod: e.verificationMethod,
    overtimeAmount: Number(e.overtimeAmount),
    occurredAt: e.occurredAt.toISOString(),
  }));

  const initialIncidents: IncidentItem[] = incidents.map((i) => ({
    id: i.id,
    category: i.category,
    severity: i.severity,
    vehiclePlate: i.vehiclePlate,
    description: i.description,
    status: i.status,
    createdAt: i.createdAt.toISOString(),
  }));

  return (
    <RolePortalShell user={actor}>
      <AttendantConsoleClient
        properties={properties}
        kpis={{
          todaysArrivals,
          expectedDepartures,
          activeParking,
          lateDepartures,
        }}
        activeBookings={activeBookings}
        recentEvents={recentEvents}
        initialIncidents={initialIncidents}
      />
    </RolePortalShell>
  );
}
