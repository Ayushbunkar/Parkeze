"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CarFront,
  CreditCard,
  HelpCircle,
  Plus,
  QrCode,
  Star,
  Trash2,
  User,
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
  PageHeader,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  useToast,
} from "@/components/ds";

export interface AccountBooking {
  id: string;
  bookingCode: string;
  propertyId: string;
  propertyName: string;
  address: string;
  vehiclePlate: string;
  startTime: string;
  endTime: string;
  totalAmount: number;
  status:
    | "TEMPORARILY_HELD"
    | "PAYMENT_PENDING"
    | "CONFIRMED"
    | "CHECKED_IN"
    | "CHECKED_OUT"
    | "COMPLETED"
    | "CANCELLED"
    | "EXPIRED"
    | "PAYMENT_FAILED"
    | "REFUND_PENDING"
    | "REFUNDED"
    | "DISPUTED"
    | "NO_SHOW"
    | string;
  qrToken: string | null;
}

export interface AccountVehicle {
  id: string;
  licensePlate: string;
  make: string;
  model: string;
  color: string | null;
  vehicleType: string;
}

export interface AccountSaved {
  propertyId: string;
  name: string;
  address: string;
  hourlyPrice: number;
}

export interface AccountNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AccountTicket {
  id: string;
  subject: string;
  message: string;
  status: string;
}

export function CustomerAccountClient({
  user,
  initialBookings,
  initialVehicles,
  initialSaved,
  notifications,
  initialTickets,
}: {
  user: { name: string; email: string; phone: string | null; role: string };
  initialBookings: AccountBooking[];
  initialVehicles: AccountVehicle[];
  initialSaved: AccountSaved[];
  notifications: AccountNotification[];
  initialTickets: AccountTicket[];
}) {
  const sp = useSearchParams();
  const { toast } = useToast();
  const defaultTab = sp.get("tab") ?? "bookings";

  const [bookings, setBookings] = React.useState(initialBookings);
  const [vehicles, setVehicles] = React.useState(initialVehicles);
  const [tickets, setTickets] = React.useState(initialTickets);

  const [vForm, setVForm] = React.useState({
    licensePlate: "",
    make: "",
    model: "",
    vehicleType: "STANDARD",
  });
  const [tForm, setTForm] = React.useState({ subject: "", message: "" });
  const [rForm, setRForm] = React.useState({
    propertyId: initialBookings[0]?.propertyId ?? "",
    rating: "5",
    comment: "",
  });

  const extendBooking = async (id: string) => {
    const res = await fetch(`/api/v1/bookings/${id}/extend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ additionalMinutes: 60 }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({
        title: "Cannot extend",
        description: json?.error?.message || "Extension unavailable.",
        variant: "error",
      });
      return;
    }
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              endTime: json.data.endTime,
              totalAmount: Number(json.data.totalAmount),
            }
          : b
      )
    );
    toast({ title: "Booking extended by 1 hour", variant: "success" });
  };

  const cancelBooking = async (id: string) => {
    const res = await fetch("/api/v1/customer/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: "CANCELLED" } : b))
      );
      toast({ title: "Booking cancelled", variant: "info" });
    }
  };

  const addVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/customer/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(vForm),
    });
    const json = await res.json();
    if (res.ok) {
      setVehicles((prev) => [json.data, ...prev]);
      setVForm({ licensePlate: "", make: "", model: "", vehicleType: "STANDARD" });
      toast({ title: "Vehicle added", variant: "success" });
    }
  };

  const deleteVehicle = async (id: string) => {
    const res = await fetch(`/api/v1/customer/vehicles?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setVehicles((prev) => prev.filter((v) => v.id !== id));
      toast({ title: "Vehicle removed", variant: "info" });
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/customer/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tForm),
    });
    const json = await res.json();
    if (res.ok) {
      setTickets((prev) => [json.data, ...prev]);
      setTForm({ subject: "", message: "" });
      toast({ title: "Support ticket created", variant: "success" });
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rForm.propertyId) return;
    const res = await fetch("/api/v1/customer/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rForm),
    });
    if (res.ok) {
      setRForm((f) => ({ ...f, comment: "" }));
      toast({ title: "Review submitted", variant: "success" });
    }
  };

  const renderBookingList = (list: AccountBooking[], emptyLabel: string) =>
    list.length === 0 ? (
      <EmptyState
        icon={<CalendarDays className="h-6 w-6" />}
        title={emptyLabel}
        description="Search verified parking locations to make a reservation."
        action={
          <Link href="/customer/search">
            <Button size="sm">Find Parking</Button>
          </Link>
        }
      />
    ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {list.map((b) => (
          <Card key={b.id} variant="elevated">
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-[var(--brand-primary)]">
                    {b.bookingCode}
                  </span>
                  <h3 className="font-semibold text-[var(--text-primary)]">
                    {b.propertyName}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">{b.address}</p>
                </div>
                <Badge variant={b.status === "CANCELLED" ? "danger" : "teal"}>
                  {b.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  {new Date(b.startTime).toLocaleString()} · {b.vehiclePlate}
                </span>
                <span className="font-bold text-[var(--text-primary)]">
                  ${b.totalAmount.toFixed(2)}
                </span>
              </div>
              {b.qrToken && b.status !== "CANCELLED" && (
                <div className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-mono">
                    <QrCode className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                    Pass: {b.qrToken.slice(0, 12)}…
                  </span>
                  {(b.status === "CONFIRMED" ||
                    b.status === "TEMPORARILY_HELD" ||
                    b.status === "CHECKED_IN") && (
                    <div className="flex items-center gap-1.5">
                      {(b.status === "CONFIRMED" || b.status === "CHECKED_IN") && (
                        <Button
                          size="sm"
                          variant="teal"
                          onClick={() => extendBooking(b.id)}
                        >
                          +1h Extend
                        </Button>
                      )}
                      {b.status !== "CHECKED_IN" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => cancelBooking(b.id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );

  const upcoming = bookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "TEMPORARILY_HELD"
  );
  const active = bookings.filter((b) => b.status === "CHECKED_IN");
  const history = bookings.filter(
    (b) => b.status === "COMPLETED" || b.status === "CANCELLED"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Account"
        description="Manage bookings, active parking passes, vehicles, payments, and support."
        breadcrumbs={[
          { label: "Customer", href: "/customer" },
          { label: "My Account" },
        ]}
      />

      <Tabs defaultValue={defaultTab} variant="underline">
        <TabsList>
          <TabsTrigger value="bookings">My Bookings</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="active">Active Parking</TabsTrigger>
          <TabsTrigger value="history">Booking History</TabsTrigger>
          <TabsTrigger value="saved">Saved Parking</TabsTrigger>
          <TabsTrigger value="vehicles">Vehicles</TabsTrigger>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="support">Support Tickets</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>

        <TabsContent value="bookings">
          {renderBookingList(bookings, "No bookings yet")}
        </TabsContent>
        <TabsContent value="upcoming">
          {renderBookingList(upcoming, "No upcoming bookings")}
        </TabsContent>
        <TabsContent value="active">
          {renderBookingList(active, "No active parking sessions")}
        </TabsContent>
        <TabsContent value="history">
          {renderBookingList(history, "No past bookings")}
        </TabsContent>

        <TabsContent value="saved">
          {initialSaved.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-6 w-6" />}
              title="No saved parking lots"
              description="Tap Save Parking on any property page to bookmark it here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {initialSaved.map((s) => (
                <Card key={s.propertyId}>
                  <CardContent className="pt-5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{s.address}</p>
                    </div>
                    <Link href={`/customer/properties/${s.propertyId}`}>
                      <Button size="sm">${s.hourlyPrice.toFixed(2)}/hr</Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="vehicles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Vehicle</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={addVehicle}
                className="grid grid-cols-1 gap-3 sm:grid-cols-4"
              >
                <Input
                  required
                  placeholder="Plate (ONYWV46)"
                  value={vForm.licensePlate}
                  onChange={(e) =>
                    setVForm({ ...vForm, licensePlate: e.target.value })
                  }
                />
                <Input
                  required
                  placeholder="Make (Toyota)"
                  value={vForm.make}
                  onChange={(e) => setVForm({ ...vForm, make: e.target.value })}
                />
                <Input
                  required
                  placeholder="Model (Camry)"
                  value={vForm.model}
                  onChange={(e) => setVForm({ ...vForm, model: e.target.value })}
                />
                <Button type="submit" leftIcon={<Plus className="h-4 w-4" />}>
                  Add Vehicle
                </Button>
              </form>
            </CardContent>
          </Card>

          {vehicles.length === 0 ? (
            <EmptyState
              icon={<CarFront className="h-6 w-6" />}
              title="No saved vehicles"
              description="Add your license plate for faster booking and gate entry."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {vehicles.map((v) => (
                <Card key={v.id}>
                  <CardContent className="pt-5 flex items-center justify-between">
                    <div>
                      <p className="font-mono font-bold">{v.licensePlate}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {v.make} {v.model} · {v.vehicleType}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete vehicle"
                      onClick={() => deleteVehicle(v.id)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--status-danger)]" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="payments">
          {bookings.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title="No payment history"
              description="Receipts for completed and upcoming bookings will appear here."
            />
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <Card key={b.id}>
                  <CardContent className="pt-5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{b.propertyName}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {b.bookingCode} · {new Date(b.startTime).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-bold">${b.totalAmount.toFixed(2)}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="notifications">
          {notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No notifications"
              description="Booking reminders and gate updates will appear here."
            />
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <Card key={n.id}>
                  <CardContent className="pt-5">
                    <p className="font-semibold text-sm">{n.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">{n.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="profile">
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-[var(--brand-primary)]" />
                Driver Profile
              </CardTitle>
              <CardDescription>Verified ParkEazy identity</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Name</p>
                <p className="font-semibold">{user.name}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Email</p>
                <p className="font-semibold">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Phone</p>
                <p className="font-semibold">{user.phone ?? "Not provided"}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Role</p>
                <Badge variant="primary">{user.role}</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Open Support Ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitTicket} className="space-y-3">
                <FormField label="Subject" htmlFor="ct-sub" required>
                  <Input
                    id="ct-sub"
                    required
                    value={tForm.subject}
                    onChange={(e) =>
                      setTForm({ ...tForm, subject: e.target.value })
                    }
                  />
                </FormField>
                <FormField label="Message" htmlFor="ct-msg" required>
                  <Textarea
                    id="ct-msg"
                    required
                    value={tForm.message}
                    onChange={(e) =>
                      setTForm({ ...tForm, message: e.target.value })
                    }
                  />
                </FormField>
                <Button type="submit">Submit Ticket</Button>
              </form>
            </CardContent>
          </Card>

          {tickets.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-6 w-6" />}
              title="No support tickets"
              description="Need help with a booking or refund? Open a ticket above."
            />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <Card key={t.id}>
                  <CardContent className="pt-5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{t.subject}</p>
                      <p className="text-xs text-[var(--text-muted)]">{t.message}</p>
                    </div>
                    <Badge variant="primary">{t.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviews">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Star className="h-4 w-4 text-amber-500" />
                Leave a Property Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              {bookings.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  Complete a parking booking first to leave a review.
                </p>
              ) : (
                <form onSubmit={submitReview} className="space-y-3">
                  <FormField label="Property" htmlFor="rev-prop" required>
                    <Select
                      id="rev-prop"
                      value={rForm.propertyId}
                      onChange={(e) =>
                        setRForm({ ...rForm, propertyId: e.target.value })
                      }
                      options={Array.from(
                        new Map(
                          bookings.map((b) => [b.propertyId, b.propertyName])
                        ).entries()
                      ).map(([value, label]) => ({ value, label }))}
                    />
                  </FormField>
                  <FormField label="Rating" htmlFor="rev-rate" required>
                    <Select
                      id="rev-rate"
                      value={rForm.rating}
                      onChange={(e) =>
                        setRForm({ ...rForm, rating: e.target.value })
                      }
                      options={[
                        { value: "5", label: "5 Stars — Excellent" },
                        { value: "4", label: "4 Stars — Good" },
                        { value: "3", label: "3 Stars — Average" },
                        { value: "2", label: "2 Stars — Fair" },
                        { value: "1", label: "1 Star — Poor" },
                      ]}
                    />
                  </FormField>
                  <FormField label="Comment" htmlFor="rev-com" required>
                    <Textarea
                      id="rev-com"
                      required
                      value={rForm.comment}
                      onChange={(e) =>
                        setRForm({ ...rForm, comment: e.target.value })
                      }
                    />
                  </FormField>
                  <Button type="submit">Submit Review</Button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
