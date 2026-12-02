import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { dispatchNotification } from "@/lib/notification-engine";

const reviewSchema = z.object({
  propertyId: z.string().min(1),
  bookingId: z.string().min(1).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
});

const patchReviewSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("report"),
    reviewId: z.string().min(1),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal("moderate"),
    reviewId: z.string().min(1),
    moderationStatus: z.enum(["APPROVED", "PENDING_MODERATION", "HIDDEN", "REJECTED"]),
  }),
]);

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = reviewSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  // Verify the customer has an eligible completed/checked-out booking for this property
  const eligibleBooking = await prisma.propertyBooking.findFirst({
    where: {
      ...(parsed.data.bookingId ? { id: parsed.data.bookingId } : {}),
      propertyId: parsed.data.propertyId,
      customerId: authResult.actor.id,
      status: { in: ["COMPLETED", "CHECKED_OUT"] },
    },
    include: {
      property: { select: { id: true, name: true, providerId: true } },
    },
    orderBy: { endTime: "desc" },
  });

  if (!eligibleBooking) {
    return NextResponse.json(
      {
        error: {
          code: "ELIGIBLE_BOOKING_REQUIRED",
          message:
            "Only customers with a completed booking at this property can submit a verified review.",
        },
      },
      { status: 403 }
    );
  }

  const alreadyReviewed = await prisma.propertyReview.findUnique({
    where: { bookingId: eligibleBooking.id },
  });
  if (alreadyReviewed) {
    return NextResponse.json(
      {
        error: {
          code: "DUPLICATE_REVIEW",
          message: "You have already submitted a verified review for this booking.",
        },
      },
      { status: 409 }
    );
  }

  const review = await prisma.propertyReview.create({
    data: {
      propertyId: parsed.data.propertyId,
      userId: authResult.actor.id,
      bookingId: eligibleBooking.id,
      customerName: authResult.actor.name,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isVerifiedBooking: true,
      moderationStatus: "APPROVED",
    },
  });

  await dispatchNotification({
    audience: "PROVIDER",
    eventType: "NEW_REVIEW",
    channels: ["IN_APP"],
    recipientProviderId: eligibleBooking.property.providerId,
    entityId: review.id,
    title: `New ${parsed.data.rating}★ Verified Review`,
    message: `${authResult.actor.name} reviewed ${eligibleBooking.property.name}: "${parsed.data.comment.slice(0, 100)}"`,
  });

  return NextResponse.json({ data: review }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = patchReviewSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.action === "report") {
    const existing = await prisma.propertyReview.findUnique({
      where: { id: parsed.data.reviewId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Review not found." } },
        { status: 404 }
      );
    }

    const nextCount = existing.reportedCount + 1;
    const updated = await prisma.propertyReview.update({
      where: { id: existing.id },
      data: {
        reportedCount: nextCount,
        reportReason: parsed.data.reason,
        moderationStatus: nextCount >= 3 ? "PENDING_MODERATION" : existing.moderationStatus,
      },
    });
    return NextResponse.json({ data: updated });
  }

  if (!["SUPER_ADMIN", "SUPPORT_AGENT"].includes(authResult.actor.role)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Only Support or Super Admin can moderate reviews." } },
      { status: 403 }
    );
  }

  const moderated = await prisma.propertyReview.update({
    where: { id: parsed.data.reviewId },
    data: { moderationStatus: parsed.data.moderationStatus },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: `REVIEW_MODERATED_${parsed.data.moderationStatus}`,
      targetType: "PropertyReview",
      targetId: moderated.id,
      metadata: { moderationStatus: parsed.data.moderationStatus },
    },
  });

  return NextResponse.json({ data: moderated });
}
