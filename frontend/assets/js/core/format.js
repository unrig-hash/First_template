/** @file core/format.js  Formatting helpers shared by all views. */
import { CONFIG } from "../config.js";

const money = new Intl.NumberFormat(CONFIG.locale, { style: "currency", currency: CONFIG.currency, maximumFractionDigits: 0 });
/** 1598 -> "₹1,598". */
export const inr = (n) => money.format(n);
/** Human label for a product's launch state. */
export const statusLabel = (p) => (p.status === "first" ? "Launching first" : "Coming soon");
/** Price text for tiles and pages. */
export const priceLabel = (p) => (p.price ? inr(p.price) : "Price at launch");
/** Whole months from now until an ISO date (never below 0). Used for "Expires in N months". */
export function monthsUntil(iso) {
  const ms = new Date(iso) - Date.now();
  return Math.max(0, Math.round(ms / (30.44 * 24 * 3600 * 1000)));
}
