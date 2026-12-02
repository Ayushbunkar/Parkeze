import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const vehicleSchema = z.object({
  licensePlate: z.string().trim().min(2).max(20),
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(60),
  color: z.string().trim().max(40).optional(),
  vehicleType: z
    .enum(["STANDARD", "COMPACT", "SUV", "EV_CHARGING", "ACCESSIBLE", "MOTORCYCLE"])
    .default("STANDARD"),
});

export async function GET() {
  const authResult = await requireApiAuth({ permission: "vehicles:manage_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const vehicles = await prisma.customerVehicle.findMany({
    where: { userId: authResult.actor.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: vehicles });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "vehicles:manage_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = vehicleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const created = await prisma.customerVehicle.create({
    data: {
      userId: authResult.actor.id,
      licensePlate: parsed.data.licensePlate.toUpperCase(),
      make: parsed.data.make,
      model: parsed.data.model,
      color: parsed.data.color || null,
      vehicleType: parsed.data.vehicleType,
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "vehicles:manage_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Vehicle ID required" } },
      { status: 400 }
    );
  }

  await prisma.customerVehicle.deleteMany({
    where: { id, userId: authResult.actor.id },
  });

  return NextResponse.json({ data: { deleted: true } });
}
