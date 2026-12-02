import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { adminUpdateUserSchema } from "@/lib/auth-validators";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth({ permission: "admin:manage_user_status" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = adminUpdateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid user update",
        },
      },
      { status: 400 }
    );
  }

  const { role, isActive } = parsed.data;
  const { actor } = authResult;

  if (role !== undefined && !hasPermission(actor.role, "admin:assign_roles")) {
    return NextResponse.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "Only SUPER_ADMIN may reassign user roles.",
        },
      },
      { status: 403 }
    );
  }

  if (id === actor.id && isActive === false) {
    return NextResponse.json(
      {
        error: {
          code: "SELF_DEACTIVATION_FORBIDDEN",
          message: "You cannot deactivate your own active admin account.",
        },
      },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id },
      data: {
        ...(role !== undefined ? { role } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "ADMIN_USER_UPDATED",
        targetType: "User",
        targetId: id,
        metadata: { role, isActive },
      },
    });

    return user;
  });

  return NextResponse.json({ data: updated });
}
