import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { CarFront, QrCode, ShieldCheck, Zap } from "lucide-react";
import { ThemeToggle } from "@/components/ds";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-sm">
            <CarFront className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Park<span className="text-[var(--brand-primary)]">Eazy</span>
          </span>
        </Link>
        <ThemeToggle variant="segmented" />
      </header>

      <main className="flex flex-1 items-center justify-center bg-mobility-grid px-4 py-8 sm:py-12">
        <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="hidden lg:col-span-5 lg:flex flex-col justify-between rounded-[var(--radius-xl)] bg-gradient-to-br from-[#102A56] via-[#0F2347] to-[#0B1220] p-8 text-white shadow-2xl">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#5EEAD4]">
                ParkEazy Mobility Platform
              </span>
              <h2 className="text-2xl font-bold leading-snug">
                Verified parking, instant bay locking, and seamless gate entry.
              </h2>
              <p className="text-sm text-slate-300">
                One unified account for drivers, property owners, and gate attendants.
              </p>
              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-white/15">
                <Image
                  src="/images/ev-charging-bay.jpg"
                  alt="ParkEazy EV charging bay"
                  fill
                  className="object-cover"
                />
              </div>
            </div>

            <div className="mt-8 space-y-3 border-t border-white/10 pt-6 text-xs text-slate-200">
              <p className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#14B8A6]" />
                Server-verified Razorpay checkout &amp; refund protection
              </p>
              <p className="flex items-center gap-2.5">
                <QrCode className="h-4 w-4 text-[#60A5FA]" />
                HMAC-signed QR &amp; PIN digital parking pass
              </p>
              <p className="flex items-center gap-2.5">
                <Zap className="h-4 w-4 text-[#14B8A6]" />
                Live bay occupancy &amp; EV charging availability
              </p>
            </div>
          </div>

          <div className="w-full max-w-md mx-auto lg:col-span-7">{children}</div>
        </div>
      </main>
    </div>
  );
}
