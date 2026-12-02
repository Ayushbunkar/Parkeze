export const USER_ROLES = [
  "CUSTOMER",
  "PROVIDER_OWNER",
  "PROVIDER_MANAGER",
  "PARKING_ATTENDANT",
  "SUPER_ADMIN",
  "SUPPORT_AGENT",
  "FINANCE_ADMIN",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type ProviderStatus =
  | "INCOMPLETE"
  | "PENDING_VERIFICATION"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export type Permission =
  | "facilities:browse"
  | "bookings:create_own"
  | "bookings:read_own"
  | "vehicles:manage_own"
  | "provider:onboard"
  | "provider:publish_listing"
  | "facilities:manage_assigned"
  | "facilities:manage_owned"
  | "staff:manage_assigned"
  | "gate:check_in_out"
  | "gate:slot_override"
  | "admin:view_users"
  | "admin:manage_user_status"
  | "admin:assign_roles"
  | "admin:approve_providers"
  | "admin:view_audit_logs"
  | "finance:view_provider"
  | "finance:manage_platform";

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  CUSTOMER: [
    "facilities:browse",
    "bookings:create_own",
    "bookings:read_own",
    "vehicles:manage_own",
    "provider:onboard",
  ],
  PROVIDER_OWNER: [
    "facilities:browse",
    "provider:onboard",
    "provider:publish_listing",
    "facilities:manage_owned",
    "facilities:manage_assigned",
    "staff:manage_assigned",
    "gate:check_in_out",
    "gate:slot_override",
    "finance:view_provider",
  ],
  PROVIDER_MANAGER: [
    "facilities:browse",
    "facilities:manage_assigned",
    "staff:manage_assigned",
    "gate:check_in_out",
    "gate:slot_override",
    "finance:view_provider",
  ],
  PARKING_ATTENDANT: [
    "facilities:browse",
    "gate:check_in_out",
    "gate:slot_override",
  ],
  SUPPORT_AGENT: [
    "facilities:browse",
    "admin:view_users",
    "admin:manage_user_status",
  ],
  FINANCE_ADMIN: [
    "facilities:browse",
    "admin:view_users",
    "finance:manage_platform",
    "admin:view_audit_logs",
  ],
  SUPER_ADMIN: [
    "facilities:browse",
    "bookings:create_own",
    "bookings:read_own",
    "vehicles:manage_own",
    "provider:onboard",
    "provider:publish_listing",
    "facilities:manage_assigned",
    "facilities:manage_owned",
    "staff:manage_assigned",
    "gate:check_in_out",
    "gate:slot_override",
    "admin:view_users",
    "admin:manage_user_status",
    "admin:assign_roles",
    "admin:approve_providers",
    "admin:view_audit_logs",
    "finance:view_provider",
    "finance:manage_platform",
  ],
};

export function isValidRole(role: unknown): role is UserRole {
  return typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyRole(role: UserRole, allowed: readonly UserRole[]): boolean {
  return allowed.includes(role);
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case "CUSTOMER":
      return "/customer";
    case "PROVIDER_OWNER":
    case "PROVIDER_MANAGER":
      return "/provider";
    case "PARKING_ATTENDANT":
      return "/attendant";
    case "SUPER_ADMIN":
    case "SUPPORT_AGENT":
    case "FINANCE_ADMIN":
      return "/admin";
    default:
      return "/customer";
  }
}

export const ROUTE_ROLE_MAP: { prefix: string; roles: readonly UserRole[] }[] = [
  { prefix: "/customer", roles: ["CUSTOMER", "SUPER_ADMIN"] },
  {
    prefix: "/provider",
    roles: ["PROVIDER_OWNER", "PROVIDER_MANAGER", "SUPER_ADMIN"],
  },
  {
    prefix: "/attendant",
    roles: [
      "PARKING_ATTENDANT",
      "PROVIDER_MANAGER",
      "PROVIDER_OWNER",
      "SUPER_ADMIN",
    ],
  },
  {
    prefix: "/admin",
    roles: ["SUPER_ADMIN", "SUPPORT_AGENT", "FINANCE_ADMIN"],
  },
];

export function canAccessRoute(role: UserRole, pathname: string): boolean {
  for (const rule of ROUTE_ROLE_MAP) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.roles.includes(role);
    }
  }
  return true;
}

export function canPublishPublicListing(
  role: UserRole,
  providerStatus?: ProviderStatus | null
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (role !== "PROVIDER_OWNER") return false;
  return providerStatus === "APPROVED";
}

export const ROLE_LABELS: Record<UserRole, string> = {
  CUSTOMER: "Customer",
  PROVIDER_OWNER: "Provider Owner",
  PROVIDER_MANAGER: "Provider Manager",
  PARKING_ATTENDANT: "Parking Attendant",
  SUPER_ADMIN: "Super Admin",
  SUPPORT_AGENT: "Support Agent",
  FINANCE_ADMIN: "Finance Admin",
};
