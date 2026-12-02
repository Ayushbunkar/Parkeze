import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CheckCircle2 } from "lucide-react";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "List Your Parking | ParkEazy",
  description: "Monetize unused commercial, hotel, residential, or garage parking capacity with ParkEazy.",
};

export default function ListYourParkingPage() {
  return (
    <PublicShell>
      <div className="space-y-8">
        <div className="max-w-2xl space-y-4">
          <Badge variant="primary">For Property Owners</Badge>
          <h1 className="text-display">Turn Idle Bays Into Predictable Revenue</h1>
          <p className="text-body text-[var(--text-secondary)]">
            Control marketplace-allocated capacity, set dynamic hourly/overnight rates, manage gate attendants, and track automated settlements.
          </p>
          <Link href="/onboarding/provider">
            <Button size="lg" variant="teal" leftIcon={<Building2 className="h-4 w-4" />}>
              Start Provider Onboarding
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { title: "Strict Capacity Control", desc: "Reserve bays for tenants or guests and never exceed your authorized capacity." },
            { title: "QR & PIN Gate Console", desc: "Equip attendants with a zero-training mobile scanner for entry, exit, and overtime." },
            { title: "Verified Settlements", desc: "Every booking records a transparent gross, commission, and net payout ledger." },
          ].map((c) => (
            <Card key={c.title} variant="elevated">
              <CardHeader>
                <CheckCircle2 className="h-5 w-5 text-[var(--brand-teal)]" />
                <CardTitle className="mt-2 text-base">{c.title}</CardTitle>
                <CardDescription>{c.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
