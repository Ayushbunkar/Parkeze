"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CarFront,
  ClipboardCheck,
  LayoutDashboard,
  QrCode,
  Shield,
  Users,
} from "lucide-react";
import { AppShell, type NavGroup, type NavItem } from "@/components/ds";
import { signOut } from "@/lib/auth-client";
import { ROLE_LABELS, type UserRole } from "@/lib/rbac";

function getNavForRole(role: UserRole): {
  groups: NavGroup[];
  mobile: NavItem[];
} {
  switch (role) {
    case "CUSTOMER":
      return {
        groups: [
          {
            title: "Driver",
            items: [
              {
                id: "c-home",
                label: "Find Parking",
                href: "/customer",
                icon: <CarFront className="h-4 w-4" />,
                active: true,
              },
              {
                id: "c-onboard",
                label: "My Vehicle",
                href: "/onboarding/customer",
                icon: <ClipboardCheck className="h-4 w-4" />,
              },
              {
                id: "c-provider",
                label: "Become a Provider",
                href: "/onboarding/provider",
                icon: <Building2 className="h-4 w-4" />,
              },
            ],
          },
        ],
        mobile: [
          {
            id: "mc-home",
            label: "Explore",
            href: "/customer",
            icon: <CarFront className="h-4 w-4" />,
            active: true,
          },
          {
            id: "mc-veh",
            label: "Vehicle",
            href: "/onboarding/customer",
            icon: <ClipboardCheck className="h-4 w-4" />,
          },
          {
            id: "mc-prov",
            label: "Host Lot",
            href: "/onboarding/provider",
            icon: <Building2 className="h-4 w-4" />,
          },
        ],
      };
    case "PROVIDER_OWNER":
    case "PROVIDER_MANAGER":
      return {
        groups: [
          {
            title: "Operations",
            items: [
              {
                id: "p-home",
                label: "Provider Overview",
                href: "/provider",
                icon: <LayoutDashboard className="h-4 w-4" />,
                active: true,
              },
              {
                id: "p-gate",
                label: "Gate Console",
                href: "/attendant",
                icon: <QrCode className="h-4 w-4" />,
              },
              {
                id: "p-onboard",
                label: "Onboarding Status",
                href: "/onboarding/provider",
                icon: <Building2 className="h-4 w-4" />,
              },
            ],
          },
        ],
        mobile: [
          {
            id: "mp-home",
            label: "Overview",
            href: "/provider",
            icon: <LayoutDashboard className="h-4 w-4" />,
            active: true,
          },
          {
            id: "mp-gate",
            label: "Gate",
            href: "/attendant",
            icon: <QrCode className="h-4 w-4" />,
          },
        ],
      };
    case "PARKING_ATTENDANT":
      return {
        groups: [
          {
            title: "Gate Operations",
            items: [
              {
                id: "a-home",
                label: "Gate Console",
                href: "/attendant",
                icon: <QrCode className="h-4 w-4" />,
                active: true,
              },
            ],
          },
        ],
        mobile: [
          {
            id: "ma-home",
            label: "Gate",
            href: "/attendant",
            icon: <QrCode className="h-4 w-4" />,
            active: true,
          },
        ],
      };
    default:
      return {
        groups: [
          {
            title: "Administration",
            items: [
              {
                id: "adm-users",
                label: "Users & Approvals",
                href: "/admin",
                icon: <Users className="h-4 w-4" />,
                active: true,
              },
              {
                id: "adm-prov",
                label: "Provider View",
                href: "/provider",
                icon: <Building2 className="h-4 w-4" />,
              },
              {
                id: "adm-gate",
                label: "Gate Console",
                href: "/attendant",
                icon: <Shield className="h-4 w-4" />,
              },
            ],
          },
        ],
        mobile: [
          {
            id: "madm-users",
            label: "Users",
            href: "/admin",
            icon: <Users className="h-4 w-4" />,
            active: true,
          },
          {
            id: "madm-prov",
            label: "Providers",
            href: "/provider",
            icon: <Building2 className="h-4 w-4" />,
          },
        ],
      };
  }
}

export function RolePortalShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: UserRole };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const nav = getNavForRole(user.role);

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <AppShell
      navGroups={nav.groups}
      mobileNavItems={nav.mobile}
      notifications={[]}
      user={{
        name: user.name,
        email: user.email,
        role: ROLE_LABELS[user.role],
      }}
      rightPanel={
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-xs space-y-2">
          <p className="font-semibold text-[var(--text-primary)]">
            Active Session
          </p>
          <p className="text-[var(--text-muted)]">
            Role verified server-side as{" "}
            <strong className="text-[var(--brand-primary)]">{user.role}</strong>.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2 text-xs font-medium text-[var(--status-danger)] hover:underline cursor-pointer"
          >
            Sign out of session
          </button>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
