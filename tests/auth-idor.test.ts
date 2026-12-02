import test from "node:test";
import assert from "node:assert/strict";
import {
  assertAttendantLocationScope,
  assertCustomerBookingAccess,
  assertFinanceMutationAccess,
  assertPropertyManagementScope,
} from "../src/lib/scope-guards";
import {
  checkLoginAllowed,
  clearLoginFailures,
  recordFailedLogin,
} from "../src/lib/login-protection";

test("IDOR: customers cannot access other customers' bookings by changing ID", () => {
  const custA = { id: "cust-a", role: "CUSTOMER" as const };
  assert.equal(assertCustomerBookingAccess(custA, "cust-a").allowed, true);
  assert.equal(assertCustomerBookingAccess(custA, "cust-b").allowed, false);
});

test("IDOR: managers and attendants cannot access unassigned properties", () => {
  const manager = {
    id: "mgr-1",
    role: "PROVIDER_MANAGER" as const,
    assignedPropertyIds: ["prop-1"],
  };
  assert.equal(assertPropertyManagementScope(manager, "prop-1").allowed, true);
  assert.equal(assertPropertyManagementScope(manager, "prop-99").allowed, false);

  const attendant = {
    id: "att-1",
    role: "PARKING_ATTENDANT" as const,
    assignedPropertyIds: ["prop-1"],
  };
  assert.equal(assertAttendantLocationScope(attendant, "prop-1").allowed, true);
  assert.equal(assertAttendantLocationScope(attendant, "prop-99").allowed, false);
});

test("RBAC: support staff cannot alter financial records while finance/super admin can", () => {
  assert.equal(
    assertFinanceMutationAccess({ id: "sup-1", role: "SUPPORT_AGENT" }).allowed,
    false
  );
  assert.equal(
    assertFinanceMutationAccess({ id: "fin-1", role: "FINANCE_ADMIN" }).allowed,
    true
  );
  assert.equal(
    assertFinanceMutationAccess({ id: "adm-1", role: "SUPER_ADMIN" }).allowed,
    true
  );
});

test("failed login protection locks out after 5 failures and clears on success", () => {
  const key = "driver@parkeazy.app:127.0.0.1";
  const t0 = 1_000_000;
  clearLoginFailures(key);

  for (let i = 0; i < 4; i++) {
    const r = recordFailedLogin(key, t0 + i * 1000);
    assert.equal(r.locked, false);
  }
  const fifth = recordFailedLogin(key, t0 + 5000);
  assert.equal(fifth.locked, true);
  assert.equal(checkLoginAllowed(key, t0 + 6000).allowed, false);

  clearLoginFailures(key);
  assert.equal(checkLoginAllowed(key, t0 + 7000).allowed, true);
});
