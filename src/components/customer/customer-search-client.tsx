"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Clock,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import {
  Badge,
  BottomSheet,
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
  PageHeader,
  Select,
  SkeletonCard,
} from "@/components/ds";

export interface SearchResultItem {
  id: string;
  name: string;
  category: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  photos: string[];
  amenities: string[];
  hourlyPrice: number;
  dailyPrice: number;
  overnightPrice: number;
  availableCapacity: number;
  totalCapacity: number;
  distanceKm: number | null;
  ratingAvg: number | null;
  reviewCount: number;
  hasCovered: boolean;
  hasOpen: boolean;
  hasEv: boolean;
  hasAccessible: boolean;
}

export function CustomerSearchClient() {
  const sp = useSearchParams();
  const [viewMode, setViewMode] = React.useState<"list" | "map">("list");
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"distance" | "price_asc" | "availability">("distance");
  const [loading, setLoading] = React.useState(true);
  const [results, setResults] = React.useState<SearchResultItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const [q, setQ] = React.useState(sp.get("q") ?? "");
  const [minPrice, setMinPrice] = React.useState("");
  const [maxPrice, setMaxPrice] = React.useState("");
  const [radiusKm, setRadiusKm] = React.useState("25");
  const [vehicleType, setVehicleType] = React.useState(sp.get("vehicleType") ?? "");
  const [covered, setCovered] = React.useState(false);
  const [openAir, setOpenAir] = React.useState(false);
  const [availableNow, setAvailableNow] = React.useState(false);
  const [overnight, setOvernight] = React.useState(false);
  const [evCharging, setEvCharging] = React.useState(false);
  const [accessible, setAccessible] = React.useState(false);

  const runSearch = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (sp.get("lat")) params.set("lat", sp.get("lat")!);
      if (sp.get("lng")) params.set("lng", sp.get("lng")!);
      if (sp.get("startTime")) params.set("startTime", sp.get("startTime")!);
      if (sp.get("duration")) params.set("duration", sp.get("duration")!);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (radiusKm) params.set("radiusKm", radiusKm);
      if (vehicleType) params.set("vehicleType", vehicleType);
      if (covered) params.set("covered", "true");
      if (openAir) params.set("openAir", "true");
      if (availableNow) params.set("availableNow", "true");
      if (overnight) params.set("overnight", "true");
      if (evCharging) params.set("evCharging", "true");
      if (accessible) params.set("accessible", "true");

      const res = await fetch(`/api/v1/customer/search?${params.toString()}`);
      const json = await res.json();
      const list: SearchResultItem[] = json?.data ?? [];
      setResults(list);
      setSelectedId(list[0]?.id ?? null);
    } finally {
      setLoading(false);
    }
  }, [
    q,
    sp,
    minPrice,
    maxPrice,
    radiusKm,
    vehicleType,
    covered,
    openAir,
    availableNow,
    overnight,
    evCharging,
    accessible,
  ]);

  React.useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const sortedResults = React.useMemo(() => {
    const copy = [...results];
    if (sortBy === "price_asc") {
      return copy.sort((a, b) => a.hourlyPrice - b.hourlyPrice);
    }
    if (sortBy === "availability") {
      return copy.sort((a, b) => b.availableCapacity - a.availableCapacity);
    }
    return copy;
  }, [results, sortBy]);

  const selectedItem =
    sortedResults.find((r) => r.id === selectedId) ?? sortedResults[0];

  const filterFormBody = (
    <div className="space-y-4">
      <FormField label="Search" htmlFor="sf-q">
        <Input
          id="sf-q"
          placeholder="City or street..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leftElement={<Search className="h-4 w-4" />}
        />
      </FormField>

      <FormField label="Sort By" htmlFor="sf-sort">
        <Select
          id="sf-sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          options={[
            { value: "distance", label: "Nearest First" },
            { value: "price_asc", label: "Price: Low to High" },
            { value: "availability", label: "Most Spaces Available" },
          ]}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-2">
        <FormField label="Min $/hr" htmlFor="sf-min">
          <Input
            id="sf-min"
            type="number"
            placeholder="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </FormField>
        <FormField label="Max $/hr" htmlFor="sf-max">
          <Input
            id="sf-max"
            type="number"
            placeholder="25"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </FormField>
      </div>

      <FormField label="Distance Radius" htmlFor="sf-rad">
        <Select
          id="sf-rad"
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value)}
          options={[
            { value: "5", label: "Within 5 km" },
            { value: "10", label: "Within 10 km" },
            { value: "25", label: "Within 25 km" },
            { value: "100", label: "Within 100 km" },
          ]}
        />
      </FormField>

      <FormField label="Vehicle Type" htmlFor="sf-veh">
        <Select
          id="sf-veh"
          value={vehicleType}
          onChange={(e) => setVehicleType(e.target.value)}
          options={[
            { value: "", label: "All Vehicles" },
            { value: "STANDARD", label: "Standard" },
            { value: "SUV", label: "SUV" },
            { value: "COMPACT", label: "Compact" },
            { value: "EV_CHARGING", label: "EV Charging" },
            { value: "ACCESSIBLE", label: "Accessible" },
            { value: "MOTORCYCLE", label: "Motorcycle" },
          ]}
        />
      </FormField>

      <div className="space-y-2.5 pt-1 text-sm">
        {[
          { label: "Available now", checked: availableNow, set: setAvailableNow },
          { label: "Covered parking", checked: covered, set: setCovered },
          { label: "Open parking", checked: openAir, set: setOpenAir },
          { label: "Overnight available", checked: overnight, set: setOvernight },
          { label: "EV charging", checked: evCharging, set: setEvCharging },
          { label: "Accessible parking", checked: accessible, set: setAccessible },
        ].map((f) => (
          <label
            key={f.label}
            className="flex min-h-[36px] items-center gap-2.5 cursor-pointer text-[var(--text-secondary)]"
          >
            <input
              type="checkbox"
              checked={f.checked}
              onChange={(e) => f.set(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-default)]"
            />
            {f.label}
          </label>
        ))}
      </div>

      <Button
        className="w-full"
        onClick={() => {
          setFilterSheetOpen(false);
          void runSearch();
        }}
      >
        Apply Filters
      </Button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Find Parking"
        description="Live availability from verified ParkEazy parking properties."
        breadcrumbs={[
          { label: "Customer", href: "/customer" },
          { label: "Search Results" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="lg:hidden"
              onClick={() => setFilterSheetOpen(true)}
              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
            >
              Filters & Sort
            </Button>
            <div className="inline-flex rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
              <Button
                size="sm"
                variant={viewMode === "list" ? "primary" : "ghost"}
                onClick={() => setViewMode("list")}
                leftIcon={<List className="h-3.5 w-3.5" />}
              >
                List
              </Button>
              <Button
                size="sm"
                variant={viewMode === "map" ? "primary" : "ghost"}
                onClick={() => setViewMode("map")}
                leftIcon={<MapIcon className="h-3.5 w-3.5" />}
              >
                Map
              </Button>
            </div>
          </div>
        }
      />

      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filters & Sorting"
        description="Refine nearby parking results"
      >
        {filterFormBody}
      </BottomSheet>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Filters Panel */}
        <Card className="hidden lg:block lg:col-span-3 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <SlidersHorizontal className="h-4 w-4 text-[var(--brand-primary)]" />
              Filters & Sort
            </CardTitle>
          </CardHeader>
          <CardContent>{filterFormBody}</CardContent>
        </Card>

        {/* Results Area */}
        <div className="lg:col-span-9 space-y-4">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : sortedResults.length === 0 ? (
            <EmptyState
              icon={<MapPin className="h-6 w-6" />}
              title="No matching parking facilities"
              description="No published and approved properties match your current filters."
            />
          ) : viewMode === "map" ? (
            <div className="space-y-4">
              <Card variant="elevated" className="overflow-hidden">
                <div className="relative h-[55dvh] min-h-[320px] w-full bg-[var(--bg-surface-muted)] p-4">
                  <div
                    className="absolute inset-0 opacity-25"
                    style={{
                      backgroundImage:
                        "radial-gradient(var(--border-strong) 1px, transparent 1px)",
                      backgroundSize: "20px 20px",
                    }}
                  />
                  <div className="relative z-10 flex h-full flex-wrap items-center justify-center gap-3">
                    {sortedResults.map((r) => {
                      const active = r.id === selectedItem?.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedId(r.id)}
                          className={`rounded-[var(--radius-full)] px-3.5 py-2 text-xs font-bold shadow-[var(--shadow-md)] transition-transform cursor-pointer ${
                            active
                              ? "scale-110 bg-[var(--brand-primary)] text-white"
                              : "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]"
                          }`}
                        >
                          ${r.hourlyPrice.toFixed(2)}/hr · {r.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>

              {selectedItem && (
                <Card variant="elevated">
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Badge variant="teal" dot>
                        {selectedItem.availableCapacity} spaces available
                      </Badge>
                      <CardTitle className="mt-2">{selectedItem.name}</CardTitle>
                      <CardDescription>
                        {selectedItem.addressLine1}, {selectedItem.city}
                        {selectedItem.distanceKm !== null
                          ? ` · ${selectedItem.distanceKm} km away`
                          : ""}
                      </CardDescription>
                    </div>
                    <Link href={`/customer/properties/${selectedItem.id}`} className="w-full sm:w-auto">
                      <Button className="w-full">Choose a Place</Button>
                    </Link>
                  </CardHeader>
                </Card>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sortedResults.map((r) => (
                <Card key={r.id} variant="interactive" className="flex flex-col">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="teal" dot>
                        {r.availableCapacity} / {r.totalCapacity} open
                      </Badge>
                      <span className="text-base font-bold text-[var(--brand-primary)]">
                        ${r.hourlyPrice.toFixed(2)}/hr
                      </span>
                    </div>
                    <CardTitle className="mt-2">{r.name}</CardTitle>
                    <CardDescription>
                      {r.addressLine1}, {r.city}, {r.state}
                      {r.distanceKm !== null ? ` · ${r.distanceKm} km` : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-2 text-xs text-[var(--text-muted)]">
                    <div className="flex flex-wrap gap-1.5">
                      {r.ratingAvg !== null && (
                        <Badge variant="outline">
                          <Star className="h-3 w-3 text-amber-500" /> {r.ratingAvg} (
                          {r.reviewCount})
                        </Badge>
                      )}
                      {r.hasCovered && <Badge variant="default">Covered</Badge>}
                      {r.hasEv && <Badge variant="teal">EV Charging</Badge>}
                      {r.hasAccessible && <Badge variant="outline">Accessible</Badge>}
                    </div>
                    <p className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Open 24/7 · Instant QR Entry
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Link href={`/customer/properties/${r.id}`} className="w-full">
                      <Button className="w-full" size="sm">
                        Select & Book
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
