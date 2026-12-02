import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "admin:view_users" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() || "";
  const role = searchParams.get("role")?.trim() || "";

  const users = await prisma.user.findMany({
    where: {
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(role ? { role: role as never } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerified: true,
      phoneVerified: true,
      createdAt: true,
      providerProfile: {
        select: {
          id: true,
          businessName: true,
          category: true,
          status: true,
        },
      },
    },
  });

  return NextResponse.json({ data: users });
}
