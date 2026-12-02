import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

const corporateActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("register_account"),
    companyName: z.string().trim().min(2).max(120),
    domain: z.string().trim().min(3).max(100),
    billingEmail: z.string().email().optional(),
    creditLimit: z.coerce.number().min(0).default(5000),
    monthlyBudget: z.coerce.number().min(0).default(2500),
  }),
  z.object({
    action: z.literal("invite_employee"),
    corporateId: z.string().min(1),
    email: z.string().email(),
    role: z.enum(["ADMIN", "EMPLOYEE"]).default("EMPLOYEE"),
    monthlyAllowance: z.coerce.number().min(0).default(200),
  }),
  z.object({
    action: z.literal("issue_invoice"),
    corporateId: z.string().min(1),
    periodLabel: z.string().trim().min(3).max(40),
    totalAmount: z.coerce.number().min(0),
    bookingsCount: z.coerce.number().int().min(0).default(0),
  }),
]);

export async function GET() {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const isStaff = ["SUPER_ADMIN", "FINANCE_ADMIN"].includes(authResult.actor.role);

  const accounts = await prisma.corporateAccount.findMany({
    where: isStaff
      ? undefined
      : {
          members: {
            some: {
              OR: [
                { userId: authResult.actor.id },
                ...(authResult.actor.email ? [{ email: authResult.actor.email }] : []),
              ],
            },
          },
        },
    include: {
      members: true,
      invoices: { orderBy: { createdAt: "desc" }, take: 12 },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ data: accounts });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth();
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = corporateActionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.action === "register_account") {
    const account = await prisma.corporateAccount.create({
      data: {
        companyName: parsed.data.companyName,
        domain: parsed.data.domain.toLowerCase(),
        billingEmail: parsed.data.billingEmail ?? authResult.actor.email,
        creditLimit: parsed.data.creditLimit,
        monthlyBudget: parsed.data.monthlyBudget,
        members: {
          create: {
            userId: authResult.actor.id,
            email: authResult.actor.email,
            role: "ADMIN",
            monthlyAllowance: parsed.data.monthlyBudget,
            status: "ACTIVE",
          },
        },
      },
      include: { members: true },
    });

    await prisma.auditLog.create({
      data: {
        actorId: authResult.actor.id,
        action: "CORPORATE_ACCOUNT_CREATED",
        targetType: "CorporateAccount",
        targetId: account.id,
      },
    });

    return NextResponse.json({ data: account }, { status: 201 });
  }

  if (parsed.data.action === "invite_employee") {
    const member = await prisma.corporateMember.create({
      data: {
        corporateId: parsed.data.corporateId,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        monthlyAllowance: parsed.data.monthlyAllowance,
        status: "INVITED",
      },
    });

    return NextResponse.json({ data: member }, { status: 201 });
  }

  if (!["SUPER_ADMIN", "FINANCE_ADMIN"].includes(authResult.actor.role)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Only Finance or Super Admin can issue corporate invoices." } },
      { status: 403 }
    );
  }

  const invoice = await prisma.corporateInvoice.create({
    data: {
      corporateId: parsed.data.corporateId,
      periodLabel: parsed.data.periodLabel,
      totalAmount: parsed.data.totalAmount,
      bookingsCount: parsed.data.bookingsCount,
      status: "ISSUED",
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "CORPORATE_INVOICE_ISSUED",
      targetType: "CorporateInvoice",
      targetId: invoice.id,
      metadata: { totalAmount: parsed.data.totalAmount },
    },
  });

  return NextResponse.json({ data: invoice }, { status: 201 });
}
