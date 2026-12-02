import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { pricingRuleSchema } from "@/lib/provider-validators";

const scheduleRuleSchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  ruleType: z.enum([
    "WEEKDAY",
    "WEEKEND",
    "PEAK",
    "OFF_PEAK",
    "OVERNIGHT",
    "EVENT",
    "SEASONAL",
    "HOLIDAY",
  ]),
  multiplier: z.coerce.number().min(0.2).max(5).default(1.0),
  flatOverride: z.coerce.number().positive().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  daysOfWeek: z.array(z.string()).max(7).optional(),
  hoursRange: z.string().max(40).optional(),
  explanation: z.string().trim().min(5).max(300),
});

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) return NextResponse.json({ data: [] });

  const propertyId = request.nextUrl.searchParams.get("propertyId");
  const properties = await prisma.parkingProperty.findMany({
    where: { providerId: profile.id },
    select: { id: true },
  });
  const allowedIds = properties.map((p) => p.id);

  const schedules = await prisma.pricingScheduleRule.findMany({
    where: {
      propertyId: propertyId && allowedIds.includes(propertyId) ? propertyId : { in: allowedIds },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: schedules });
}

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

  const parsed = scheduleRuleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const property = await prisma.parkingProperty.findFirst({
    where: { id: parsed.data.propertyId, providerId: profile.id },
  });
  if (!property) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Property not owned by provider." } },
      { status: 403 }
    );
  }

  const schedule = await prisma.pricingScheduleRule.create({
    data: {
      propertyId: property.id,
      name: parsed.data.name,
      ruleType: parsed.data.ruleType,
      multiplier: parsed.data.multiplier,
      flatOverride: parsed.data.flatOverride ?? null,
      startAt: parsed.data.startAt ? new Date(parsed.data.startAt) : null,
      endAt: parsed.data.endAt ? new Date(parsed.data.endAt) : null,
      daysOfWeek: parsed.data.daysOfWeek ?? [],
      hoursRange: parsed.data.hoursRange ?? null,
      explanation: parsed.data.explanation,
      createdById: authResult.actor.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "PRICING_SCHEDULE_CREATED",
      targetType: "PricingScheduleRule",
      targetId: schedule.id,
      metadata: {
        propertyId: property.id,
        ruleType: schedule.ruleType,
        explanation: schedule.explanation,
      },
    },
  });

  return NextResponse.json({ data: schedule }, { status: 201 });
}

export async function PUT(request: NextRequest) {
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
  const parsed = pricingRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid pricing configuration",
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const property = await prisma.parkingProperty.findFirst({
    where: { id: d.propertyId, providerId: profile.id },
  });
  if (!property) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Property not owned by provider." } },
      { status: 403 }
    );
  }

  const rule = await prisma.propertyPricingRule.upsert({
    where: { propertyId: property.id },
    create: {
      propertyId: property.id,
      hourlyPrice: d.hourlyPrice,
      dailyPrice: d.dailyPrice,
      minDurationMinutes: d.minDurationMinutes,
      maxDurationMinutes: d.maxDurationMinutes,
      gracePeriodMinutes: d.gracePeriodMinutes,
      overtimeHourlyRate: d.overtimeHourlyRate,
      overnightPrice: d.overnightPrice,
      vehicleCategoryRates: d.vehicleCategoryRates,
      cancellationPolicy: d.cancellationPolicy,
    },
    update: {
      hourlyPrice: d.hourlyPrice,
      dailyPrice: d.dailyPrice,
      minDurationMinutes: d.minDurationMinutes,
      maxDurationMinutes: d.maxDurationMinutes,
      gracePeriodMinutes: d.gracePeriodMinutes,
      overtimeHourlyRate: d.overtimeHourlyRate,
      overnightPrice: d.overnightPrice,
      vehicleCategoryRates: d.vehicleCategoryRates,
      cancellationPolicy: d.cancellationPolicy,
    },
  });

  return NextResponse.json({ data: rule });
}
