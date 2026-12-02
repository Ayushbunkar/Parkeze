"use client";

import * as React from "react";
import { Save } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  FormField,
  FormSection,
  Input,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ds";

export interface PricingPropertyItem {
  id: string;
  name: string;
  rule: {
    hourlyPrice: number;
    dailyPrice: number;
    minDurationMinutes: number;
    maxDurationMinutes: number;
    gracePeriodMinutes: number;
    overtimeHourlyRate: number;
    overnightPrice: number;
    vehicleCategoryRates: Record<string, number>;
    cancellationPolicy: string;
  } | null;
}

export function PricingManager({
  properties,
}: {
  properties: PricingPropertyItem[];
}) {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = React.useState(properties[0]?.id ?? "");
  const current = properties.find((p) => p.id === selectedId);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    hourlyPrice: String(current?.rule?.hourlyPrice ?? 4.5),
    dailyPrice: String(current?.rule?.dailyPrice ?? 28),
    minDurationMinutes: String(current?.rule?.minDurationMinutes ?? 60),
    maxDurationMinutes: String(current?.rule?.maxDurationMinutes ?? 1440),
    gracePeriodMinutes: String(current?.rule?.gracePeriodMinutes ?? 15),
    overtimeHourlyRate: String(current?.rule?.overtimeHourlyRate ?? 6.5),
    overnightPrice: String(current?.rule?.overnightPrice ?? 18),
    suvRate: String(current?.rule?.vehicleCategoryRates?.SUV ?? 5.5),
    evRate: String(current?.rule?.vehicleCategoryRates?.EV_CHARGING ?? 6.0),
    motoRate: String(current?.rule?.vehicleCategoryRates?.MOTORCYCLE ?? 2.5),
    cancellationPolicy:
      current?.rule?.cancellationPolicy ??
      "Free cancellation up to 1 hour before arrival.",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/provider/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: selectedId,
          hourlyPrice: Number(form.hourlyPrice),
          dailyPrice: Number(form.dailyPrice),
          minDurationMinutes: Number(form.minDurationMinutes),
          maxDurationMinutes: Number(form.maxDurationMinutes),
          gracePeriodMinutes: Number(form.gracePeriodMinutes),
          overtimeHourlyRate: Number(form.overtimeHourlyRate),
          overnightPrice: Number(form.overnightPrice),
          vehicleCategoryRates: {
            STANDARD: Number(form.hourlyPrice),
            SUV: Number(form.suvRate),
            EV_CHARGING: Number(form.evRate),
            MOTORCYCLE: Number(form.motoRate),
          },
          cancellationPolicy: form.cancellationPolicy,
        }),
      });
      if (!res.ok) {
        toast({ title: "Failed to save pricing", variant: "error" });
        return;
      }
      toast({
        title: "Pricing rules saved",
        description: `Updated rates for ${current?.name}.`,
        variant: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing & Rules"
        description="Configure hourly, daily, overnight, overtime, vehicle-category rates, and cancellation policies."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Pricing & Rules" },
        ]}
      />

      {properties.length === 0 ? (
        <EmptyState
          title="No properties configured"
          description="Add a parking property before configuring pricing rules."
        />
      ) : (
        <Card variant="elevated">
          <CardContent className="pt-6 space-y-8">
            <div className="max-w-sm">
              <FormField label="Select Property" htmlFor="pr-prop">
                <Select
                  id="pr-prop"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  options={properties.map((p) => ({ value: p.id, label: p.name }))}
                />
              </FormField>
            </div>

            <form onSubmit={handleSave} className="space-y-8">
              <FormSection
                title="Base & Overnight Pricing"
                description="Standard hourly, daily maximum, and overnight flat rates."
              >
                <FormField label="Hourly Price ($)" htmlFor="pr-hr" required>
                  <Input
                    id="pr-hr"
                    type="number"
                    step="0.25"
                    value={form.hourlyPrice}
                    onChange={(e) =>
                      setForm({ ...form, hourlyPrice: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Daily Price ($)" htmlFor="pr-day" required>
                  <Input
                    id="pr-day"
                    type="number"
                    step="0.5"
                    value={form.dailyPrice}
                    onChange={(e) =>
                      setForm({ ...form, dailyPrice: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Overnight Price ($)" htmlFor="pr-night" required>
                  <Input
                    id="pr-night"
                    type="number"
                    step="0.5"
                    value={form.overnightPrice}
                    onChange={(e) =>
                      setForm({ ...form, overnightPrice: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Overtime Rate ($/hr)" htmlFor="pr-ot" required>
                  <Input
                    id="pr-ot"
                    type="number"
                    step="0.25"
                    value={form.overtimeHourlyRate}
                    onChange={(e) =>
                      setForm({ ...form, overtimeHourlyRate: e.target.value })
                    }
                  />
                </FormField>
              </FormSection>

              <FormSection
                title="Duration & Grace Period"
                description="Minimum/maximum booking windows and exit grace period."
              >
                <FormField label="Minimum Duration (mins)" htmlFor="pr-min" required>
                  <Input
                    id="pr-min"
                    type="number"
                    value={form.minDurationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, minDurationMinutes: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Maximum Duration (mins)" htmlFor="pr-max" required>
                  <Input
                    id="pr-max"
                    type="number"
                    value={form.maxDurationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, maxDurationMinutes: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Grace Period (mins)" htmlFor="pr-grace" required>
                  <Input
                    id="pr-grace"
                    type="number"
                    value={form.gracePeriodMinutes}
                    onChange={(e) =>
                      setForm({ ...form, gracePeriodMinutes: e.target.value })
                    }
                  />
                </FormField>
              </FormSection>

              <FormSection
                title="Vehicle-Category Pricing & Policy"
                description="Custom hourly rates per vehicle class and cancellation terms."
              >
                <FormField label="SUV Hourly ($)" htmlFor="pr-suv">
                  <Input
                    id="pr-suv"
                    type="number"
                    step="0.25"
                    value={form.suvRate}
                    onChange={(e) =>
                      setForm({ ...form, suvRate: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="EV Charging Hourly ($)" htmlFor="pr-ev">
                  <Input
                    id="pr-ev"
                    type="number"
                    step="0.25"
                    value={form.evRate}
                    onChange={(e) =>
                      setForm({ ...form, evRate: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Motorcycle Hourly ($)" htmlFor="pr-moto">
                  <Input
                    id="pr-moto"
                    type="number"
                    step="0.25"
                    value={form.motoRate}
                    onChange={(e) =>
                      setForm({ ...form, motoRate: e.target.value })
                    }
                  />
                </FormField>
                <div className="sm:col-span-2">
                  <FormField label="Cancellation Policy" htmlFor="pr-cancel" required>
                    <Textarea
                      id="pr-cancel"
                      value={form.cancellationPolicy}
                      onChange={(e) =>
                        setForm({ ...form, cancellationPolicy: e.target.value })
                      }
                    />
                  </FormField>
                </div>
              </FormSection>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  isLoading={saving}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Pricing Rules
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
