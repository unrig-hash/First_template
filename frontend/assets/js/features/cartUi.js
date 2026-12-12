/**
 * @file features/cartUi.js
 * Everything the visitor can DO with the cart: open/close the drawer, press Add to cart,
 * change quantities, remove lines, and (demo only) switch the preview customer.
 * All clicks use event delegation, so they keep working after any re-render.
 */
import { CONFIG } from "../config.js";
import { $, on } from "../core/dom.js";
import { subscribe } from "../core/events.js";
import { renderRoute } from "../core/router.js";
import { api } from "../services/api.js";
import { cart, getTotals } from "./cart.js";
import { totalsHtml, linesHtml, emptyCart } from "../components/summary.js";

const drawer = () => $("#cart");
const overlay = () => $("#ov");
let lastFocus = null;
let pendingFocus = null; // selector to re-focus after a re-render (keeps keyboard users in place)

/** Redraw the drawer contents. */
async function renderDrawer() {
  const lines = cart.detailed();
  let body = emptyCart(), footer = "";
  if (lines.length) {
    const t = await getTotals();
    body = `<ul class="cls">${linesHtml(lines)}</ul>`;
    footer = `<div class="cf">${totalsHtml(t)}<div class="cta2"><a class="btn ghost2" href="#cart" data-close><span>View cart</span></a><a class="btn" href="#checkout" data-close><span>Checkout</span></a></div></div>`;
  }
  drawer().innerHTML = `<div class="ch"><b class="d">Your cart (${cart.count()})</b><button class="sx2" type="button" data-close aria-label="Close cart">&times;</button></div><div class="cb">${body}</div>${footer}`;
}

/** Slide the drawer in from the right and trap focus on its close button. */
export async function openCart() {
  lastFocus = document.activeElement;
  await renderDrawer();
  overlay().hidden = false; drawer().hidden = false;
  void drawer().offsetWidth; // force layout so the CSS slide-in transition runs
  drawer().classList.add("show");
  document.documentElement.style.overflow = "hidden";
  $(".sx2", drawer())?.focus();
}
export function closeCart() {
  if (drawer().hidden) return;
  drawer().classList.remove("show"); overlay().hidden = true;
  document.documentElement.style.overflow = "";
  setTimeout(() => { drawer().hidden = true; }, 320);
  lastFocus?.focus?.();
}

/** Redraw every cart-dependent screen after a change. */
async function refreshCartViews() {
  if (!drawer().hidden) await renderDrawer();
  if (["#cart", "#checkout"].includes(location.hash)) await renderRoute({ keepScroll: true });
  if (pendingFocus) { $(pendingFocus)?.focus(); pendingFocus = null; }
}

export function initCartUi() {
  subscribe("cart:changed", refreshCartViews);
  $("#cartbtn").addEventListener("click", openCart);
  overlay().addEventListener("click", closeCart);
  addEventListener("keydown", (e) => e.key === "Escape" && closeCart());

  on("click", "[data-close]", closeCart);

  // Product page quantity stepper (before adding to cart).
  on("click", "[data-q]", (e, el) => {
    const out = $("#qv");
    out.textContent = Math.min(CONFIG.ui.maxQty, Math.max(1, +out.textContent + +el.dataset.q));
  });
  // Add to cart: reads the chosen variant + quantity from the product page.
  on("click", "[data-add]", async (e, el) => {
    const variant = $("input[name=var]:checked")?.value || "";
    cart.add(el.dataset.add, variant, +$("#qv").textContent);
    await openCart();
  });
  // Quantity +/- and Remove on cart lines.
  on("click", "[data-cq]", (e, el) => {
    pendingFocus = `[data-cq="${el.dataset.cq}"][data-d="${el.dataset.d}"]`;
    cart.change(+el.dataset.cq, +el.dataset.d);
  });
  on("click", "[data-rm]", (e, el) => cart.remove(+el.dataset.rm));
  // Demo-only customer switcher.
  on("change", "[data-pf]", async (e, el) => {
    await api.setCustomer(el.value === "first" ? { isFirstOrder: true, credits: 0 } : { isFirstOrder: false, credits: +el.value.slice(1) });
    refreshCartViews();
  });
}
