"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { Breadcrumbs, type BreadcrumbItem } from "./breadcrumbs";
import { Drawer } from "./drawer";
import { Input } from "./input";
import { ThemeToggle } from "./theme-provider";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  active?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export function SearchCommand({
  value,
  onChange,
  placeholder = "Search facilities, plates, bookings...",
  className,
}: {
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={cn("relative w-full max-w-md", className)}>
      <Input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        leftElement={<Search className="h-4 w-4" />}
        rightElement={
          <kbd className="hidden rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)] sm:inline-block">
            ⌘K
          </kbd>
        }
      />
    </div>
  );
}

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  unread?: boolean;
  category?: "booking" | "ev" | "system";
}

export function NotificationMenu({
  notifications,
  onMarkAllRead,
}: {
  notifications: NotificationItem[];
  onMarkAllRead?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--brand-teal)] ring-2 ring-[var(--bg-surface)]" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-lg)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Notifications
            </span>
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-primary)] hover:underline cursor-pointer"
              >
                <Check className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                You are all caught up.
              </li>
            ) : (
              notifications.map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--bg-surface-hover)]",
                    n.unread && "bg-[var(--brand-primary-soft)]/40"
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      n.unread ? "bg-[var(--brand-teal)]" : "bg-transparent"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {n.time}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ProfileMenu({
  name,
  role,
  email,
  onSignOut,
}: {
  name: string;
  role: string;
  email: string;
  onSignOut?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1.5 transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-full)] bg-[var(--brand-primary)] text-xs font-semibold text-white">
          {initials}
        </span>
        <div className="hidden text-left md:block">
          <p className="text-xs font-semibold leading-none text-[var(--text-primary)]">
            {name}
          </p>
          <p className="mt-0.5 text-[11px] leading-none text-[var(--text-muted)]">
            {role}
          </p>
        </div>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-60 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-1.5 shadow-[var(--shadow-lg)]"
        >
          <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {name}
            </p>
            <p className="truncate text-xs text-[var(--text-muted)]">{email}</p>
            <Badge variant="teal" className="mt-1.5">
              {role}
            </Badge>
          </div>
          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <User className="h-4 w-4 text-[var(--text-muted)]" />
              Account Profile
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Settings className="h-4 w-4 text-[var(--text-muted)]" />
              Preferences
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--text-muted)]" />
              Security & RBAC
            </button>
          </div>
          <div className="border-t border-[var(--border-subtle)] pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignOut?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppSidebar({
  groups,
  collapsed,
  onToggleCollapse,
  footer,
}: {
  groups: NavGroup[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  footer?: React.ReactNode;
}) {
  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)]">
            <CarFront className="h-5 w-5" strokeWidth={2} />
          </span>
          {!collapsed && (
            <span className="truncate text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Park<span className="text-[var(--brand-primary)]">Eazy</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto p-3 space-y-6">
        {groups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors",
                      item.active
                        ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]",
                      collapsed && "justify-center px-2"
                    )}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge !== undefined && (
                          <Badge variant={item.active ? "primary" : "default"}>
                            {item.badge}
                          </Badge>
                        )}
                      </>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {footer && (
        <div className="border-t border-[var(--border-subtle)] p-3">
          {footer}
        </div>
      )}
    </aside>
  );
}

export function DashboardHeader({
  onOpenMobileNav,
  searchValue,
  onSearchChange,
  notifications,
  onMarkAllRead,
  user,
}: {
  onOpenMobileNav: () => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  notifications: NotificationItem[];
  onMarkAllRead?: () => void;
  user: { name: string; role: string; email: string };
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <SearchCommand
          value={searchValue}
          onChange={onSearchChange}
          className="hidden sm:block"
        />
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <ThemeToggle variant="segmented" />
        <NotificationMenu
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
        />
        <ProfileMenu name={user.name} role={user.role} email={user.email} />
      </div>
    </header>
  );
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 pb-6", className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} />
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-h1 text-[var(--text-primary)]">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>
    </div>
  );
}

export function MobileBottomNav({ items }: { items: NavItem[] }) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 inset-x-0 z-40 flex min-h-16 items-center justify-around border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      {items.slice(0, 5).map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={cn(
            "flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-2 py-1 text-[11px] font-medium transition-colors",
            item.active
              ? "text-[var(--brand-primary)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <span
            className={cn(
              "flex h-7 w-10 items-center justify-center rounded-[var(--radius-full)]",
              item.active && "bg-[var(--brand-primary-soft)]"
            )}
          >
            {item.icon}
          </span>
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({
  navGroups,
  mobileNavItems,
  notifications,
  onMarkAllRead,
  user,
  rightPanel,
  children,
}: {
  navGroups: NavGroup[];
  mobileNavItems: NavItem[];
  notifications: NotificationItem[];
  onMarkAllRead?: () => void;
  user: { name: string; role: string; email: string };
  rightPanel?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  return (
    <div className="flex min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <AppSidebar
        groups={navGroups}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title="ParkEazy"
        description="Mobility & Parking Operations"
        side="left"
      >
        <div className="space-y-5">
          <SearchCommand value={search} onChange={setSearch} />
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium",
                        item.active
                          ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
                      )}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && (
                        <Badge variant={item.active ? "primary" : "default"}>
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <DashboardHeader
          onOpenMobileNav={() => setMobileOpen(true)}
          searchValue={search}
          onSearchChange={setSearch}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
          user={user}
        />

        <div className="flex flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <main className="min-w-0 flex-1">{children}</main>
          {rightPanel && (
            <aside className="hidden xl:block w-80 shrink-0 space-y-5">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>

      <MobileBottomNav items={mobileNavItems} />
    </div>
  );
}
