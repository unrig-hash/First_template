// End-to-end API tests against an in-memory database and a real HTTP server. Run: npm test
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createApp } from "../src/server.js";
import { seed } from "../db/seed.js";

let app, base;
const ADMIN = "test-admin-token", SECRET = "test-webhook-secret";

before(async () => {
  app = createApp({ dbPath: ":memory:", adminToken: ADMIN, paymentWebhookSecret: SECRET, allowedOrigins: ["https://shop.example"], rateLimit: { windowMs: 60000, max: 10000, maxWrites: 10000 } });
  seed(app.db);
  await new Promise((r) => app.server.listen(0, r));
  base = `http://localhost:${app.server.address().port}/api`;
});
after(() => app.server.close());

const call = async (path, { method = "GET", body, headers = {}, raw } = {}) => {
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json", ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
  return { status: res.status, body: await res.json().catch(() => ({})), headers: res.headers };
};
const cust = (email, phone = "9876543210") => ({ email, phone, name: "Test Buyer" });
const addr = { line1: "12 Sample Road", city: "Ghaziabad", state: "Uttar Pradesh", pin: "201001" };
const order = (email, extra = {}) => call("/orders", { method: "POST", body: {
  items: [{ id: "lifting-straps", variant: "Red", qty: 1 }], customer: cust(email, extra.phone), address: addr, paymentMethod: "UPI", ...extra } });

test("health and products", async () => {
  assert.equal((await call("/health")).status, 200);
  const p = await call("/products");
  assert.equal(p.body.products.length, 8);
});

test("quote: first-time pricing from server prices; client-sent prices are ignored", async () => {
  const r = await call("/quote", { method: "POST", body: { items: [{ id: "lifting-straps", variant: "Red", qty: 2, price: 1 }] } });
  assert.equal(r.status, 200); assert.equal(r.body.totals.subtotal, 1598); assert.equal(r.body.totals.total, 1278);
});

test("validation: bad quantity, coming-soon product, bad variant, bad phone, bad payment", async () => {
  const q = (items) => call("/quote", { method: "POST", body: { items } });
  assert.equal((await q([{ id: "lifting-straps", variant: "Red", qty: 0 }])).status, 400);
  assert.equal((await q([{ id: "kettlebells", variant: "", qty: 1 }])).status, 400);      // not for sale yet
  assert.equal((await q([{ id: "lifting-straps", variant: "Purple", qty: 1 }])).status, 400);
  assert.equal((await q([{ id: "nope", variant: "", qty: 1 }])).status, 400);
  const o = await call("/orders", { method: "POST", body: { items: [{ id: "shaker-bottle", variant: "", qty: 1 }], customer: cust("a@b.co", "12345"), address: addr, paymentMethod: "UPI" } });
  assert.equal(o.status, 400);
  assert.equal((await order("a@b.co", { paymentMethod: "Cash" })).status, 400);
});

test("signup needs consent; unsubscribe works; customer gets an invite code", async () => {
  assert.equal((await call("/signups", { method: "POST", body: { email: "x@y.co", consent: false } })).status, 400);
  assert.equal((await call("/signups", { method: "POST", body: { email: "ref@y.co", name: "Ref", interests: ["Yoga & Mobility"], consent: true, source: "home" } })).status, 200);
  const s = await call("/referrals/summary?email=ref@y.co");
  assert.equal(s.status, 200); assert.match(s.body.code, /^[A-Z2-9]{6}$/); assert.equal(s.body.friendsBought, 0);
  assert.equal((await call("/unsubscribe", { method: "POST", body: { email: "ref@y.co" } })).status, 200);
  assert.equal((await call("/referrals/summary?email=nobody@y.co")).status, 404);
});

test("full referral journey: friend orders, delivery earns credit, credit is spent, cap respected", async () => {
  const code = (await call("/referrals/summary?email=ref@y.co")).body.code;

  // Friend places a first order with the invite code: 20% off, stored as pending payment.
  const f = await order("friend1@y.co", { referralCode: code, phone: "9000000001" });
  assert.equal(f.status, 201); assert.equal(f.body.order.totals.discountKind, "first-order"); assert.equal(f.body.order.totals.total, 639);
  assert.equal(f.body.order.status, "pending_payment");

  // No credit until the order is DELIVERED. Admin endpoint needs the token.
  assert.equal((await call("/referrals/summary?email=ref@y.co")).body.friendsBought, 0);
  assert.equal((await call(`/admin/orders/${f.body.order.id}/status`, { method: "PATCH", body: { status: "delivered" } })).status, 401);
  const d = await call(`/admin/orders/${f.body.order.id}/status`, { method: "PATCH", headers: { Authorization: "Bearer " + ADMIN }, body: { status: "delivered" } });
  assert.equal(d.status, 200);
  let s = (await call("/referrals/summary?email=ref@y.co")).body;
  assert.equal(s.friendsBought, 1); assert.equal(s.credits.length, 1);
  // Setting delivered twice must not earn a second credit.
  await call(`/admin/orders/${f.body.order.id}/status`, { method: "PATCH", headers: { Authorization: "Bearer " + ADMIN }, body: { status: "delivered" } });
  assert.equal((await call("/referrals/summary?email=ref@y.co")).body.friendsBought, 1);

  // Two more friends, so the referrer has 3 credits.
  for (const n of [2, 3]) {
    const o = await order(`friend${n}@y.co`, { referralCode: code, phone: `900000000${n}` });
    await call(`/admin/orders/${o.body.order.id}/status`, { method: "PATCH", headers: { Authorization: "Bearer " + ADMIN }, body: { status: "delivered" } });
  }
  s = (await call("/referrals/summary?email=ref@y.co")).body;
  assert.equal(s.friendsBought, 3);

  // Referrer's own FIRST order: first-order discount applies, credits are NOT spent (cap already used).
  const first = await order("ref@y.co", { phone: "9111111111" });
  assert.equal(first.body.order.totals.discountKind, "first-order"); assert.equal(first.body.order.totals.creditsUsed, 0);
  assert.equal((await call("/referrals/summary?email=ref@y.co")).body.credits.length, 3);

  // Second order: 3 credits available, only 2 may be used (20% cap), 1 remains.
  const q = await call("/quote", { method: "POST", body: { items: [{ id: "yoga-mats", variant: "Edge", qty: 1 }], email: "ref@y.co" } });
  assert.equal(q.body.totals.discountKind, "credits"); assert.equal(q.body.totals.discountPct, 20);
  const second = await order("ref@y.co", { phone: "9111111111", items: [{ id: "yoga-mats", variant: "Edge", qty: 1 }] });
  assert.equal(second.body.order.totals.creditsUsed, 2); assert.equal(second.body.order.totals.total, 1439); // 1799 - 20% (360)
  assert.equal((await call("/referrals/summary?email=ref@y.co")).body.credits.length, 1);
});

test("anti-abuse: same phone with a new email does not get a second first-order discount; self-referral earns nothing", async () => {
  await order("repeat1@y.co", { phone: "9222222222" });
  const again = await order("repeat2@y.co", { phone: "9222222222" });
  assert.equal(again.body.order.totals.discountKind, "none");
  const me = (await call("/signups", { method: "POST", body: { email: "self@y.co", consent: true } }), (await call("/referrals/summary?email=self@y.co")).body.code);
  const o = await order("self@y.co", { phone: "9333333333", referralCode: me });
  await call(`/admin/orders/${o.body.order.id}/status`, { method: "PATCH", headers: { Authorization: "Bearer " + ADMIN }, body: { status: "delivered" } });
  assert.equal((await call("/referrals/summary?email=self@y.co")).body.friendsBought, 0);
});

test("a refunded order withdraws the unspent credit it earned", async () => {
  const code = (await call("/referrals/summary?email=self@y.co")).body.code;
  const o = await order("friendx@y.co", { phone: "9444444444", referralCode: code });
  const hdr = { Authorization: "Bearer " + ADMIN };
  await call(`/admin/orders/${o.body.order.id}/status`, { method: "PATCH", headers: hdr, body: { status: "delivered" } });
  assert.equal((await call("/referrals/summary?email=self@y.co")).body.friendsBought, 1);
  await call(`/admin/orders/${o.body.order.id}/status`, { method: "PATCH", headers: hdr, body: { status: "refunded" } });
  assert.equal((await call("/referrals/summary?email=self@y.co")).body.friendsBought, 0);
});

test("order lookup requires the matching email", async () => {
  const o = await order("lookup@y.co", { phone: "9555555555" });
  assert.equal((await call(`/orders/${o.body.order.id}?email=lookup@y.co`)).status, 200);
  assert.equal((await call(`/orders/${o.body.order.id}?email=other@y.co`)).status, 404);
});

test("payment webhook: valid signature marks paid, invalid is rejected", async () => {
  const o = await order("pay@y.co", { phone: "9666666666" });
  const raw = JSON.stringify({ event: "payment.paid", orderId: o.body.order.id });
  const sig = createHmac("sha256", SECRET).update(raw).digest("hex");
  assert.equal((await call("/payments/webhook", { method: "POST", raw, headers: { "x-signature": "bad" } })).status, 401);
  assert.equal((await call("/payments/webhook", { method: "POST", raw, headers: { "x-signature": sig } })).status, 200);
  assert.equal((await call(`/orders/${o.body.order.id}?email=pay@y.co`)).body.order.status, "paid");
});

test("CORS only for allowed origins; unknown routes 404; oversized and malformed bodies rejected", async () => {
  const ok = await call("/health", { headers: { Origin: "https://shop.example" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://shop.example");
  const no = await call("/health", { headers: { Origin: "https://evil.example" } });
  assert.equal(no.headers.get("access-control-allow-origin"), null);
  assert.equal((await call("/nothing")).status, 404);
  assert.equal((await call("/signups", { method: "POST", raw: "{not json" })).status, 400);
  assert.equal((await call("/signups", { method: "POST", raw: JSON.stringify({ email: "a@b.co", pad: "x".repeat(30000) }) })).status, 413);
});
