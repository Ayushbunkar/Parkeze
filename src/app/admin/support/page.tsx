import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminSupportClient,
  type LegacyTicketItem,
  type NotificationLogItem,
  type ReviewModerationItem,
  type UnifiedTicketItem,
} from "@/components/admin/admin-support-client";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

export default async function AdminSupportPage() {
  const actor = await requirePageRole([
    "SUPER_ADMIN",
    "SUPPORT_AGENT",
    "FINANCE_ADMIN",
  ]);

  const [unifiedTickets, customerTickets, providerTickets, reviews, notificationLogs] =
    await Promise.all([
      prisma.supportTicketRecord.findMany({
        include: {
          messages: { orderBy: { createdAt: "asc" } },
          history: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { updatedAt: "desc" },
        take: 40,
      }),
      prisma.customerSupportTicket.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
      prisma.supportTicket.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
      prisma.propertyReview.findMany({
        include: { property: { select: { name: true } } },
        orderBy: [{ reportedCount: "desc" }, { createdAt: "desc" }],
        take: 40,
      }),
      prisma.notificationDispatchLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

  const initialTickets: UnifiedTicketItem[] = unifiedTickets.map((t) => ({
    id: t.id,
    ticketNumber: t.ticketNumber,
    requesterRole: t.requesterRole,
    category: t.category,
    priority: t.priority,
    status: t.status,
    subject: t.subject,
    description: t.description,
    resolutionNotes: t.resolutionNotes,
    createdAt: t.createdAt.toISOString(),
    messages: t.messages.map((m) => ({
      id: m.id,
      senderRole: m.senderRole,
      body: m.body,
      isInternal: m.isInternal,
      createdAt: m.createdAt.toISOString(),
    })),
    history: t.history.map((h) => ({
      id: h.id,
      action: h.action,
      fromValue: h.fromValue,
      toValue: h.toValue,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
  }));

  const legacyTickets: LegacyTicketItem[] = [
    ...customerTickets.map((t) => ({
      id: t.id,
      source: "CUSTOMER" as const,
      subject: t.subject,
      message: t.message,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    })),
    ...providerTickets.map((t) => ({
      id: t.id,
      source: "PROVIDER" as const,
      subject: t.subject,
      message: t.message,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    })),
  ];

  const initialReviews: ReviewModerationItem[] = reviews.map((r) => ({
    id: r.id,
    propertyName: r.property.name,
    customerName: r.customerName,
    rating: r.rating,
    comment: r.comment,
    isVerifiedBooking: r.isVerifiedBooking,
    moderationStatus: r.moderationStatus,
    reportedCount: r.reportedCount,
    reportReason: r.reportReason,
    createdAt: r.createdAt.toISOString(),
  }));

  const initialNotifications: NotificationLogItem[] = notificationLogs.map((n) => ({
    id: n.id,
    audience: n.audience,
    eventType: n.eventType,
    channel: n.channel,
    title: n.title,
    status: n.status,
    attempts: n.attempts,
    maxAttempts: n.maxAttempts,
    lastError: n.lastError,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <AdminShell user={actor}>
      <AdminSupportClient
        initialTickets={initialTickets}
        legacyTickets={legacyTickets}
        initialReviews={initialReviews}
        initialNotifications={initialNotifications}
      />
    </AdminShell>
  );
}
