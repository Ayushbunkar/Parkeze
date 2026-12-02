import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { canTransitionSpaceState } from "@/lib/inventory-state";

const walkInStartSchema = z.object({
  propertyId: z.string().min(1),
  spaceId: z.string().min(1),
  vehiclePlate: z.string().trim().min(2).max(20),
  customerName: z.string().trim().max(80).optional(),
  customerPhone: z.string().trim().max(20).optional(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const parsed = walkInStartSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const result = await prisma.$transaction(async (tx) => {
    const space = await tx.parkingSpace.findFirst({
      where: { id: d.spaceId, propertyId: d.propertyId, property: { providerId: profile.id } },
    });
    if (!space) {
      return { error: "Space not found for provider.", status: 404 };
    }
    if (!space.isActive || !canTransitionSpaceState(space.currentState, "OCCUPIED") || space.currentState !== "AVAILABLE") {
      return { error: `Space ${space.identifier} is currently ${space.currentState}.`, status: 409 };
    }

    await tx.parkingSpace.update({
      where: { id: space.id },
      data: { currentState: "OCCUPIED", lastStatusUpdatedAt: new Date() },
    });

    await tx.parkingProperty.update({
      where: { id: d.propertyId },
      data: { lastAvailabilityUpdatedAt: new Date() },
    });

    const session = await tx.walkInSession.create({
      data: {
        propertyId: d.propertyId,
        spaceId: space.id,
        vehiclePlate: d.vehiclePlate.toUpperCase(),
        customerName: d.customerName || null,
        customerPhone: d.customerPhone || null,
        createdById: authResult.actor.id,
      },
    });

    return { session };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: { code: "WALK_IN_REJECTED", message: result.error } },
      { status: result.status }
    );
  }

  return NextResponse.json({ data: result.session }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { sessionId } = (await request.json()) as { sessionId?: string };
  if (!sessionId) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Walk-in sessionId required." } },
      { status: 400 }
    );
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const session = await tx.walkInSession.findUnique({ where: { id: sessionId } });
    if (!session || session.status !== "ACTIVE") return;

    await tx.walkInSession.update({
      where: { id: session.id },
      data: { status: "COMPLETED", exitTime: now },
    });

    await tx.parkingSpace.update({
      where: { id: session.spaceId },
      data: { currentState: "AVAILABLE", lastStatusUpdatedAt: now },
    });

    await tx.parkingProperty.update({
      where: { id: session.propertyId },
      data: { lastAvailabilityUpdatedAt: now },
    });
  });

  return NextResponse.json({ data: { completed: true } });
}
