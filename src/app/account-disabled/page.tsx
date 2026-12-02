import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ds";

export default function AccountDisabledPage() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] px-4">
      <Card variant="elevated" className="max-w-md w-full text-center">
        <CardHeader>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="mt-3 text-xl">Account Deactivated</CardTitle>
          <CardDescription>
            Your ParkEazy account has been deactivated by an administrator or support agent.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            If you believe this is a mistake, please contact ParkEazy Support.
          </p>
          <Link href="/login">
            <Button variant="outline" className="w-full">
              Return to Sign In
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
