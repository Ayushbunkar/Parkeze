import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const createSubscriptionSchema = z.object({
  propertyId: z.string().min(1),
  planName: z.string().trim().min(2).max(100),
  cadence: z.enum(["WEEKLY", "MONTHLY", "CONTRACT"]).default("MONTHLY"),
  monthlyPrice: z.coerce.number().positive(),
  recurringDays: z.array(z.string()).max(7).optional(),
  durationDays: z.coerce.number().int().min(7).max(365).default(30),
});

export async function GET() {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const subscriptions = await prisma.monthlySubscription.findMany({
    where: { userId: authResult.actor.id },
    orderBy: { startAt: "desc" },
  });

  return NextResponse.json({ data: subscriptions });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = createSubscriptionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const property = await prisma.parkingProperty.findUnique({
    where: { id: parsed.data.propertyId },
    select: {
      id: true,
      name: true,
      status: true,
      marketplaceAllocatedSpaces: true,
      blockedSpaces: true,
    },
  });

  if (!property || property.status !== "APPROVED") {
    return NextResponse.json(
      { error: { code: "PROPERTY_UNAVAILABLE", message: "Approved parking property not found." } },
      { status: 404 }
    );
  }

  const now = new Date();
  const activeSubs = await prisma.monthlySubscription.count({
    where: {
      propertyId: property.id,
      status: "ACTIVE",
      endAt: { gt: now },
    },
  });

  const guaranteedCap = Math.max(0, property.marketplaceAllocatedSpaces - property.blockedSpaces);
  if (activeSubs >= guaranteedCap) {
    return NextResponse.json(
      {
        error: {
          code: "GUARANTEED_INVENTORY_EXHAUSTED",
          message:
            "Cannot create recurring subscription: guaranteed marketplace capacity is full at this property.",
        },
      },
      { status: 409 }
    );
  }

  const endAt = new Date(now.getTime() + parsed.data.durationDays * 86_400_000);
  const sub = await prisma.monthlySubscription.create({
    data: {
      userId: authResult.actor.id,
      propertyId: property.id,
      planName: parsed.data.planName,
      cadence: parsed.data.cadence,
      monthlyPrice: parsed.data.monthlyPrice,
      recurringDays: parsed.data.recurringDays ?? ["MON", "TUE", "WED", "THU", "FRI"],
      verifiedInventoryGuaranteed: true,
      startAt: now,
      endAt,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "SUBSCRIPTION_CREATED",
      targetType: "MonthlySubscription",
      targetId: sub.id,
      metadata: { propertyId: property.id, cadence: sub.cadence },
    },
  });

  return NextResponse.json({ data: sub }, { status: 201 });
}
