import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBookingQuote,
  haversineDistanceKm,
} from "../src/lib/search-engine";

test("haversineDistanceKm computes realistic distance between coordinates", () => {
  // Midtown Manhattan to JFK (~20-23 km)
  const dist = haversineDistanceKm(40.758896, -73.98513, 40.641311, -73.778139);
  assert.ok(dist > 18 && dist < 26);
  assert.equal(haversineDistanceKm(40.75, -73.98, 40.75, -73.98), 0);
});

test("calculateBookingQuote computes base, fee, tax, discount, and final total", () => {
  const quote = calculateBookingQuote({
    hourlyPrice: 5.0,
    durationMinutes: 120,
    platformFeeRate: 0.05,
    taxRate: 0.08,
    discountAmount: 2.0,
  });

  assert.equal(quote.baseAmount, 10.0);
  assert.equal(quote.platformFee, 0.5);
  assert.equal(quote.taxAmount, 0.84);
  assert.equal(quote.discountAmount, 2.0);
  assert.equal(quote.finalTotal, 9.34);
});
