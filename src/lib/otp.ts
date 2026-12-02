import crypto from "crypto";
import nodemailer from "nodemailer";

export function isPhoneOtpConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

export function isEmailConfigured(): boolean {
  return isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY);
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtpCode(phone: string, code: string): string {
  const secret = process.env.BETTER_AUTH_SECRET || "parkeazy-dev-otp-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`${phone}:${code}`)
    .digest("hex");
}

export async function dispatchSmsOtp(
  phone: string,
  code: string
): Promise<{ delivered: boolean; channel: "twilio" | "dev_console" }> {
  if (isPhoneOtpConfigured()) {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const token = process.env.TWILIO_AUTH_TOKEN!;
    const from = process.env.TWILIO_PHONE_NUMBER!;

    const body = new URLSearchParams({
      To: phone,
      From: from,
      Body: `Your ParkEazy verification code is ${code}. It expires in 10 minutes.`,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      }
    );

    if (!res.ok) {
      throw new Error(`Twilio SMS dispatch failed (${res.status})`);
    }
    return { delivered: true, channel: "twilio" };
  }

  console.info(`[ParkEazy OTP] Verification code for ${phone}: ${code}`);
  return { delivered: false, channel: "dev_console" };
}

export async function sendSmtpEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}): Promise<void> {
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from:
      process.env.EMAIL_FROM ||
      `ParkEazy <${process.env.SMTP_USER || "no-reply@parkeazy.app"}>`,
    to,
    subject,
    html,
    text,
  });
}

export async function dispatchTransactionalEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  if (isSmtpConfigured()) {
    try {
      await sendSmtpEmail({ to, subject, html });
    } catch (err) {
      console.error("[ParkEazy Email] SMTP failed:", err);
    }
    return;
  }

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "ParkEazy <no-reply@parkeazy.app>",
        to: [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      console.error(`[ParkEazy Email] Resend failed (${res.status})`);
    }
    return;
  }

  console.info(`[ParkEazy Email] To: ${to} | Subject: ${subject}\n${html}`);
}
