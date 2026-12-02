"use client";

import * as React from "react";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CarFront,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  MapPin,
  MoreVertical,
  ParkingSquare,
  Plus,
  QrCode,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import {
  AppShell,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ChartCard,
  ConfirmDialog,
  DataTable,
  Drawer,
  DropdownMenu,
  EmptyState,
  ErrorState,
  FormField,
  FormSection,
  Icon,
  Input,
  MetricCard,
  Modal,
  PageHeader,
  ParkAreaChart,
  ParkBarChart,
  ParkDonutChart,
  Select,
  SkeletonCard,
  SkeletonMetric,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useToast,
  type ColumnDef,
  type NavGroup,
  type NavItem,
  type NotificationItem,
} from "@/components/ds";

interface SampleFacility {
  id: string;
  name: string;
  zone: string;
  slots: number;
  occupancy: number;
  rate: string;
  evReady: boolean;
  status: "Active" | "Maintenance" | "Full";
}

const SAMPLE_FACILITIES: SampleFacility[] = [
  {
    id: "FAC-101",
    name: "Central City Parking",
    zone: "Downtown Core",
    slots: 540,
    occupancy: 82,
    rate: "$4.25/hr",
    evReady: true,
    status: "Active",
  },
  {
    id: "FAC-102",
    name: "Downtown Parking Hub",
    zone: "Financial District",
    slots: 320,
    occupancy: 94,
    rate: "$4.50/hr",
    evReady: true,
    status: "Full",
  },
  {
    id: "FAC-103",
    name: "Harborview Garage B",
    zone: "Waterfront",
    slots: 210,
    occupancy: 61,
    rate: "$3.50/hr",
    evReady: false,
    status: "Active",
  },
  {
    id: "FAC-104",
    name: "Metro Transit Deck",
    zone: "North Station",
    slots: 480,
    occupancy: 48,
    rate: "$2.75/hr",
    evReady: true,
    status: "Active",
  },
  {
    id: "FAC-105",
    name: "Westside EV Plaza",
    zone: "Tech Park",
    slots: 140,
    occupancy: 0,
    rate: "$5.00/hr",
    evReady: true,
    status: "Maintenance",
  },
  {
    id: "FAC-106",
    name: "Civic Center Underground",
    zone: "Midtown",
    slots: 390,
    occupancy: 74,
    rate: "$4.00/hr",
    evReady: true,
    status: "Active",
  },
];

const REVENUE_SERIES = [
  { month: "Jan", revenue: 18400, target: 16000 },
  { month: "Feb", revenue: 21200, target: 18000 },
  { month: "Mar", revenue: 24900, target: 21000 },
  { month: "Apr", revenue: 23100, target: 22000 },
  { month: "May", revenue: 28600, target: 24000 },
  { month: "Jun", revenue: 32400, target: 26000 },
];

const OCCUPANCY_SERIES = [
  { hour: "06:00", rate: 28 },
  { hour: "09:00", rate: 78 },
  { hour: "12:00", rate: 92 },
  { hour: "15:00", rate: 84 },
  { hour: "18:00", rate: 69 },
  { hour: "21:00", rate: 41 },
];

const BAY_MIX = [
  { name: "Standard", value: 62 },
  { name: "EV Charging", value: 22 },
  { name: "Accessible", value: 10 },
  { name: "Compact", value: 6 },
];

export default function DesignSystemShowcasePage() {
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState("A-05");
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([
    {
      id: "1",
      title: "EV Bay B-12 charging session completed",
      time: "4 mins ago",
      unread: true,
    },
    {
      id: "2",
      title: "Central City Parking reached 80% occupancy",
      time: "22 mins ago",
      unread: true,
    },
    {
      id: "3",
      title: "Monthly payout batch #PKZ-094 settled",
      time: "2 hours ago",
      unread: false,
    },
  ]);

  const navGroups: NavGroup[] = [
    {
      title: "Design System",
      items: [
        {
          id: "overview",
          label: "Overview",
          href: "#tokens",
          icon: <LayoutDashboard className="h-4 w-4" />,
          active: true,
        },
        {
          id: "components",
          label: "UI Primitives",
          href: "#primitives",
          icon: <ParkingSquare className="h-4 w-4" />,
          badge: 20,
        },
        {
          id: "data",
          label: "Tables & Charts",
          href: "#data-viz",
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          id: "forms",
          label: "Forms & States",
          href: "#forms-states",
          icon: <SlidersHorizontal className="h-4 w-4" />,
        },
      ],
    },
    {
      title: "Platform Surfaces",
      items: [
        {
          id: "facilities",
          label: "Facilities",
          href: "#data-viz",
          icon: <Building2 className="h-4 w-4" />,
        },
        {
          id: "gate",
          label: "Gate Console",
          href: "#mobile-preview",
          icon: <QrCode className="h-4 w-4" />,
          badge: "Live",
        },
        {
          id: "staff",
          label: "Staff & RBAC",
          href: "#tokens",
          icon: <Users className="h-4 w-4" />,
        },
      ],
    },
  ];

  const mobileNavItems: NavItem[] = [
    {
      id: "m-home",
      label: "Tokens",
      href: "#tokens",
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: true,
    },
    {
      id: "m-ui",
      label: "Primitives",
      href: "#primitives",
      icon: <ParkingSquare className="h-4 w-4" />,
    },
    {
      id: "m-data",
      label: "Analytics",
      href: "#data-viz",
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: "m-forms",
      label: "Forms",
      href: "#forms-states",
      icon: <SlidersHorizontal className="h-4 w-4" />,
    },
  ];

  const columns: ColumnDef<SampleFacility>[] = [
    {
      key: "name",
      header: "Facility",
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{r.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{r.zone}</p>
        </div>
      ),
    },
    {
      key: "slots",
      header: "Total Bays",
      sortable: true,
      align: "right",
      sortValue: (r) => r.slots,
      render: (r) => <span className="font-mono text-xs">{r.slots}</span>,
    },
    {
      key: "occupancy",
      header: "Occupancy",
      sortable: true,
      sortValue: (r) => r.occupancy,
      render: (r) => (
        <div className="flex items-center gap-2 justify-end sm:justify-start">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--brand-primary)]"
              style={{ width: `${r.occupancy}%` }}
            />
          </div>
          <span className="text-xs font-medium">{r.occupancy}%</span>
        </div>
      ),
    },
    {
      key: "rate",
      header: "Hourly Rate",
      render: (r) => <span className="font-medium">{r.rate}</span>,
    },
    {
      key: "evReady",
      header: "EV",
      render: (r) =>
        r.evReady ? (
          <Badge variant="teal" dot>
            EV Ready
          </Badge>
        ) : (
          <Badge variant="outline">Standard</Badge>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge
          variant={
            r.status === "Active"
              ? "success"
              : r.status === "Full"
              ? "warning"
              : "danger"
          }
          dot
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <DropdownMenu
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Actions for ${r.name}`}>
              <MoreVertical className="h-4 w-4" />
            </Button>
          }
          items={[
            {
              id: "inspect",
              label: "Inspect Bay Layout",
              icon: <MapPin className="h-4 w-4" />,
              onClick: () =>
                toast({
                  title: `Inspecting ${r.name}`,
                  description: `${r.slots} bays configured in ${r.zone}.`,
                  variant: "info",
                }),
            },
            {
              id: "disable",
              label: "Disable Facility",
              icon: <Trash2 className="h-4 w-4" />,
              danger: true,
              dividerBefore: true,
              onClick: () => setConfirmOpen(true),
            },
          ]}
        />
      ),
    },
  ];

  const rightPanel = (
    <div className="space-y-5">
      <Card variant="elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
            Contextual Panel
          </CardTitle>
          <CardDescription>
            Optional desktop right-rail for live bay telemetry or quick actions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">Active Theme</span>
              <Badge variant="teal">Light / Dark / System</Badge>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Zero-flash hydration via <code className="text-[var(--brand-primary)]">color-scheme</code> and persistent <code className="text-[var(--brand-primary)]">localStorage</code>.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setDrawerOpen(true)}
          >
            Open Responsive Drawer
          </Button>
        </CardContent>
      </Card>

      <Card id="mobile-preview" variant="elevated">
        <CardHeader>
          <CardTitle className="text-sm">Mobile Bay Picker Preview</CardTitle>
          <CardDescription>Customer-facing 1st Floor slot selector</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {["A-01", "A-03", "A-05", "A-06"].map((slot) => {
            const selected = selectedSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`flex w-full items-center justify-between rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer ${
                  selected
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold"
                    : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span>{slot}</span>
                <Badge variant={selected ? "primary" : "teal"}>
                  {selected ? "Selected" : "Available"}
                </Badge>
              </button>
            );
          })}
        </CardContent>
        <CardFooter>
          <Button
            variant="primary"
            className="w-full"
            onClick={() =>
              toast({
                title: `Bay ${selectedSlot} selected`,
                description: "Ready to proceed to booking confirmation.",
                variant: "success",
              })
            }
          >
            Book Bay {selectedSlot}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );

  return (
    <AppShell
      navGroups={navGroups}
      mobileNavItems={mobileNavItems}
      notifications={notifications}
      onMarkAllRead={() =>
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
      }
      user={{
        name: "Alex Sterling",
        role: "Platform Architect",
        email: "alex@parkeazy.app",
      }}
      rightPanel={rightPanel}
    >
      <div className="space-y-10">
        <PageHeader
          title="ParkEazy Design System"
          description="Unified tokens, accessible primitives, and responsive layouts for Light and Deep-Navy Dark modes."
          breadcrumbs={[
            { label: "Design System", href: "#tokens" },
            { label: "Foundation v1.0" },
          ]}
          actions={
            <>
              <Button
                variant="outline"
                onClick={() => setDrawerOpen(true)}
                leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              >
                Inspector Drawer
              </Button>
              <Button
                variant="primary"
                onClick={() => setModalOpen(true)}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                New Facility Modal
              </Button>
            </>
          }
        />

        {/* 1-6. Tokens: Colors, Typography, Spacing, Radii, Shadows, Icons */}
        <section id="tokens" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-h2 text-[var(--text-primary)]">
              1. Color, Typography & Elevation Tokens
            </h2>
            <Badge variant="primary">Phase 1 Foundation</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Primary Action"
              value="Mobility Blue"
              subtitle="--brand-primary"
              trend={{ value: "AA Contrast", direction: "up" }}
              icon={<Icon icon={CarFront} size="md" />}
              accent="blue"
            />
            <MetricCard
              title="Status Accent"
              value="EV Teal"
              subtitle="--brand-teal"
              trend={{ value: "Live Ready", direction: "up" }}
              icon={<Icon icon={Zap} size="md" />}
              accent="teal"
            />
            <MetricCard
              title="Active Bays"
              value="1,890"
              subtitle="Across 6 demo hubs"
              trend={{ value: "+12.4%", direction: "up" }}
              icon={<Icon icon={ParkingSquare} size="md" />}
              accent="blue"
            />
            <MetricCard
              title="Gate Uptime"
              value="99.98%"
              subtitle="QR & LPR Sync"
              trend={{ value: "Nominal", direction: "neutral" }}
              icon={<Icon icon={Shield} size="md" />}
              accent="teal"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Color Swatches & Typography Scale</CardTitle>
              <CardDescription>
                White/soft-grey light surfaces and deep-navy elevated dark surfaces.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { name: "Canvas", css: "bg-[var(--bg-canvas)] border" },
                  { name: "Surface", css: "bg-[var(--bg-surface)] border" },
                  { name: "Elevated", css: "bg-[var(--bg-surface-elevated)] border" },
                  { name: "Primary Blue", css: "bg-[var(--brand-primary)] text-white" },
                  { name: "Teal Accent", css: "bg-[var(--brand-teal)] text-white" },
                  { name: "Danger", css: "bg-[var(--status-danger)] text-white" },
                ].map((s) => (
                  <div
                    key={s.name}
                    className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-2"
                  >
                    <div
                      className={`h-12 w-full rounded-[var(--radius-sm)] border-[var(--border-default)] ${s.css}`}
                    />
                    <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
                      {s.name}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
                <p className="text-display">Display — ParkEazy</p>
                <p className="text-h1">Heading 1 — Facility Overview</p>
                <p className="text-h2">Heading 2 — Live Occupancy</p>
                <p className="text-h3">Heading 3 — Bay Assignment</p>
                <p className="text-body text-[var(--text-secondary)]">
                  Body — Clean readable slate typography in both themes.
                </p>
                <p className="text-caption font-mono text-[var(--text-muted)]">
                  Caption / Mono — PKZ-849201 · 1st Floor · Bay A-05
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 7-12, 15. Buttons, Badges, Tabs, Modals, Toasts */}
        <section id="primitives" className="space-y-4">
          <h2 className="text-h2 text-[var(--text-primary)]">
            2. Interactive Primitives, Tabs & Overlays
          </h2>

          <Card>
            <CardContent className="pt-5">
              <Tabs defaultValue="buttons" variant="pill">
                <TabsList>
                  <TabsTrigger value="buttons">Buttons & Badges</TabsTrigger>
                  <TabsTrigger value="overlays">Modals & Toasts</TabsTrigger>
                  <TabsTrigger value="cards">Facility Card</TabsTrigger>
                </TabsList>

                <TabsContent value="buttons" className="space-y-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="primary">Primary Blue</Button>
                    <Button variant="teal" leftIcon={<Zap className="h-4 w-4" />}>
                      EV Teal Action
                    </Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="danger">Danger</Button>
                    <Button variant="primary" isLoading>
                      Loading
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge variant="default">Default</Badge>
                    <Badge variant="primary" dot>
                      Reserved
                    </Badge>
                    <Badge variant="teal" dot>
                      EV Charging Available
                    </Badge>
                    <Badge variant="success">Completed</Badge>
                    <Badge variant="warning">Expiring Soon</Badge>
                    <Badge variant="danger">Overstay</Badge>
                    <Badge variant="outline">24/7 Access</Badge>
                  </div>
                </TabsContent>

                <TabsContent value="overlays" className="space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={() => setModalOpen(true)}>
                      Open Native Modal
                    </Button>
                    <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                      Confirm Dialog
                    </Button>
                    <Button
                      variant="teal"
                      onClick={() =>
                        toast({
                          title: "Booking Confirmed",
                          description: "Bay A-05 at Central City Parking is reserved.",
                          variant: "success",
                        })
                      }
                    >
                      Success Toast
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        toast({
                          title: "Payment Gateway Timeout",
                          description: "Please retry confirming your reservation.",
                          variant: "error",
                        })
                      }
                    >
                      Error Toast
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="cards">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Card variant="interactive">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <Badge variant="teal" dot>
                            540 places available
                          </Badge>
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            $4.25/hr
                          </span>
                        </div>
                        <CardTitle className="mt-2">Central City Parking</CardTitle>
                        <CardDescription>
                          245 W 46th St, New York · 0.4 mi away
                        </CardDescription>
                      </CardHeader>
                      <CardFooter>
                        <span className="text-xs text-[var(--text-muted)]">
                          Covered · CCTV · EV Fast Charge
                        </span>
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                        >
                          Book a Place
                        </Button>
                      </CardFooter>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>

        {/* 13-14, 17. DataTable, Pagination & Charts */}
        <section id="data-viz" className="space-y-4">
          <h2 className="text-h2 text-[var(--text-primary)]">
            3. Responsive Data Table & Theme-Aware Charts
          </h2>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <ChartCard
              title="Revenue Overview"
              description="Monthly parking & EV charging revenue vs target"
              className="lg:col-span-7"
              action={<Badge variant="teal">+18.4% YoY</Badge>}
            >
              <ParkBarChart
                data={REVENUE_SERIES}
                xKey="month"
                series={[
                  { key: "revenue", label: "Revenue ($)", colorVar: "var(--chart-1)" },
                  { key: "target", label: "Target ($)", colorVar: "var(--chart-2)" },
                ]}
              />
            </ChartCard>

            <ChartCard
              title="Bay Mix Distribution"
              description="Inventory breakdown across active facilities"
              className="lg:col-span-5"
            >
              <ParkDonutChart data={BAY_MIX} />
            </ChartCard>
          </div>

          <ChartCard
            title="Hourly Occupancy Curve"
            description="Average utilization across downtown hubs"
            action={
              <Badge variant="primary" dot>
                <Activity className="h-3 w-3" /> Live Telemetry
              </Badge>
            }
          >
            <ParkAreaChart
              data={OCCUPANCY_SERIES}
              xKey="hour"
              yKey="rate"
              label="Occupancy %"
            />
          </ChartCard>

          <DataTable
            data={SAMPLE_FACILITIES}
            columns={columns}
            keyExtractor={(r) => r.id}
            caption="ParkEazy demo parking facilities"
            searchPlaceholder="Search facilities or zones..."
            searchFilter={(r, q) =>
              r.name.toLowerCase().includes(q) || r.zone.toLowerCase().includes(q)
            }
            pageSize={4}
            toolbarActions={
              <Button size="sm" variant="outline" leftIcon={<CalendarClock className="h-3.5 w-3.5" />}>
                Export CSV
              </Button>
            }
          />
        </section>

        {/* 8-9, 18-20. Forms, Skeletons, Empty & Error States */}
        <section id="forms-states" className="space-y-4">
          <h2 className="text-h2 text-[var(--text-primary)]">
            4. Form Sections, Skeletons, Empty & Error States
          </h2>

          <Card>
            <CardContent className="pt-6 space-y-8">
              <FormSection
                title="Facility Configuration"
                description="Responsive two-column desktop layout that collapses cleanly on mobile."
              >
                <FormField label="Facility Name" htmlFor="fac-name" required>
                  <Input id="fac-name" placeholder="e.g. Central City Parking" />
                </FormField>
                <FormField label="Primary Zone" htmlFor="fac-zone" required>
                  <Select
                    id="fac-zone"
                    defaultValue="downtown"
                    options={[
                      { value: "downtown", label: "Downtown Core" },
                      { value: "airport", label: "Airport Terminal" },
                      { value: "transit", label: "Metro Transit" },
                    ]}
                  />
                </FormField>
                <FormField
                  label="Hourly Rate (USD)"
                  htmlFor="fac-rate"
                  helperText="Base rate before dynamic peak multipliers."
                >
                  <Input id="fac-rate" type="number" defaultValue="4.25" />
                </FormField>
                <FormField
                  label="Support Contact"
                  htmlFor="fac-err"
                  error="Please enter a valid operations email."
                >
                  <Input
                    id="fac-err"
                    hasError
                    defaultValue="invalid-email"
                  />
                </FormField>
                <div className="sm:col-span-2">
                  <FormField label="Entry Instructions" htmlFor="fac-notes">
                    <Textarea
                      id="fac-notes"
                      placeholder="Enter gate access instructions for drivers..."
                    />
                  </FormField>
                </div>
              </FormSection>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SkeletonMetric />
            <SkeletonCard />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <EmptyState
              title="No active reservations"
              description="Drivers who book a bay at this facility will appear here in real time."
              action={
                <Button size="sm" variant="primary" leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                  Create Test Booking
                </Button>
              }
            />
            <ErrorState
              code="ERR_GATE_SYNC_503"
              onRetry={() =>
                toast({
                  title: "Reconnecting to gate controller...",
                  variant: "info",
                })
              }
            />
          </div>
        </section>
      </div>

      {/* Modal, ConfirmDialog & Drawer */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Parking Facility"
        description="Uses native <dialog> with showModal(), Esc support, and scroll containment."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                toast({
                  title: "Draft saved",
                  description: "Facility added to onboarding queue.",
                  variant: "success",
                });
              }}
            >
              Save Draft
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Facility Name" htmlFor="modal-fac-name" required>
            <Input id="modal-fac-name" placeholder="Westside EV Plaza" autoFocus />
          </FormField>
          <FormField label="City / Region" htmlFor="modal-fac-city">
            <Input id="modal-fac-city" placeholder="New York, USA" />
          </FormField>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast({
            title: "Facility paused",
            description: "New reservations are temporarily disabled.",
            variant: "warning",
          });
        }}
        title="Disable this facility?"
        description="Active drivers already checked in can still exit, but new bookings will be blocked until re-enabled."
        confirmLabel="Disable Facility"
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Design System Inspector"
        description="Responsive slide-over drawer for mobile & desktop"
        footer={
          <Button className="w-full" onClick={() => setDrawerOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <p>
            This drawer adapts to mobile viewports without horizontal overflow and
            supports <kbd className="rounded border px-1 py-0.5 text-xs">Esc</kbd> or
            backdrop dismissal.
          </p>
          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] p-3.5">
            <p className="font-semibold text-[var(--text-primary)]">
              Verified Surfaces
            </p>
            <ul className="mt-2 list-disc pl-4 space-y-1 text-xs">
              <li>Light mode: white & soft-grey surfaces, navy/slate text</li>
              <li>Dark mode: deep navy canvas, distinct elevated cards</li>
              <li>Blue primary actions & Teal status accents</li>
            </ul>
          </div>
        </div>
      </Drawer>
    </AppShell>
  );
}
