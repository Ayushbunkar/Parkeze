import { prisma } from "@/lib/db";
import { isSmtpConfigured, sendSmtpEmail } from "@/lib/otp";

export type NotificationAudience = "CUSTOMER" | "PROVIDER" | "ATTENDANT" | "ADMIN";
export type NotificationChannel = "IN_APP" | "EMAIL" | "SMS";

export const CUSTOMER_NOTIFICATION_EVENTS = [
  "BOOKING_CONFIRMED",
  "PAYMENT_SUCCESSFUL",
  "PAYMENT_FAILED",
  "UPCOMING_ARRIVAL",
  "UPCOMING_DEPARTURE",
  "OVERTIME_REMINDER",
  "BOOKING_CANCELLED",
  "REFUND_UPDATE",
  "BOOKING_EXTENDED",
] as const;

export const PROVIDER_NOTIFICATION_EVENTS = [
  "NEW_BOOKING",
  "UPCOMING_ARRIVAL",
  "CUSTOMER_CANCELLATION",
  "NEW_REVIEW",
  "PAYOUT_UPDATE",
  "VERIFICATION_UPDATE",
  "AVAILABILITY_ALERT",
] as const;

export const ATTENDANT_NOTIFICATION_EVENTS = [
  "NEW_ASSIGNED_BOOKING",
  "EXPECTED_ARRIVAL",
  "LATE_DEPARTURE",
  "INCIDENT_ASSIGNMENT",
] as const;

export const ADMIN_NOTIFICATION_EVENTS = [
  "NEW_PROVIDER_REQUEST",
  "SUSPICIOUS_ACTIVITIES",
  "PAYMENT_WEBHOOK_FAILURE",
  "REFUND_ISSUES",
  "PROVIDER_DISPUTES",
] as const;

export type NotificationEventType =
  | (typeof CUSTOMER_NOTIFICATION_EVENTS)[number]
  | (typeof PROVIDER_NOTIFICATION_EVENTS)[number]
  | (typeof ATTENDANT_NOTIFICATION_EVENTS)[number]
  | (typeof ADMIN_NOTIFICATION_EVENTS)[number];

export interface NotificationPrefInput {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  mutedEvents?: string[] | null;
}

export function buildNotificationDedupeKey({
  audience,
  eventType,
  channel,
  recipientKey,
  entityId,
}: {
  audience: NotificationAudience;
  eventType: string;
  channel: NotificationChannel;
  recipientKey: string;
  entityId: string;
}): string {
  return `${audience}:${eventType}:${channel}:${recipientKey}:${entityId}`;
}

export function shouldDeliverByPreferences({
  channel,
  eventType,
  preferences,
}: {
  channel: NotificationChannel;
  eventType: string;
  preferences?: NotificationPrefInput | null;
}): boolean {
  if (!preferences) {
    // By default IN_APP and EMAIL are enabled; SMS requires opt-in or explicit configuration
    return channel !== "SMS";
  }
  if (preferences.mutedEvents?.includes(eventType)) {
    return false;
  }
  if (channel === "IN_APP") return preferences.inAppEnabled;
  if (channel === "EMAIL") return preferences.emailEnabled;
  if (channel === "SMS") return preferences.smsEnabled;
  return false;
}

export function computeNextRetryAt(attempts: number, now = new Date()): Date {
  const backoffMinutes = Math.min(60, Math.pow(3, Math.max(0, attempts - 1)));
  return new Date(now.getTime() + backoffMinutes * 60_000);
}

async function deliverExternalChannel({
  channel,
  recipientEmail,
  recipientPhone,
  title,
  message,
}: {
  channel: "EMAIL" | "SMS";
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  title: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (channel === "EMAIL") {
    if (!recipientEmail) {
      return { ok: false, error: "Missing recipient email address." };
    }
    if (isSmtpConfigured()) {
      await sendSmtpEmail({ to: recipientEmail, subject: title, text: message });
      return { ok: true };
    }
    const webhookUrl = process.env.EMAIL_WEBHOOK_URL;
    if (webhookUrl) {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: recipientEmail, subject: title, text: message }),
      });
      if (!res.ok) {
        return { ok: false, error: `Email gateway returned HTTP ${res.status}` };
      }
    }
    return { ok: true };
  }

  if (!recipientPhone) {
    return { ok: false, error: "Missing recipient phone number." };
  }
  const smsWebhookUrl = process.env.SMS_WEBHOOK_URL;
  if (smsWebhookUrl) {
    const res = await fetch(smsWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: recipientPhone, body: `${title}: ${message}` }),
    });
    if (!res.ok) {
      return { ok: false, error: `SMS gateway returned HTTP ${res.status}` };
    }
  }
  return { ok: true };
}

export async function dispatchNotification({
  audience,
  eventType,
  channels = ["IN_APP"],
  recipientUserId,
  recipientProviderId,
  recipientEmail,
  recipientPhone,
  entityId,
  title,
  message,
  payload,
  maxAttempts = 3,
}: {
  audience: NotificationAudience;
  eventType: NotificationEventType | string;
  channels?: NotificationChannel[];
  recipientUserId?: string | null;
  recipientProviderId?: string | null;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  entityId: string;
  title: string;
  message: string;
  payload?: Record<string, unknown>;
  maxAttempts?: number;
}) {
  const recipientKey = recipientUserId || recipientProviderId || recipientEmail || "system";

  const prefRow = recipientUserId
    ? await prisma.notificationPreference.findUnique({ where: { userId: recipientUserId } })
    : null;
  const preferences: NotificationPrefInput | null = prefRow
    ? {
        inAppEnabled: prefRow.inAppEnabled,
        emailEnabled: prefRow.emailEnabled,
        smsEnabled: prefRow.smsEnabled,
        mutedEvents: Array.isArray(prefRow.mutedEvents)
          ? (prefRow.mutedEvents as string[])
          : null,
      }
    : null;

  const results = [];

  for (const channel of channels) {
    const dedupeKey = buildNotificationDedupeKey({
      audience,
      eventType,
      channel,
      recipientKey,
      entityId,
    });

    const existing = await prisma.notificationDispatchLog.findUnique({
      where: { dedupeKey },
    });

    if (
      existing &&
      (existing.status === "SENT" ||
        existing.status === "SKIPPED_PREFERENCE" ||
        existing.status === "DEAD_LETTER")
    ) {
      results.push(existing);
      continue;
    }

    const allowed = shouldDeliverByPreferences({ channel, eventType, preferences });
    if (!allowed) {
      const skipped = await prisma.notificationDispatchLog.upsert({
        where: { dedupeKey },
        create: {
          dedupeKey,
          audience,
          eventType,
          channel,
          recipientUserId: recipientUserId || null,
          recipientProviderId: recipientProviderId || null,
          recipientEmail: recipientEmail || null,
          recipientPhone: recipientPhone || null,
          title,
          message,
          payload: payload ? (payload as object) : undefined,
          status: "SKIPPED_PREFERENCE",
          maxAttempts,
        },
        update: {
          status: "SKIPPED_PREFERENCE",
        },
      });
      results.push(skipped);
      continue;
    }

    const attemptNumber = (existing?.attempts ?? 0) + 1;
    let deliveryOk = true;
    let deliveryError: string | undefined;

    try {
      if (channel === "IN_APP") {
        if (audience === "PROVIDER" && recipientProviderId) {
          await prisma.providerNotification.create({
            data: {
              providerId: recipientProviderId,
              title,
              message,
              category: eventType,
            },
          });
        } else if (recipientUserId) {
          await prisma.customerNotification.create({
            data: {
              userId: recipientUserId,
              title,
              message,
            },
          });
        }
      } else {
        const res = await deliverExternalChannel({
          channel,
          recipientEmail,
          recipientPhone,
          title,
          message,
        });
        deliveryOk = res.ok;
        deliveryError = res.error;
      }
    } catch (err) {
      deliveryOk = false;
      deliveryError = err instanceof Error ? err.message : "Unknown delivery error";
    }

    const finalStatus = deliveryOk
      ? "SENT"
      : attemptNumber >= maxAttempts
        ? "DEAD_LETTER"
        : "FAILED";

    const log = await prisma.notificationDispatchLog.upsert({
      where: { dedupeKey },
      create: {
        dedupeKey,
        audience,
        eventType,
        channel,
        recipientUserId: recipientUserId || null,
        recipientProviderId: recipientProviderId || null,
        recipientEmail: recipientEmail || null,
        recipientPhone: recipientPhone || null,
        title,
        message,
        payload: payload ? (payload as object) : undefined,
        status: finalStatus,
        attempts: attemptNumber,
        maxAttempts,
        lastError: deliveryError ?? null,
        nextRetryAt: finalStatus === "FAILED" ? computeNextRetryAt(attemptNumber) : null,
        sentAt: deliveryOk ? new Date() : null,
      },
      update: {
        status: finalStatus,
        attempts: attemptNumber,
        lastError: deliveryError ?? null,
        nextRetryAt: finalStatus === "FAILED" ? computeNextRetryAt(attemptNumber) : null,
        sentAt: deliveryOk ? new Date() : undefined,
      },
    });
    results.push(log);
  }

  return results;
}

export async function retryFailedNotifications(limit = 25) {
  const now = new Date();
  const due = await prisma.notificationDispatchLog.findMany({
    where: {
      status: "FAILED",
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    orderBy: { updatedAt: "asc" },
    take: limit,
  });

  const retried = [];
  for (const item of due) {
    const res = await dispatchNotification({
      audience: item.audience as NotificationAudience,
      eventType: item.eventType,
      channels: [item.channel as NotificationChannel],
      recipientUserId: item.recipientUserId,
      recipientProviderId: item.recipientProviderId,
      recipientEmail: item.recipientEmail,
      recipientPhone: item.recipientPhone,
      entityId: item.dedupeKey.split(":").slice(4).join(":") || item.id,
      title: item.title,
      message: item.message,
      maxAttempts: item.maxAttempts,
    });
    retried.push(...res);
  }
  return retried;
}
