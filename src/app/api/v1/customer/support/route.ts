import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(8).max(2000),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "bookings:read_own" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = ticketSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const ticket = await prisma.customerSupportTicket.create({
    data: {
      userId: authResult.actor.id,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });

  return NextResponse.json({ data: ticket }, { status: 201 });
}
