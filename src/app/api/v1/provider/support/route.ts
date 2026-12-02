import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { supportTicketSchema } from "@/lib/provider-validators";

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const body = await request.json();
  const parsed = supportTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid support ticket",
        },
      },
      { status: 400 }
    );
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      providerId: profile.id,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  return NextResponse.json({ data: ticket }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json({ data: { ok: true } });
  }

  const body = (await request.json()) as {
    action: "mark_notifications_read" | "reply_review";
    reviewId?: string;
    reply?: string;
  };

  if (body.action === "mark_notifications_read") {
    await prisma.providerNotification.updateMany({
      where: { providerId: profile.id, isRead: false },
      data: { isRead: true },
    });
  } else if (body.action === "reply_review" && body.reviewId && body.reply) {
    await prisma.propertyReview.updateMany({
      where: { id: body.reviewId, property: { providerId: profile.id } },
      data: { reply: body.reply },
    });
  }

  return NextResponse.json({ data: { ok: true } });
}
