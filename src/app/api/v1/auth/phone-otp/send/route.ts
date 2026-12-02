import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendPhoneOtpSchema } from "@/lib/auth-validators";
import { getServerActor } from "@/lib/auth-guard";
import { dispatchSmsOtp, generateOtpCode, hashOtpCode } from "@/lib/otp";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = sendPhoneOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid phone number",
          },
        },
        { status: 400 }
      );
    }

    const actor = await getServerActor();
    const { phone } = parsed.data;
    const code = generateOtpCode();
    const codeHash = hashOtpCode(phone, code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.phoneOtp.create({
      data: {
        userId: actor?.id ?? null,
        phone,
        codeHash,
        expiresAt,
      },
    });

    const delivery = await dispatchSmsOtp(phone, code);

    return NextResponse.json({
      data: {
        sent: true,
        channel: delivery.channel,
        expiresAt: expiresAt.toISOString(),
        ...(process.env.NODE_ENV !== "production" && !delivery.delivered
          ? { devCode: code }
          : {}),
      },
    });
  } catch (err) {
    console.error("[phone-otp/send]", err);
    return NextResponse.json(
      { error: { code: "OTP_SEND_FAILED", message: "Unable to send OTP." } },
      { status: 500 }
    );
  }
}
