/**
 * @file services/api.local.js
 * DEMO adapter: implements the API contract entirely in the browser (localStorage). Nothing leaves the device.
 * Use it to design and test the site without a server. Switch to api.rest.js (config.useApi) for real orders.
 *
 * Every adapter exposes the same methods (see services/api.js for the contract).
 */
import { read, write } from "../core/storage.js";
import { PRODUCTS, byId } from "../data/catalog.js";
import { calculateTotals } from "./pricing.js";

const profile = () => read("profile", { isFirstOrder: true, credits: 0 });
const priced = (items) => items.map((i) => ({ price: byId(i.id)?.price || 0, qty: i.qty }));
const monthsAhead = (n) => { const d = new Date(); d.setMonth(d.getMonth() + n); return d.toISOString(); };

export const localApi = {
  mode: "demo",
  async getProducts() { return PRODUCTS; },
  async getCustomer() { return profile(); },
  /** Demo-only: lets the "Preview controls" dropdown pretend to be a first-time or returning customer. */
  async setCustomer(p) { write("profile", p); },
  async quote(items) { return calculateTotals(priced(items), profile()); },

  async placeOrder(o) {
    const p = profile();
    const totals = calculateTotals(priced(o.items), p);
    const order = {
      id: "UNR-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      status: "demo", createdAt: new Date().toISOString(),
      items: o.items, customer: o.customer, address: o.address, paymentMethod: o.paymentMethod, totals
    };
    write("profile", { isFirstOrder: false, credits: p.isFirstOrder ? 0 : Math.max(0, p.credits - totals.creditsUsed) });
    return order;
  },
  async getOrder() { return read("lastOrder", null); },

  async subscribe(s) {
    write("signups", [...read("signups", []), { ...s, at: new Date().toISOString() }]);
    return { ok: true, demo: true };
  },
  async unsubscribe(email) {
    write("signups", read("signups", []).filter((s) => s.email !== email));
    return { ok: true, demo: true };
  },
  /** Sample data so the Rewards page can be designed. Marked preview:true so the UI can say so. */
  async getReferralSummary() {
    return { code: "DEMO42", friendsBought: 3, credits: [6, 5, 4].map((m) => ({ expiresAt: monthsAhead(m) })), preview: true };
  }
};
