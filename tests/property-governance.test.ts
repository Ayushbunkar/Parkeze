import test from "node:test";
import assert from "node:assert/strict";
import {
  PROPERTY_STATUSES,
  canPublishProperty,
} from "../src/lib/property-governance";
import { validateUploadFile } from "../src/lib/storage";

test("only APPROVED properties under APPROVED providers can publish public listings", () => {
  for (const status of PROPERTY_STATUSES) {
    const allowed = canPublishProperty({
      providerStatus: "APPROVED",
      propertyStatus: status,
    });
    assert.equal(allowed, status === "APPROVED");
  }

  // Unapproved or suspended provider blocks publishing even if property was APPROVED
  assert.equal(
    canPublishProperty({
      providerStatus: "PENDING_VERIFICATION",
      propertyStatus: "APPROVED",
    }),
    false
  );
  assert.equal(
    canPublishProperty({
      providerStatus: "SUSPENDED",
      propertyStatus: "APPROVED",
    }),
    false
  );
});

test("validateUploadFile enforces MIME allowlist and 5MB size cap", () => {
  assert.equal(
    validateUploadFile({
      filename: "entrance.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 1024 * 500,
    }).valid,
    true
  );

  assert.equal(
    validateUploadFile({
      filename: "script.exe",
      mimeType: "application/x-msdownload",
      sizeBytes: 1024,
    }).valid,
    false
  );

  assert.equal(
    validateUploadFile({
      filename: "huge.png",
      mimeType: "image/png",
      sizeBytes: 10 * 1024 * 1024,
    }).valid,
    false
  );
});
