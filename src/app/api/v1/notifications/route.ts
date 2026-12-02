import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import {
  dispatchNotification,
  retryFailedNotifications,
} from "@/lib/notification-engine";

const preferenceSchema = z.object({
  action: z.literal("update_preferences").optional(),
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  quietHoursFrom: z.string().max(10).nullable().optional(),
  quietHoursTo: z.string().max(10).nullable().optional(),
  mutedEvents: z.array(z.string()).optional(),
});

const dispatchSchema = z.object({
  action: z.enum(["retry_failed", "send"]),
  audience: z.enum(["CUSTOMER", "PROVIDER", "ATTENDANT", "ADMIN"]).optional(),
  eventType: z.string().min(2).optional(),
  channels: z.array(z.enum(["IN_APP", "EMAIL", "SMS"])).optional(),
  recipientUserId: z.string().optional(),
  recipientProviderId: z.string().optional(),
  recipientEmail: z.string().email().optional(),
  recipientPhone: z.string().optional(),
  entityId: z.string().optional(),
  title: z.string().min(2).optional(),
  message: z.string().min(2).optional(),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const actor = authResult.actor;
  const providerProfile = await getActorProviderProfile(actor);

  const [preferences, customerNotifs, providerNotifs, dispatchHistory] =
    await Promise.all([
      prisma.notificationPreference.findUnique({ where: { userId: actor.id } }),
      prisma.customerNotification.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      providerProfile
        ? prisma.providerNotification.findMany({
            where: { providerId: providerProfile.id },
            orderBy: { createdAt: "desc" },
            take: 30,
          })
        : Promise.resolve([]),
      prisma.notificationDispatchLog.findMany({
        where: {
          OR: [
            { recipientUserId: actor.id },
            ...(providerProfile ? [{ recipientProviderId: providerProfile.id }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

  return NextResponse.json({
    data: {
      preferences: preferences ?? {
        userId: actor.id,
        inAppEnabled: true,
        emailEnabled: true,
        smsEnabled: false,
        quietHoursFrom: null,
        quietHoursTo: null,
        mutedEvents: [],
      },
      customerNotifications: customerNotifs,
      providerNotifications: providerNotifs,
      dispatchHistory,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const body = await request.json();
  if (body?.action === "mark_all_read") {
    await prisma.customerNotification.updateMany({
      where: { userId: authResult.actor.id, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ data: { ok: true } });
  }

  const parsed = preferenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const updated = await prisma.notificationPreference.upsert({
    where: { userId: authResult.actor.id },
    create: {
      userId: authResult.actor.id,
      inAppEnabled: parsed.data.inAppEnabled ?? true,
      emailEnabled: parsed.data.emailEnabled ?? true,
      smsEnabled: parsed.data.smsEnabled ?? false,
      quietHoursFrom: parsed.data.quietHoursFrom ?? null,
      quietHoursTo: parsed.data.quietHoursTo ?? null,
      mutedEvents: parsed.data.mutedEvents ?? [],
    },
    update: {
      ...(parsed.data.inAppEnabled !== undefined
        ? { inAppEnabled: parsed.data.inAppEnabled }
        : {}),
      ...(parsed.data.emailEnabled !== undefined
        ? { emailEnabled: parsed.data.emailEnabled }
        : {}),
      ...(parsed.data.smsEnabled !== undefined
        ? { smsEnabled: parsed.data.smsEnabled }
        : {}),
      ...(parsed.data.quietHoursFrom !== undefined
        ? { quietHoursFrom: parsed.data.quietHoursFrom }
        : {}),
      ...(parsed.data.quietHoursTo !== undefined
        ? { quietHoursTo: parsed.data.quietHoursTo }
        : {}),
      ...(parsed.data.mutedEvents !== undefined
        ? { mutedEvents: parsed.data.mutedEvents }
        : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = dispatchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.action === "retry_failed") {
    const retried = await retryFailedNotifications(25);
    return NextResponse.json({ data: { retriedCount: retried.length, items: retried } });
  }

  if (!parsed.data.audience || !parsed.data.eventType || !parsed.data.title || !parsed.data.message) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "audience, eventType, title, and message are required for send.",
        },
      },
      { status: 400 }
    );
  }

  const logs = await dispatchNotification({
    audience: parsed.data.audience,
    eventType: parsed.data.eventType,
    channels: parsed.data.channels ?? ["IN_APP"],
    recipientUserId: parsed.data.recipientUserId,
    recipientProviderId: parsed.data.recipientProviderId,
    recipientEmail: parsed.data.recipientEmail,
    recipientPhone: parsed.data.recipientPhone,
    entityId: parsed.data.entityId ?? `manual-${Date.now()}`,
    title: parsed.data.title,
    message: parsed.data.message,
  });

  return NextResponse.json({ data: logs }, { status: 201 });
}
