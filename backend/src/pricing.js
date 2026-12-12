/**
 * @file src/pricing.js
 * The discount rules as one pure function. Identical logic to frontend/assets/js/services/pricing.js
 * (kept as a copy so the backend deploys on its own); tests/pricing.test.js guards the numbers.
 *   First order: firstOrderPct % off. Later orders: creditPct % per credit, up to maxCreditsPerOrder.
 *   Never above maxDiscountPct %. Delivery fee is waived when deliveryIsFree.
 */
export function calculateTotals(lines, customer, cfg) {
  const r = cfg.rules;
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  let pct = 0, kind = "none", creditsUsed = 0;
  if (customer.isFirstOrder) { pct = r.firstOrderPct; kind = "first-order"; }
  else {
    creditsUsed = Math.min(r.maxCreditsPerOrder, customer.credits || 0);
    pct = Math.min(r.maxDiscountPct, creditsUsed * r.creditPct);
    if (creditsUsed) kind = "credits";
  }
  pct = Math.min(pct, r.maxDiscountPct);
  const discount = Math.round((subtotal * pct) / 100);
  const deliveryFee = subtotal ? cfg.deliveryFee : 0;
  const deliveryDiscount = cfg.deliveryIsFree ? deliveryFee : 0;
  return { subtotal, discountPct: pct, discountKind: kind, discount, creditsUsed, deliveryFee, deliveryDiscount,
    total: subtotal - discount + deliveryFee - deliveryDiscount, savings: discount + deliveryDiscount };
}
