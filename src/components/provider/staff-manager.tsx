"use client";

import * as React from "react";
import { Plus, Users } from "lucide-react";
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

export interface StaffRecord {
  id: string;
  propertyId: string;
  propertyName: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
}

export function StaffManager({
  properties,
  initialStaff,
}: {
  properties: { id: string; name: string }[];
  initialStaff: StaffRecord[];
}) {
  const { toast } = useToast();
  const [staff, setStaff] = React.useState(initialStaff);
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    propertyId: properties[0]?.id ?? "",
    name: "",
    email: "",
    phone: "",
    role: "PARKING_ATTENDANT",
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/provider/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not add staff",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      const propertyName =
        properties.find((p) => p.id === form.propertyId)?.name ?? "";
      setStaff((prev) => [{ ...json.data, propertyName }, ...prev]);
      setOpen(false);
      toast({ title: "Staff member assigned", variant: "success" });
    } finally {
      setSaving(false);
    }
  };

  const toggleStaff = async (item: StaffRecord) => {
    const res = await fetch("/api/v1/provider/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
    });
    if (res.ok) {
      setStaff((prev) =>
        prev.map((s) =>
          s.id === item.id ? { ...s, isActive: !s.isActive } : s
        )
      );
    }
  };

  const columns: ColumnDef<StaffRecord>[] = [
    {
      key: "name",
      header: "Staff Member",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{r.email}</p>
        </div>
      ),
    },
    {
      key: "property",
      header: "Property",
      render: (r) => r.propertyName,
    },
    {
      key: "role",
      header: "Role",
      render: (r) => <Badge variant="primary">{r.role}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant={r.isActive ? "outline" : "secondary"}
          onClick={() => toggleStaff(r)}
        >
          {r.isActive ? "Active" : "Inactive"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        description="Assign property managers and parking attendants to your facilities."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Staff Management" },
        ]}
        actions={
          <Button
            disabled={properties.length === 0}
            onClick={() => setOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Assign Staff
          </Button>
        }
      />

      {properties.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No properties yet"
          description="Create a property before assigning managers or attendants."
        />
      ) : (
        <DataTable
          data={staff}
          columns={columns}
          keyExtractor={(r) => r.id}
          caption="Assigned property staff"
          searchPlaceholder="Search staff..."
          searchFilter={(r, q) =>
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q)
          }
        />
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Assign Staff Member"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="staff-form" isLoading={saving}>
              Assign Staff
            </Button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleAdd} className="space-y-4">
          <FormField label="Property" htmlFor="st-prop" required>
            <Select
              id="st-prop"
              value={form.propertyId}
              onChange={(e) => setForm({ ...form, propertyId: e.target.value })}
              options={properties.map((p) => ({ value: p.id, label: p.name }))}
            />
          </FormField>
          <FormField label="Full Name" htmlFor="st-name" required>
            <Input
              id="st-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <FormField label="Email" htmlFor="st-email" required>
            <Input
              id="st-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </FormField>
          <FormField label="Role" htmlFor="st-role" required>
            <Select
              id="st-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={[
                { value: "PARKING_ATTENDANT", label: "Parking Attendant" },
                { value: "PROVIDER_MANAGER", label: "Provider Manager" },
              ]}
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
