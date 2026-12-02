import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const eventSchema = z.object({
  event: z.enum([
    "website_visit",
    "search_initiated",
    "search_results_displayed",
    "listing_opened",
    "provider_registration_started",
    "provider_registration_completed",
    "booking_started",
    "payment_initiated",
    "booking_confirmed",
  ]),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

const PII_KEYS = new Set(["email", "phone", "name", "licensePlate", "password"]);

export async function POST(request: NextRequest) {
  const parsed = eventSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_EVENT", message: "Invalid analytics event." } },
      { status: 400 }
    );
  }

  // Strip any accidental PII keys before recording
  const sanitizedMeta: Record<string, string | number | boolean> = {};
  if (parsed.data.metadata) {
    for (const [k, v] of Object.entries(parsed.data.metadata)) {
      if (!PII_KEYS.has(k)) sanitizedMeta[k] = v;
    }
  }

  const citySlug =
    typeof sanitizedMeta.citySlug === "string" ? sanitizedMeta.citySlug : null;
  const locality =
    typeof sanitizedMeta.locality === "string" ? sanitizedMeta.locality : null;
  const propertyId =
    typeof sanitizedMeta.propertyId === "string" ? sanitizedMeta.propertyId : null;
  const sessionId =
    typeof sanitizedMeta.sessionId === "string" ? sanitizedMeta.sessionId : null;

  const created = await prisma.analyticsEvent.create({
    data: {
      eventName: parsed.data.event,
      citySlug,
      locality,
      propertyId,
      sessionId,
      metadata: sanitizedMeta,
    },
  });

  return NextResponse.json({
    data: {
      id: created.id,
      recorded: true,
      event: parsed.data.event,
      metadata: sanitizedMeta,
    },
  });
}
