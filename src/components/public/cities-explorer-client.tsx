"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, MapPin, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
} from "@/components/ds";

export interface CityDirectoryItem {
  id: string;
  name: string;
  slug: string;
  state: string;
  country: string;
  taxRate: number;
  propertyCount: number;
  isConfiguredActive: boolean;
}

export function CitiesExplorerClient({
  cities,
}: {
  cities: CityDirectoryItem[];
}) {
  const [query, setQuery] = React.useState("");
  const [selectedState, setSelectedState] = React.useState("ALL");

  const states = React.useMemo(() => {
    const unique = Array.from(new Set(cities.map((c) => c.state))).sort();
    return ["ALL", ...unique];
  }, [cities]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return cities.filter((c) => {
      const matchesState = selectedState === "ALL" || c.state === selectedState;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q);
      return matchesState && matchesQuery;
    });
  }, [cities, query, selectedState]);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search city or state (e.g. Bengaluru, Mumbai, Delhi)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              leftElement={<Search className="h-4 w-4 text-[var(--brand-primary)]" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {states.map((st) => (
              <Button
                key={st}
                size="sm"
                variant={selectedState === st ? "primary" : "outline"}
                onClick={() => setSelectedState(st)}
              >
                {st === "ALL" ? "All States" : st}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No matching cities"
          description="Try another city name or search all live parking directly."
          action={
            <Link href="/customer/search">
              <Button>Search All Locations</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} variant="elevated" className="card-interactive flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={c.isConfiguredActive ? "teal" : "outline"}>
                    {c.isConfiguredActive ? "Live Market" : "Explore"}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                    <Building2 className="h-3.5 w-3.5" />
                    {c.propertyCount} {c.propertyCount === 1 ? "lot" : "lots"}
                  </span>
                </div>
                <CardTitle className="mt-2 text-lg">{c.name}</CardTitle>
                <CardDescription>
                  {c.state}, {c.country}
                  {c.isConfiguredActive ? ` · Tax ${c.taxRate}%` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0 flex flex-wrap gap-2">
                <Link href={`/customer/search?q=${encodeURIComponent(c.name)}`} className="flex-1">
                  <Button size="sm" className="w-full" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Find Parking
                  </Button>
                </Link>
                {c.isConfiguredActive && (
                  <Link href={`/cities/${c.slug}`}>
                    <Button size="sm" variant="outline">
                      City Guide
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
