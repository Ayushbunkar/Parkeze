import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { providerOnboardingSchema } from "@/lib/auth-validators";

export async function GET() {
  const authResult = await requireApiAuth({ permission: "provider:onboard" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await prisma.providerProfile.findUnique({
    where: { userId: authResult.actor.id },
  });

  return NextResponse.json({ data: profile });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "provider:onboard" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const body = await request.json();
  const parsed = providerOnboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid onboarding data",
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const { actor } = authResult;

  const profile = await prisma.$transaction(async (tx) => {
    const saved = await tx.providerProfile.upsert({
      where: { userId: actor.id },
      create: {
        userId: actor.id,
        ownerName: data.ownerName,
        businessEmail: data.businessEmail,
        phone: data.phone,
        businessName: data.businessName,
        category: data.category,
        propertyCount: data.propertyCount,
        addressLine1: data.addressLine1,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        taxId: data.taxId || null,
        registrationNumber: data.registrationNumber,
        verificationNotes: data.verificationNotes || null,
        verificationDocUrl: data.verificationDocUrl || null,
        status: "PENDING_VERIFICATION",
      },
      update: {
        ownerName: data.ownerName,
        businessEmail: data.businessEmail,
        phone: data.phone,
        businessName: data.businessName,
        category: data.category,
        propertyCount: data.propertyCount,
        addressLine1: data.addressLine1,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        taxId: data.taxId || null,
        registrationNumber: data.registrationNumber,
        verificationNotes: data.verificationNotes || null,
        verificationDocUrl: data.verificationDocUrl || null,
        status: "PENDING_VERIFICATION",
        rejectionReason: null,
      },
    });

    if (actor.role === "CUSTOMER") {
      await tx.user.update({
        where: { id: actor.id },
        data: { role: "PROVIDER_OWNER" },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PROVIDER_ONBOARDING_SUBMITTED",
        targetType: "ProviderProfile",
        targetId: saved.id,
        metadata: { businessName: saved.businessName, category: saved.category },
      },
    });

    return saved;
  });

  return NextResponse.json({ data: profile }, { status: 201 });
}
