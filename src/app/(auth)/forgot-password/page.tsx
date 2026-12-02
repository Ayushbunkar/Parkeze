"use client";

import * as React from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import {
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
import { requestPasswordReset } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });
      setSent(true);
      toast({
        title: "Reset link sent",
        description: "If an account exists for that email, check your inbox.",
        variant: "success",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle className="text-xl">Forgot password</CardTitle>
        <CardDescription>
          Enter your email address and we will send you a password reset link.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {sent ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--brand-teal-border)] bg-[var(--brand-teal-soft)] p-3.5 text-sm text-[var(--brand-teal)]">
              Check your email for the password reset instructions.
            </div>
          ) : (
            <>
              <FormField label="Email Address" htmlFor="fp-email" required>
                <Input
                  id="fp-email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftElement={<Mail className="h-4 w-4" />}
                />
              </FormField>
              <Button type="submit" className="w-full" size="lg" isLoading={loading}>
                Send Reset Link
              </Button>
            </>
          )}
        </CardContent>
      </form>
      <CardFooter className="justify-center text-xs text-[var(--text-muted)]">
        <Link href="/login" className="font-semibold text-[var(--brand-primary)] hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
