"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  Activity,
  BadgeDollarSign,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CalendarRange,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  ParkingSquare,
  Settings,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import { AppShell, type NavGroup, type NavItem, type NotificationItem } from "@/components/ds";
import { ROLE_LABELS, type UserRole } from "@/lib/rbac";

export function ProviderShell({
  user,
  properties = [],
  notifications = [],
  children,
}: {
  user: { name: string; email: string; role: UserRole };
  properties?: { id: string; name: string; city: string }[];
  notifications?: NotificationItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [activePropertyId, setActivePropertyId] = React.useState(
    properties[0]?.id ?? ""
  );
  const isActive = (href: string) =>
    href === "/provider" ? pathname === "/provider" : pathname.startsWith(href);

  const navGroups: NavGroup[] = [
    {
      title: "Core",
      items: [
        {
          id: "overview",
          label: "Overview",
          href: "/provider",
          icon: <LayoutDashboard className="h-4 w-4" />,
          active: isActive("/provider"),
        },
        {
          id: "properties",
          label: "My Properties",
          href: "/provider/properties",
          icon: <Building2 className="h-4 w-4" />,
          active: isActive("/provider/properties"),
        },
        {
          id: "spaces",
          label: "Parking Spaces",
          href: "/provider/spaces",
          icon: <ParkingSquare className="h-4 w-4" />,
          active: isActive("/provider/spaces"),
        },
        {
          id: "calendar",
          label: "Availability Calendar",
          href: "/provider/calendar",
          icon: <CalendarRange className="h-4 w-4" />,
          active: isActive("/provider/calendar"),
        },
      ],
    },
    {
      title: "Operations & Rules",
      items: [
        {
          id: "bookings",
          label: "Bookings",
          href: "/provider/bookings",
          icon: <CalendarDays className="h-4 w-4" />,
          active: isActive("/provider/bookings"),
        },
        {
          id: "operations",
          label: "Live Parking Operations",
          href: "/provider/operations",
          icon: <Activity className="h-4 w-4" />,
          active: isActive("/provider/operations"),
        },
        {
          id: "pricing",
          label: "Pricing & Rules",
          href: "/provider/pricing",
          icon: <SlidersHorizontal className="h-4 w-4" />,
          active: isActive("/provider/pricing"),
        },
        {
          id: "staff",
          label: "Staff Management",
          href: "/provider/staff",
          icon: <Users className="h-4 w-4" />,
          active: isActive("/provider/staff"),
        },
      ],
    },
    {
      title: "Finance & Insights",
      items: [
        {
          id: "earnings",
          label: "Earnings",
          href: "/provider/earnings",
          icon: <BadgeDollarSign className="h-4 w-4" />,
          active: isActive("/provider/earnings"),
        },
        {
          id: "settlements",
          label: "Settlements",
          href: "/provider/settlements",
          icon: <Landmark className="h-4 w-4" />,
          active: isActive("/provider/settlements"),
        },
        {
          id: "reviews",
          label: "Reviews",
          href: "/provider/reviews",
          icon: <Star className="h-4 w-4" />,
          active: isActive("/provider/reviews"),
        },
        {
          id: "analytics",
          label: "Analytics",
          href: "/provider",
          icon: <BarChart3 className="h-4 w-4" />,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          id: "notifications",
          label: "Notifications",
          href: "/provider/notifications",
          icon: <Bell className="h-4 w-4" />,
          active: isActive("/provider/notifications"),
        },
        {
          id: "settings",
          label: "Settings",
          href: "/provider/settings",
          icon: <Settings className="h-4 w-4" />,
          active: isActive("/provider/settings"),
        },
        {
          id: "support",
          label: "Help and Support",
          href: "/provider/support",
          icon: <HelpCircle className="h-4 w-4" />,
          active: isActive("/provider/support"),
        },
      ],
    },
  ];

  const mobileNavItems: NavItem[] = [
    {
      id: "m-overview",
      label: "Overview",
      href: "/provider",
      icon: <LayoutDashboard className="h-4 w-4" />,
      active: isActive("/provider"),
    },
    {
      id: "m-props",
      label: "Properties",
      href: "/provider/properties",
      icon: <Building2 className="h-4 w-4" />,
      active: isActive("/provider/properties"),
    },
    {
      id: "m-spaces",
      label: "Spaces",
      href: "/provider/spaces",
      icon: <ParkingSquare className="h-4 w-4" />,
      active: isActive("/provider/spaces"),
    },
    {
      id: "m-ops",
      label: "Live Ops",
      href: "/provider/operations",
      icon: <Activity className="h-4 w-4" />,
      active: isActive("/provider/operations"),
    },
    {
      id: "m-earn",
      label: "Earnings",
      href: "/provider/earnings",
      icon: <BadgeDollarSign className="h-4 w-4" />,
      active: isActive("/provider/earnings"),
    },
  ];

  return (
    <AppShell
      navGroups={navGroups}
      mobileNavItems={mobileNavItems}
      notifications={notifications}
      user={{
        name: user.name,
        email: user.email,
        role: ROLE_LABELS[user.role],
      }}
    >
      {properties.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Building2 className="h-4 w-4 text-[var(--brand-primary)]" />
            <span>Active Property Context:</span>
          </div>
          <select
            aria-label="Switch active property"
            value={activePropertyId}
            onChange={(e) => setActivePropertyId(e.target.value)}
            className="h-9 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.city})
              </option>
            ))}
          </select>
        </div>
      )}
      {children}
    </AppShell>
  );
}
