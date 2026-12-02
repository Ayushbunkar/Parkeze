import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { suggestProviderHourlyRate } from "@/lib/ai-ecosystem";

const suggestSchema = z.object({
  propertyId: z.string().min(1),
  minAllowed: z.coerce.number().positive(),
  maxAllowed: z.coerce.number().positive(),
  isWeekend: z.boolean().default(false),
  isPeakHour: z.boolean().default(false),
});

const reviewSuggestionSchema = z.object({
  id: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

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

  const parsed = suggestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const property = await prisma.parkingProperty.findFirst({
    where: { id: parsed.data.propertyId, providerId: profile.id },
    include: {
      pricingRule: true,
      spaces: { select: { currentState: true } },
    },
  });
  if (!property || !property.pricingRule) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Property or pricing rule not found." } },
      { status: 404 }
    );
  }

  const currentHourly = Number(property.pricingRule.hourlyPrice);
  const occupiedCount = property.spaces.filter(
    (s) => s.currentState === "OCCUPIED" || s.currentState === "BOOKED"
  ).length;
  const occupancyPercent =
    property.spaces.length > 0
      ? Math.round((occupiedCount / property.spaces.length) * 100)
      : 0;

  const suggestion = suggestProviderHourlyRate({
    currentHourly,
    minAllowed: parsed.data.minAllowed,
    maxAllowed: parsed.data.maxAllowed,
    occupancyPercent,
    isWeekend: parsed.data.isWeekend,
    isPeakHour: parsed.data.isPeakHour,
  });

  const saved = await prisma.pricingSuggestion.create({
    data: {
      propertyId: property.id,
      currentHourly,
      suggestedHourly: suggestion.suggestedHourly,
      minAllowed: parsed.data.minAllowed,
      maxAllowed: parsed.data.maxAllowed,
      rationale: suggestion.rationale,
      status: "PENDING_APPROVAL",
    },
  });

  return NextResponse.json({ data: saved }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = reviewSuggestionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const existing = await prisma.pricingSuggestion.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Pricing suggestion not found." } },
      { status: 404 }
    );
  }

  const updated = await prisma.pricingSuggestion.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.decision,
      reviewedById: authResult.actor.id,
      reviewedAt: new Date(),
    },
  });

  if (parsed.data.decision === "APPROVED") {
    await prisma.propertyPricingRule.update({
      where: { propertyId: existing.propertyId },
      data: { hourlyPrice: existing.suggestedHourly },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: `PRICING_SUGGESTION_${parsed.data.decision}`,
      targetType: "PricingSuggestion",
      targetId: updated.id,
      metadata: {
        propertyId: existing.propertyId,
        suggestedHourly: Number(existing.suggestedHourly),
      },
    },
  });

  return NextResponse.json({ data: updated });
}
