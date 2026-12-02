import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { validateMarketplaceCapacity } from "@/lib/capacity";
import { canPublishProperty } from "@/lib/property-governance";
import { getActorProviderProfile } from "@/lib/provider-service";
import { propertyUpsertSchema } from "@/lib/provider-validators";

export async function GET() {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json({ data: [] });
  }

  const properties = await prisma.parkingProperty.findMany({
    where: { providerId: profile.id },
    include: { spaces: true, pricingRule: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: properties });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_owned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      {
        error: {
          code: "ONBOARDING_REQUIRED",
          message: "Complete provider onboarding before adding properties.",
        },
      },
      { status: 400 }
    );
  }

  const body = await request.json();
  const parsed = propertyUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid property data",
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const capCheck = validateMarketplaceCapacity({
    totalAuthorizedCapacity: d.totalAuthorizedCapacity,
    providerReservedCapacity: d.providerReservedCapacity,
    marketplaceAllocatedCapacity: d.marketplaceAllocatedCapacity,
  });
  if (!capCheck.valid) {
    return NextResponse.json(
      { error: { code: "CAPACITY_EXCEEDED", message: capCheck.reason } },
      { status: 400 }
    );
  }

  const created = await prisma.parkingProperty.create({
    data: {
      providerId: profile.id,
      name: d.name,
      category: d.category,
      description: d.description || null,
      addressLine1: d.addressLine1,
      city: d.city,
      state: d.state,
      postalCode: d.postalCode,
      country: d.country,
      latitude: d.latitude,
      longitude: d.longitude,
      photos: d.photos,
      amenities: d.amenities,
      accessInstructions: d.accessInstructions || null,
      verificationDocUrl: d.verificationDocUrl || null,
      verificationStatus:
        profile.status === "APPROVED" ? "PENDING_APPROVAL" : "DRAFT",
      totalAuthorizedCapacity: d.totalAuthorizedCapacity,
      providerReservedCapacity: d.providerReservedCapacity,
      marketplaceAllocatedCapacity: d.marketplaceAllocatedCapacity,
      openingHours: (d.openingHours as object) ?? undefined,
      isPublished: canPublishProperty({
        providerStatus: profile.status,
        propertyStatus: "DRAFT",
      }),
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const body = await request.json();
  const parsed = propertyUpsertSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.success ? "Property ID is required" : parsed.error.issues[0]?.message,
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const existing = await prisma.parkingProperty.findFirst({
    where: { id: d.id, providerId: profile.id },
    include: { spaces: { where: { currentState: "BLOCKED" } } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Property not found." } },
      { status: 404 }
    );
  }

  const capCheck = validateMarketplaceCapacity({
    totalAuthorizedCapacity: d.totalAuthorizedCapacity,
    providerReservedCapacity: d.providerReservedCapacity,
    marketplaceAllocatedCapacity: d.marketplaceAllocatedCapacity,
    blockedCapacity: existing.spaces.length,
  });
  if (!capCheck.valid) {
    return NextResponse.json(
      { error: { code: "CAPACITY_EXCEEDED", message: capCheck.reason } },
      { status: 400 }
    );
  }

  const updated = await prisma.parkingProperty.update({
    where: { id: existing.id },
    data: {
      name: d.name,
      category: d.category,
      description: d.description || null,
      addressLine1: d.addressLine1,
      city: d.city,
      state: d.state,
      postalCode: d.postalCode,
      country: d.country,
      latitude: d.latitude,
      longitude: d.longitude,
      photos: d.photos,
      amenities: d.amenities,
      accessInstructions: d.accessInstructions || null,
      verificationDocUrl: d.verificationDocUrl || null,
      totalAuthorizedCapacity: d.totalAuthorizedCapacity,
      providerReservedCapacity: d.providerReservedCapacity,
      marketplaceAllocatedCapacity: d.marketplaceAllocatedCapacity,
      openingHours: (d.openingHours as object) ?? undefined,
    },
  });

  return NextResponse.json({ data: updated });
}
