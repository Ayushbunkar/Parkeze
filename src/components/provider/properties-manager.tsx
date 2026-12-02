"use client";

import * as React from "react";
import { Building2, Edit3, MapPin, Plus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ds";
import { validateMarketplaceCapacity } from "@/lib/capacity";

export interface PropertyRecord {
  id: string;
  name: string;
  category: string;
  description: string | null;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  latitude: number;
  longitude: number;
  photos: string[];
  amenities: string[];
  accessInstructions: string | null;
  verificationDocUrl: string | null;
  verificationStatus: string;
  totalAuthorizedCapacity: number;
  providerReservedCapacity: number;
  marketplaceAllocatedCapacity: number;
}

const EMPTY_FORM = {
  id: "",
  name: "",
  category: "GARAGE",
  description: "",
  addressLine1: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
  latitude: "40.758896",
  longitude: "-73.985130",
  photosText: "",
  amenitiesText: "CCTV, Covered, EV Charging, 24/7 Access",
  accessInstructions: "",
  verificationDocUrl: "",
  totalAuthorizedCapacity: "100",
  providerReservedCapacity: "20",
  marketplaceAllocatedCapacity: "80",
};

export function PropertiesManager({
  initialProperties,
}: {
  initialProperties: PropertyRecord[];
}) {
  const { toast } = useToast();
  const [properties, setProperties] = React.useState(initialProperties);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FORM);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: PropertyRecord) => {
    setForm({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description ?? "",
      addressLine1: p.addressLine1,
      city: p.city,
      state: p.state,
      postalCode: p.postalCode,
      country: p.country,
      latitude: String(p.latitude),
      longitude: String(p.longitude),
      photosText: p.photos.join(", "),
      amenitiesText: p.amenities.join(", "),
      accessInstructions: p.accessInstructions ?? "",
      verificationDocUrl: p.verificationDocUrl ?? "",
      totalAuthorizedCapacity: String(p.totalAuthorizedCapacity),
      providerReservedCapacity: String(p.providerReservedCapacity),
      marketplaceAllocatedCapacity: String(p.marketplaceAllocatedCapacity),
    });
    setModalOpen(true);
  };

  const capCheck = validateMarketplaceCapacity({
    totalAuthorizedCapacity: Number(form.totalAuthorizedCapacity) || 0,
    providerReservedCapacity: Number(form.providerReservedCapacity) || 0,
    marketplaceAllocatedCapacity: Number(form.marketplaceAllocatedCapacity) || 0,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capCheck.valid) {
      toast({
        title: "Capacity limit exceeded",
        description: capCheck.reason,
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        name: form.name,
        category: form.category,
        description: form.description,
        addressLine1: form.addressLine1,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        photos: form.photosText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        amenities: form.amenitiesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        accessInstructions: form.accessInstructions,
        verificationDocUrl: form.verificationDocUrl,
        totalAuthorizedCapacity: Number(form.totalAuthorizedCapacity),
        providerReservedCapacity: Number(form.providerReservedCapacity),
        marketplaceAllocatedCapacity: Number(form.marketplaceAllocatedCapacity),
      };

      const res = await fetch("/api/v1/provider/properties", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Save failed",
          description: json?.error?.message || "Could not save property.",
          variant: "error",
        });
        return;
      }

      const normalized: PropertyRecord = {
        ...json.data,
        latitude: Number(json.data.latitude),
        longitude: Number(json.data.longitude),
      };

      setProperties((prev) =>
        form.id
          ? prev.map((p) => (p.id === normalized.id ? normalized : p))
          : [normalized, ...prev]
      );
      setModalOpen(false);
      toast({
        title: form.id ? "Property updated" : "Property created",
        variant: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Properties"
        description="Manage parking locations, coordinates, amenities, capacity allocation, and verification."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "My Properties" },
        ]}
        actions={
          <Button
            variant="primary"
            onClick={openCreate}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Property
          </Button>
        }
      />

      {properties.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No parking properties yet"
          description="Add your first garage, surface lot, or EV hub to configure spaces and pricing."
          action={
            <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
              Add First Property
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {properties.map((p) => (
            <Card key={p.id} variant="elevated">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{p.category}</Badge>
                    <Badge
                      variant={
                        p.verificationStatus === "APPROVED"
                          ? "success"
                          : "warning"
                      }
                      dot
                    >
                      {p.verificationStatus}
                    </Badge>
                  </div>
                  <CardTitle className="mt-2">{p.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {p.addressLine1}, {p.city}, {p.state} {p.postalCode}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(p)}
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-md)] bg-[var(--bg-surface-muted)] p-3">
                  <div>
                    <span className="text-[var(--text-muted)]">Authorized</span>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {p.totalAuthorizedCapacity}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Reserved</span>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {p.providerReservedCapacity}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)]">Marketplace</span>
                    <p className="text-sm font-bold text-[var(--brand-teal)]">
                      {p.marketplaceAllocatedCapacity}
                    </p>
                  </div>
                </div>
                {p.amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.amenities.map((a) => (
                      <Badge key={a} variant="outline">
                        {a}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Property" : "Add Parking Property"}
        description="Configure location, capacity limits, photos, amenities, and verification."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="property-form"
              isLoading={saving}
              disabled={!capCheck.valid}
            >
              {form.id ? "Save Changes" : "Create Property"}
            </Button>
          </>
        }
      >
        <form id="property-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Property Name" htmlFor="p-name" required>
              <Input
                id="p-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </FormField>
            <FormField label="Category" htmlFor="p-cat" required>
              <Select
                id="p-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                options={[
                  { value: "GARAGE", label: "Garage" },
                  { value: "SURFACE_LOT", label: "Surface Lot" },
                  { value: "MALL_COMMERCIAL", label: "Mall / Commercial" },
                  { value: "AIRPORT_TRANSIT", label: "Airport / Transit" },
                  { value: "VALET_HUB", label: "Valet Hub" },
                  { value: "EV_HUB", label: "EV Hub" },
                ]}
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Street Address" htmlFor="p-addr" required>
                <Input
                  id="p-addr"
                  required
                  value={form.addressLine1}
                  onChange={(e) =>
                    setForm({ ...form, addressLine1: e.target.value })
                  }
                />
              </FormField>
            </div>
            <FormField label="City" htmlFor="p-city" required>
              <Input
                id="p-city"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </FormField>
            <FormField label="State" htmlFor="p-state" required>
              <Input
                id="p-state"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </FormField>
            <FormField label="Postal Code" htmlFor="p-zip" required>
              <Input
                id="p-zip"
                required
                value={form.postalCode}
                onChange={(e) =>
                  setForm({ ...form, postalCode: e.target.value })
                }
              />
            </FormField>
            <FormField label="Country" htmlFor="p-country" required>
              <Input
                id="p-country"
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </FormField>
            <FormField label="Latitude" htmlFor="p-lat" required>
              <Input
                id="p-lat"
                type="number"
                step="any"
                required
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              />
            </FormField>
            <FormField label="Longitude" htmlFor="p-lng" required>
              <Input
                id="p-lng"
                type="number"
                step="any"
                required
                value={form.longitude}
                onChange={(e) =>
                  setForm({ ...form, longitude: e.target.value })
                }
              />
            </FormField>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Capacity Control (Max Marketplace Allowed: {capCheck.maxAllowed})
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField label="Total Authorized" htmlFor="p-auth-cap" required>
                <Input
                  id="p-auth-cap"
                  type="number"
                  min={1}
                  required
                  value={form.totalAuthorizedCapacity}
                  onChange={(e) =>
                    setForm({ ...form, totalAuthorizedCapacity: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Provider Reserved" htmlFor="p-res-cap" required>
                <Input
                  id="p-res-cap"
                  type="number"
                  min={0}
                  required
                  value={form.providerReservedCapacity}
                  onChange={(e) =>
                    setForm({ ...form, providerReservedCapacity: e.target.value })
                  }
                />
              </FormField>
              <FormField
                label="Marketplace Allocated"
                htmlFor="p-mkt-cap"
                required
                error={!capCheck.valid ? capCheck.reason : undefined}
              >
                <Input
                  id="p-mkt-cap"
                  type="number"
                  min={0}
                  hasError={!capCheck.valid}
                  required
                  value={form.marketplaceAllocatedCapacity}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      marketplaceAllocatedCapacity: e.target.value,
                    })
                  }
                />
              </FormField>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Photo URLs (comma separated)" htmlFor="p-photos">
              <Input
                id="p-photos"
                placeholder="https://..."
                value={form.photosText}
                onChange={(e) =>
                  setForm({ ...form, photosText: e.target.value })
                }
              />
            </FormField>
            <FormField label="Amenities (comma separated)" htmlFor="p-amen">
              <Input
                id="p-amen"
                value={form.amenitiesText}
                onChange={(e) =>
                  setForm({ ...form, amenitiesText: e.target.value })
                }
              />
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Verification Document URL" htmlFor="p-doc">
                <Input
                  id="p-doc"
                  placeholder="https://docs.example.com/permit.pdf"
                  value={form.verificationDocUrl}
                  onChange={(e) =>
                    setForm({ ...form, verificationDocUrl: e.target.value })
                  }
                />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label="Access Instructions" htmlFor="p-access">
                <Textarea
                  id="p-access"
                  placeholder="Gate keypad or QR scanner location..."
                  value={form.accessInstructions}
                  onChange={(e) =>
                    setForm({ ...form, accessInstructions: e.target.value })
                  }
                />
              </FormField>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
