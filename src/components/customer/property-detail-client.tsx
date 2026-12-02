"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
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
  PageHeader,
  Select,
  useToast,
} from "@/components/ds";
import { calculateBookingQuote } from "@/lib/search-engine";

export interface PropertyDetailData {
  id: string;
  name: string;
  category: string;
  description: string | null;
  verificationStatus: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  photos: string[];
  amenities: string[];
  accessInstructions: string | null;
  availableCapacity: number;
  hourlyPrice: number;
  dailyPrice: number;
  cancellationPolicy: string;
  vehicleCategoryRates: Record<string, number>;
  parkingTypes: string[];
  reviews: {
    id: string;
    customerName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
  isSaved: boolean;
}

export function PropertyDetailClient({
  property,
  savedVehicles,
}: {
  property: PropertyDetailData;
  savedVehicles: { licensePlate: string; vehicleType: string }[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [saved, setSaved] = React.useState(property.isSaved);
  const [vehicleType, setVehicleType] = React.useState(
    savedVehicles[0]?.vehicleType ?? "STANDARD"
  );
  const [vehiclePlate, setVehiclePlate] = React.useState(
    savedVehicles[0]?.licensePlate ?? ""
  );
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = React.useState("09:00");
  const [durationMinutes, setDurationMinutes] = React.useState(120);
  const [discountCode, setDiscountCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const startIso = `${date}T${startTime}`;
  const startDateObj = new Date(startIso);
  const endDateObj = new Date(startDateObj.getTime() + durationMinutes * 60000);

  const hourlyRate = Number(
    property.vehicleCategoryRates[vehicleType] ?? property.hourlyPrice
  );
  const discountAmount =
    discountCode.trim().toUpperCase() === "PARKEAZY10" ? 2.0 : 0;

  const quote = calculateBookingQuote({
    hourlyPrice: hourlyRate,
    dailyPrice: property.dailyPrice,
    durationMinutes,
    discountAmount,
  });

  const toggleSave = async () => {
    const res = await fetch("/api/v1/customer/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId: property.id }),
    });
    const json = await res.json();
    if (res.ok) {
      setSaved(Boolean(json?.data?.saved));
      toast({
        title: json?.data?.saved
          ? "Saved to your parking list"
          : "Removed from saved",
        variant: "info",
      });
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/customer/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property.id,
          vehiclePlate,
          vehicleType,
          startTime: startDateObj.toISOString(),
          durationMinutes,
          discountCode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Booking failed",
          description: json?.error?.message || "Unable to reserve space.",
          variant: "error",
        });
        return;
      }

      toast({
        title: `Booking Confirmed (${json.data.bookingCode})`,
        description: "Your QR entry pass is ready in My Account.",
        variant: "success",
      });
      router.push("/customer/account?tab=bookings");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={property.name}
        description={`${property.addressLine1}, ${property.city}, ${property.state} ${property.postalCode}`}
        breadcrumbs={[
          { label: "Customer", href: "/customer" },
          { label: "Search", href: "/customer/search" },
          { label: property.name },
        ]}
        actions={
          <Button
            variant={saved ? "teal" : "outline"}
            onClick={toggleSave}
            leftIcon={<Bookmark className="h-4 w-4" />}
          >
            {saved ? "Saved" : "Save Parking"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Property Details */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="overflow-hidden">
            <div className="h-56 bg-[var(--bg-surface-muted)] flex items-center justify-center">
              {property.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={property.photos[0]}
                  alt={property.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <MapPin className="h-10 w-10 text-[var(--text-subtle)]" />
              )}
            </div>
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="teal" dot>
                  <ShieldCheck className="h-3 w-3" />{" "}
                  {property.verificationStatus}
                </Badge>
                <Badge variant="primary">{property.category}</Badge>
                <Badge variant="outline">
                  {property.availableCapacity} spaces available
                </Badge>
              </div>
              {property.description && (
                <p className="text-sm text-[var(--text-secondary)]">
                  {property.description}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface-muted)] p-3">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Parking Types
                  </p>
                  <p className="mt-1 text-[var(--text-muted)]">
                    {property.parkingTypes.join(", ") || "Standard"}
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface-muted)] p-3">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Operating Hours
                  </p>
                  <p className="mt-1 text-[var(--text-muted)]">
                    Open 24/7 · Coordinates: {property.latitude.toFixed(4)},{" "}
                    {property.longitude.toFixed(4)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Amenities
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {property.amenities.map((a) => (
                    <Badge key={a} variant="default">
                      {a}
                    </Badge>
                  ))}
                </div>
              </div>
              {property.accessInstructions && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3.5 text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Entry Instructions
                  </p>
                  <p className="mt-1 text-[var(--text-muted)]">
                    {property.accessInstructions}
                  </p>
                </div>
              )}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3.5 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  Cancellation Policy
                </p>
                <p className="mt-1 text-[var(--text-muted)]">
                  {property.cancellationPolicy}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Driver Reviews</CardTitle>
              <CardDescription>
                Verified ratings from ParkEazy drivers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {property.reviews.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No reviews yet for this property.
                </p>
              ) : (
                property.reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{r.customerName}</span>
                      <Badge variant="teal">
                        <Star className="h-3 w-3" /> {r.rating}/5
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {r.comment}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Booking Flow */}
        <div className="lg:col-span-5">
          <Card variant="elevated" className="sticky top-20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Reserve Your Space</CardTitle>
                <span className="text-lg font-bold text-[var(--brand-primary)]">
                  ${hourlyRate.toFixed(2)}/hr
                </span>
              </div>
              <CardDescription>
                {property.availableCapacity} bays currently available
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleBook}>
              <CardContent className="space-y-4">
                <FormField label="Vehicle Type" htmlFor="bk-type" required>
                  <Select
                    id="bk-type"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    options={[
                      { value: "STANDARD", label: "Standard" },
                      { value: "SUV", label: "SUV" },
                      { value: "EV_CHARGING", label: "EV Charging" },
                      { value: "COMPACT", label: "Compact" },
                      { value: "ACCESSIBLE", label: "Accessible" },
                      { value: "MOTORCYCLE", label: "Motorcycle" },
                    ]}
                  />
                </FormField>

                <FormField label="License Plate" htmlFor="bk-plate" required>
                  <Input
                    id="bk-plate"
                    required
                    placeholder="ONYWV46"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value)}
                  />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Date" htmlFor="bk-date" required>
                    <Input
                      id="bk-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Start Time" htmlFor="bk-start" required>
                    <Input
                      id="bk-start"
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </FormField>
                </div>

                <FormField label="Duration" htmlFor="bk-dur" required>
                  <Select
                    id="bk-dur"
                    value={String(durationMinutes)}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    options={[
                      { value: "60", label: "1 Hour" },
                      { value: "120", label: "2 Hours" },
                      { value: "240", label: "4 Hours" },
                      { value: "480", label: "8 Hours" },
                      { value: "1440", label: "24 Hours" },
                    ]}
                  />
                </FormField>

                <div className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--bg-surface-muted)] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Clock className="h-3.5 w-3.5" /> End Time
                  </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {Number.isNaN(endDateObj.getTime())
                      ? "—"
                      : endDateObj.toLocaleString()}
                  </span>
                </div>

                <FormField
                  label="Promo Code (Optional)"
                  htmlFor="bk-promo"
                  helperText="Try PARKEAZY10 for $2.00 off"
                >
                  <Input
                    id="bk-promo"
                    placeholder="PARKEAZY10"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                  />
                </FormField>

                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-sm">
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Base amount</span>
                    <span>${quote.baseAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Platform fee (5%)</span>
                    <span>${quote.platformFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Estimated taxes (8%)</span>
                    <span>${quote.taxAmount.toFixed(2)}</span>
                  </div>
                  {quote.discountAmount > 0 && (
                    <div className="flex justify-between text-[var(--brand-teal)] font-medium">
                      <span>Discount</span>
                      <span>-${quote.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[var(--border-default)] pt-2 text-base font-bold text-[var(--text-primary)]">
                    <span>Final Total</span>
                    <span>${quote.finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  isLoading={submitting}
                  disabled={property.availableCapacity <= 0}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  {property.availableCapacity > 0
                    ? `Confirm Booking · $${quote.finalTotal.toFixed(2)}`
                    : "Sold Out"}
                </Button>
              </CardContent>
            </form>
          </Card>
        </div>
      </div>

      {/* Sticky Mobile Booking Summary Bar */}
      <div className="fixed bottom-16 inset-x-0 z-30 flex items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            {durationMinutes / 60}h · {vehicleType}
          </p>
          <p className="text-base font-bold text-[var(--text-primary)]">
            ${quote.finalTotal.toFixed(2)}
          </p>
        </div>
        <Button
          type="button"
          size="md"
          disabled={property.availableCapacity <= 0 || submitting}
          onClick={() => {
            const form = document.querySelector("form");
            form?.requestSubmit();
          }}
        >
          Confirm · ${quote.finalTotal.toFixed(2)}
        </Button>
      </div>
    </div>
  );
}
