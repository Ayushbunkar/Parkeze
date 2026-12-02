import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { staffCreateSchema } from "@/lib/provider-validators";

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "staff:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const body = await request.json();
  const parsed = staffCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid staff data",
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

  const defaultPerms =
    d.role === "PROVIDER_MANAGER"
      ? ["facilities:manage_assigned", "gate:check_in_out", "gate:slot_override"]
      : ["gate:check_in_out", "gate:slot_override"];

  const staff = await prisma.propertyStaff.create({
    data: {
      propertyId: property.id,
      name: d.name,
      email: d.email,
      phone: d.phone || null,
      role: d.role,
      permissions: Array.isArray(body.permissions) ? body.permissions : defaultPerms,
      status: "INVITED",
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "STAFF_INVITED",
      targetType: "PropertyStaff",
      targetId: staff.id,
      metadata: { email: staff.email, role: staff.role, propertyId: property.id },
    },
  });

  return NextResponse.json({ data: staff }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "staff:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const { id, isActive, role, permissions, status } = (await request.json()) as {
    id?: string;
    isActive?: boolean;
    role?: "PROVIDER_MANAGER" | "PARKING_ATTENDANT";
    permissions?: string[];
    status?: "INVITED" | "ACTIVE" | "SUSPENDED";
  };
  if (!id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Staff ID required" } },
      { status: 400 }
    );
  }

  await prisma.propertyStaff.updateMany({
    where: { id, property: { providerId: profile.id } },
    data: {
      ...(isActive !== undefined ? { isActive } : {}),
      ...(role !== undefined ? { role } : {}),
      ...(permissions !== undefined ? { permissions } : {}),
      ...(status !== undefined ? { status } : {}),
    },
  });

  return NextResponse.json({ data: { id, isActive, role, status } });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "staff:manage_assigned" });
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
      { error: { code: "VALIDATION_ERROR", message: "Staff ID required" } },
      { status: 400 }
    );
  }

  await prisma.propertyStaff.deleteMany({
    where: { id, property: { providerId: profile.id } },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "STAFF_REMOVED",
      targetType: "PropertyStaff",
      targetId: id,
    },
  });

  return NextResponse.json({ data: { deleted: true } });
}
