import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const citySchema = z.object({
  kind: z.literal("city"),
  name: z.string().min(2),
  slug: z.string().min(2),
  state: z.string().min(2),
  country: z.string().default("US"),
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  taxRate: z.coerce.number().default(8),
  platformFeeRate: z.coerce.number().default(5),
});

const flagSchema = z.object({
  kind: z.literal("flag"),
  key: z.string().min(2),
  description: z.string().min(2),
  enabled: z.boolean(),
});

const promoSchema = z.object({
  kind: z.literal("promo"),
  code: z.string().trim().min(3).max(30),
  discountType: z.enum(["FIXED", "PERCENT"]).default("FIXED"),
  discountValue: z.coerce.number().positive(),
  minBookingAmount: z.coerce.number().min(0).default(0),
});

const disputeSchema = z.object({
  kind: z.literal("dispute"),
  id: z.string().min(1),
  status: z.enum(["UNDER_REVIEW", "RESOLVED_REFUND", "RESOLVED_DENIED"]),
  resolutionNotes: z.string().trim().min(3).max(500),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const body = await request.json();

  if (body?.kind === "city") {
    const parsed = citySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }
    const city = await prisma.cityConfig.upsert({
      where: { slug: parsed.data.slug.toLowerCase() },
      create: {
        name: parsed.data.name,
        slug: parsed.data.slug.toLowerCase(),
        state: parsed.data.state,
        country: parsed.data.country,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        taxRate: parsed.data.taxRate,
        platformFeeRate: parsed.data.platformFeeRate,
      },
      update: {
        name: parsed.data.name,
        taxRate: parsed.data.taxRate,
        platformFeeRate: parsed.data.platformFeeRate,
        isActive: true,
      },
    });
    return NextResponse.json({ data: city }, { status: 201 });
  }

  if (body?.kind === "flag") {
    const parsed = flagSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }
    const flag = await prisma.featureFlag.upsert({
      where: { key: parsed.data.key },
      create: {
        key: parsed.data.key,
        description: parsed.data.description,
        enabled: parsed.data.enabled,
      },
      update: { enabled: parsed.data.enabled },
    });
    return NextResponse.json({ data: flag });
  }

  if (body?.kind === "promo") {
    const parsed = promoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }
    const promo = await prisma.promoCode.create({
      data: {
        code: parsed.data.code.toUpperCase(),
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        minBookingAmount: parsed.data.minBookingAmount,
      },
    });
    return NextResponse.json({ data: promo }, { status: 201 });
  }

  if (body?.kind === "dispute") {
    const parsed = disputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
        { status: 400 }
      );
    }
    const dispute = await prisma.disputeCase.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        resolutionNotes: parsed.data.resolutionNotes,
        resolvedById: authResult.actor.id,
      },
    });
    return NextResponse.json({ data: dispute });
  }

  return NextResponse.json(
    { error: { code: "UNKNOWN_KIND", message: "Unsupported admin config kind." } },
    { status: 400 }
  );
}
