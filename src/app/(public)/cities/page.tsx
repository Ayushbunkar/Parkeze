import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { Badge, Card, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Cities | ParkEazy",
  description: "Explore cities where ParkEazy smart parking properties operate.",
};

export const dynamic = "force-dynamic";

export default async function CitiesPublicPage() {
  const cities = await prisma.cityConfig.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge variant="teal">Multi-City Network</Badge>
          <h1 className="text-display">Supported Cities</h1>
          <p className="text-body text-[var(--text-muted)]">
            Active metropolitan markets configured in ParkEazy.
          </p>
        </div>

        {cities.length === 0 ? (
          <EmptyState
            icon={<MapPin className="h-6 w-6" />}
            title="Cities are being onboarded"
            description="Super Admins can activate cities from the Governance Console."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cities.map((c) => (
              <Card key={c.id} variant="elevated">
                <CardHeader>
                  <CardTitle>{c.name}</CardTitle>
                  <CardDescription>
                    {c.state}, {c.country} · Tax {Number(c.taxRate)}%
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
