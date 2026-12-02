import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const eventActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_package"),
    propertyId: z.string().min(1),
    title: z.string().trim().min(3).max(140),
    eventDate: z.string().datetime(),
    durationMinutes: z.coerce.number().int().min(60).max(1440),
    allocatedCapacity: z.coerce.number().int().min(1).max(500),
    packagePrice: z.coerce.number().positive(),
    maxVehiclesPerBooking: z.coerce.number().int().min(1).max(20).default(5),
  }),
  z.object({
    action: z.literal("reserve_package"),
    packageId: z.string().min(1),
    vehicleCount: z.coerce.number().int().min(1).max(20),
  }),
]);

export async function GET() {
  const packages = await prisma.eventParkingPackage.findMany({
    where: { isActive: true, eventDate: { gte: new Date() } },
    orderBy: { eventDate: "asc" },
    take: 40,
  });
  return NextResponse.json({ data: packages });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = eventActionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.action === "create_package") {
    if (
      !["SUPER_ADMIN", "PROVIDER_OWNER", "PROVIDER_MANAGER"].includes(
        authResult.actor.role
      )
    ) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Not authorized to create event packages." } },
        { status: 403 }
      );
    }

    const pkg = await prisma.eventParkingPackage.create({
      data: {
        propertyId: parsed.data.propertyId,
        title: parsed.data.title,
        eventDate: new Date(parsed.data.eventDate),
        durationMinutes: parsed.data.durationMinutes,
        allocatedCapacity: parsed.data.allocatedCapacity,
        packagePrice: parsed.data.packagePrice,
        maxVehiclesPerBooking: parsed.data.maxVehiclesPerBooking,
      },
    });
    return NextResponse.json({ data: pkg }, { status: 201 });
  }

  const pkg = await prisma.eventParkingPackage.findUnique({
    where: { id: parsed.data.packageId },
  });
  if (!pkg || !pkg.isActive) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Event package not found." } },
      { status: 404 }
    );
  }

  if (parsed.data.vehicleCount > pkg.maxVehiclesPerBooking) {
    return NextResponse.json(
      {
        error: {
          code: "BOOKING_LIMIT_EXCEEDED",
          message: `Maximum ${pkg.maxVehiclesPerBooking} vehicles per group booking.`,
        },
      },
      { status: 400 }
    );
  }

  if (pkg.bookedCount + parsed.data.vehicleCount > pkg.allocatedCapacity) {
    return NextResponse.json(
      {
        error: {
          code: "EVENT_CAPACITY_FULL",
          message: "Insufficient remaining event parking capacity.",
        },
      },
      { status: 409 }
    );
  }

  const updated = await prisma.eventParkingPackage.update({
    where: { id: pkg.id },
    data: { bookedCount: { increment: parsed.data.vehicleCount } },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "EVENT_PACKAGE_RESERVED",
      targetType: "EventParkingPackage",
      targetId: pkg.id,
      metadata: { vehicleCount: parsed.data.vehicleCount },
    },
  });

  return NextResponse.json({ data: updated });
}
