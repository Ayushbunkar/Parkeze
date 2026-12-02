"use client";

import * as React from "react";
import { Activity, AlertTriangle, Download, FileText, TrendingUp } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  useToast,
} from "@/components/ds";
import type { SpaceRecord } from "./spaces-manager";

interface AnalyticsPayload {
  consolidatedRevenue: number;
  propertyCount: number;
  performance: {
    totalBookings: number;
    avgCheckInDelayMinutes: number;
    avgCheckOutDelayMinutes: number;
    availabilityAccuracyPercent: number;
    noShowPercent: number;
    cancellationPercent: number;
    bookingUtilizationPercent: number;
    verifiedPhysicalOccupancyPercent: number;
    estimatedBookedOccupancyPercent: number;
  };
  forecast: {
    busyHours: number[];
    lowDemandHours: number[];
    lostDemandCount: number;
  };
  alerts: Array<{
    code: string;
    severity: "LOW" | "MEDIUM" | "HIGH";
    propertyId: string;
    propertyName: string;
    message: string;
  }>;
  locationComparison: Array<{
    propertyId: string;
    name: string;
    city: string;
    allocatedSpaces: number;
    verifiedOccupied: number;
    verifiedOccupancyPercent: number;
    bookingsCount: number;
    revenue: number;
  }>;
}

const REPORT_TYPES = [
  { key: "bookings", label: "Bookings" },
  { key: "earnings", label: "Earnings" },
  { key: "inventory", label: "Inventory" },
  { key: "occupancy", label: "Occupancy" },
  { key: "settlements", label: "Settlements" },
  { key: "staff_activity", label: "Staff Activity" },
] as const;

export function OperationsManager({
  initialSpaces,
}: {
  initialSpaces: SpaceRecord[];
}) {
  const { toast } = useToast();
  const [spaces, setSpaces] = React.useState(initialSpaces);
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string>("ALL");
  const [analytics, setAnalytics] = React.useState<AnalyticsPayload | null>(null);

  const propertyOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const s of spaces) {
      map.set(s.propertyId, s.propertyName);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [spaces]);

  React.useEffect(() => {
    let active = true;
    const url =
      selectedPropertyId === "ALL"
        ? "/api/v1/provider/analytics"
        : `/api/v1/provider/analytics?propertyId=${encodeURIComponent(selectedPropertyId)}`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data) {
          setAnalytics(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedPropertyId]);

  const filteredSpaces =
    selectedPropertyId === "ALL"
      ? spaces
      : spaces.filter((s) => s.propertyId === selectedPropertyId);

  const setState = async (
    space: SpaceRecord,
    nextState: "AVAILABLE" | "OCCUPIED" | "BLOCKED"
  ) => {
    const res = await fetch("/api/v1/provider/spaces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: space.id, currentState: nextState }),
    });
    if (res.ok) {
      setSpaces((prev) =>
        prev.map((s) =>
          s.id === space.id ? { ...s, currentState: nextState } : s
        )
      );
      toast({
        title: `${space.identifier} marked ${nextState}`,
        variant: "info",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Multi-Location Operations & Analytics"
          description="Consolidated performance, capacity forecasting, alerts, bulk exports, and live bay overrides."
          breadcrumbs={[
            { label: "Provider", href: "/provider" },
            { label: "Operations" },
          ]}
        />

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-[var(--text-muted)]">
            Property:
          </label>
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium"
          >
            <option value="ALL">All Locations ({propertyOptions.length})</option>
            {propertyOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[var(--text-muted)]">Consolidated Revenue</p>
                <p className="text-xl font-bold">
                  ${analytics.consolidatedRevenue.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[var(--text-muted)]">
                  Verified Physical Occupancy
                </p>
                <p className="text-xl font-bold">
                  {analytics.performance.verifiedPhysicalOccupancyPercent}%
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Est. Booked: {analytics.performance.estimatedBookedOccupancyPercent}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[var(--text-muted)]">Availability Accuracy</p>
                <p className="text-xl font-bold">
                  {analytics.performance.availabilityAccuracyPercent}%
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  No-show: {analytics.performance.noShowPercent}% · Cancel:{" "}
                  {analytics.performance.cancellationPercent}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[var(--text-muted)]">Check-In / Out Delay</p>
                <p className="text-xl font-bold">
                  {analytics.performance.avgCheckInDelayMinutes}m /{" "}
                  {analytics.performance.avgCheckOutDelayMinutes}m
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Lost demand (waitlist): {analytics.forecast.lostDemandCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[var(--primary)]" />
                  Capacity Forecast & Location Comparison
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-3">
                  <span>
                    <strong>Busy Hours (UTC):</strong>{" "}
                    {analytics.forecast.busyHours.map((h) => `${h}:00`).join(", ")}
                  </span>
                  <span>
                    <strong>Low Demand:</strong>{" "}
                    {analytics.forecast.lowDemandHours.map((h) => `${h}:00`).join(", ")}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {analytics.locationComparison.map((loc) => (
                    <div
                      key={loc.propertyId}
                      className="flex items-center justify-between rounded-md border border-[var(--border)] px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold">{loc.name}</span>{" "}
                        <span className="text-[var(--text-muted)]">({loc.city})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span>{loc.verifiedOccupancyPercent}% verified occ</span>
                        <span className="font-semibold">${loc.revenue}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
                  Operations Alerts ({analytics.alerts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {analytics.alerts.length === 0 ? (
                  <p className="text-[var(--text-muted)]">
                    No active operational alerts across your properties.
                  </p>
                ) : (
                  analytics.alerts.slice(0, 6).map((a, idx) => (
                    <div
                      key={`${a.code}-${a.propertyId}-${idx}`}
                      className="flex items-start justify-between gap-2 rounded-md border border-[var(--border)] px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold">{a.propertyName}</p>
                        <p className="text-[var(--text-muted)]">{a.message}</p>
                      </div>
                      <Badge
                        variant={
                          a.severity === "HIGH"
                            ? "danger"
                            : a.severity === "MEDIUM"
                              ? "warning"
                              : "outline"
                        }
                      >
                        {a.code}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Bulk Reports Export (CSV & Printable PDF)</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {REPORT_TYPES.map((r) => (
                <div key={r.key} className="flex items-center gap-1 rounded-lg border border-[var(--border)] p-1">
                  <span className="px-2 text-xs font-medium">{r.label}</span>
                  <a
                    href={`/api/v1/provider/reports?type=${r.key}&format=csv&propertyId=${encodeURIComponent(selectedPropertyId)}`}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <Download className="h-3 w-3" />
                    CSV
                  </a>
                  <a
                    href={`/api/v1/provider/reports?type=${r.key}&format=pdf&propertyId=${encodeURIComponent(selectedPropertyId)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-subtle)]"
                  >
                    <FileText className="h-3 w-3" />
                    PDF
                  </a>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}

      {filteredSpaces.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-6 w-6" />}
          title="No spaces to monitor"
          description="Add parking spaces to operate the live occupancy board."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSpaces.map((s) => (
            <Card key={s.id} variant="elevated">
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-lg font-bold text-[var(--text-primary)]">
                      {s.identifier}
                    </span>
                    <p className="text-xs text-[var(--text-muted)]">
                      {s.propertyName} · {s.category}
                    </p>
                  </div>
                  <Badge
                    variant={
                      s.currentState === "AVAILABLE"
                        ? "teal"
                        : s.currentState === "OCCUPIED"
                        ? "warning"
                        : "danger"
                    }
                    dot
                  >
                    {s.currentState}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(["AVAILABLE", "OCCUPIED", "BLOCKED"] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={s.currentState === st ? "primary" : "outline"}
                      onClick={() => setState(s, st)}
                    >
                      {st === "AVAILABLE"
                        ? "Free"
                        : st === "OCCUPIED"
                        ? "Occupy"
                        : "Block"}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
