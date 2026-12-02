"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { Button, DatePicker, Input, Select, TimePicker } from "@/components/ds";
import { trackConversionEvent } from "@/lib/analytics";

export function PublicHomeSearch() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = React.useState("09:00");
  const [duration, setDuration] = React.useState("120");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void trackConversionEvent("search_initiated", {
      source: "public_home",
      durationMinutes: Number(duration),
    });
    const params = new URLSearchParams({
      q: query,
      date,
      startTime: `${date}T${time}`,
      duration,
    });
    router.push(`/customer/search?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-lg)] sm:grid-cols-2 lg:grid-cols-12"
    >
      <div className="lg:col-span-4">
        <Input
          placeholder="Destination, hotel, mall, or postal code..."
          aria-label="Destination"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftElement={<MapPin className="h-4 w-4 text-[var(--brand-primary)]" />}
        />
      </div>
      <div className="lg:col-span-3">
        <DatePicker
          aria-label="Arrival date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <div className="lg:col-span-2">
        <TimePicker
          aria-label="Arrival time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </div>
      <div className="lg:col-span-1">
        <Select
          aria-label="Duration"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          options={[
            { value: "60", label: "1h" },
            { value: "120", label: "2h" },
            { value: "240", label: "4h" },
            { value: "480", label: "8h" },
            { value: "1440", label: "24h" },
          ]}
        />
      </div>
      <div className="sm:col-span-2 lg:col-span-2">
        <Button
          type="submit"
          className="w-full h-11 sm:h-10"
          leftIcon={<Search className="h-4 w-4" />}
        >
          Find Parking
        </Button>
      </div>
    </form>
  );
}
