"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Compass,
  LocateFixed,
  MapPin,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Select,
  useToast,
} from "@/components/ds";

export interface CustomerPropertySummary {
  id: string;
  name: string;
  city: string;
  state: string;
  addressLine1: string;
  hourlyPrice: number;
  availableCapacity: number;
  amenities: string[];
  photos: string[];
  ratingAvg: number | null;
}

const PRESET_LOCATIONS = [
  { label: "New York, USA", lat: 40.758896, lng: -73.98513 },
  { label: "San Francisco, USA", lat: 37.774929, lng: -122.419418 },
  { label: "Chicago, USA", lat: 41.878113, lng: -87.629799 },
  { label: "London, UK", lat: 51.507351, lng: -0.127758 },
];

export function CustomerHomeClient({
  userName,
  nearby,
  popular,
  recentlyViewed,
}: {
  userName: string;
  nearby: CustomerPropertySummary[];
  popular: CustomerPropertySummary[];
  recentlyViewed: CustomerPropertySummary[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [locationLabel, setLocationLabel] = React.useState(PRESET_LOCATIONS[0].label);
  const [coords, setCoords] = React.useState<{ lat: number; lng: number }>({
    lat: PRESET_LOCATIONS[0].lat,
    lng: PRESET_LOCATIONS[0].lng,
  });
  const [query, setQuery] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = React.useState("09:00");
  const [duration, setDuration] = React.useState("120");
  const [vehicleType, setVehicleType] = React.useState("STANDARD");

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation unavailable",
        description: "Your browser does not support location detection.",
        variant: "warning",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationLabel("Current Location");
        toast({ title: "Using your current location", variant: "success" });
      },
      () => {
        toast({
          title: "Location permission denied",
          description: "Select a city from the location dropdown instead.",
          variant: "warning",
        });
      }
    );
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      q: query,
      lat: String(coords.lat),
      lng: String(coords.lng),
      date,
      startTime: `${date}T${startTime}`,
      duration,
      vehicleType,
    });
    router.push(`/customer/search?${params.toString()}`);
  };

  const renderPropertyGrid = (
    items: CustomerPropertySummary[],
    emptyTitle: string,
    emptyDesc: string
  ) =>
    items.length === 0 ? (
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title={emptyTitle}
        description={emptyDesc}
      />
    ) : (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <Card key={p.id} variant="interactive" className="overflow-hidden flex flex-col">
            <div className="h-36 bg-[var(--bg-surface-muted)] flex items-center justify-center relative">
              {p.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.photos[0]}
                  alt={p.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <MapPin className="h-8 w-8 text-[var(--text-subtle)]" />
              )}
              <Badge variant="teal" dot className="absolute left-3 top-3">
                {p.availableCapacity} spaces available
              </Badge>
            </div>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{p.name}</CardTitle>
                <span className="text-sm font-bold text-[var(--brand-primary)] whitespace-nowrap">
                  ${p.hourlyPrice.toFixed(2)}/hr
                </span>
              </div>
              <CardDescription>
                {p.addressLine1}, {p.city}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <div className="flex flex-wrap gap-1.5">
                {p.ratingAvg !== null && (
                  <Badge variant="outline">
                    <Star className="h-3 w-3 text-amber-500" /> {p.ratingAvg}
                  </Badge>
                )}
                {p.amenities.slice(0, 2).map((a) => (
                  <Badge key={a} variant="default">
                    {a}
                  </Badge>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Link href={`/customer/properties/${p.id}`} className="w-full">
                <Button className="w-full" size="sm">
                  View Details & Book
                </Button>
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    );

  return (
    <div className="space-y-10">
      {/* Hero & Booking Search Bar */}
      <section className="rounded-[var(--radius-2xl)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-md)] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="teal" dot>
              <Sparkles className="h-3 w-3" /> Real-time bay availability
            </Badge>
            <h1 className="mt-2 text-display text-[var(--text-primary)]">
              Hi {userName.split(" ")[0]}, let&apos;s find a spot for you
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Search verified garages, EV charging hubs, and surface lots near your destination.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Select city"
              value={locationLabel}
              onChange={(e) => {
                const found = PRESET_LOCATIONS.find((l) => l.label === e.target.value);
                if (found) {
                  setLocationLabel(found.label);
                  setCoords({ lat: found.lat, lng: found.lng });
                }
              }}
              className="w-44"
              options={PRESET_LOCATIONS.map((l) => ({
                value: l.label,
                label: l.label,
              }))}
            />
            <Button
              type="button"
              variant="outline"
              onClick={useCurrentLocation}
              leftIcon={<LocateFixed className="h-4 w-4 text-[var(--brand-primary)]" />}
            >
              Current Location
            </Button>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <div className="lg:col-span-2">
            <FormField label="Destination or Garage" htmlFor="ch-q">
              <Input
                id="ch-q"
                placeholder="Street, neighborhood, or landmark..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                leftElement={<Search className="h-4 w-4" />}
              />
            </FormField>
          </div>
          <FormField label="Date" htmlFor="ch-date">
            <Input
              id="ch-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </FormField>
          <FormField label="Start Time" htmlFor="ch-time">
            <Input
              id="ch-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </FormField>
          <FormField label="Duration" htmlFor="ch-dur">
            <Select
              id="ch-dur"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              options={[
                { value: "60", label: "1 Hour" },
                { value: "120", label: "2 Hours" },
                { value: "240", label: "4 Hours" },
                { value: "480", label: "8 Hours" },
                { value: "1440", label: "24 Hours" },
              ]}
            />
          </FormField>
          <FormField label="Vehicle Type" htmlFor="ch-veh">
            <Select
              id="ch-veh"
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
          <div className="sm:col-span-2 lg:col-span-6 flex justify-end pt-1">
            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto"
              leftIcon={<Search className="h-4 w-4" />}
            >
              Search Available Parking
            </Button>
          </div>
        </form>
      </section>

      {/* Nearby Parking Recommendations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2">Nearby Parking Recommendations</h2>
          <Link
            href="/customer/search"
            className="text-sm font-medium text-[var(--brand-primary)] hover:underline"
          >
            View all →
          </Link>
        </div>
        {renderPropertyGrid(
          nearby,
          "No published nearby properties yet",
          "Approved provider listings will appear here automatically once published."
        )}
      </section>

      {/* Popular Locations */}
      <section className="space-y-4">
        <h2 className="text-h2">Popular Locations</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PRESET_LOCATIONS.map((loc) => (
            <Link
              key={loc.label}
              href={`/customer/search?lat=${loc.lat}&lng=${loc.lng}`}
              className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--brand-primary)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                <MapPin className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold truncate">{loc.label}</span>
            </Link>
          ))}
        </div>
        {popular.length > 0 &&
          renderPropertyGrid(
            popular,
            "No popular listings yet",
            "Top-rated facilities will appear here."
          )}
      </section>

      {/* Recently Viewed Listings */}
      <section className="space-y-4">
        <h2 className="text-h2 flex items-center gap-2">
          <Clock className="h-5 w-5 text-[var(--text-muted)]" />
          Recently Viewed Listings
        </h2>
        {renderPropertyGrid(
          recentlyViewed,
          "No recently viewed listings",
          "Properties you inspect will appear here for quick access."
        )}
      </section>
    </div>
  );
}
