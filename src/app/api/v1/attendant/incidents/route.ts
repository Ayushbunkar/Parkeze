import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const incidentSchema = z.object({
  propertyId: z.string().min(1),
  bookingId: z.string().optional(),
  vehiclePlate: z.string().max(20).optional(),
  category: z.enum([
    "UNAUTHORIZED_VEHICLE",
    "DAMAGE",
    "GATE_MALFUNCTION",
    "OVERSTAY_DISPUTE",
    "OTHER",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  description: z.string().trim().min(5).max(1000),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "gate:check_in_out" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = incidentSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const report = await prisma.incidentReport.create({
    data: {
      propertyId: parsed.data.propertyId,
      attendantId: authResult.actor.id,
      bookingId: parsed.data.bookingId || null,
      vehiclePlate: parsed.data.vehiclePlate?.toUpperCase() || null,
      category: parsed.data.category,
      severity: parsed.data.severity,
      description: parsed.data.description,
    },
  });

  return NextResponse.json({ data: report }, { status: 201 });
}
