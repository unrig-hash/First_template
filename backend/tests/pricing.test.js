// Guards the business rules. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { calculateTotals } from "../src/pricing.js";
import { buildConfig } from "../src/config.js";

const cfg = buildConfig();
const lines = (price, qty) => [{ price, qty }];

test("first order: 20% off any cart value, delivery free", () => {
  const t = calculateTotals(lines(799, 3), { isFirstOrder: true, credits: 5 }, cfg);
  assert.equal(t.subtotal, 2397); assert.equal(t.discount, 479); assert.equal(t.total, 1918);
  assert.equal(t.deliveryFee, 79); assert.equal(t.deliveryDiscount, 79); assert.equal(t.savings, 558);
  assert.equal(t.creditsUsed, 0); // first-order discount already uses the whole 20% cap
});
test("returning: each credit is 10%, at most 2 credits (20%)", () => {
  const one = calculateTotals(lines(1000, 1), { isFirstOrder: false, credits: 1 }, cfg);
  assert.equal(one.discount, 100); assert.equal(one.creditsUsed, 1);
  const many = calculateTotals(lines(1000, 1), { isFirstOrder: false, credits: 7 }, cfg);
  assert.equal(many.discount, 200); assert.equal(many.creditsUsed, 2); assert.equal(many.discountPct, 20);
});
test("returning with no credits pays full price", () => {
  const t = calculateTotals(lines(599, 1), { isFirstOrder: false, credits: 0 }, cfg);
  assert.equal(t.discount, 0); assert.equal(t.discountKind, "none"); assert.equal(t.total, 599);
});
test("the cap can never be exceeded, even if rules are misconfigured", () => {
  const t = calculateTotals(lines(1000, 1), { isFirstOrder: false, credits: 9 }, buildConfig({ rules: { ...cfg.rules, creditPct: 50 } }));
  assert.equal(t.discountPct, 20);
});
test("empty cart costs nothing", () => {
  const t = calculateTotals([], { isFirstOrder: true, credits: 0 }, cfg);
  assert.equal(t.total, 0); assert.equal(t.deliveryFee, 0);
});
test("delivery charged when not waived", () => {
  const t = calculateTotals(lines(1000, 1), { isFirstOrder: false, credits: 0 }, buildConfig({ deliveryIsFree: false }));
  assert.equal(t.total, 1079);
});
