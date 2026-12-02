import * as React from "react";
import Link from "next/link";
import { CarFront } from "lucide-react";
import { Button, ThemeToggle } from "@/components/ds";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)]">
              <CarFront className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Park<span className="text-[var(--brand-primary)]">Eazy</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)]">
            <Link href="/explore" className="rounded-lg px-3 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]">
              Find Parking
            </Link>
            <Link href="/list-your-parking" className="rounded-lg px-3 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]">
              List Your Parking
            </Link>
            <Link href="/how-it-works" className="rounded-lg px-3 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]">
              How It Works
            </Link>
            <Link href="/pricing" className="rounded-lg px-3 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]">
              Pricing
            </Link>
            <Link href="/cities" className="rounded-lg px-3 py-1.5 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]">
              Cities
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle variant="icon" />
            <Link href="/login">
              <Button size="sm" variant="outline">
                Sign In
              </Button>
            </Link>
            <Link href="/register" className="hidden sm:inline-block">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-surface)] py-10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 text-xs sm:grid-cols-4 sm:px-6 lg:px-8">
          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">Drivers</p>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li><Link href="/explore">Find Parking</Link></li>
              <li><Link href="/how-it-works">How It Works</Link></li>
              <li><Link href="/cities">Supported Cities</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">Partners</p>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li><Link href="/list-your-parking">List Your Parking</Link></li>
              <li><Link href="/solutions/hotels">For Hotels</Link></li>
              <li><Link href="/solutions/residential">For Residential Societies</Link></li>
              <li><Link href="/solutions/businesses">For Businesses</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">Company</p>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li><Link href="/about">About ParkEazy</Link></li>
              <li><Link href="/pricing">Pricing</Link></li>
              <li><Link href="/contact">Contact</Link></li>
              <li><Link href="/help">Help Centre</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">Legal</p>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li><Link href="/legal">Terms of Service</Link></li>
              <li><Link href="/legal#privacy">Privacy Policy</Link></li>
              <li><Link href="/legal#refunds">Cancellation & Refunds</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
