"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, QrCode } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  ThemeToggle,
  useToast,
} from "@/components/ds";
import { signIn } from "@/lib/auth-client";

export default function AttendantLoginPage() {
  const router = useRouter();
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
      const res = await signIn.email({ email, password });
      if (res.error) {
        setError(res.error.message || "Invalid credentials.");
        return;
      }
      toast({
        title: "Signed in to Gate Console",
        variant: "success",
      });
      router.push("/attendant");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-8">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="teal" dot>
            <QrCode className="h-3.5 w-3.5" /> ParkEazy Gate Staff
          </Badge>
          <ThemeToggle variant="icon" />
        </div>

        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="text-xl">Attendant Sign In</CardTitle>
            <CardDescription>
              Sign in with your staff email and password to scan QR passes and manage vehicle entry/exit.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] bg-[var(--status-danger-soft)] p-3 text-xs font-medium text-[var(--status-danger)]"
                >
                  {error}
                </div>
              )}
              <FormField label="Staff Email" htmlFor="att-email" required>
                <Input
                  id="att-email"
                  type="email"
                  required
                  placeholder="gate@parkeazy.app"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftElement={<Mail className="h-4 w-4" />}
                />
              </FormField>
              <FormField label="Password" htmlFor="att-pass" required>
                <Input
                  id="att-pass"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftElement={<Lock className="h-4 w-4" />}
                />
              </FormField>
              <Button type="submit" size="lg" className="w-full" isLoading={loading}>
                Open Gate Console
              </Button>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  );
}
