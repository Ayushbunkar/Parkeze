import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Search, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Find Parking | ParkEazy",
  description: "Discover verified parking garages, surface lots, and EV charging bays near your destination.",
};

export default function ExplorePublicPage() {
  return (
    <PublicShell>
      <div className="space-y-8">
        <div className="max-w-2xl space-y-4">
          <Badge variant="teal" dot>Live Marketplace</Badge>
          <h1 className="text-display">Find Verified Parking Near You</h1>
          <p className="text-body text-[var(--text-secondary)]">
            Compare real-time bay availability, exact parking entrance coordinates, covered vs. open bays, and transparent hourly pricing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/customer/search">
              <Button size="lg" leftIcon={<Search className="h-4 w-4" />}>
                Open Live Parking Search
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline">
                Create Driver Account
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Card variant="elevated">
            <CardHeader>
              <MapPin className="h-5 w-5 text-[var(--brand-primary)]" />
              <CardTitle className="mt-2 text-base">Exact Entrance Pin</CardTitle>
              <CardDescription>Navigate directly to the garage entry gate, not just the building street address.</CardDescription>
            </CardHeader>
          </Card>
          <Card variant="elevated">
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-[var(--brand-teal)]" />
              <CardTitle className="mt-2 text-base">Atomic Space Locking</CardTitle>
              <CardDescription>Your reserved bay is held exclusively for your arrival window with QR & PIN verification.</CardDescription>
            </CardHeader>
          </Card>
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="text-base">Transparent Pricing</CardTitle>
              <CardDescription>Upfront hourly, daily, and overnight rates with clear grace-period and cancellation terms.</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </div>
      </div>
    </PublicShell>
  );
}
