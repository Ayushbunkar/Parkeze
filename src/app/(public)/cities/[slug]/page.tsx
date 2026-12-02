import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const city = await prisma.cityConfig
    .findUnique({ where: { slug } })
    .catch(() => null);

  if (!city || !city.isActive) {
    return { title: "City Not Found | ParkEazy" };
  }

  return {
    title: `Parking in ${city.name}, ${city.state} | ParkEazy`,
    description: `Find and reserve verified parking garages and EV bays in ${city.name}, ${city.state}.`,
    alternates: { canonical: `/cities/${city.slug}` },
  };
}

export default async function CityLandingPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const city = await prisma.cityConfig
    .findUnique({ where: { slug } })
    .catch(() => null);

  if (!city || !city.isActive) {
    notFound();
  }

  const properties = await prisma.parkingProperty
    .findMany({
      where: {
        isPublished: true,
        verificationStatus: "APPROVED",
        city: { equals: city.name, mode: "insensitive" },
      },
      include: { pricingRule: true },
      take: 24,
    })
    .catch(() => []);

  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge variant="teal">City Guide</Badge>
          <h1 className="text-display">
            Parking in {city.name}, {city.state}
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Verified public parking listings available in {city.name}.
          </p>
        </div>

        {properties.length === 0 ? (
          <EmptyState
            icon={<MapPin className="h-6 w-6" />}
            title={`No published properties in ${city.name} yet`}
            description="Check back soon or explore nearby cities."
            action={
              <Link href="/customer/search">
                <Button>Open Live Search</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((p) => (
              <Card key={p.id} variant="elevated">
                <CardHeader>
                  <CardTitle className="text-base">{p.name}</CardTitle>
                  <CardDescription>
                    {p.addressLine1} · ${Number(p.pricingRule?.hourlyPrice ?? 0).toFixed(2)}/hr
                  </CardDescription>
                  <div className="pt-2">
                    <Link href={`/customer/properties/${p.id}`}>
                      <Button size="sm">View &amp; Book</Button>
                    </Link>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
