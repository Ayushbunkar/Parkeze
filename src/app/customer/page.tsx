import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { CustomerShell } from "@/components/customer/customer-shell";
import {
  CustomerHomeClient,
  type CustomerPropertySummary,
} from "@/components/customer/customer-home-client";

export default async function CustomerHomePage() {
  const actor = await requirePageRole(["CUSTOMER", "SUPER_ADMIN"]);

  const published = await prisma.parkingProperty
    .findMany({
      where: { isPublished: true, verificationStatus: "APPROVED" },
      include: {
        pricingRule: true,
        spaces: { where: { isActive: true, currentState: "AVAILABLE" } },
        reviews: { select: { rating: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    })
    .catch(() => []);

  const recentlyViewedRows = await prisma.recentlyViewedProperty
    .findMany({
      where: { userId: actor.id },
      include: {
        property: {
          include: {
            pricingRule: true,
            spaces: { where: { isActive: true, currentState: "AVAILABLE" } },
            reviews: { select: { rating: true } },
          },
        },
      },
      orderBy: { viewedAt: "desc" },
      take: 3,
    })
    .catch(() => []);

  const mapSummary = (p: (typeof published)[number]): CustomerPropertySummary => ({
    id: p.id,
    name: p.name,
    city: p.city,
    state: p.state,
    addressLine1: p.addressLine1,
    hourlyPrice: Number(p.pricingRule?.hourlyPrice ?? 0),
    availableCapacity: Math.min(
      p.marketplaceAllocatedCapacity,
      p.spaces.length || p.marketplaceAllocatedCapacity
    ),
    amenities: p.amenities,
    photos: p.photos,
    ratingAvg:
      p.reviews.length > 0
        ? Math.round(
            (p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length) *
              10
          ) / 10
        : null,
  });

  const nearby = published.map(mapSummary);
  const popular = published
    .filter((p) => p.reviews.length > 0)
    .map(mapSummary);
  const recentlyViewed = recentlyViewedRows
    .map((r) => r.property)
    .filter((p) => p.isPublished && p.verificationStatus === "APPROVED")
    .map(mapSummary);

  return (
    <CustomerShell userName={actor.name}>
      <CustomerHomeClient
        userName={actor.name}
        nearby={nearby}
        popular={popular}
        recentlyViewed={recentlyViewed}
      />
    </CustomerShell>
  );
}
