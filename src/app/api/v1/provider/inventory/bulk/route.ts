import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";

const bulkSchema = z.object({
  propertyId: z.string().min(1),
  spaceIds: z.array(z.string().min(1)).min(1),
  operation: z.enum([
    "BLOCK",
    "ACTIVATE",
    "DEACTIVATE",
    "MAINTENANCE",
    "UPDATE_FACILITIES",
  ]),
  facilities: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) return NextResponse.json({ data: [] });

  const format = new URL(request.url).searchParams.get("format");
  const spaces = await prisma.parkingSpace.findMany({
    where: { property: { providerId: profile.id } },
    include: { property: { select: { name: true } } },
    orderBy: { identifier: "asc" },
  });

  if (format === "csv") {
    const header = "Identifier,Property,Category,FloorZone,Covered,EV,Accessible,State,Active";
    const rows = spaces.map((s) =>
      [
        s.identifier,
        `"${s.property.name}"`,
        s.category,
        s.floorOrZone ?? "",
        s.isCovered,
        s.hasEvCharging,
        s.isAccessible,
        s.currentState,
        s.isActive,
      ].join(",")
    );
    return new NextResponse([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="parkeazy-inventory.csv"',
      },
    });
  }

  return NextResponse.json({ data: spaces });
}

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

  const parsed = bulkSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const { propertyId, spaceIds, operation, facilities } = parsed.data;
  const now = new Date();

  const updatedCount = await prisma.$transaction(async (tx) => {
    const where = {
      id: { in: spaceIds },
      propertyId,
      property: { providerId: profile.id },
    };

    let count = 0;
    if (operation === "BLOCK") {
      count = (
        await tx.parkingSpace.updateMany({
          where,
          data: { currentState: "BLOCKED", lastStatusUpdatedAt: now },
        })
      ).count;
    } else if (operation === "MAINTENANCE") {
      count = (
        await tx.parkingSpace.updateMany({
          where,
          data: { currentState: "MAINTENANCE", lastStatusUpdatedAt: now },
        })
      ).count;
    } else if (operation === "ACTIVATE") {
      count = (
        await tx.parkingSpace.updateMany({
          where,
          data: { isActive: true, currentState: "AVAILABLE", lastStatusUpdatedAt: now },
        })
      ).count;
    } else if (operation === "DEACTIVATE") {
      count = (
        await tx.parkingSpace.updateMany({
          where,
          data: { isActive: false, currentState: "INACTIVE", lastStatusUpdatedAt: now },
        })
      ).count;
    } else if (operation === "UPDATE_FACILITIES" && facilities) {
      count = (
        await tx.parkingSpace.updateMany({
          where,
          data: { facilities, lastStatusUpdatedAt: now },
        })
      ).count;
    }

    await tx.parkingProperty.updateMany({
      where: { id: propertyId, providerId: profile.id },
      data: { lastAvailabilityUpdatedAt: now },
    });

    return count;
  });

  return NextResponse.json({ data: { updatedCount, operation } });
}
