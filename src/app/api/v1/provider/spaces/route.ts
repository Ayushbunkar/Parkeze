import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { spaceUpsertSchema } from "@/lib/provider-validators";
import {
  canTransitionSpaceState,
  type SpaceOccupancyState,
} from "@/lib/inventory-state";

export async function POST(request: NextRequest) {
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
  const parsed = spaceUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid space data",
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const property = await prisma.parkingProperty.findFirst({
    where: { id: d.propertyId, providerId: profile.id },
  });
  if (!property) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Property not owned by provider." } },
      { status: 403 }
    );
  }

  const space = await prisma.parkingSpace.create({
    data: {
      propertyId: property.id,
      identifier: d.identifier.toUpperCase(),
      floorOrZone: d.floorOrZone || null,
      category: d.category,
      vehicleCompatibility: d.vehicleCompatibility,
      isCovered: d.isCovered,
      hasEvCharging: d.hasEvCharging || d.category === "EV_CHARGING",
      isAccessible: d.isAccessible || d.category === "ACCESSIBLE",
      facilities: d.facilities,
      isActive: d.isActive,
      currentState: d.currentState,
    },
  });

  return NextResponse.json({ data: space }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:slot_override" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const body = await request.json();
  const { id, isActive, currentState } = body as {
    id?: string;
    isActive?: boolean;
    currentState?: SpaceOccupancyState;
  };

  if (!id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Space ID is required" } },
      { status: 400 }
    );
  }

  const existing = await prisma.parkingSpace.findFirst({
    where: { id, property: { providerId: profile.id } },
  });
  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Space not found." } },
      { status: 404 }
    );
  }

  if (
    currentState &&
    !canTransitionSpaceState(existing.currentState, currentState)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_STATE_TRANSITION",
          message: `Cannot transition space from ${existing.currentState} to ${currentState}.`,
        },
      },
      { status: 409 }
    );
  }

  const now = new Date();
  const updated = await prisma.parkingSpace.update({
    where: { id },
    data: {
      ...(isActive !== undefined ? { isActive } : {}),
      ...(currentState !== undefined ? { currentState, lastStatusUpdatedAt: now } : {}),
    },
  });

  await prisma.parkingProperty.update({
    where: { id: existing.propertyId },
    data: { lastAvailabilityUpdatedAt: now },
  });

  return NextResponse.json({ data: updated });
}
