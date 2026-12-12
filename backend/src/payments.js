/**
 * @file src/payments.js
 * PAYMENT INTEGRATION POINT (intentionally a stub: no money moves in this build).
 *
 * To go live with a gateway (Razorpay, PayU, Cashfree, Stripe...):
 *  1. createPayment(order): call the gateway's "create order/session" API with order.totals.total (most gateways want paise: x100)
 *     and return what the browser needs (a hosted-page URL or a gateway order id).
 *  2. In POST /api/orders (src/routes.js) call createPayment() and return its result with the order;
 *     the front end then redirects to the gateway.
 *  3. The gateway calls POST /api/payments/webhook when the customer pays. That route already verifies a
 *     signature (HMAC-SHA256 of the raw body) and sets the order to "paid": adapt the header name/format to your gateway's docs.
 * NEVER mark an order paid because the browser says so; only the verified webhook may do that.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** Stub: returns "no provider". Replace with a real gateway call. */
export async function createPayment(order) {
  return { provider: "none", status: "pending", orderId: order.id, amount: order.totals.total };
}

/** True if `signature` (hex) matches HMAC-SHA256(rawBody, secret). Constant-time compare. */
export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && timingSafeEqual(a, b);
}
