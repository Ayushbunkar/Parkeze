import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPhoneOtpSchema } from "@/lib/auth-validators";
import { getServerActor } from "@/lib/auth-guard";
import { hashOtpCode } from "@/lib/otp";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifyPhoneOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid OTP payload",
          },
        },
        { status: 400 }
      );
    }

    const { phone, code } = parsed.data;
    const expectedHash = hashOtpCode(phone, code);

    const record = await prisma.phoneOtp.findFirst({
      where: {
        phone,
        codeHash: expectedHash,
        consumed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_OR_EXPIRED_OTP",
            message: "The verification code is invalid or has expired.",
          },
        },
        { status: 400 }
      );
    }

    const actor = await getServerActor();

    await prisma.$transaction(async (tx) => {
      await tx.phoneOtp.update({
        where: { id: record.id },
        data: { consumed: true },
      });

      const targetUserId = actor?.id ?? record.userId;
      if (targetUserId) {
        await tx.user.update({
          where: { id: targetUserId },
          data: { phone, phoneVerified: true },
        });
      }
    });

    return NextResponse.json({
      data: { verified: true, phone },
    });
  } catch (err) {
    console.error("[phone-otp/verify]", err);
    return NextResponse.json(
      { error: { code: "OTP_VERIFY_FAILED", message: "Unable to verify OTP." } },
      { status: 500 }
    );
  }
}
