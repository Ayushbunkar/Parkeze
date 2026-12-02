import test from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config";
import { validateUploadFile } from "../src/lib/storage";
import { signBookingQrToken, verifySignedQrToken } from "../src/lib/gate-pass";

test("next.config.ts configures strict HTTP security headers and disables X-Powered-By", async () => {
  assert.equal(nextConfig.poweredByHeader, false);
  const headerRules = await nextConfig.headers?.();
  assert.ok(Array.isArray(headerRules) && headerRules.length > 0);
  const headers = headerRules[0].headers;
  const map = new Map(headers.map((h) => [h.key, h.value]));

  assert.equal(map.get("X-Frame-Options"), "DENY");
  assert.equal(map.get("X-Content-Type-Options"), "nosniff");
  assert.ok(map.get("Strict-Transport-Security")?.includes("max-age="));
});

test("validateUploadFile rejects SVG/HTML/executable XSS vectors", () => {
  const svgCheck = validateUploadFile({
    filename: "xss.svg",
    mimeType: "image/svg+xml",
    sizeBytes: 1024,
  });
  assert.equal(svgCheck.valid, false);

  const htmlCheck = validateUploadFile({
    filename: "payload.html",
    mimeType: "text/html",
    sizeBytes: 512,
  });
  assert.equal(htmlCheck.valid, false);
});

test("verifySignedQrToken rejects tampered tokens", () => {
  const token = signBookingQrToken({
    bookingId: "bkg_1",
    propertyId: "prop_1",
  });
  const tampered = `${token.slice(0, -4)}XXXX`;
  const verified = verifySignedQrToken(tampered);
  assert.equal(verified.valid, false);
});
