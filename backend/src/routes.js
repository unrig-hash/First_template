/**
 * @file src/routes.js
 * The API. One entry per endpoint: [method, path pattern, handler]. A handler receives
 * { db, cfg, params, query, body, raw, req } and returns [statusCode, jsonObject] (or throws HttpError).
 *
 *   GET   /api/health                       liveness check
 *   GET   /api/products                     storefront catalogue
 *   POST  /api/quote                        authoritative totals for a cart
 *   GET   /api/customers/status?email=      is this a first-time customer, how many credits
 *   POST  /api/orders                       place an order (server recalculates everything)
 *   GET   /api/orders/:id?email=            look up an order (email must match)
 *   POST  /api/signups   POST /api/unsubscribe
 *   GET   /api/referrals/summary?email=     invite code, friends who bought, credits
 *   PATCH /api/admin/orders/:id/status      admin only (Bearer ADMIN_TOKEN): e.g. mark delivered
 *   POST  /api/payments/webhook             payment gateway callback (signed)
 */
import { timingSafeEqual } from "node:crypto";
import { transaction } from "./db.js";
import * as repo from "./repo.js";
import * as v from "./validate.js";
import { HttpError } from "./validate.js";
import { calculateTotals } from "./pricing.js";
import { createPayment, verifyWebhookSignature } from "./payments.js";

const STATUSES = ["pending_payment", "paid", "shipped", "delivered", "cancelled", "refunded"];
const priced = (lines) => lines.map((l) => ({ price: l.product.price, qty: l.qty }));

function requireAdmin(req, cfg) {
  if (!cfg.adminToken) throw new HttpError(503, "Admin API is disabled (set ADMIN_TOKEN).");
  const given = Buffer.from((req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
  const want = Buffer.from(cfg.adminToken);
  if (given.length !== want.length || !timingSafeEqual(given, want)) throw new HttpError(401, "Unauthorized.");
}

export const routes = [
  ["GET", "/api/health", () => [200, { ok: true }]],

  ["GET", "/api/products", ({ db }) => [200, { products: repo.listProducts(db) }]],

  ["POST", "/api/quote", ({ db, cfg, body }) => {
    const lines = v.items(body.items, cfg, (id) => repo.getProduct(db, id));
    const e = body.email ? v.email(body.email) : "";
    const status = repo.customerStatus(db, { email: e, phone: body.phone });
    return [200, { totals: calculateTotals(priced(lines), status, cfg) }];
  }],

  ["GET", "/api/customers/status", ({ db, query }) => [200, repo.customerStatus(db, { email: v.email(query.get("email")) })]],

  ["POST", "/api/orders", async ({ db, cfg, body }) => {
    const lines = v.items(body.items, cfg, (id) => repo.getProduct(db, id));
    const cust = v.customer(body.customer), addr = v.address(body.address), method = v.paymentMethod(body.paymentMethod);
    const referral = typeof body.referralCode === "string" ? body.referralCode.trim().toUpperCase().slice(0, 12) : "";
    // Everything below is ONE transaction: check status, price, save order, spend credits, link referral.
    const order = transaction(db, () => {
      const c = repo.ensureCustomer(db, { email: cust.email, name: cust.name, phone: cust.phone });
      const status = repo.customerStatus(db, { email: cust.email, phone: cust.phone });
      const totals = calculateTotals(priced(lines), status, cfg); // client-sent prices/discounts are ignored
      return repo.createOrder(db, { customer: c, lines, totals, address: { ...addr, name: cust.name, phone: cust.phone }, paymentMethod: method, referralCode: referral });
    });
    return [201, { order, payment: await createPayment(order) }];
  }],

  ["GET", "/api/orders/:id", ({ db, params, query }) => {
    const order = repo.getOrder(db, params.id, v.email(query.get("email")));
    if (!order) throw new HttpError(404, "Order not found.");
    return [200, { order }];
  }],

  ["POST", "/api/signups", ({ db, body }) => { repo.saveSignup(db, v.signup(body)); return [200, { ok: true }]; }],
  ["POST", "/api/unsubscribe", ({ db, body }) => { repo.unsubscribe(db, v.email(body.email)); return [200, { ok: true }]; }], // same reply whether or not the address existed

  ["GET", "/api/referrals/summary", ({ db, query }) => {
    const s = repo.referralSummary(db, v.email(query.get("email")));
    if (!s) throw new HttpError(404, "Join the Founding Crew first to get an invite link.");
    return [200, s];
  }],

  ["PATCH", "/api/admin/orders/:id/status", ({ db, cfg, req, params, body }) => {
    requireAdmin(req, cfg);
    if (!STATUSES.includes(body.status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(", ")}`);
    const order = repo.setOrderStatus(db, params.id, body.status, cfg);
    if (!order) throw new HttpError(404, "Order not found.");
    return [200, { order }];
  }],

  ["POST", "/api/payments/webhook", ({ db, cfg, req, raw, body }) => {
    if (!cfg.paymentWebhookSecret) throw new HttpError(503, "Webhook secret not configured.");
    if (!verifyWebhookSignature(raw, req.headers["x-signature"], cfg.paymentWebhookSecret)) throw new HttpError(401, "Bad signature.");
    if (body.event === "payment.paid" && typeof body.orderId === "string") repo.setOrderStatus(db, body.orderId, "paid", cfg);
    return [200, { ok: true }];
  }]
];

/** Compile "/api/orders/:id" into a matcher. */
export const compiled = routes.map(([method, path, handler]) => ({
  method, handler, re: new RegExp("^" + path.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$")
}));
