import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { dispatchNotification } from "@/lib/notification-engine";

export const DISPUTE_CATEGORIES = [
  "CUSTOMER_COMPLAINT",
  "PROVIDER_COMPLAINT",
  "PARKING_ACCESS_DISPUTE",
  "OVERTIME_DISPUTE",
  "VEHICLE_DAMAGE_ALLEGATION",
  "REFUND_DISPUTE",
] as const;

const createDisputeSchema = z.object({
  bookingId: z.string().min(1),
  propertyId: z.string().optional(),
  category: z.enum(DISPUTE_CATEGORIES).default("CUSTOMER_COMPLAINT"),
  reason: z.string().trim().min(3).max(160),
  description: z.string().trim().min(8).max(2000),
  incidentTime: z.string().datetime().optional(),
  evidenceUrls: z.array(z.string().url()).max(10).optional(),
});

const patchDisputeSchema = z.object({
  id: z.string().min(1),
  status: z
    .enum(["OPEN", "UNDER_REVIEW", "RESOLVED_REFUND", "RESOLVED_DENIED", "CLOSED"])
    .optional(),
  assignedToId: z.string().nullable().optional(),
  resolutionNotes: z.string().trim().min(3).max(1000).optional(),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const actor = authResult.actor;
  const isStaff = ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"].includes(actor.role);

  const disputes = await prisma.disputeCase.findMany({
    where: isStaff ? undefined : { openedById: actor.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ data: disputes });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = createDisputeSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const booking = await prisma.propertyBooking.findUnique({
    where: { id: parsed.data.bookingId },
    select: { id: true, propertyId: true },
  });

  const initialAudit = [
    {
      at: new Date().toISOString(),
      actorId: authResult.actor.id,
      action: "DISPUTE_OPENED",
      note: `${parsed.data.category}: ${parsed.data.reason}`,
    },
  ];

  const dispute = await prisma.disputeCase.create({
    data: {
      bookingId: parsed.data.bookingId,
      propertyId: parsed.data.propertyId ?? booking?.propertyId ?? null,
      openedById: authResult.actor.id,
      category: parsed.data.category,
      reason: parsed.data.reason,
      description: parsed.data.description,
      incidentTime: parsed.data.incidentTime ? new Date(parsed.data.incidentTime) : new Date(),
      evidenceUrls: parsed.data.evidenceUrls ?? [],
      auditTrail: initialAudit,
    },
  });

  await dispatchNotification({
    audience: "ADMIN",
    eventType: "PROVIDER_DISPUTES",
    channels: ["IN_APP"],
    recipientUserId: authResult.actor.id,
    entityId: dispute.id,
    title: `New ${parsed.data.category.replace(/_/g, " ")}`,
    message: `Dispute opened for booking ${parsed.data.bookingId}: ${parsed.data.reason}`,
  });

  return NextResponse.json({ data: dispute }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = patchDisputeSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const existing = await prisma.disputeCase.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Dispute case not found." } },
      { status: 404 }
    );
  }

  const existingTrail = Array.isArray(existing.auditTrail)
    ? (existing.auditTrail as Array<Record<string, unknown>>)
    : [];
  const nextTrail = [
    ...existingTrail,
    {
      at: new Date().toISOString(),
      actorId: authResult.actor.id,
      action: parsed.data.status ? `STATUS_${parsed.data.status}` : "DISPUTE_UPDATED",
      note: parsed.data.resolutionNotes ?? "Updated by admin/support",
    },
  ];

  const updated = await prisma.disputeCase.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.assignedToId !== undefined
        ? { assignedToId: parsed.data.assignedToId }
        : {}),
      ...(parsed.data.resolutionNotes !== undefined
        ? { resolutionNotes: parsed.data.resolutionNotes }
        : {}),
      ...(parsed.data.status && parsed.data.status.startsWith("RESOLVED")
        ? { resolvedById: authResult.actor.id }
        : {}),
      auditTrail: nextTrail as object[],
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "DISPUTE_UPDATED",
      targetType: "DisputeCase",
      targetId: updated.id,
      metadata: {
        status: updated.status,
        assignedToId: updated.assignedToId,
      },
    },
  });

  return NextResponse.json({ data: updated });
}
