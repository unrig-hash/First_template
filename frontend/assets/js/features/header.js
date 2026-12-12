/** @file features/header.js  Dynamic header parts: category bar, cart badge, and the pre-launch switch for the cart icon. */
import { CONFIG } from "../config.js";
import { $ } from "../core/dom.js";
import { subscribe } from "../core/events.js";
import { PRODUCTS } from "../data/catalog.js";
import { cart } from "./cart.js";

function syncCartBadge() {
  const n = cart.count(), badge = $("#cc");
  badge.textContent = n; badge.hidden = !n;
  $("#cartbtn").setAttribute("aria-label", `Cart, ${n} ${n === 1 ? "item" : "items"}`);
}

export function initHeader() {
  // Category bar: launching products + "Coming soon".
  $("#catnav").innerHTML = PRODUCTS.filter((p) => p.status === "first").map((p) => `<a href="#${p.id}">${p.name}</a>`).join("") +
    '<span class="sp"></span><a class="soon" href="#collection">Coming soon</a>';
  $("#cartbtn").hidden = !CONFIG.commerceEnabled; // pre-launch: no cart icon
  subscribe("cart:changed", syncCartBadge);
  syncCartBadge();
}
