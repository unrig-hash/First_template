/**
 * @file services/api.rest.js
 * REAL adapter: calls the backend in /backend over HTTPS+JSON. The server recalculates every price and discount,
 * so a visitor editing JavaScript cannot change what they pay.
 */
import { CONFIG } from "../config.js";

/** fetch wrapper: JSON in/out, throws Error(message) with .status and .details on failure. */
async function call(path, { method = "GET", body } = {}) {
  const res = await fetch(`${CONFIG.apiBase}/api${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Request failed"), { status: res.status, details: data.details });
  return data;
}
const enc = encodeURIComponent;

export const restApi = {
  mode: "rest",
  getProducts: () => call("/products").then((d) => d.products),
  getCustomer: (email) => (email ? call(`/customers/status?email=${enc(email)}`) : Promise.resolve({ isFirstOrder: true, credits: 0 })),
  setCustomer: async () => {}, // demo-only control; no-op against a real server
  quote: (items, email) => call("/quote", { method: "POST", body: { items, email } }).then((d) => d.totals),
  placeOrder: (order) => call("/orders", { method: "POST", body: order }).then((d) => d.order),
  getOrder: (id, email) => call(`/orders/${enc(id)}?email=${enc(email)}`).then((d) => d.order),
  subscribe: (s) => call("/signups", { method: "POST", body: s }),
  unsubscribe: (email) => call("/unsubscribe", { method: "POST", body: { email } }),
  getReferralSummary: (email) => call(`/referrals/summary?email=${enc(email)}`)
};
