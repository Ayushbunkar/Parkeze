import { hasPermission, type UserRole } from "./rbac";

export interface ScopedActor {
  id: string;
  role: UserRole;
  assignedPropertyIds?: string[];
  ownedPropertyIds?: string[];
}

export function assertCustomerBookingAccess(
  actor: ScopedActor,
  bookingCustomerId: string | null
): { allowed: boolean; reason?: string } {
  if (actor.role === "SUPER_ADMIN") return { allowed: true };
  if (actor.role !== "CUSTOMER" || bookingCustomerId !== actor.id) {
    return {
      allowed: false,
      reason: "Customers can only access their own bookings.",
    };
  }
  return { allowed: true };
}

export function assertPropertyManagementScope(
  actor: ScopedActor,
  targetPropertyId: string
): { allowed: boolean; reason?: string } {
  if (actor.role === "SUPER_ADMIN") return { allowed: true };
  if (actor.role === "PROVIDER_OWNER") {
    if (actor.ownedPropertyIds?.includes(targetPropertyId)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "Property is not owned by this provider." };
  }
  if (actor.role === "PROVIDER_MANAGER") {
    if (actor.assignedPropertyIds?.includes(targetPropertyId)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: "Managers can only manage authorized properties.",
    };
  }
  return { allowed: false, reason: "Insufficient role for property management." };
}

export function assertAttendantLocationScope(
  actor: ScopedActor,
  targetPropertyId: string
): { allowed: boolean; reason?: string } {
  if (actor.role === "SUPER_ADMIN") return { allowed: true };
  if (actor.role === "PARKING_ATTENDANT") {
    if (actor.assignedPropertyIds?.includes(targetPropertyId)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: "Attendants can only access assigned operational locations.",
    };
  }
  return assertPropertyManagementScope(actor, targetPropertyId);
}

export function assertFinanceMutationAccess(actor: ScopedActor): {
  allowed: boolean;
  reason?: string;
} {
  if (
    hasPermission(actor.role, "finance:manage_platform") ||
    actor.role === "SUPER_ADMIN"
  ) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: "Support and non-finance staff cannot alter financial records.",
  };
}
