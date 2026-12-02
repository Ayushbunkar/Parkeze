"use client";

import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { Button, ThemeToggle } from "@/components/ds";
import { useSession } from "@/lib/auth-client";

export function PublicNavActions() {
  const { data: session, isPending } = useSession();
  const isLoggedIn = Boolean(session?.user);

  return (
    <div className="flex items-center gap-2.5">
      <ThemeToggle variant="icon" />
      {!isPending && isLoggedIn ? (
        <Link href="/dashboard">
          <Button size="sm" leftIcon={<LayoutDashboard className="h-4 w-4" />}>
            Dashboard
          </Button>
        </Link>
      ) : (
        <>
          <Link href="/login">
            <Button size="sm" variant="outline">
              Sign In
            </Button>
          </Link>
          <Link href="/register" className="hidden sm:inline-block">
            <Button size="sm">Get Started</Button>
          </Link>
        </>
      )}
    </div>
  );
}
