import test from "node:test";
import assert from "node:assert/strict";
import {
  USER_ROLES,
  canAccessRoute,
  canPublishPublicListing,
  getRoleHomePath,
  hasPermission,
  type UserRole,
} from "../src/lib/rbac";

test("all 7 roles resolve to a valid home dashboard path", () => {
  assert.equal(getRoleHomePath("CUSTOMER"), "/customer");
  assert.equal(getRoleHomePath("PROVIDER_OWNER"), "/provider");
  assert.equal(getRoleHomePath("PROVIDER_MANAGER"), "/provider");
  assert.equal(getRoleHomePath("PARKING_ATTENDANT"), "/attendant");
  assert.equal(getRoleHomePath("SUPER_ADMIN"), "/admin");
  assert.equal(getRoleHomePath("SUPPORT_AGENT"), "/admin");
  assert.equal(getRoleHomePath("FINANCE_ADMIN"), "/admin");
});

test("CUSTOMER cannot access provider, attendant, or admin routes or admin permissions", () => {
  assert.equal(canAccessRoute("CUSTOMER", "/customer"), true);
  assert.equal(canAccessRoute("CUSTOMER", "/provider"), false);
  assert.equal(canAccessRoute("CUSTOMER", "/attendant"), false);
  assert.equal(canAccessRoute("CUSTOMER", "/admin"), false);

  assert.equal(hasPermission("CUSTOMER", "bookings:create_own"), true);
  assert.equal(hasPermission("CUSTOMER", "admin:view_users"), false);
  assert.equal(hasPermission("CUSTOMER", "admin:assign_roles"), false);
  assert.equal(hasPermission("CUSTOMER", "provider:publish_listing"), false);
});

test("PROVIDER_OWNER and PROVIDER_MANAGER access restrictions", () => {
  assert.equal(canAccessRoute("PROVIDER_OWNER", "/provider"), true);
  assert.equal(canAccessRoute("PROVIDER_OWNER", "/attendant"), true);
  assert.equal(canAccessRoute("PROVIDER_OWNER", "/admin"), false);

  assert.equal(canAccessRoute("PROVIDER_MANAGER", "/provider"), true);
  assert.equal(canAccessRoute("PROVIDER_MANAGER", "/attendant"), true);
  assert.equal(canAccessRoute("PROVIDER_MANAGER", "/admin"), false);

  assert.equal(hasPermission("PROVIDER_OWNER", "facilities:manage_owned"), true);
  assert.equal(hasPermission("PROVIDER_MANAGER", "facilities:manage_owned"), false);
  assert.equal(hasPermission("PROVIDER_MANAGER", "facilities:manage_assigned"), true);
  assert.equal(hasPermission("PROVIDER_MANAGER", "admin:approve_providers"), false);
});

test("PARKING_ATTENDANT is restricted to gate operations only", () => {
  assert.equal(canAccessRoute("PARKING_ATTENDANT", "/attendant"), true);
  assert.equal(canAccessRoute("PARKING_ATTENDANT", "/provider"), false);
  assert.equal(canAccessRoute("PARKING_ATTENDANT", "/admin"), false);
  assert.equal(canAccessRoute("PARKING_ATTENDANT", "/customer"), false);

  assert.equal(hasPermission("PARKING_ATTENDANT", "gate:check_in_out"), true);
  assert.equal(hasPermission("PARKING_ATTENDANT", "gate:slot_override"), true);
  assert.equal(hasPermission("PARKING_ATTENDANT", "finance:view_provider"), false);
  assert.equal(hasPermission("PARKING_ATTENDANT", "admin:view_users"), false);
});

test("SUPPORT_AGENT and FINANCE_ADMIN have scoped admin permissions without SUPER_ADMIN escalation", () => {
  for (const role of ["SUPPORT_AGENT", "FINANCE_ADMIN"] as const) {
    assert.equal(canAccessRoute(role, "/admin"), true);
    assert.equal(canAccessRoute(role, "/provider"), false);
    assert.equal(hasPermission(role, "admin:assign_roles"), false);
    assert.equal(hasPermission(role, "admin:approve_providers"), false);
  }

  assert.equal(hasPermission("SUPPORT_AGENT", "admin:manage_user_status"), true);
  assert.equal(hasPermission("SUPPORT_AGENT", "finance:manage_platform"), false);

  assert.equal(hasPermission("FINANCE_ADMIN", "finance:manage_platform"), true);
  assert.equal(hasPermission("FINANCE_ADMIN", "admin:manage_user_status"), false);
});

test("SUPER_ADMIN has full platform permissions", () => {
  assert.equal(canAccessRoute("SUPER_ADMIN", "/admin"), true);
  assert.equal(canAccessRoute("SUPER_ADMIN", "/provider"), true);
  assert.equal(canAccessRoute("SUPER_ADMIN", "/attendant"), true);
  assert.equal(canAccessRoute("SUPER_ADMIN", "/customer"), true);

  assert.equal(hasPermission("SUPER_ADMIN", "admin:assign_roles"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "admin:approve_providers"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "finance:manage_platform"), true);
});

test("provider must be APPROVED before publishing public parking listings", () => {
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", null), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "INCOMPLETE"), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "PENDING_VERIFICATION"), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "UNDER_REVIEW"), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "REJECTED"), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "SUSPENDED"), false);
  assert.equal(canPublishPublicListing("PROVIDER_OWNER", "APPROVED"), true);

  // Customers and attendants can never publish public listings even if status passed
  const nonPublishers: UserRole[] = [
    "CUSTOMER",
    "PARKING_ATTENDANT",
    "SUPPORT_AGENT",
    "FINANCE_ADMIN",
  ];
  for (const r of nonPublishers) {
    assert.equal(canPublishPublicListing(r, "APPROVED"), false);
  }
  assert.equal(USER_ROLES.length, 7);
});
