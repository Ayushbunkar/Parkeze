import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";

const createShiftSchema = z.object({
  propertyId: z.string().min(1),
  staffId: z.string().min(1),
  shiftDate: z.string().min(1),
  startTime: z.string().min(3).max(10),
  endTime: z.string().min(3).max(10),
  assignedTasks: z.array(z.string().trim().min(1)).max(15).optional(),
  notes: z.string().max(300).optional(),
});

const patchShiftSchema = z.object({
  id: z.string().min(1),
  attendance: z.enum(["SCHEDULED", "CHECKED_IN", "COMPLETED", "ABSENT"]),
  notes: z.string().max(300).optional(),
});

export async function GET() {
  const authResult = await requireApiAuth({ permission: "staff:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json({ data: [] });
  }

  const properties = await prisma.parkingProperty.findMany({
    where: { providerId: profile.id },
    select: { id: true },
  });
  const propertyIds = properties.map((p) => p.id);

  const shifts = await prisma.staffShift.findMany({
    where: { propertyId: { in: propertyIds } },
    orderBy: { shiftDate: "desc" },
    take: 100,
  });

  return NextResponse.json({ data: shifts });
}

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

  const parsed = createShiftSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const property = await prisma.parkingProperty.findFirst({
    where: { id: parsed.data.propertyId, providerId: profile.id },
  });
  if (!property) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Property not owned by provider." } },
      { status: 403 }
    );
  }

  const shift = await prisma.staffShift.create({
    data: {
      propertyId: property.id,
      staffId: parsed.data.staffId,
      shiftDate: new Date(parsed.data.shiftDate),
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      assignedTasks: parsed.data.assignedTasks ?? [],
      notes: parsed.data.notes ?? null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "STAFF_SHIFT_SCHEDULED",
      targetType: "StaffShift",
      targetId: shift.id,
      metadata: { propertyId: property.id, staffId: shift.staffId },
    },
  });

  return NextResponse.json({ data: shift }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "staff:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = patchShiftSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const shift = await prisma.staffShift.update({
    where: { id: parsed.data.id },
    data: {
      attendance: parsed.data.attendance,
      ...(parsed.data.attendance === "CHECKED_IN" ? { checkedInAt: new Date() } : {}),
      ...(parsed.data.attendance === "COMPLETED" ? { checkedOutAt: new Date() } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: `STAFF_SHIFT_${parsed.data.attendance}`,
      targetType: "StaffShift",
      targetId: shift.id,
    },
  });

  return NextResponse.json({ data: shift });
}
