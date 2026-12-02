import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  isCacheableStaticPath,
  isSensitiveApiOrSessionPath,
} from "../src/lib/pwa-security";

test("PWA cache rules never allow caching sensitive API, booking, payment, or dashboard paths", () => {
  const sensitive = [
    "/api/v1/bookings/hold",
    "/api/v1/payments/razorpay/verify",
    "/admin/finance",
    "/provider/settlements",
    "/attendant",
    "/customer/account",
    "/bookings/123",
    "/payments/checkout",
    "/login",
    "/register",
  ];

  for (const p of sensitive) {
    assert.equal(isSensitiveApiOrSessionPath(p), true, `${p} must be sensitive`);
    assert.equal(isCacheableStaticPath(p), false, `${p} must not be cached`);
  }

  assert.equal(isCacheableStaticPath("/_next/static/chunks/app.js"), true);
  assert.equal(isCacheableStaticPath("/icons/icon-192.svg"), true);
  assert.equal(isCacheableStaticPath("/manifest.json"), true);
  assert.equal(isCacheableStaticPath("/offline"), true);
});

test("public/manifest.json and public/sw.js satisfy standalone PWA and security requirements", () => {
  const manifestPath = path.join(process.cwd(), "public", "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/customer");
  assert.ok(manifest.theme_color);
  assert.ok(manifest.icons.some((i: { sizes: string }) => i.sizes === "192x192"));
  assert.ok(manifest.icons.some((i: { sizes: string }) => i.sizes === "512x512"));

  const swPath = path.join(process.cwd(), "public", "sw.js");
  const swSource = fs.readFileSync(swPath, "utf8");
  assert.ok(swSource.includes('"/api/"'));
  assert.ok(swSource.includes('"/attendant"'));
  assert.ok(swSource.includes('"/payments"'));
  assert.ok(swSource.includes('"/offline"'));
});
