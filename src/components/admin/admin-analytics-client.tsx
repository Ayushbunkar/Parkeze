"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Download, FileText, Mail } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  useToast,
} from "@/components/ds";

interface BiPayload {
  platform: {
    registeredUsers: number;
    activeUsers: number;
    newCustomers30d: number;
    verifiedProviders: number;
    approvedProperties: number;
    listedSpaces: number;
    availableCapacity: number;
    completedBookings: number;
    failedBookings: number;
    cancellationRatePercent: number;
    grossBookingValue: number | null;
    netPlatformRevenue: number | null;
    repeatBookingsCount: number;
  };
  funnel: Array<{
    stage: string;
    label: string;
    count: number;
    stepConversionPercent: number | null;
    overallConversionPercent: number | null;
  }>;
  location: {
    cityBreakdown: Array<{
      city: string;
      searchDensity: number;
      confirmedBookingDensity: number;
      availableInventory: number;
      propertyCount: number;
    }>;
    lowUtilizationProperties: Array<{
      propertyId: string;
      name: string;
      city: string;
      utilizationPercent: number;
    }>;
  };
  financial: {
    grossBookingValue: number;
    platformCommission: number;
    providerPayable: number;
    paymentProcessingCharges: number;
    refundsTotal: number;
    settlementsTotal: number;
    netRevenue: number;
  } | null;
  scheduledReports: Array<{
    id: string;
    recipientEmail: string;
    reportType: string;
    cadence: string;
    isActive: boolean;
  }>;
}

export function AdminAnalyticsClient({ canSchedule }: { canSchedule: boolean }) {
  const { toast } = useToast();
  const [data, setData] = React.useState<BiPayload | null>(null);
  const [city, setCity] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [scheduleEmail, setScheduleEmail] = React.useState("");
  const [scheduleType, setScheduleType] = React.useState<"PLATFORM" | "FUNNEL" | "LOCATION" | "FINANCIAL">("PLATFORM");
  const [scheduleCadence, setScheduleCadence] = React.useState<"DAILY" | "WEEKLY" | "MONTHLY">("WEEKLY");

  const loadAnalytics = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const res = await fetch(`/api/v1/admin/analytics?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setData(json.data);
    }
  }, [city, startDate, endDate]);

  React.useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const createSchedule = async () => {
    if (!scheduleEmail.trim()) return;
    const res = await fetch("/api/v1/admin/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipientEmail: scheduleEmail.trim(),
        reportType: scheduleType,
        cadence: scheduleCadence,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json?.error?.message || "Failed to schedule report", variant: "error" });
      return;
    }
    setScheduleEmail("");
    toast({ title: "Scheduled email report saved", variant: "success" });
    void loadAnalytics();
  };

  const hasFunnelData = (data?.funnel ?? []).some((f) => f.count > 0);
  const hasLocationData = (data?.location.cityBreakdown ?? []).length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Business Intelligence & Analytics"
          description="Real database-backed platform KPIs, conversion funnel, city demand vs. search density, and financial reporting."
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Analytics" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/v1/admin/analytics/export?format=csv&city=${encodeURIComponent(city)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <a
            href={`/api/v1/admin/analytics/export?format=pdf&city=${encodeURIComponent(city)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium"
          >
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </a>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label className="block mb-1 text-[var(--text-muted)]">City</label>
            <Input
              placeholder="All cities"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-40"
            />
          </div>
          <div>
            <label className="block mb-1 text-[var(--text-muted)]">From</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-40"
            />
          </div>
          <div>
            <label className="block mb-1 text-[var(--text-muted)]">To</label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-40"
            />
          </div>
          <Button size="sm" onClick={loadAnalytics}>
            Apply Filters
          </Button>
        </CardContent>
      </Card>

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">Users / Active</p>
                <p className="text-lg font-bold">
                  {data.platform.registeredUsers} / {data.platform.activeUsers}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">Verified Providers</p>
                <p className="text-lg font-bold">{data.platform.verifiedProviders}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">Approved Props / Spaces</p>
                <p className="text-lg font-bold">
                  {data.platform.approvedProperties} / {data.platform.listedSpaces}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">Completed / Repeat</p>
                <p className="text-lg font-bold">
                  {data.platform.completedBookings} / {data.platform.repeatBookingsCount}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">Failed / Cancel Rate</p>
                <p className="text-lg font-bold">
                  {data.platform.failedBookings} / {data.platform.cancellationRatePercent}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-[11px] text-[var(--text-muted)]">GBV / Net Revenue</p>
                <p className="text-lg font-bold">
                  {data.financial
                    ? `$${data.financial.grossBookingValue} / $${data.financial.netRevenue}`
                    : "Restricted"}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Customer Conversion Funnel</CardTitle>
              </CardHeader>
              <CardContent>
                {!hasFunnelData ? (
                  <EmptyState
                    icon={<BarChart3 className="h-6 w-6" />}
                    title="No funnel events recorded yet"
                    description="Real conversion events from website visits through confirmed bookings will chart here."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.funnel}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Location Demand (Search Density vs. Confirmed Bookings)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!hasLocationData ? (
                  <EmptyState
                    icon={<BarChart3 className="h-6 w-6" />}
                    title="No location analytics yet"
                    description="City search density and confirmed booking demand will appear here."
                  />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.location.cityBreakdown.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="city" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar
                          dataKey="searchDensity"
                          name="Search Volume"
                          fill="#14B8A6"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="confirmedBookingDensity"
                          name="Confirmed Bookings"
                          fill="#102A56"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {canSchedule && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[var(--primary)]" />
                  Scheduled Email Reports
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    placeholder="finance@parkeazy.com"
                    value={scheduleEmail}
                    onChange={(e) => setScheduleEmail(e.target.value)}
                    className="w-60"
                  />
                  <select
                    value={scheduleType}
                    onChange={(e) =>
                      setScheduleType(
                        e.target.value as "PLATFORM" | "FUNNEL" | "LOCATION" | "FINANCIAL"
                      )
                    }
                    className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
                  >
                    <option value="PLATFORM">Platform Overview</option>
                    <option value="FUNNEL">Conversion Funnel</option>
                    <option value="LOCATION">Location Demand</option>
                    <option value="FINANCIAL">Financial Summary</option>
                  </select>
                  <select
                    value={scheduleCadence}
                    onChange={(e) =>
                      setScheduleCadence(e.target.value as "DAILY" | "WEEKLY" | "MONTHLY")
                    }
                    className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                  <Button size="sm" onClick={createSchedule}>
                    Schedule Report
                  </Button>
                </div>

                {data.scheduledReports.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.scheduledReports.map((sr) => (
                      <Badge key={sr.id} variant="outline">
                        {sr.reportType} · {sr.cadence} → {sr.recipientEmail}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
