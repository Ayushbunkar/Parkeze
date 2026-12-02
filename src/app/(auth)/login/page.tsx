"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail } from "lucide-react";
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
import { signIn } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const guardRes = await fetch("/api/v1/auth/login-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, action: "check" }),
      });
      if (guardRes.status === 429) {
        const gJson = await guardRes.json();
        setError(gJson?.error?.message || "Too many failed attempts.");
        return;
      }

      const res = await signIn.email({ email, password });
      if (res.error) {
        await fetch("/api/v1/auth/login-guard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, action: "fail" }),
        });
        setError(res.error.message || "Invalid email or password.");
        return;
      }
      await fetch("/api/v1/auth/login-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, action: "clear" }),
      });
      toast({
        title: "Signed in",
        description: "Redirecting to your ParkEazy workspace.",
        variant: "success",
      });
      const nextPath = searchParams.get("next") || "/dashboard";
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle className="text-xl">Sign in to ParkEazy</CardTitle>
        <CardDescription>
          Access your driver passes, facility operations, or admin console.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-[var(--radius-md)] border border-[var(--status-danger-soft)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger)]"
            >
              {error}
            </div>
          )}

          <FormField label="Email address" htmlFor="login-email" required>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="alex@parkeazy.app"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftElement={<Mail className="h-4 w-4" />}
            />
          </FormField>

          <FormField label="Password" htmlFor="login-password" required>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftElement={<Lock className="h-4 w-4" />}
            />
          </FormField>

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--brand-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" size="lg" isLoading={loading}>
            Sign In
          </Button>
        </CardContent>
      </form>
      <CardFooter className="justify-center text-xs text-[var(--text-muted)]">
        New to ParkEazy?{" "}
        <Link
          href="/register"
          className="ml-1 font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Create a customer account
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}
