"use client";

import * as React from "react";
import { ParkingSquare, Plus, Power } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  useToast,
  type ColumnDef,
} from "@/components/ds";

export interface SpaceRecord {
  id: string;
  propertyId: string;
  propertyName: string;
  identifier: string;
  category: string;
  vehicleCompatibility: string[];
  isCovered: boolean;
  facilities: string[];
  isActive: boolean;
  currentState:
    | "AVAILABLE"
    | "HELD"
    | "BOOKED"
    | "OCCUPIED"
    | "BLOCKED"
    | "MAINTENANCE"
    | "INACTIVE";
}

export function SpacesManager({
  properties,
  initialSpaces,
}: {
  properties: { id: string; name: string }[];
  initialSpaces: SpaceRecord[];
}) {
  const { toast } = useToast();
  const [spaces, setSpaces] = React.useState(initialSpaces);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    propertyId: properties[0]?.id ?? "",
    identifier: "",
    category: "STANDARD",
    compatibility: "Sedan, SUV",
    isCovered: "true",
    facilities: "Lighting, CCTV",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/provider/spaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: form.propertyId,
          identifier: form.identifier,
          category: form.category,
          vehicleCompatibility: form.compatibility
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          isCovered: form.isCovered === "true",
          facilities: form.facilities
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not add space",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      const propName =
        properties.find((p) => p.id === form.propertyId)?.name ?? "";
      setSpaces((prev) => [
        { ...json.data, propertyName: propName },
        ...prev,
      ]);
      setModalOpen(false);
      toast({ title: `Space ${json.data.identifier} added`, variant: "success" });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (space: SpaceRecord) => {
    const res = await fetch("/api/v1/provider/spaces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: space.id, isActive: !space.isActive }),
    });
    if (res.ok) {
      setSpaces((prev) =>
        prev.map((s) =>
          s.id === space.id ? { ...s, isActive: !s.isActive } : s
        )
      );
      toast({
        title: `Space ${space.identifier} ${
          !space.isActive ? "activated" : "deactivated"
        }`,
        variant: "info",
      });
    }
  };

  const columns: ColumnDef<SpaceRecord>[] = [
    {
      key: "identifier",
      header: "Space ID",
      sortable: true,
      sortValue: (r) => r.identifier,
      render: (r) => (
        <div>
          <span className="font-mono font-bold text-[var(--text-primary)]">
            {r.identifier}
          </span>
          <p className="text-xs text-[var(--text-muted)]">{r.propertyName}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (r) => <Badge variant="primary">{r.category}</Badge>,
    },
    {
      key: "compat",
      header: "Compatibility",
      render: (r) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {r.vehicleCompatibility.join(", ")}
        </span>
      ),
    },
    {
      key: "covered",
      header: "Environment",
      render: (r) => (
        <Badge variant="outline">{r.isCovered ? "Covered" : "Open Air"}</Badge>
      ),
    },
    {
      key: "state",
      header: "Occupancy",
      render: (r) => (
        <Badge
          variant={
            r.currentState === "AVAILABLE"
              ? "teal"
              : r.currentState === "OCCUPIED"
              ? "warning"
              : "danger"
          }
          dot
        >
          {r.currentState}
        </Badge>
      ),
    },
    {
      key: "active",
      header: "Status",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant={r.isActive ? "outline" : "secondary"}
          onClick={() => toggleActive(r)}
          leftIcon={<Power className="h-3.5 w-3.5" />}
        >
          {r.isActive ? "Active" : "Inactive"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parking Spaces"
        description="Configure individual bays, categories, vehicle compatibility, and facilities."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Parking Spaces" },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <a href="/api/v1/provider/inventory/bulk?format=csv">
              <Button variant="outline">Export CSV</Button>
            </a>
            <Button
              disabled={properties.length === 0}
              onClick={() => setModalOpen(true)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Parking Space
            </Button>
          </div>
        }
      />

      {properties.length === 0 ? (
        <EmptyState
          icon={<ParkingSquare className="h-6 w-6" />}
          title="Add a property first"
          description="Create a parking property before configuring individual spaces."
        />
      ) : (
        <DataTable
          data={spaces}
          columns={columns}
          keyExtractor={(r) => r.id}
          caption="Parking spaces across provider properties"
          searchPlaceholder="Search by bay ID or property..."
          searchFilter={(r, q) =>
            r.identifier.toLowerCase().includes(q) ||
            r.propertyName.toLowerCase().includes(q)
          }
          pageSize={8}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Parking Space"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="space-form" isLoading={saving}>
              Create Space
            </Button>
          </>
        }
      >
        <form id="space-form" onSubmit={handleCreate} className="space-y-4">
          <FormField label="Property" htmlFor="sp-prop" required>
            <Select
              id="sp-prop"
              value={form.propertyId}
              onChange={(e) => setForm({ ...form, propertyId: e.target.value })}
              options={properties.map((p) => ({ value: p.id, label: p.name }))}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Space Identifier" htmlFor="sp-id" required>
              <Input
                id="sp-id"
                required
                placeholder="A-05"
                value={form.identifier}
                onChange={(e) =>
                  setForm({ ...form, identifier: e.target.value })
                }
              />
            </FormField>
            <FormField label="Space Category" htmlFor="sp-cat" required>
              <Select
                id="sp-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                options={[
                  { value: "STANDARD", label: "Standard" },
                  { value: "COMPACT", label: "Compact" },
                  { value: "SUV", label: "SUV" },
                  { value: "EV_CHARGING", label: "EV Charging" },
                  { value: "ACCESSIBLE", label: "Accessible" },
                  { value: "MOTORCYCLE", label: "Motorcycle" },
                ]}
              />
            </FormField>
            <FormField label="Covered / Open" htmlFor="sp-cov" required>
              <Select
                id="sp-cov"
                value={form.isCovered}
                onChange={(e) =>
                  setForm({ ...form, isCovered: e.target.value })
                }
                options={[
                  { value: "true", label: "Covered" },
                  { value: "false", label: "Open Air" },
                ]}
              />
            </FormField>
            <FormField label="Vehicle Compatibility" htmlFor="sp-comp">
              <Input
                id="sp-comp"
                value={form.compatibility}
                onChange={(e) =>
                  setForm({ ...form, compatibility: e.target.value })
                }
              />
            </FormField>
          </div>
          <FormField label="Available Facilities" htmlFor="sp-fac">
            <Input
              id="sp-fac"
              value={form.facilities}
              onChange={(e) => setForm({ ...form, facilities: e.target.value })}
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
