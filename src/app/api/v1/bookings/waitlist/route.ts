import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const waitlistSchema = z.object({
  propertyId: z.string().min(1),
  vehicleType: z
    .enum(["STANDARD", "COMPACT", "SUV", "EV_CHARGING", "ACCESSIBLE", "MOTORCYCLE"])
    .default("STANDARD"),
  desiredStart: z.string().min(1),
  desiredEnd: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:create_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = waitlistSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  // Waitlist requests are stored as WAITING and never auto-confirmed as bookings
  const entry = await prisma.bookingWaitlist.create({
    data: {
      propertyId: parsed.data.propertyId,
      customerId: authResult.actor.id,
      vehicleType: parsed.data.vehicleType,
      desiredStart: new Date(parsed.data.desiredStart),
      desiredEnd: new Date(parsed.data.desiredEnd),
      status: "WAITING",
    },
  });

  return NextResponse.json({ data: entry }, { status: 201 });
}
