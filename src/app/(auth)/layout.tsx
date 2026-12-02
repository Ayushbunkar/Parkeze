import * as React from "react";
import Link from "next/link";
import { CarFront } from "lucide-react";
import { ThemeToggle } from "@/components/ds";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)]">
            <CarFront className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Park<span className="text-[var(--brand-primary)]">Eazy</span>
          </span>
        </Link>
        <ThemeToggle variant="segmented" />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
