"use client";

import * as React from "react";
import {
  AlertTriangle,
  Camera,
  CarFront,
  CheckCircle2,
  Clock,
  KeyRound,
  LogIn,
  LogOut,
  QrCode,
  ShieldAlert,
} from "lucide-react";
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
  MetricCard,
  PageHeader,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useToast,
} from "@/components/ds";

export interface GateEventItem {
  id: string;
  bookingCode: string;
  vehiclePlate: string;
  eventType: string;
  verificationMethod: string;
  overtimeAmount: number;
  occurredAt: string;
}

export interface AttendantBookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  vehiclePlate: string;
  propertyName: string;
  spaceIdentifier: string;
  startTime: string;
  endTime: string;
  status: string;
}

export interface IncidentItem {
  id: string;
  category: string;
  severity: string;
  vehiclePlate: string | null;
  description: string;
  status: string;
  createdAt: string;
}

interface VerifiedPassResult {
  booking: {
    id: string;
    bookingCode: string;
    customerName: string;
    vehiclePlate: string;
    vehicleType: string | null;
    propertyId: string;
    propertyName: string;
    spaceIdentifier: string;
    startTime: string;
    endTime: string;
    status: string;
    totalAmount: number;
  };
  entryCheck: { allowed: boolean; code?: string; message?: string };
  canCheckOut: boolean;
  overtimePreview: {
    rawOvertimeMinutes: number;
    billableMinutes: number;
    overtimeAmount: number;
  } | null;
}

export function AttendantConsoleClient({
  properties,
  kpis,
  activeBookings,
  recentEvents,
  initialIncidents,
}: {
  properties: { id: string; name: string }[];
  kpis: {
    todaysArrivals: number;
    expectedDepartures: number;
    activeParking: number;
    lateDepartures: number;
  };
  activeBookings: AttendantBookingRow[];
  recentEvents: GateEventItem[];
  initialIncidents: IncidentItem[];
}) {
  const { toast } = useToast();
  const [selectedPropertyId, setSelectedPropertyId] = React.useState(
    properties[0]?.id ?? ""
  );
  const [qrInput, setQrInput] = React.useState("");
  const [pinInput, setPinInput] = React.useState("");
  const [verifying, setVerifying] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [verified, setVerified] = React.useState<VerifiedPassResult | null>(
    null
  );
  const [events, setEvents] = React.useState(recentEvents);
  const [incidents, setIncidents] = React.useState(initialIncidents);
  const [cameraActive, setCameraActive] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const [incForm, setIncForm] = React.useState({
    propertyId: properties[0]?.id ?? "",
    vehiclePlate: "",
    category: "UNAUTHORIZED_VEHICLE",
    severity: "MEDIUM",
    description: "",
  });

  const verifyPass = async (payload: { qrToken?: string; pinOrCode?: string }) => {
    setVerifying(true);
    try {
      const res = await fetch("/api/v1/attendant/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          propertyId: selectedPropertyId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setVerified(null);
        toast({
          title: "Pass not valid",
          description: json?.error?.message || "Could not verify pass.",
          variant: "error",
        });
        return;
      }
      setVerified(json.data);
    } finally {
      setVerifying(false);
    }
  };

  const startCameraScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      toast({
        title: "Camera ready",
        description:
          "Point camera at QR pass or paste token below if BarcodeDetector is unsupported.",
        variant: "info",
      });
    } catch {
      toast({
        title: "Camera unavailable",
        description: "Use the 6-digit PIN or paste the QR token manually.",
        variant: "warning",
      });
    }
  };

  const handleCheckIn = async () => {
    if (!verified) return;
    setActionBusy(true);
    try {
      const res = await fetch("/api/v1/attendant/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: verified.booking.id,
          propertyId: selectedPropertyId || undefined,
          verificationMethod: qrInput ? "QR" : "PIN",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Entry denied",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      toast({
        title: `Checked In: ${verified.booking.vehiclePlate}`,
        description: `Bay ${verified.booking.spaceIdentifier} marked occupied.`,
        variant: "success",
      });
      setEvents((prev) => [
        {
          id: json.data.event.id,
          bookingCode: verified.booking.bookingCode,
          vehiclePlate: verified.booking.vehiclePlate,
          eventType: "CHECK_IN",
          verificationMethod: qrInput ? "QR" : "PIN",
          overtimeAmount: 0,
          occurredAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setVerified(null);
      setQrInput("");
      setPinInput("");
    } finally {
      setActionBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!verified) return;
    setActionBusy(true);
    try {
      const res = await fetch("/api/v1/attendant/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: verified.booking.id,
          overtimePaid: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Exit failed",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      const ot = Number(json.data.overtime?.overtimeAmount ?? 0);
      toast({
        title: `Checked Out: ${verified.booking.vehiclePlate}`,
        description:
          ot > 0
            ? `Overtime collected: $${ot.toFixed(2)}. Space released.`
            : "Completed within grace period. Space released.",
        variant: "success",
      });
      setEvents((prev) => [
        {
          id: json.data.event.id,
          bookingCode: verified.booking.bookingCode,
          vehiclePlate: verified.booking.vehiclePlate,
          eventType: "CHECK_OUT",
          verificationMethod: "MANUAL",
          overtimeAmount: ot,
          occurredAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setVerified(null);
    } finally {
      setActionBusy(false);
    }
  };

  const submitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/attendant/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(incForm),
    });
    const json = await res.json();
    if (res.ok) {
      setIncidents((prev) => [json.data, ...prev]);
      setIncForm((f) => ({ ...f, vehiclePlate: "", description: "" }));
      toast({ title: "Incident report logged", variant: "warning" });
    }
  };

  const checkIns = events.filter((e) => e.eventType === "CHECK_IN");
  const checkOuts = events.filter((e) => e.eventType === "CHECK_OUT");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendant Gate Console"
        description="Fast QR & PIN pass verification, vehicle entry/exit, and incident reporting."
        breadcrumbs={[{ label: "Attendant" }, { label: "Gate Console" }]}
        actions={
          properties.length > 0 ? (
            <Select
              aria-label="Active gate property"
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="w-56"
              options={[
                { value: "", label: "All Assigned Properties" },
                ...properties.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          ) : undefined
        }
      />

      {/* Staff Dashboard KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          title="Today's Arrivals"
          value={kpis.todaysArrivals}
          icon={<LogIn className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Expected Departures"
          value={kpis.expectedDepartures}
          icon={<LogOut className="h-4 w-4" />}
          accent="teal"
        />
        <MetricCard
          title="Active Parking"
          value={kpis.activeParking}
          icon={<CarFront className="h-4 w-4" />}
          accent="blue"
        />
        <MetricCard
          title="Late Departures"
          value={kpis.lateDepartures}
          icon={<Clock className="h-4 w-4" />}
          accent={kpis.lateDepartures > 0 ? "neutral" : "teal"}
        />
      </div>

      <Tabs defaultValue="scanner" variant="pill">
        <TabsList>
          <TabsTrigger value="scanner">QR & PIN Gate</TabsTrigger>
          <TabsTrigger value="active">Active & Late</TabsTrigger>
          <TabsTrigger value="checkins">Check-Ins ({checkIns.length})</TabsTrigger>
          <TabsTrigger value="checkouts">Check-Outs ({checkOuts.length})</TabsTrigger>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
        </TabsList>

        <TabsContent value="scanner" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* QR Scanner + Manual PIN */}
            <Card variant="elevated" className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <QrCode className="h-5 w-5 text-[var(--brand-primary)]" />
                  Scan QR or Enter PIN
                </CardTitle>
                <CardDescription>
                  Server-side anti-replay verification for every entry and exit.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={startCameraScan}
                    leftIcon={<Camera className="h-5 w-5 text-[var(--brand-primary)]" />}
                  >
                    {cameraActive ? "Camera Active" : "Open Camera QR Scanner"}
                  </Button>
                  {cameraActive && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="h-44 w-full rounded-[var(--radius-md)] bg-black object-cover"
                    />
                  )}
                </div>

                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <FormField label="QR Pass Token" htmlFor="gate-qr">
                    <div className="flex gap-2">
                      <Input
                        id="gate-qr"
                        placeholder="Paste signed QR token..."
                        value={qrInput}
                        onChange={(e) => setQrInput(e.target.value)}
                      />
                      <Button
                        type="button"
                        isLoading={verifying}
                        onClick={() => verifyPass({ qrToken: qrInput })}
                      >
                        Verify
                      </Button>
                    </div>
                  </FormField>
                </div>

                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <FormField
                    label="Manual Fallback: 6-Digit PIN or Booking Code"
                    htmlFor="gate-pin"
                  >
                    <div className="flex gap-2">
                      <Input
                        id="gate-pin"
                        placeholder="e.g. 482910 or PKZ-849201"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        leftElement={<KeyRound className="h-4 w-4" />}
                      />
                      <Button
                        type="button"
                        variant="teal"
                        isLoading={verifying}
                        onClick={() => verifyPass({ pinOrCode: pinInput })}
                      >
                        Lookup
                      </Button>
                    </div>
                  </FormField>
                </div>
              </CardContent>
            </Card>

            {/* Verification Result & Action Card */}
            <Card variant="elevated" className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">Verification Result</CardTitle>
                <CardDescription>
                  Confirm driver, vehicle plate, and timing before opening gate.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!verified ? (
                  <EmptyState
                    icon={<QrCode className="h-6 w-6" />}
                    title="Ready to verify"
                    description="Scan a driver's QR pass or enter their 6-digit PIN."
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-[var(--brand-primary)]">
                        {verified.booking.bookingCode}
                      </span>
                      <Badge variant="teal">{verified.booking.status}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-muted)] p-3.5 text-xs">
                      <div>
                        <span className="text-[var(--text-muted)]">Customer</span>
                        <p className="font-semibold text-[var(--text-primary)]">
                          {verified.booking.customerName}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Vehicle Plate</span>
                        <p className="font-mono font-bold text-[var(--text-primary)]">
                          {verified.booking.vehiclePlate}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Property</span>
                        <p className="font-semibold text-[var(--text-primary)]">
                          {verified.booking.propertyName}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Space</span>
                        <p className="font-mono font-bold text-[var(--brand-teal)]">
                          {verified.booking.spaceIdentifier}
                        </p>
                      </div>
                    </div>

                    {!verified.entryCheck.allowed && !verified.canCheckOut && (
                      <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--status-danger-soft)] p-3 text-xs font-medium text-[var(--status-danger)]">
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                        {verified.entryCheck.message}
                      </div>
                    )}

                    {verified.canCheckOut && verified.overtimePreview && (
                      <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 text-xs space-y-1">
                        <p className="font-semibold">Exit & Overtime Check</p>
                        <p className="text-[var(--text-muted)]">
                          Billable overtime:{" "}
                          {verified.overtimePreview.billableMinutes} mins · Extra
                          charge:{" "}
                          <strong>
                            ${verified.overtimePreview.overtimeAmount.toFixed(2)}
                          </strong>
                        </p>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <Button
                        size="lg"
                        className="flex-1"
                        disabled={!verified.entryCheck.allowed}
                        isLoading={actionBusy}
                        onClick={handleCheckIn}
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      >
                        Mark Vehicle Entry
                      </Button>
                      <Button
                        size="lg"
                        variant="teal"
                        className="flex-1"
                        disabled={!verified.canCheckOut}
                        isLoading={actionBusy}
                        onClick={handleCheckOut}
                        leftIcon={<LogOut className="h-4 w-4" />}
                      >
                        Mark Vehicle Exit
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="active">
          {activeBookings.length === 0 ? (
            <EmptyState
              title="No active vehicles inside"
              description="Checked-in vehicles will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeBookings.map((b) => (
                <Card key={b.id}>
                  <CardContent className="pt-5 flex items-center justify-between">
                    <div>
                      <p className="font-mono font-bold">{b.vehiclePlate}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {b.customerName} · Bay {b.spaceIdentifier} ·{" "}
                        {b.propertyName}
                      </p>
                    </div>
                    <Badge variant="primary">{b.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="checkins">
          {checkIns.length === 0 ? (
            <EmptyState
              title="No check-ins recorded yet"
              description="Verified vehicle entries will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {checkIns.map((e) => (
                <Card key={e.id}>
                  <CardContent className="pt-4 flex items-center justify-between text-xs">
                    <span>
                      <strong>{e.vehiclePlate}</strong> ({e.bookingCode}) via{" "}
                      {e.verificationMethod}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {new Date(e.occurredAt).toLocaleString()}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="checkouts">
          {checkOuts.length === 0 ? (
            <EmptyState
              title="No check-outs recorded yet"
              description="Completed vehicle exits and overtime settlements will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {checkOuts.map((e) => (
                <Card key={e.id}>
                  <CardContent className="pt-4 flex items-center justify-between text-xs">
                    <span>
                      <strong>{e.vehiclePlate}</strong> ({e.bookingCode}) ·
                      Overtime: ${e.overtimeAmount.toFixed(2)}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {new Date(e.occurredAt).toLocaleString()}
                    </span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="incidents" className="space-y-6">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" />
                Report Gate / Lot Incident
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitIncident} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <FormField label="Property" htmlFor="inc-prop" required>
                    <Select
                      id="inc-prop"
                      value={incForm.propertyId}
                      onChange={(e) =>
                        setIncForm({ ...incForm, propertyId: e.target.value })
                      }
                      options={properties.map((p) => ({
                        value: p.id,
                        label: p.name,
                      }))}
                    />
                  </FormField>
                  <FormField label="Category" htmlFor="inc-cat" required>
                    <Select
                      id="inc-cat"
                      value={incForm.category}
                      onChange={(e) =>
                        setIncForm({ ...incForm, category: e.target.value })
                      }
                      options={[
                        { value: "UNAUTHORIZED_VEHICLE", label: "Unauthorized Vehicle" },
                        { value: "DAMAGE", label: "Property / Vehicle Damage" },
                        { value: "GATE_MALFUNCTION", label: "Gate Malfunction" },
                        { value: "OVERSTAY_DISPUTE", label: "Overstay Dispute" },
                        { value: "OTHER", label: "Other" },
                      ]}
                    />
                  </FormField>
                  <FormField label="Vehicle Plate (Optional)" htmlFor="inc-plate">
                    <Input
                      id="inc-plate"
                      placeholder="ABC123"
                      value={incForm.vehiclePlate}
                      onChange={(e) =>
                        setIncForm({ ...incForm, vehiclePlate: e.target.value })
                      }
                    />
                  </FormField>
                </div>
                <FormField label="Description" htmlFor="inc-desc" required>
                  <Textarea
                    id="inc-desc"
                    required
                    placeholder="Describe the incident..."
                    value={incForm.description}
                    onChange={(e) =>
                      setIncForm({ ...incForm, description: e.target.value })
                    }
                  />
                </FormField>
                <Button type="submit" variant="danger">
                  Log Incident Report
                </Button>
              </form>
            </CardContent>
          </Card>

          {incidents.length > 0 && (
            <div className="space-y-2.5">
              {incidents.map((inc) => (
                <Card key={inc.id}>
                  <CardContent className="pt-4 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <Badge variant="warning">{inc.category}</Badge>
                      <p className="mt-1.5 text-[var(--text-primary)]">
                        {inc.description}
                      </p>
                    </div>
                    <Badge variant="outline">{inc.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
