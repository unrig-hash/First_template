/**
 * @file services/pricing.js
 * THE discount rules, as one pure function (no DOM, no network, easy to test).
 * The backend has an identical copy in backend/src/pricing.js and is the source of truth for real orders;
 * the browser copy is only used to show a price before the order is placed (and in demo mode).
 *
 * Rules (set in config.js):
 *  - First order: firstOrderPct % off the whole cart, any value.
 *  - Later orders: each referral credit = creditPct %, at most maxCreditsPerOrder credits per order.
 *  - Never more than maxDiscountPct % off. A first-order discount already uses the whole cap.
 *  - Delivery has a flat fee that can be waived (shown struck through and marked FREE).
 */
import { CONFIG } from "../config.js";

/**
 * @param {{price:number, qty:number}[]} lines   priced cart lines
 * @param {{isFirstOrder:boolean, credits:number}} customer
 * @returns {{subtotal,discountPct,discountKind,discount,creditsUsed,deliveryFee,deliveryDiscount,total,savings}}
 */
export function calculateTotals(lines, customer, cfg = CONFIG) {
  const r = cfg.rules;
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  let pct = 0, kind = "none", creditsUsed = 0;
  if (customer.isFirstOrder) {
    pct = r.firstOrderPct; kind = "first-order";
  } else {
    creditsUsed = Math.min(r.maxCreditsPerOrder, customer.credits || 0);
    pct = Math.min(r.maxDiscountPct, creditsUsed * r.creditPct);
    if (creditsUsed) kind = "credits";
  }
  pct = Math.min(pct, r.maxDiscountPct);

  const discount = Math.round((subtotal * pct) / 100);
  const deliveryFee = subtotal ? cfg.deliveryFee : 0;
  const deliveryDiscount = cfg.deliveryIsFree ? deliveryFee : 0;
  const total = subtotal - discount + deliveryFee - deliveryDiscount;
  return { subtotal, discountPct: pct, discountKind: kind, discount, creditsUsed, deliveryFee, deliveryDiscount, total, savings: discount + deliveryDiscount };
}
