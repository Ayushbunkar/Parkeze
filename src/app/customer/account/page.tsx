import * as React from "react";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { CustomerShell } from "@/components/customer/customer-shell";
import {
  CustomerAccountClient,
  type AccountBooking,
  type AccountNotification,
  type AccountSaved,
  type AccountTicket,
  type AccountVehicle,
} from "@/components/customer/customer-account-client";

export default async function CustomerAccountPage() {
  const actor = await requirePageRole(["CUSTOMER", "SUPER_ADMIN"]);

  const [bookingsRows, vehiclesRows, savedRows, notifRows, ticketRows] =
    await Promise.all([
      prisma.propertyBooking
        .findMany({
          where: { customerId: actor.id },
          include: {
            property: { select: { id: true, name: true, addressLine1: true, city: true } },
          },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
      prisma.customerVehicle
        .findMany({
          where: { userId: actor.id },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
      prisma.savedProperty
        .findMany({
          where: { userId: actor.id },
          include: {
            property: {
              include: { pricingRule: true },
            },
          },
        })
        .catch(() => []),
      prisma.customerNotification
        .findMany({
          where: { userId: actor.id },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
      prisma.customerSupportTicket
        .findMany({
          where: { userId: actor.id },
          orderBy: { createdAt: "desc" },
        })
        .catch(() => []),
    ]);

  const initialBookings: AccountBooking[] = bookingsRows.map((b) => ({
    id: b.id,
    bookingCode: b.bookingCode,
    propertyId: b.propertyId,
    propertyName: b.property.name,
    address: `${b.property.addressLine1}, ${b.property.city}`,
    vehiclePlate: b.vehiclePlate,
    startTime: b.startTime.toISOString(),
    endTime: b.endTime.toISOString(),
    totalAmount: Number(b.totalAmount),
    status: b.status,
    qrToken: b.qrToken,
  }));

  const initialVehicles: AccountVehicle[] = vehiclesRows.map((v) => ({
    id: v.id,
    licensePlate: v.licensePlate,
    make: v.make,
    model: v.model,
    color: v.color,
    vehicleType: v.vehicleType,
  }));

  const initialSaved: AccountSaved[] = savedRows.map((s) => ({
    propertyId: s.propertyId,
    name: s.property.name,
    address: `${s.property.addressLine1}, ${s.property.city}`,
    hourlyPrice: Number(s.property.pricingRule?.hourlyPrice ?? 0),
  }));

  const notifications: AccountNotification[] = notifRows.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  }));

  const initialTickets: AccountTicket[] = ticketRows.map((t) => ({
    id: t.id,
    subject: t.subject,
    message: t.message,
    status: t.status,
  }));

  return (
    <CustomerShell userName={actor.name}>
      <React.Suspense fallback={null}>
        <CustomerAccountClient
          user={{
            name: actor.name,
            email: actor.email,
            phone: actor.phone,
            role: actor.role,
          }}
          initialBookings={initialBookings}
          initialVehicles={initialVehicles}
          initialSaved={initialSaved}
          notifications={notifications}
          initialTickets={initialTickets}
        />
      </React.Suspense>
    </CustomerShell>
  );
}
