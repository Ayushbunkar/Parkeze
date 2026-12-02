import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { availabilityBlockSchema } from "@/lib/provider-validators";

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
  const parsed = availabilityBlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid availability block",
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

  const block = await prisma.availabilityBlock.create({
    data: {
      propertyId: property.id,
      spaceId: d.spaceId || null,
      blockType: d.blockType,
      title: d.title,
      startAt: new Date(d.startAt),
      endAt: new Date(d.endAt),
    },
  });

  return NextResponse.json({ data: block }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Block ID required" } },
      { status: 400 }
    );
  }

  await prisma.availabilityBlock.deleteMany({
    where: { id, property: { providerId: profile.id } },
  });

  return NextResponse.json({ data: { deleted: true } });
}
