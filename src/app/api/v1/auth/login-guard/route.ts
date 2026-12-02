import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkLoginAllowed, clearLoginFailures, recordFailedLogin } from "@/lib/login-protection";

const guardSchema = z.object({
  email: z.string().trim().email(),
  action: z.enum(["check", "fail", "clear"]),
});

export async function POST(request: NextRequest) {
  const parsed = guardSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Valid email required." } },
      { status: 400 }
    );
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  const key = `${parsed.data.email.toLowerCase()}:${ip}`;

  if (parsed.data.action === "check") {
    const status = checkLoginAllowed(key);
    if (!status.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "LOGIN_RATE_LIMITED",
            message: `Too many failed login attempts. Retry in ${status.retryAfterSeconds}s.`,
          },
        },
        { status: 429 }
      );
    }
    return NextResponse.json({ data: { allowed: true } });
  }

  if (parsed.data.action === "fail") {
    const result = recordFailedLogin(key);
    return NextResponse.json({ data: result }, { status: result.locked ? 429 : 200 });
  }

  clearLoginFailures(key);
  return NextResponse.json({ data: { cleared: true } });
}
