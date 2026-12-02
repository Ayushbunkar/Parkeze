import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  revokeSessionId: z.string().optional(),
});

const deleteSchema = z.object({
  reason: z.string().trim().min(3).max(500).default("User requested account deletion"),
});

export async function GET() {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const [user, sessions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: authResult.actor.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        deletionRequestedAt: true,
      },
    }),
    prisma.session.findMany({
      where: { userId: authResult.actor.id, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ data: { user, sessions } });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = updateProfileSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.revokeSessionId) {
    await prisma.session.deleteMany({
      where: {
        id: parsed.data.revokeSessionId,
        userId: authResult.actor.id,
      },
    });
    return NextResponse.json({ data: { revoked: true } });
  }

  const updated = await prisma.user.update({
    where: { id: authResult.actor.id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
    },
    select: { id: true, name: true, email: true, phone: true },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const body = await request.json().catch(() => ({}));
  const parsed = deleteSchema.safeParse(body);
  const reason = parsed.success ? parsed.data.reason : "User requested deletion";

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: authResult.actor.id },
      data: {
        deletionRequestedAt: new Date(),
        deletionReason: reason,
        isActive: false,
      },
    });
    await tx.session.deleteMany({
      where: { userId: authResult.actor.id },
    });
    await tx.auditLog.create({
      data: {
        actorId: authResult.actor.id,
        action: "ACCOUNT_DELETION_REQUESTED",
        targetType: "User",
        targetId: authResult.actor.id,
        metadata: { reason },
      },
    });
  });

  return NextResponse.json({ data: { deletionRequested: true } });
}
