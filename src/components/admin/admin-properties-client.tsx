"use client";

import * as React from "react";
import { Building2, CheckCircle2, PauseCircle, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  PageHeader,
  useToast,
  type ColumnDef,
} from "@/components/ds";

export interface AdminPropertyRow {
  id: string;
  name: string;
  city: string;
  state: string;
  category: string;
  providerName: string;
  totalAuthorizedCapacity: number;
  marketplaceAllocatedCapacity: number;
  verificationStatus: string;
  isPublished: boolean;
}

export function AdminPropertiesClient({
  initialProperties,
  canModerate,
}: {
  initialProperties: AdminPropertyRow[];
  canModerate: boolean;
}) {
  const { toast } = useToast();
  const [properties, setProperties] = React.useState(initialProperties);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const moderate = async (
    id: string,
    status: "APPROVED" | "REJECTED" | "PAUSED"
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/admin/properties/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rejectionReason:
            status === "REJECTED"
              ? "Property details or documents require correction."
              : undefined,
        }),
      });
      if (!res.ok) {
        toast({ title: "Moderation action failed", variant: "error" });
        return;
      }
      setProperties((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                verificationStatus: status,
                isPublished: status === "APPROVED",
              }
            : p
        )
      );
      toast({ title: `Property ${status.toLowerCase()}`, variant: "success" });
    } finally {
      setBusyId(null);
    }
  };

  const columns: ColumnDef<AdminPropertyRow>[] = [
    {
      key: "name",
      header: "Property",
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {r.city}, {r.state} · {r.providerName}
          </p>
        </div>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      render: (r) => (
        <span className="font-mono text-xs">
          {r.marketplaceAllocatedCapacity} / {r.totalAuthorizedCapacity}
        </span>
      ),
    },
    {
      key: "status",
      header: "Verification",
      render: (r) => (
        <Badge
          variant={
            r.verificationStatus === "APPROVED"
              ? "teal"
              : r.verificationStatus === "REJECTED"
              ? "danger"
              : "warning"
          }
          dot
        >
          {r.verificationStatus}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Moderation",
      align: "right",
      render: (r) =>
        canModerate ? (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="teal"
              disabled={busyId === r.id}
              onClick={() => moderate(r.id, "APPROVED")}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busyId === r.id}
              onClick={() => moderate(r.id, "PAUSED")}
              leftIcon={<PauseCircle className="h-3.5 w-3.5" />}
            >
              Pause
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busyId === r.id}
              onClick={() => moderate(r.id, "REJECTED")}
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
            >
              Reject
            </Button>
          </div>
        ) : (
          <Building2 className="h-4 w-4 text-[var(--text-muted)] ml-auto" />
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Property Moderation & Listings"
        description="Review property addresses, capacity limits, and approve or pause public listings."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Properties" },
        ]}
      />
      <DataTable
        data={properties}
        columns={columns}
        keyExtractor={(r) => r.id}
        caption="All platform parking properties"
        searchPlaceholder="Search property, city, or provider..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.providerName.toLowerCase().includes(q)
        }
        pageSize={10}
      />
    </div>
  );
}
