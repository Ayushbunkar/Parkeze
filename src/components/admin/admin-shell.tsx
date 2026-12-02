"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  CreditCard,
  FileBarChart,
  FileSearch,
  Globe,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  ListChecks,
  ParkingSquare,
  Percent,
  RefreshCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Tag,
  Users,
} from "lucide-react";
import { AppShell, type NavGroup, type NavItem } from "@/components/ds";
import { ROLE_LABELS, type UserRole } from "@/lib/rbac";

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: UserRole };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navGroups: NavGroup[] = [
    {
      title: "Platform",
      items: [
        { id: "adm-overview", label: "Overview", href: "/admin", icon: <LayoutDashboard className="h-4 w-4" />, active: isActive("/admin") },
        { id: "adm-analytics", label: "Analytics", href: "/admin/analytics", icon: <BarChart3 className="h-4 w-4" />, active: isActive("/admin/analytics") },
        { id: "adm-reports", label: "Reports", href: "/admin/analytics#reports", icon: <FileBarChart className="h-4 w-4" /> },
      ],
    },
    {
      title: "Users & Supply",
      items: [
        { id: "adm-customers", label: "Customers", href: "/admin?role=CUSTOMER", icon: <Users className="h-4 w-4" /> },
        { id: "adm-providers", label: "Providers", href: "/admin?role=PROVIDER_OWNER", icon: <Building2 className="h-4 w-4" /> },
        { id: "adm-verification", label: "Provider Verification", href: "/admin?section=verification", icon: <BadgeCheck className="h-4 w-4" /> },
        { id: "adm-properties", label: "Properties", href: "/admin/properties", icon: <Building2 className="h-4 w-4" />, active: isActive("/admin/properties") },
        { id: "adm-listings", label: "Parking Listings", href: "/admin/properties#listings", icon: <ListChecks className="h-4 w-4" /> },
        { id: "adm-inventory", label: "Parking Inventory", href: "/admin/properties#inventory", icon: <ParkingSquare className="h-4 w-4" /> },
      ],
    },
    {
      title: "Bookings & Operations",
      items: [
        { id: "adm-bookings", label: "Bookings", href: "/admin/bookings", icon: <CalendarDays className="h-4 w-4" />, active: isActive("/admin/bookings") },
        { id: "adm-live", label: "Live Operations", href: "/attendant", icon: <Activity className="h-4 w-4" /> },
      ],
    },
    {
      title: "Finance & Settlements",
      items: [
        { id: "adm-payments", label: "Payments", href: "/admin/finance", icon: <CreditCard className="h-4 w-4" />, active: isActive("/admin/finance") },
        { id: "adm-refunds", label: "Refunds", href: "/admin/finance#refunds", icon: <RefreshCcw className="h-4 w-4" /> },
        { id: "adm-commissions", label: "Commissions", href: "/admin/governance?tab=cities", icon: <Percent className="h-4 w-4" /> },
        { id: "adm-settlements", label: "Settlements", href: "/admin/finance#settlements", icon: <Landmark className="h-4 w-4" /> },
      ],
    },
    {
      title: "Trust, Cities & Config",
      items: [
        { id: "adm-cities", label: "Cities", href: "/admin/governance?tab=cities", icon: <Globe className="h-4 w-4" />, active: isActive("/admin/governance") },
        { id: "adm-support", label: "Support Tickets", href: "/admin/support", icon: <HelpCircle className="h-4 w-4" />, active: isActive("/admin/support") },
        { id: "adm-disputes", label: "Disputes", href: "/admin/governance?tab=disputes", icon: <ShieldAlert className="h-4 w-4" /> },
        { id: "adm-reviews", label: "Reviews", href: "/admin/properties#reviews", icon: <Star className="h-4 w-4" /> },
        { id: "adm-promos", label: "Promotions", href: "/admin/governance?tab=promos", icon: <Tag className="h-4 w-4" /> },
        { id: "adm-audit", label: "Audit Logs", href: "/admin/audit", icon: <FileSearch className="h-4 w-4" />, active: isActive("/admin/audit") },
        { id: "adm-staff-perms", label: "Staff Permissions", href: "/admin?section=permissions", icon: <ShieldCheck className="h-4 w-4" /> },
        { id: "adm-settings", label: "System Settings", href: "/admin/governance?tab=flags", icon: <Settings className="h-4 w-4" /> },
      ],
    },
  ];

  const mobileNavItems: NavItem[] = [
    { id: "ma-ov", label: "Overview", href: "/admin", icon: <LayoutDashboard className="h-4 w-4" />, active: isActive("/admin") },
    { id: "ma-props", label: "Properties", href: "/admin/properties", icon: <Building2 className="h-4 w-4" />, active: isActive("/admin/properties") },
    { id: "ma-book", label: "Bookings", href: "/admin/bookings", icon: <CalendarDays className="h-4 w-4" />, active: isActive("/admin/bookings") },
    { id: "ma-fin", label: "Finance", href: "/admin/finance", icon: <CreditCard className="h-4 w-4" />, active: isActive("/admin/finance") },
    { id: "ma-sup", label: "Support", href: "/admin/support", icon: <HelpCircle className="h-4 w-4" />, active: isActive("/admin/support") },
  ];

  return (
    <AppShell
      navGroups={navGroups}
      mobileNavItems={mobileNavItems}
      notifications={[]}
      user={{
        name: user.name,
        email: user.email,
        role: ROLE_LABELS[user.role],
      }}
    >
      {children}
    </AppShell>
  );
}
