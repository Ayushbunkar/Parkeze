import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const reviewPropertySchema = z.object({
  status: z.enum([
    "PENDING_APPROVAL",
    "APPROVED",
    "REJECTED",
    "PAUSED",
    "SUSPENDED",
    "ARCHIVED",
  ]),
  rejectionReason: z.string().trim().max(400).optional(),
  requestedDocs: z.string().trim().max(400).optional(),
  notes: z.string().trim().max(500).optional(),
  expiresAt: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth({ permission: "admin:approve_providers" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  const parsed = reviewPropertySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const property = await tx.parkingProperty.update({
      where: { id },
      data: {
        verificationStatus: d.status,
        isPublished: d.status === "APPROVED",
        rejectionReason: d.status === "REJECTED" ? d.rejectionReason || null : null,
        verificationExpiresAt: d.expiresAt ? new Date(d.expiresAt) : undefined,
      },
    });

    await tx.propertyVerificationLog.create({
      data: {
        propertyId: id,
        actorId: authResult.actor.id,
        status: d.status,
        notes: d.notes || d.rejectionReason || null,
        requestedDocs: d.requestedDocs || null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: authResult.actor.id,
        action: `PROPERTY_${d.status}`,
        targetType: "ParkingProperty",
        targetId: id,
        metadata: { rejectionReason: d.rejectionReason, requestedDocs: d.requestedDocs },
      },
    });

    return property;
  });

  return NextResponse.json({ data: updated });
}
