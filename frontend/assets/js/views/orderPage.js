/** @file views/orderPage.js  #order: confirmation shown after a successful order (reads the order saved by checkout). */
import { CONFIG } from "../config.js";
import { esc } from "../core/dom.js";
import { inr } from "../core/format.js";
import { read } from "../core/storage.js";
import { byId } from "../data/catalog.js";
import { totalsHtml } from "../components/summary.js";
import { crumb } from "./shared.js";

export const orderView = {
  match: (h) => h === "order" || null,
  title: () => "Order placed | UNRIG",
  render() {
    const o = read("lastOrder", null);
    if (!o) return { redirect: "" }; // nobody ordered yet: go home
    const rows = o.items.map((i) => { const p = byId(i.id); return `<li class="cl"><span class="ci">${p.image ? `<img src="${p.image}" alt="">` : `<span class="ph">${p.art[0]}</span>`}</span>
      <div class="cd"><b>${p.name}</b>${i.variant ? `<small>${esc(i.variant)}</small>` : ""}<small>Qty ${i.qty}</small></div><div class="lr"><b>${inr(p.price * i.qty)}</b></div></li>`; }).join("");
    const a = o.address;
    return `<div class="wrap pdp">${crumb("Order placed", false)}${CONFIG.useApi ? "" : '<span class="chip"><span>Preview: no real order</span></span>'}<h1 class="d pt">Order placed.</h1>
      <div class="cgrid"><div><p class="lbl">Order number</p><p class="onum d">${esc(o.id)}</p>
      <p>${CONFIG.useApi ? "Order placed for" : "In the live store a confirmation goes to"} <b>${esc(o.customer.email)}</b>.</p>
      <h2 class="d sub">Delivering to</h2><p>${esc(o.customer.name)}<br>${esc(a.line1)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.pin)}<br>Paying by ${esc(o.paymentMethod)}</p>
      <h2 class="d sub">Invite friends, earn credits</h2><p>Earn 10% for every friend who buys.</p>
      <p><a class="btn" href="#crew"><span>See how it works</span></a> <a class="btn ghost2" href="#collection"><span>Continue shopping</span></a></p></div>
      <aside class="sum"><h2 class="d">Your order</h2><ul class="cls mini">${rows}</ul>${totalsHtml(o.totals)}</aside></div></div>`;
  }
};
