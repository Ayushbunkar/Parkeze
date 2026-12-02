import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { CustomerShell } from "@/components/customer/customer-shell";
import {
  PropertyDetailClient,
  type PropertyDetailData,
} from "@/components/customer/property-detail-client";

export default async function CustomerPropertyDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requirePageRole(["CUSTOMER", "SUPER_ADMIN"]);
  const { id } = await context.params;

  const property = await prisma.parkingProperty.findFirst({
    where: { id, isPublished: true, verificationStatus: "APPROVED" },
    include: {
      pricingRule: true,
      spaces: { where: { isActive: true, currentState: "AVAILABLE" } },
      reviews: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!property) {
    notFound();
  }

  await prisma.recentlyViewedProperty.upsert({
    where: { userId_propertyId: { userId: actor.id, propertyId: property.id } },
    create: { userId: actor.id, propertyId: property.id },
    update: { viewedAt: new Date() },
  });

  const saved = await prisma.savedProperty.findUnique({
    where: { userId_propertyId: { userId: actor.id, propertyId: property.id } },
  });

  const vehicles = await prisma.customerVehicle.findMany({
    where: { userId: actor.id },
    select: { licensePlate: true, vehicleType: true },
  });

  const detail: PropertyDetailData = {
    id: property.id,
    name: property.name,
    category: property.category,
    description: property.description,
    verificationStatus: property.verificationStatus,
    addressLine1: property.addressLine1,
    city: property.city,
    state: property.state,
    postalCode: property.postalCode,
    latitude: Number(property.latitude),
    longitude: Number(property.longitude),
    photos: property.photos,
    amenities: property.amenities,
    accessInstructions: property.accessInstructions,
    availableCapacity: Math.min(
      property.marketplaceAllocatedCapacity,
      property.spaces.length || property.marketplaceAllocatedCapacity
    ),
    hourlyPrice: Number(property.pricingRule?.hourlyPrice ?? 4.5),
    dailyPrice: Number(property.pricingRule?.dailyPrice ?? 28),
    cancellationPolicy:
      property.pricingRule?.cancellationPolicy ??
      "Free cancellation up to 1 hour before arrival.",
    vehicleCategoryRates: (property.pricingRule?.vehicleCategoryRates ??
      {}) as Record<string, number>,
    parkingTypes: Array.from(new Set(property.spaces.map((s) => s.category))),
    reviews: property.reviews.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
    })),
    isSaved: Boolean(saved),
  };

  return (
    <CustomerShell userName={actor.name}>
      <PropertyDetailClient property={detail} savedVehicles={vehicles} />
    </CustomerShell>
  );
}
