"use client";

import * as React from "react";
import { Badge, DataTable, PageHeader, Select, type ColumnDef } from "@/components/ds";

export interface AdminBookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  vehiclePlate: string;
  propertyName: string;
  city: string;
  providerName: string;
  startTime: string;
  totalAmount: number;
  paymentStatus: string;
  status: string;
}

export function AdminBookingsClient({
  bookings,
}: {
  bookings: AdminBookingRow[];
}) {
  const [statusFilter, setStatusFilter] = React.useState("");

  const filtered = React.useMemo(() => {
    if (!statusFilter) return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const columns: ColumnDef<AdminBookingRow>[] = [
    {
      key: "code",
      header: "Booking ID",
      render: (r) => (
        <div>
          <span className="font-mono font-bold text-[var(--brand-primary)]">
            {r.bookingCode}
          </span>
          <p className="text-xs text-[var(--text-muted)]">
            {new Date(r.startTime).toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (r) => (
        <div>
          <p className="font-medium">{r.customerName}</p>
          <p className="font-mono text-xs text-[var(--text-muted)]">
            {r.vehiclePlate}
          </p>
        </div>
      ),
    },
    {
      key: "property",
      header: "Property / City",
      render: (r) => (
        <div>
          <p className="font-medium">{r.propertyName}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {r.city} · {r.providerName}
          </p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Total",
      align: "right",
      render: (r) => (
        <span className="font-semibold">₹{r.totalAmount.toFixed(2)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge variant="teal">{r.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Booking Management"
        description="Search by booking ID, customer, provider, property, city, or status."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Bookings" },
        ]}
        actions={
          <Select
            aria-label="Filter booking status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48"
            options={[
              { value: "", label: "All Statuses" },
              { value: "TEMPORARILY_HELD", label: "Held" },
              { value: "CONFIRMED", label: "Confirmed" },
              { value: "CHECKED_IN", label: "Checked In" },
              { value: "COMPLETED", label: "Completed" },
              { value: "CANCELLED", label: "Cancelled" },
              { value: "REFUNDED", label: "Refunded" },
            ]}
          />
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        keyExtractor={(r) => r.id}
        caption="All platform bookings"
        searchPlaceholder="Search booking ID, plate, customer, city..."
        searchFilter={(r, q) =>
          r.bookingCode.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.vehiclePlate.toLowerCase().includes(q) ||
          r.propertyName.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.providerName.toLowerCase().includes(q)
        }
        pageSize={10}
      />
    </div>
  );
}
