"use client";

import * as React from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from "@/components/ds";

export interface SupportTicketMessageItem {
  id: string;
  senderRole: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface SupportTicketHistoryItem {
  id: string;
  action: string;
  fromValue: string | null;
  toValue: string | null;
  note: string | null;
  createdAt: string;
}

export interface UnifiedTicketItem {
  id: string;
  ticketNumber: string;
  requesterRole: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  description: string;
  resolutionNotes: string | null;
  createdAt: string;
  messages: SupportTicketMessageItem[];
  history: SupportTicketHistoryItem[];
}

export interface LegacyTicketItem {
  id: string;
  source: "CUSTOMER" | "PROVIDER";
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface ReviewModerationItem {
  id: string;
  propertyName: string;
  customerName: string;
  rating: number;
  comment: string;
  isVerifiedBooking: boolean;
  moderationStatus: string;
  reportedCount: number;
  reportReason: string | null;
  createdAt: string;
}

export interface NotificationLogItem {
  id: string;
  audience: string;
  eventType: string;
  channel: string;
  title: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  createdAt: string;
}

export function AdminSupportClient({
  initialTickets,
  legacyTickets,
  initialReviews,
  initialNotifications,
}: {
  initialTickets: UnifiedTicketItem[];
  legacyTickets: LegacyTicketItem[];
  initialReviews: ReviewModerationItem[];
  initialNotifications: NotificationLogItem[];
}) {
  const { toast } = useToast();
  const [tickets, setTickets] = React.useState(initialTickets);
  const [reviews, setReviews] = React.useState(initialReviews);
  const [notifications, setNotifications] = React.useState(initialNotifications);
  const [replyText, setReplyText] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const updateTicket = async (
    id: string,
    payload: {
      status?: "OPEN" | "IN_PROGRESS" | "WAITING_ON_USER" | "RESOLVED" | "CLOSED";
      reply?: string;
      resolutionNotes?: string;
    }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/v1/support/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data?.error?.message || "Failed to update ticket", variant: "error" });
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === id ? data.data : t)));
      if (payload.reply) {
        setReplyText((prev) => ({ ...prev, [id]: "" }));
      }
      toast({ title: "Ticket updated", variant: "success" });
    } finally {
      setBusyId(null);
    }
  };

  const moderateReview = async (
    reviewId: string,
    moderationStatus: "APPROVED" | "HIDDEN" | "REJECTED"
  ) => {
    setBusyId(reviewId);
    try {
      const res = await fetch("/api/v1/customer/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "moderate", reviewId, moderationStatus }),
      });
      if (!res.ok) {
        toast({ title: "Moderation failed", variant: "error" });
        return;
      }
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, moderationStatus } : r))
      );
      toast({ title: `Review marked ${moderationStatus}`, variant: "success" });
    } finally {
      setBusyId(null);
    }
  };

  const retryNotifications = async () => {
    setBusyId("retry-notifs");
    try {
      const res = await fetch("/api/v1/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry_failed" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Retry failed", variant: "error" });
        return;
      }
      toast({
        title: `Retried ${data.data?.retriedCount ?? 0} notification(s)`,
        variant: "success",
      });
      if (Array.isArray(data.data?.items) && data.data.items.length > 0) {
        const refreshed = new Map<string, NotificationLogItem>(
          data.data.items.map((item: NotificationLogItem) => [item.id, item])
        );
        setNotifications((prev) => prev.map((n) => refreshed.get(n.id) ?? n));
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support, Notifications & Trust"
        description="Manage unified support tickets, moderate verified reviews, and monitor notification delivery & retries."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Support & Trust" },
        ]}
      />

      <Tabs defaultValue="tickets" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tickets">
            Support Tickets ({tickets.length + legacyTickets.length})
          </TabsTrigger>
          <TabsTrigger value="reviews">Review Moderation ({reviews.length})</TabsTrigger>
          <TabsTrigger value="notifications">
            Notification Delivery ({notifications.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tickets" className="space-y-4">
          {tickets.length === 0 && legacyTickets.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-6 w-6" />}
              title="No support tickets"
              description="Customer and provider support tickets will appear here."
            />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <Card key={t.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{t.ticketNumber}</Badge>
                        <Badge variant={t.requesterRole === "PROVIDER" ? "teal" : "primary"}>
                          {t.requesterRole}
                        </Badge>
                        <Badge variant="outline">{t.category}</Badge>
                        <Badge
                          variant={
                            t.priority === "URGENT" || t.priority === "HIGH"
                              ? "danger"
                              : "outline"
                          }
                        >
                          {t.priority}
                        </Badge>
                      </div>
                      <Badge
                        variant={
                          t.status === "RESOLVED" || t.status === "CLOSED"
                            ? "success"
                            : "warning"
                        }
                      >
                        {t.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-base pt-2">{t.subject}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-[var(--text-muted)]">{t.description}</p>
                    {t.messages.length > 0 && (
                      <div className="space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
                        <p className="font-semibold text-[var(--text-muted)]">Thread</p>
                        {t.messages.map((m) => (
                          <div key={m.id} className="flex items-start justify-between gap-2">
                            <span>
                              <strong>{m.senderRole}:</strong> {m.body}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)]">
                              {new Date(m.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        placeholder="Write a reply..."
                        value={replyText[t.id] ?? ""}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        className="max-w-sm"
                      />
                      <Button
                        size="sm"
                        disabled={busyId === t.id || !(replyText[t.id] ?? "").trim()}
                        onClick={() => updateTicket(t.id, { reply: replyText[t.id] })}
                      >
                        Send Reply
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === t.id || t.status === "IN_PROGRESS"}
                        onClick={() => updateTicket(t.id, { status: "IN_PROGRESS" })}
                      >
                        In Progress
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={busyId === t.id || t.status === "RESOLVED"}
                        onClick={() =>
                          updateTicket(t.id, {
                            status: "RESOLVED",
                            resolutionNotes: "Resolved by support team",
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Resolve
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {legacyTickets.map((t) => (
                <Card key={t.id}>
                  <CardContent className="pt-5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant={t.source === "PROVIDER" ? "teal" : "primary"}>
                        {t.source}
                      </Badge>
                      <Badge variant="outline">{t.status}</Badge>
                    </div>
                    <p className="font-semibold text-sm">{t.subject}</p>
                    <p className="text-[var(--text-muted)]">{t.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-3">
          {reviews.length === 0 ? (
            <EmptyState
              icon={<Star className="h-6 w-6" />}
              title="No reviews to moderate"
              description="Customer reviews and reported feedback will appear here."
            />
          ) : (
            reviews.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{r.propertyName}</span>
                      <Badge variant="primary">{r.rating} ★</Badge>
                      {r.isVerifiedBooking && (
                        <Badge variant="success">
                          <ShieldCheck className="h-3 w-3 mr-1" />
                          Verified Booking
                        </Badge>
                      )}
                      <Badge variant="outline">{r.moderationStatus}</Badge>
                      {r.reportedCount > 0 && (
                        <Badge variant="danger">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Reported ({r.reportedCount})
                        </Badge>
                      )}
                    </div>
                    <p className="text-[var(--text)]">{r.comment}</p>
                    {r.reportReason && (
                      <p className="text-[var(--danger)]">Report reason: {r.reportReason}</p>
                    )}
                    <p className="text-[var(--text-muted)]">By {r.customerName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === r.id || r.moderationStatus === "APPROVED"}
                      onClick={() => moderateReview(r.id, "APPROVED")}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === r.id || r.moderationStatus === "HIDDEN"}
                      onClick={() => moderateReview(r.id, "HIDDEN")}
                    >
                      Hide
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="notifications" className="space-y-3">
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              disabled={busyId === "retry-notifs"}
              onClick={retryNotifications}
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry Failed Deliveries
            </Button>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No notification dispatch logs"
              description="In-app, email, and SMS delivery logs with deduplication keys will appear here."
            />
          ) : (
            notifications.map((n) => (
              <Card key={n.id}>
                <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{n.audience}</Badge>
                      <Badge variant="primary">{n.channel}</Badge>
                      <span className="font-semibold">{n.eventType}</span>
                    </div>
                    <p className="text-[var(--text-muted)]">{n.title}</p>
                    {n.lastError && <p className="text-[var(--danger)]">{n.lastError}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--text-muted)]">
                      Attempts: {n.attempts}/{n.maxAttempts}
                    </span>
                    <Badge
                      variant={
                        n.status === "SENT"
                          ? "success"
                          : n.status === "FAILED" || n.status === "DEAD_LETTER"
                            ? "danger"
                            : "outline"
                      }
                    >
                      {n.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
