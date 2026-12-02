"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  CalendarDays,
  CarFront,
  Compass,
  Home,
  Search,
  User,
} from "lucide-react";
import { MobileBottomNav, ThemeToggle, type NavItem } from "@/components/ds";

export function CustomerShell({
  userName,
  children,
}: {
  userName?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/customer" ? pathname === "/customer" : pathname.startsWith(href);

  const mobileItems: NavItem[] = [
    {
      id: "c-home",
      label: "Home",
      href: "/customer",
      icon: <Home className="h-4 w-4" />,
      active: isActive("/customer"),
    },
    {
      id: "c-search",
      label: "Explore",
      href: "/customer/search",
      icon: <Compass className="h-4 w-4" />,
      active: isActive("/customer/search"),
    },
    {
      id: "c-bookings",
      label: "Bookings",
      href: "/customer/account?tab=bookings",
      icon: <CalendarDays className="h-4 w-4" />,
      active: pathname.startsWith("/customer/account"),
    },
    {
      id: "c-saved",
      label: "Saved",
      href: "/customer/account?tab=saved",
      icon: <Bookmark className="h-4 w-4" />,
      active: false,
    },
    {
      id: "c-profile",
      label: "Account",
      href: "/customer/account?tab=profile",
      icon: <User className="h-4 w-4" />,
      active: false,
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/customer" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)]">
              <CarFront className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Park<span className="text-[var(--brand-primary)]">Eazy</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link
              href="/customer"
              className={
                isActive("/customer")
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }
            >
              Home
            </Link>
            <Link
              href="/customer/search"
              className={
                isActive("/customer/search")
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" /> Find Parking
              </span>
            </Link>
            <Link
              href="/customer/account"
              className={
                isActive("/customer/account")
                  ? "text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }
            >
              My Account
            </Link>
            <Link
              href="/onboarding/provider"
              className="text-[var(--brand-teal)] hover:underline"
            >
              Host a Lot
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle variant="segmented" />
            <Link
              href="/customer/account"
              className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-full)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
            >
              <User className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              <span className="hidden sm:inline">{userName ?? "Account"}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      <MobileBottomNav items={mobileItems} />
    </div>
  );
}
