/** @file components/summary.js  Order totals, cart lines and the demo "preview controls" (shared by drawer, cart, checkout, order). */
import { CONFIG } from "../config.js";
import { esc } from "../core/dom.js";
import { inr } from "../core/format.js";
import { api } from "../services/api.js";
import { media } from "./tile.js";

/** Text for the discount row, derived from the totals object. */
const discountLabel = (t) =>
  t.discountKind === "first-order" ? `Founding Crew: first order (${t.discountPct}%)` : `Referral credits ×${t.creditsUsed} (${t.discountPct}%)`;

/** Subtotal / discount / delivery (struck through, FREE) / total / savings. `t` comes from api.quote(). */
export function totalsHtml(t) {
  const note = t.discountKind === "none" ? "No referral credits to use on this order." : t.discountKind === "credits" ? `Up to ${CONFIG.rules.maxCreditsPerOrder} credits per order. ${CONFIG.rules.maxDiscountPct}% off at most.` : "";
  return `<dl class="tot"><div><dt>Subtotal</dt><dd>${inr(t.subtotal)}</dd></div>
    ${t.discount ? `<div class="dc"><dt>${discountLabel(t)}</dt><dd>&minus;${inr(t.discount)}</dd></div>` : ""}
    <div><dt>Delivery</dt><dd>${t.deliveryDiscount ? `<s>${inr(t.deliveryFee)}</s> <b class="free">FREE</b>` : inr(t.deliveryFee)}</dd></div>
    <div class="grand"><dt>Total</dt><dd>${inr(t.total)}</dd></div></dl>
    <p class="save">You save ${inr(t.savings)} on this order.</p>${note ? `<p class="fine">${note}</p>` : ""}`;
}

/**
 * Cart rows. `readonly` hides quantity buttons and Remove (used on checkout and the order page).
 * @param {{index:number, variant:string, qty:number, product:object}[]} lines
 */
export function linesHtml(lines, readonly = false) {
  return lines.map(({ index, variant, qty, product: p }) => `<li class="cl">
    <a href="#${p.id}" class="ci" data-close>${p.image ? `<img src="${p.image}" alt="">` : `<span class="ph">${p.art[0]}</span>`}</a>
    <div class="cd"><b>${p.name}</b>${variant ? `<small>${esc(variant)}</small>` : ""}
    ${readonly ? `<small>Qty ${qty}</small>` : `<div class="qty sm" role="group" aria-label="Quantity for ${p.name}">
      <button type="button" data-cq="${index}" data-d="-1" aria-label="Decrease quantity">&minus;</button><output>${qty}</output>
      <button type="button" data-cq="${index}" data-d="1" aria-label="Increase quantity">+</button></div>`}</div>
    <div class="lr"><b>${inr(p.price * qty)}</b>${readonly ? "" : `<button type="button" class="rm" data-rm="${index}">Remove</button>`}</div></li>`).join("");
}

/** DEMO ONLY dropdown to pretend to be a first-time or returning customer. Empty when talking to a real backend. */
export async function previewControls() {
  if (CONFIG.useApi) return "";
  const c = await api.getCustomer();
  const current = c.isFirstOrder ? "first" : "c" + c.credits;
  const opts = [["first", "First-time customer"], ["c3", "Returning, 3 referral credits"], ["c1", "Returning, 1 credit"], ["c0", "Returning, no credits"]];
  return `<label class="pc"><span>Preview controls (not on the live site)</span><select data-pf aria-label="Preview as">
    ${opts.map(([v, l]) => `<option value="${v}"${v === current ? " selected" : ""}>${l}</option>`).join("")}</select></label>`;
}

export { media };

/** Shown in the drawer and on the cart page when nothing has been added. */
export const emptyCart = () => '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="#collection" data-close><span>Browse the collection</span></a></div>';
