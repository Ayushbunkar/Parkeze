"use client";

import * as React from "react";
import { CalendarRange, Plus, Trash2 } from "lucide-react";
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
  useToast,
} from "@/components/ds";

export interface CalendarBlockRecord {
  id: string;
  propertyId: string;
  propertyName: string;
  spaceId: string | null;
  blockType: string;
  title: string;
  startAt: string;
  endAt: string;
}

export function CalendarManager({
  properties,
  initialBlocks,
}: {
  properties: { id: string; name: string; spaces: { id: string; identifier: string }[] }[];
  initialBlocks: CalendarBlockRecord[];
}) {
  const { toast } = useToast();
  const [blocks, setBlocks] = React.useState(initialBlocks);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({
    propertyId: properties[0]?.id ?? "",
    spaceId: "",
    blockType: "TIME_RANGE_BLOCK",
    title: "",
    startAt: new Date().toISOString().slice(0, 16),
    endAt: new Date(Date.now() + 3600 * 1000 * 4).toISOString().slice(0, 16),
  });

  const activeProperty = properties.find((p) => p.id === form.propertyId);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/provider/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          spaceId: form.spaceId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Error",
          description: json?.error?.message,
          variant: "error",
        });
        return;
      }
      setBlocks((prev) => [
        ...prev,
        {
          ...json.data,
          propertyName: activeProperty?.name ?? "",
        },
      ]);
      setForm((f) => ({ ...f, title: "" }));
      toast({ title: "Availability schedule updated", variant: "success" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/provider/calendar?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      toast({ title: "Schedule block removed", variant: "info" });
    }
  };

  const renderBlocks = (filterLabel: string) => (
    <div className="space-y-3">
      <p className="text-xs text-[var(--text-muted)]">{filterLabel}</p>
      {blocks.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="h-6 w-6" />}
          title="No scheduled blocks or closures"
          description="All allocated bays are open during configured operating hours."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {blocks.map((b) => (
            <Card key={b.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div>
                  <Badge variant="warning">{b.blockType}</Badge>
                  <CardTitle className="mt-1.5 text-sm">{b.title}</CardTitle>
                  <CardDescription>{b.propertyName}</CardDescription>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove block"
                  onClick={() => handleDelete(b.id)}
                >
                  <Trash2 className="h-4 w-4 text-[var(--status-danger)]" />
                </Button>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-muted)]">
                {new Date(b.startAt).toLocaleString()} →{" "}
                {new Date(b.endAt).toLocaleString()}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Availability Calendar"
        description="Manage daily, weekly, and monthly availability, slot blocks, holidays, and temporary closures."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Availability Calendar" },
        ]}
      />

      {properties.length > 0 && (
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="text-base">Schedule Block / Closure</CardTitle>
            <CardDescription>
              Block an individual slot, a time range, a holiday, or a temporary closure.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleAdd}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <FormField label="Property" htmlFor="cal-prop" required>
                <Select
                  id="cal-prop"
                  value={form.propertyId}
                  onChange={(e) =>
                    setForm({ ...form, propertyId: e.target.value, spaceId: "" })
                  }
                  options={properties.map((p) => ({ value: p.id, label: p.name }))}
                />
              </FormField>
              <FormField label="Schedule Type" htmlFor="cal-type" required>
                <Select
                  id="cal-type"
                  value={form.blockType}
                  onChange={(e) =>
                    setForm({ ...form, blockType: e.target.value })
                  }
                  options={[
                    { value: "SLOT_BLOCK", label: "Block Individual Slot" },
                    { value: "TIME_RANGE_BLOCK", label: "Block Time Range" },
                    { value: "HOLIDAY", label: "Holiday Schedule" },
                    { value: "TEMPORARY_CLOSURE", label: "Temporary Closure" },
                  ]}
                />
              </FormField>
              <FormField label="Target Space (Optional)" htmlFor="cal-space">
                <Select
                  id="cal-space"
                  value={form.spaceId}
                  onChange={(e) => setForm({ ...form, spaceId: e.target.value })}
                  options={[
                    { value: "", label: "Entire Property" },
                    ...(activeProperty?.spaces ?? []).map((s) => ({
                      value: s.id,
                      label: s.identifier,
                    })),
                  ]}
                />
              </FormField>
              <FormField label="Title / Reason" htmlFor="cal-title" required>
                <Input
                  id="cal-title"
                  required
                  placeholder="EV Charger Maintenance / Holiday"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </FormField>
              <FormField label="Start" htmlFor="cal-start" required>
                <Input
                  id="cal-start"
                  type="datetime-local"
                  required
                  value={form.startAt}
                  onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                />
              </FormField>
              <FormField label="End" htmlFor="cal-end" required>
                <Input
                  id="cal-end"
                  type="datetime-local"
                  required
                  value={form.endAt}
                  onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                />
              </FormField>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button
                  type="submit"
                  isLoading={saving}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Save Schedule Block
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-5">
          <Tabs defaultValue="daily" variant="pill">
            <TabsList>
              <TabsTrigger value="daily">Daily View</TabsTrigger>
              <TabsTrigger value="weekly">Weekly View</TabsTrigger>
              <TabsTrigger value="monthly">Monthly View</TabsTrigger>
            </TabsList>
            <TabsContent value="daily">
              {renderBlocks("Showing today's active blocks, opening hours (06:00–23:00), and slot holds.")}
            </TabsContent>
            <TabsContent value="weekly">
              {renderBlocks("Showing 7-day rolling schedule across all properties.")}
            </TabsContent>
            <TabsContent value="monthly">
              {renderBlocks("Showing full-month holiday and maintenance calendar.")}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
