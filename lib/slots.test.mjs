import test from "node:test";
import assert from "node:assert/strict";
import { slotStarts, slotLabel, isBookable, normalizePhone, addDays } from "./slots.mjs";

test("9 two-hour slots from 6 AM to midnight", () => {
  assert.deepEqual(slotStarts(6, 24, 2), [6, 8, 10, 12, 14, 16, 18, 20, 22]);
});
test("labels", () => {
  assert.equal(slotLabel(6, 2), "6 AM – 8 AM");
  assert.equal(slotLabel(10, 2), "10 AM – 12 PM");
  assert.equal(slotLabel(22, 2), "10 PM – 12 AM");
});
test("bookable window", () => {
  const now = new Date("2026-12-15T12:30:00Z"); // 6 PM IST
  assert.equal(isBookable("2026-12-15", 18, now), false);
  assert.equal(isBookable("2026-12-15", 20, now), true);
  assert.equal(isBookable("2026-12-14", 20, now), false);
  assert.equal(isBookable(addDays("2026-12-15", 15), 8, now), false);
});
test("phone", () => {
  assert.equal(normalizePhone("92260 06239"), "+919226006239");
  assert.equal(normalizePhone("+91-9226006239"), "+919226006239");
  assert.equal(normalizePhone("12345"), null);
});
test("closed slots and slot prices", async () => {
  const { turfSlots, slotPrice, slugify } = await import("./slots.mjs");
  const t = { opening_hour: 6, closing_hour: 24, slot_hours: 2, price_per_slot: 1200, closed_slots: [6, 22], slot_prices: { "18": 1500, "20": 0 } };
  assert.deepEqual(turfSlots(t), [8, 10, 12, 14, 16, 18, 20]);
  assert.equal(slotPrice(t, 18), 1500);
  assert.equal(slotPrice(t, 20), 1200);
  assert.equal(slotPrice({ ...t, slot_prices: null }, 8), 1200);
  assert.equal(slugify("  Shaurya Bhumi Turf! "), "shaurya-bhumi-turf");
});
