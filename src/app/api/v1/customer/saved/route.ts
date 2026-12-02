import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:browse" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { propertyId } = (await request.json()) as { propertyId?: string };
  if (!propertyId) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Property ID required" } },
      { status: 400 }
    );
  }

  const existing = await prisma.savedProperty.findUnique({
    where: {
      userId_propertyId: {
        userId: authResult.actor.id,
        propertyId,
      },
    },
  });

  if (existing) {
    await prisma.savedProperty.delete({ where: { id: existing.id } });
    return NextResponse.json({ data: { saved: false } });
  }

  await prisma.savedProperty.create({
    data: { userId: authResult.actor.id, propertyId },
  });
  return NextResponse.json({ data: { saved: true } });
}
