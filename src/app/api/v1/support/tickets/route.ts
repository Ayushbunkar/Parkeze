import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";

export const SUPPORT_CATEGORIES = [
  "BOOKING_ISSUE",
  "PAYMENT_PROBLEM",
  "REFUND_ISSUE",
  "PARKING_UNAVAILABLE",
  "ENTRY_DENIED",
  "VEHICLE_DISPUTE",
  "PROVIDER_COMPLAINT",
  "TECHNICAL_ISSUE",
  "OTHER",
] as const;

const createTicketSchema = z.object({
  category: z.enum(SUPPORT_CATEGORIES).default("OTHER"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(8).max(3000),
  bookingId: z.string().optional(),
  propertyId: z.string().optional(),
  attachments: z.array(z.string().url()).max(5).optional(),
});

const patchTicketSchema = z.object({
  id: z.string().min(1),
  reply: z.string().trim().min(1).max(3000).optional(),
  attachments: z.array(z.string().url()).max(5).optional(),
  isInternal: z.boolean().optional(),
  status: z
    .enum(["OPEN", "IN_PROGRESS", "WAITING_ON_USER", "RESOLVED", "CLOSED"])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assignedToId: z.string().nullable().optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
});

function generateTicketNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TKT-${datePart}-${rand}`;
}

export async function GET() {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const actor = authResult.actor;
  const isStaff = ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"].includes(actor.role);
  const providerProfile = await getActorProviderProfile(actor);

  const tickets = await prisma.supportTicketRecord.findMany({
    where: isStaff
      ? undefined
      : {
          OR: [
            { userId: actor.id },
            ...(providerProfile ? [{ providerId: providerProfile.id }] : []),
          ],
        },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      history: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
    take: 60,
  });

  return NextResponse.json({ data: tickets });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = createTicketSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const actor = authResult.actor;
  const providerProfile = await getActorProviderProfile(actor);
  const requesterRole = providerProfile ? "PROVIDER" : "CUSTOMER";

  const ticket = await prisma.supportTicketRecord.create({
    data: {
      ticketNumber: generateTicketNumber(),
      requesterRole,
      userId: actor.id,
      providerId: providerProfile?.id ?? null,
      bookingId: parsed.data.bookingId || null,
      propertyId: parsed.data.propertyId || null,
      category: parsed.data.category,
      priority: parsed.data.priority,
      subject: parsed.data.subject,
      description: parsed.data.description,
      messages: {
        create: {
          senderId: actor.id,
          senderRole: actor.role,
          body: parsed.data.description,
          attachments: parsed.data.attachments ?? [],
        },
      },
      history: {
        create: {
          actorId: actor.id,
          action: "CREATED",
          toValue: "OPEN",
          note: `Ticket created under ${parsed.data.category}`,
        },
      },
    },
    include: {
      messages: true,
      history: true,
    },
  });

  return NextResponse.json({ data: ticket }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = patchTicketSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const actor = authResult.actor;
  const isStaff = ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"].includes(actor.role);
  const providerProfile = await getActorProviderProfile(actor);

  const existing = await prisma.supportTicketRecord.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Support ticket not found." } },
      { status: 404 }
    );
  }

  const isOwner =
    existing.userId === actor.id ||
    (providerProfile && existing.providerId === providerProfile.id);

  if (!isStaff && !isOwner) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Not authorized to update this ticket." } },
      { status: 403 }
    );
  }

  const historyEntries: Array<{
    actorId: string;
    action: string;
    fromValue?: string;
    toValue?: string;
    note?: string;
  }> = [];

  if (parsed.data.reply) {
    await prisma.supportTicketMessage.create({
      data: {
        ticketId: existing.id,
        senderId: actor.id,
        senderRole: actor.role,
        body: parsed.data.reply,
        attachments: parsed.data.attachments ?? [],
        isInternal: isStaff ? Boolean(parsed.data.isInternal) : false,
      },
    });
    historyEntries.push({
      actorId: actor.id,
      action: "MESSAGE_ADDED",
      note: isStaff && parsed.data.isInternal ? "Internal note added" : "Reply added",
    });
  }

  const updateData: Record<string, unknown> = {};
  if (isStaff) {
    if (parsed.data.status && parsed.data.status !== existing.status) {
      updateData.status = parsed.data.status;
      if (parsed.data.status === "RESOLVED" || parsed.data.status === "CLOSED") {
        updateData.resolvedAt = new Date();
      }
      historyEntries.push({
        actorId: actor.id,
        action: "STATUS_CHANGED",
        fromValue: existing.status,
        toValue: parsed.data.status,
      });
    }
    if (parsed.data.priority && parsed.data.priority !== existing.priority) {
      updateData.priority = parsed.data.priority;
      historyEntries.push({
        actorId: actor.id,
        action: "PRIORITY_CHANGED",
        fromValue: existing.priority,
        toValue: parsed.data.priority,
      });
    }
    if (parsed.data.assignedToId !== undefined) {
      updateData.assignedToId = parsed.data.assignedToId;
      historyEntries.push({
        actorId: actor.id,
        action: "ASSIGNED",
        fromValue: existing.assignedToId ?? "UNASSIGNED",
        toValue: parsed.data.assignedToId ?? "UNASSIGNED",
      });
    }
    if (parsed.data.resolutionNotes !== undefined) {
      updateData.resolutionNotes = parsed.data.resolutionNotes;
    }
  }

  const updated = await prisma.supportTicketRecord.update({
    where: { id: existing.id },
    data: {
      ...updateData,
      ...(historyEntries.length > 0
        ? { history: { createMany: { data: historyEntries } } }
        : {}),
    },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      history: { orderBy: { createdAt: "asc" } },
    },
  });

  return NextResponse.json({ data: updated });
}
