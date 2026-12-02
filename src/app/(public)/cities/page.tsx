import type { Metadata } from "next";
import { Badge } from "@/components/ds";
import { PublicShell } from "@/components/public/public-shell";
import {
  CitiesExplorerClient,
  type CityDirectoryItem,
} from "@/components/public/cities-explorer-client";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Cities | ParkEazy",
  description: "Choose a city to explore verified ParkEazy smart parking properties.",
};

export const dynamic = "force-dynamic";

const DEFAULT_DIRECTORY_CITIES: CityDirectoryItem[] = [
  { id: "def-blr", name: "Bengaluru", slug: "bengaluru", state: "Karnataka", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
  { id: "def-bom", name: "Mumbai", slug: "mumbai", state: "Maharashtra", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
  { id: "def-del", name: "New Delhi", slug: "new-delhi", state: "Delhi NCR", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
  { id: "def-hyd", name: "Hyderabad", slug: "hyderabad", state: "Telangana", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
  { id: "def-pun", name: "Pune", slug: "pune", state: "Maharashtra", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
  { id: "def-chn", name: "Chennai", slug: "chennai", state: "Tamil Nadu", country: "IN", taxRate: 18, propertyCount: 0, isConfiguredActive: false },
];

export default async function CitiesPublicPage() {
  let directory: CityDirectoryItem[] = [];

  try {
    const [dbCities, propCounts] = await Promise.all([
      prisma.cityConfig.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.parkingProperty.groupBy({
        by: ["city"],
        where: { isPublished: true, verificationStatus: "APPROVED" },
        _count: { id: true },
      }),
    ]);

    const countMap = new Map<string, number>();
    for (const row of propCounts) {
      countMap.set(row.city.toLowerCase(), row._count.id);
    }

    directory = dbCities.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      state: c.state,
      country: c.country,
      taxRate: Number(c.taxRate),
      propertyCount: countMap.get(c.name.toLowerCase()) ?? 0,
      isConfiguredActive: true,
    }));
  } catch {
    directory = [];
  }

  // If no cities are configured in DB yet, show selectable launch directory so the page is always usable
  const finalCities = directory.length > 0 ? directory : DEFAULT_DIRECTORY_CITIES;

  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge variant="teal" dot>
            Multi-City Parking Network
          </Badge>
          <h1 className="text-display">Choose Your City</h1>
          <p className="text-body text-[var(--text-muted)]">
            Select a city to browse live parking availability, EV charging bays, and verified lots.
          </p>
        </div>

        <CitiesExplorerClient cities={finalCities} />
      </div>
    </PublicShell>
  );
}
