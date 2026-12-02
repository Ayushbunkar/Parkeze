import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { adminReviewProviderSchema } from "@/lib/auth-validators";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth({ permission: "admin:approve_providers" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = adminReviewProviderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid review payload",
        },
      },
      { status: 400 }
    );
  }

  const { status, rejectionReason } = parsed.data;
  const { actor } = authResult;

  const updated = await prisma.$transaction(async (tx) => {
    const profile = await tx.providerProfile.update({
      where: { id },
      data: {
        status,
        rejectionReason: status === "REJECTED" ? rejectionReason || null : null,
        approvedAt: status === "APPROVED" ? new Date() : null,
        approvedById: status === "APPROVED" ? actor.id : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: `PROVIDER_${status}`,
        targetType: "ProviderProfile",
        targetId: id,
        metadata: { rejectionReason },
      },
    });

    return profile;
  });

  return NextResponse.json({ data: updated });
}
