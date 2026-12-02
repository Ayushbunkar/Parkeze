"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  useToast,
} from "@/components/ds";
import { signUp } from "@/lib/auth-client";
import { customerRegisterSchema } from "@/lib/auth-validators";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = React.useState<"details" | "otp">("details");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [devOtpHint, setDevOtpHint] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = customerRegisterSchema.safeParse({
      name,
      email,
      phone,
      password,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details.");
      return;
    }

    setLoading(true);
    try {
      const res = await signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        phone: parsed.data.phone,
      } as never);

      if (res.error) {
        setError(res.error.message || "Unable to create account.");
        return;
      }

      // Trigger phone OTP verification
      const otpRes = await fetch("/api/v1/auth/phone-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: parsed.data.phone }),
      });
      const otpJson = await otpRes.json();
      if (otpJson?.data?.devCode) {
        setDevOtpHint(otpJson.data.devCode);
      }

      toast({
        title: "Account created",
        description: "Verify your phone number to complete customer onboarding.",
        variant: "success",
      });
      setStep("otp");
    } catch {
      setError("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/phone-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "Invalid verification code.");
        return;
      }
      toast({
        title: "Phone verified",
        description: "Welcome to ParkEazy!",
        variant: "success",
      });
      router.push("/onboarding/customer");
      router.refresh();
    } catch {
      setError("Unable to verify OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card variant="elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <Badge variant="teal">Customer Signup</Badge>
          <span className="text-xs text-[var(--text-muted)]">
            Step {step === "details" ? "1" : "2"} of 2
          </span>
        </div>
        <CardTitle className="mt-2 text-xl">
          {step === "details"
            ? "Create your ParkEazy account"
            : "Verify your phone number"}
        </CardTitle>
        <CardDescription>
          {step === "details"
            ? "Find, book, and unlock parking bays in seconds."
            : `Enter the 6-digit code sent to ${phone}.`}
        </CardDescription>
      </CardHeader>

      {step === "details" ? (
        <form onSubmit={handleRegister}>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-[var(--radius-md)] border border-[var(--status-danger-soft)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
              >
                {error}
              </div>
            )}

            <FormField label="Full Name" htmlFor="reg-name" required>
              <Input
                id="reg-name"
                required
                placeholder="Constantine Nowak"
                value={name}
                onChange={(e) => setName(e.target.value)}
                leftElement={<User className="h-4 w-4" />}
              />
            </FormField>

            <FormField label="Email Address" htmlFor="reg-email" required>
              <Input
                id="reg-email"
                type="email"
                required
                placeholder="driver@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftElement={<Mail className="h-4 w-4" />}
              />
            </FormField>

            <FormField label="Phone Number" htmlFor="reg-phone" required>
              <Input
                id="reg-phone"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftElement={<Phone className="h-4 w-4" />}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="reg-password"
              required
              helperText="Minimum 8 characters."
            >
              <Input
                id="reg-password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftElement={<Lock className="h-4 w-4" />}
              />
            </FormField>

            <Button type="submit" className="w-full" size="lg" isLoading={loading}>
              Create Customer Account
            </Button>
          </CardContent>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-[var(--radius-md)] border border-[var(--status-danger-soft)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
              >
                {error}
              </div>
            )}
            {devOtpHint && (
              <div className="rounded-[var(--radius-md)] border border-[var(--brand-teal-border)] bg-[var(--brand-teal-soft)] px-3.5 py-2.5 text-xs text-[var(--brand-teal)]">
                Dev Mode OTP (Twilio not configured):{" "}
                <strong className="font-mono">{devOtpHint}</strong>
              </div>
            )}
            <FormField label="6-Digit Verification Code" htmlFor="otp-code" required>
              <Input
                id="otp-code"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                leftElement={<ShieldCheck className="h-4 w-4" />}
              />
            </FormField>
            <Button type="submit" className="w-full" size="lg" isLoading={loading}>
              Verify & Continue
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => router.push("/onboarding/customer")}
            >
              Skip for now
            </Button>
          </CardContent>
        </form>
      )}

      <CardFooter className="flex-col gap-2 text-xs text-[var(--text-muted)]">
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Sign in
          </Link>
        </p>
        <p>
          Own a parking facility?{" "}
          <Link
            href="/onboarding/provider"
            className="font-semibold text-[var(--brand-teal)] hover:underline"
          >
            Apply as a Provider
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
