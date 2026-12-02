"use client";

import * as React from "react";
import { Flag, Globe, Plus, ShieldAlert, Tag } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  PageHeader,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from "@/components/ds";

export interface CityItem {
  id: string;
  name: string;
  slug: string;
  state: string;
  country: string;
  taxRate: number;
  platformFeeRate: number;
  isActive: boolean;
}

export interface FlagItem {
  id: string;
  key: string;
  description: string;
  enabled: boolean;
}

export interface PromoItem {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
  isActive: boolean;
}

export interface DisputeItem {
  id: string;
  bookingId: string;
  reason: string;
  description: string;
  status: string;
}

export function GovernanceClient({
  initialCities,
  initialFlags,
  initialPromos,
  initialDisputes,
}: {
  initialCities: CityItem[];
  initialFlags: FlagItem[];
  initialPromos: PromoItem[];
  initialDisputes: DisputeItem[];
}) {
  const { toast } = useToast();
  const [cities, setCities] = React.useState(initialCities);
  const [flags, setFlags] = React.useState(initialFlags);
  const [promos, setPromos] = React.useState(initialPromos);
  const [disputes, setDisputes] = React.useState(initialDisputes);

  const [cityForm, setCityForm] = React.useState({
    name: "",
    slug: "",
    state: "",
    latitude: "40.758896",
    longitude: "-73.98513",
    taxRate: "8",
    platformFeeRate: "5",
  });
  const [promoForm, setPromoForm] = React.useState({
    code: "",
    discountType: "FIXED",
    discountValue: "5",
    minBookingAmount: "10",
  });
  const [flagForm, setFlagForm] = React.useState({
    key: "",
    description: "",
  });

  const addCity = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "city", ...cityForm }),
    });
    const json = await res.json();
    if (res.ok) {
      setCities((prev) => [
        {
          ...json.data,
          taxRate: Number(json.data.taxRate),
          platformFeeRate: Number(json.data.platformFeeRate),
        },
        ...prev.filter((c) => c.slug !== json.data.slug),
      ]);
      setCityForm({
        name: "",
        slug: "",
        state: "",
        latitude: "40.758896",
        longitude: "-73.98513",
        taxRate: "8",
        platformFeeRate: "5",
      });
      toast({ title: "City saved", variant: "success" });
    }
  };

  const addPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "promo", ...promoForm }),
    });
    const json = await res.json();
    if (res.ok) {
      setPromos((prev) => [
        { ...json.data, discountValue: Number(json.data.discountValue) },
        ...prev,
      ]);
      setPromoForm({
        code: "",
        discountType: "FIXED",
        discountValue: "5",
        minBookingAmount: "10",
      });
      toast({ title: "Promo code created", variant: "success" });
    }
  };

  const saveFlag = async (key: string, description: string, enabled: boolean) => {
    const res = await fetch("/api/v1/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "flag", key, description, enabled }),
    });
    const json = await res.json();
    if (res.ok) {
      setFlags((prev) => {
        const exists = prev.some((f) => f.key === key);
        return exists
          ? prev.map((f) => (f.key === key ? json.data : f))
          : [json.data, ...prev];
      });
      toast({ title: `Flag ${key} updated`, variant: "info" });
    }
  };

  const resolveDispute = async (id: string, status: "RESOLVED_REFUND" | "RESOLVED_DENIED") => {
    const res = await fetch("/api/v1/admin/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "dispute",
        id,
        status,
        resolutionNotes: `Reviewed and marked ${status}`,
      }),
    });
    if (res.ok) {
      setDisputes((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status } : d))
      );
      toast({ title: "Dispute updated", variant: "success" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Governance & Configuration"
        description="Manage active cities, promotional campaigns, feature flags, and disputes."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Governance" },
        ]}
      />

      <Tabs defaultValue="cities" variant="pill">
        <TabsList>
          <TabsTrigger value="cities">Cities ({cities.length})</TabsTrigger>
          <TabsTrigger value="promos">Promos ({promos.length})</TabsTrigger>
          <TabsTrigger value="flags">Feature Flags ({flags.length})</TabsTrigger>
          <TabsTrigger value="disputes">Disputes ({disputes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="cities" className="space-y-5">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4 text-[var(--brand-primary)]" />
                Add / Update City
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={addCity}
                className="grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                <FormField label="City Name" htmlFor="c-name" required>
                  <Input
                    id="c-name"
                    required
                    placeholder="New York"
                    value={cityForm.name}
                    onChange={(e) =>
                      setCityForm({ ...cityForm, name: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Slug" htmlFor="c-slug" required>
                  <Input
                    id="c-slug"
                    required
                    placeholder="new-york"
                    value={cityForm.slug}
                    onChange={(e) =>
                      setCityForm({ ...cityForm, slug: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="State" htmlFor="c-state" required>
                  <Input
                    id="c-state"
                    required
                    placeholder="NY"
                    value={cityForm.state}
                    onChange={(e) =>
                      setCityForm({ ...cityForm, state: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Tax Rate (%)" htmlFor="c-tax">
                  <Input
                    id="c-tax"
                    type="number"
                    value={cityForm.taxRate}
                    onChange={(e) =>
                      setCityForm({ ...cityForm, taxRate: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Platform Fee (%)" htmlFor="c-fee">
                  <Input
                    id="c-fee"
                    type="number"
                    value={cityForm.platformFeeRate}
                    onChange={(e) =>
                      setCityForm({
                        ...cityForm,
                        platformFeeRate: e.target.value,
                      })
                    }
                  />
                </FormField>
                <div className="flex items-end">
                  <Button type="submit" className="w-full" leftIcon={<Plus className="h-4 w-4" />}>
                    Save City
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cities.map((c) => (
              <Card key={c.id}>
                <CardContent className="pt-5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{c.name}, {c.state}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Tax {c.taxRate}% · Fee {c.platformFeeRate}%
                    </p>
                  </div>
                  <Badge variant="teal">Active</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="promos" className="space-y-5">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Tag className="h-4 w-4 text-[var(--brand-teal)]" />
                Create Promotional Campaign
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={addPromo}
                className="grid grid-cols-1 gap-3 sm:grid-cols-4"
              >
                <Input
                  required
                  placeholder="CODE (e.g. WELCOME20)"
                  value={promoForm.code}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, code: e.target.value })
                  }
                />
                <Select
                  value={promoForm.discountType}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, discountType: e.target.value })
                  }
                  options={[
                    { value: "FIXED", label: "Fixed ($)" },
                    { value: "PERCENT", label: "Percent (%)" },
                  ]}
                />
                <Input
                  type="number"
                  required
                  placeholder="Value"
                  value={promoForm.discountValue}
                  onChange={(e) =>
                    setPromoForm({
                      ...promoForm,
                      discountValue: e.target.value,
                    })
                  }
                />
                <Button type="submit">Create Promo</Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {promos.map((p) => (
              <Card key={p.id}>
                <CardContent className="pt-5 flex items-center justify-between">
                  <div>
                    <p className="font-mono font-bold">{p.code}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {p.discountType} · {p.discountValue} · Used {p.usedCount}x
                    </p>
                  </div>
                  <Badge variant={p.isActive ? "teal" : "outline"}>
                    {p.isActive ? "Active" : "Paused"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="flags" className="space-y-5">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Flag className="h-4 w-4 text-[var(--brand-primary)]" />
                Feature Flags
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveFlag(flagForm.key, flagForm.description, true);
                  setFlagForm({ key: "", description: "" });
                }}
                className="grid grid-cols-1 gap-3 sm:grid-cols-3"
              >
                <Input
                  required
                  placeholder="flag_key"
                  value={flagForm.key}
                  onChange={(e) =>
                    setFlagForm({ ...flagForm, key: e.target.value })
                  }
                />
                <Input
                  required
                  placeholder="Description"
                  value={flagForm.description}
                  onChange={(e) =>
                    setFlagForm({ ...flagForm, description: e.target.value })
                  }
                />
                <Button type="submit">Add Flag</Button>
              </form>

              <div className="space-y-2">
                {flags.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold">{f.key}</p>
                      <p className="text-[var(--text-muted)]">{f.description}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={f.enabled ? "teal" : "outline"}
                      onClick={() => saveFlag(f.key, f.description, !f.enabled)}
                    >
                      {f.enabled ? "Enabled" : "Disabled"}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="disputes" className="space-y-3">
          {disputes.length === 0 ? (
            <Card>
              <CardContent className="pt-5 text-sm text-[var(--text-muted)]">
                No open disputes.
              </CardContent>
            </Card>
          ) : (
            disputes.map((d) => (
              <Card key={d.id}>
                <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <Badge variant="warning">
                      <ShieldAlert className="h-3 w-3" /> {d.status}
                    </Badge>
                    <p className="mt-1 font-semibold">{d.reason}</p>
                    <p className="text-[var(--text-muted)]">{d.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="teal"
                      onClick={() => resolveDispute(d.id, "RESOLVED_REFUND")}
                    >
                      Approve Refund
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resolveDispute(d.id, "RESOLVED_DENIED")}
                    >
                      Deny
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
