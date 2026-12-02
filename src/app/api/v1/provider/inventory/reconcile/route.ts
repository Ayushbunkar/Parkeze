import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { reconcilePropertyInventory } from "@/lib/inventory-state";

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { propertyId } = (await request.json()) as { propertyId?: string };
  if (!propertyId) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "propertyId required." } },
      { status: 400 }
    );
  }

  const property = await prisma.parkingProperty.findUnique({
    where: { id: propertyId },
    include: { spaces: true },
  });
  if (!property) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Property not found." } },
      { status: 404 }
    );
  }

  const result = reconcilePropertyInventory({
    totalAuthorizedCapacity: property.totalAuthorizedCapacity,
    providerReservedCapacity: property.providerReservedCapacity,
    marketplaceAllocatedCapacity: property.marketplaceAllocatedCapacity,
    lastAvailabilityUpdatedAt: property.lastAvailabilityUpdatedAt,
    spaces: property.spaces.map((s) => ({
      id: s.id,
      isActive: s.isActive,
      currentState: s.currentState,
    })),
  });

  await prisma.$transaction(async (tx) => {
    for (const alert of result.alerts) {
      await tx.inventoryDiscrepancyAlert.create({
        data: {
          propertyId: property.id,
          alertType: alert.alertType,
          details: alert.details,
          autoPaused: result.autoPauseListing,
        },
      });
    }

    if (result.autoPauseListing) {
      await tx.parkingProperty.update({
        where: { id: property.id },
        data: {
          verificationStatus: "PAUSED",
          isPublished: false,
          availabilityCompliance: "FLAGGED_PAUSED",
        },
      });
    }
  });

  return NextResponse.json({ data: result });
}
