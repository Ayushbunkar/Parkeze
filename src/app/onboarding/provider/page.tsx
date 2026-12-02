"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, FileCheck2, MapPin } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
  ThemeToggle,
  useToast,
} from "@/components/ds";
import { providerOnboardingSchema } from "@/lib/auth-validators";

export default function ProviderOnboardingWizardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    ownerName: "",
    businessEmail: "",
    phone: "",
    businessName: "",
    category: "GARAGE",
    propertyCount: "1",
    addressLine1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
    taxId: "",
    registrationNumber: "",
    verificationDocUrl: "",
    verificationNotes: "",
  });

  const update = (key: keyof typeof form, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = providerOnboardingSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please complete all required fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/provider/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Could not submit provider onboarding.");
        return;
      }

      toast({
        title: "Onboarding submitted",
        description:
          "Your facility application is pending administrator approval before public listing.",
        variant: "success",
      });
      router.push("/provider");
      router.refresh();
    } catch {
      setError("Network error while submitting onboarding.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            ← Back to Workspace
          </Link>
          <ThemeToggle variant="segmented" />
        </div>

        <Card variant="elevated">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="teal">Provider Onboarding Wizard</Badge>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Step {step} of 3
              </span>
            </div>
            <CardTitle className="mt-2 text-xl">
              {step === 1 && "1. Owner & Business Identity"}
              {step === 2 && "2. Property Address & Category"}
              {step === 3 && "3. Business Verification Details"}
            </CardTitle>
            <CardDescription>
              Providers must complete onboarding and receive admin approval before publishing public parking listings.
            </CardDescription>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-colors ${
                    s <= step
                      ? "bg-[var(--brand-primary)]"
                      : "bg-[var(--bg-surface-muted)]"
                  }`}
                />
              ))}
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-[var(--status-danger-soft)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
                >
                  {error}
                </div>
              )}

              {step === 1 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Owner Full Name" htmlFor="po-owner" required>
                    <Input
                      id="po-owner"
                      required
                      placeholder="Alex Sterling"
                      value={form.ownerName}
                      onChange={(e) => update("ownerName", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Business Name" htmlFor="po-biz" required>
                    <Input
                      id="po-biz"
                      required
                      placeholder="Central City Parking LLC"
                      value={form.businessName}
                      onChange={(e) => update("businessName", e.target.value)}
                      leftElement={<Building2 className="h-4 w-4" />}
                    />
                  </FormField>
                  <FormField label="Business Email" htmlFor="po-email" required>
                    <Input
                      id="po-email"
                      type="email"
                      required
                      placeholder="ops@centralparking.com"
                      value={form.businessEmail}
                      onChange={(e) => update("businessEmail", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Business Phone" htmlFor="po-phone" required>
                    <Input
                      id="po-phone"
                      type="tel"
                      required
                      placeholder="+1 555 890 1234"
                      value={form.phone}
                      onChange={(e) => update("phone", e.target.value)}
                    />
                  </FormField>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Provider Category" htmlFor="po-cat" required>
                    <Select
                      id="po-cat"
                      value={form.category}
                      onChange={(e) => update("category", e.target.value)}
                      options={[
                        { value: "GARAGE", label: "Multi-Level Parking Garage" },
                        { value: "SURFACE_LOT", label: "Surface Parking Lot" },
                        { value: "MALL_COMMERCIAL", label: "Mall / Commercial Complex" },
                        { value: "AIRPORT_TRANSIT", label: "Airport & Transit Hub" },
                        { value: "VALET_HUB", label: "Valet Operations Hub" },
                        { value: "EV_HUB", label: "EV Fast-Charging Hub" },
                      ]}
                    />
                  </FormField>
                  <FormField label="Property Count" htmlFor="po-count" required>
                    <Input
                      id="po-count"
                      type="number"
                      min={1}
                      required
                      value={form.propertyCount}
                      onChange={(e) => update("propertyCount", e.target.value)}
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField label="Property Street Address" htmlFor="po-addr" required>
                      <Input
                        id="po-addr"
                        required
                        placeholder="245 W 46th St"
                        value={form.addressLine1}
                        onChange={(e) => update("addressLine1", e.target.value)}
                        leftElement={<MapPin className="h-4 w-4" />}
                      />
                    </FormField>
                  </div>
                  <FormField label="City" htmlFor="po-city" required>
                    <Input
                      id="po-city"
                      required
                      placeholder="New York"
                      value={form.city}
                      onChange={(e) => update("city", e.target.value)}
                    />
                  </FormField>
                  <FormField label="State / Province" htmlFor="po-state" required>
                    <Input
                      id="po-state"
                      required
                      placeholder="NY"
                      value={form.state}
                      onChange={(e) => update("state", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Postal Code" htmlFor="po-zip" required>
                    <Input
                      id="po-zip"
                      required
                      placeholder="10036"
                      value={form.postalCode}
                      onChange={(e) => update("postalCode", e.target.value)}
                    />
                  </FormField>
                  <FormField label="Country" htmlFor="po-country" required>
                    <Input
                      id="po-country"
                      required
                      placeholder="US"
                      value={form.country}
                      onChange={(e) => update("country", e.target.value)}
                    />
                  </FormField>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    label="Business Registration Number"
                    htmlFor="po-reg"
                    required
                  >
                    <Input
                      id="po-reg"
                      required
                      placeholder="REG-9948201"
                      value={form.registrationNumber}
                      onChange={(e) => update("registrationNumber", e.target.value)}
                      leftElement={<FileCheck2 className="h-4 w-4" />}
                    />
                  </FormField>
                  <FormField label="Tax ID / EIN (Optional)" htmlFor="po-tax">
                    <Input
                      id="po-tax"
                      placeholder="XX-XXXXXXX"
                      value={form.taxId}
                      onChange={(e) => update("taxId", e.target.value)}
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField
                      label="Verification Document URL (Optional)"
                      htmlFor="po-doc"
                      helperText="Link to commercial lease, operating permit, or incorporation certificate."
                    >
                      <Input
                        id="po-doc"
                        type="url"
                        placeholder="https://docs.example.com/permit.pdf"
                        value={form.verificationDocUrl}
                        onChange={(e) => update("verificationDocUrl", e.target.value)}
                      />
                    </FormField>
                  </div>
                  <div className="sm:col-span-2">
                    <FormField label="Additional Verification Notes" htmlFor="po-notes">
                      <Textarea
                        id="po-notes"
                        placeholder="Describe total bays, operating hours, or gate hardware..."
                        value={form.verificationNotes}
                        onChange={(e) => update("verificationNotes", e.target.value)}
                      />
                    </FormField>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  >
                    Previous
                  </Button>
                ) : (
                  <span />
                )}

                {step < 3 ? (
                  <Button
                    type="button"
                    onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                  >
                    Continue
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="teal"
                    isLoading={loading}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Submit for Admin Approval
                  </Button>
                )}
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  );
}
