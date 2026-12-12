/** @file views/product.js  #<product-id>: gallery, price, variant picker, add to cart (or Notify me), details, related products. */
import { CONFIG } from "../config.js";
import { $, on } from "../core/dom.js";
import { inr, statusLabel } from "../core/format.js";
import { PRODUCTS, byId } from "../data/catalog.js";
import { tile, media, saveButton } from "../components/tile.js";
import { crumb, notifyForm } from "./shared.js";

/** True when this product can be bought right now (priced + commerce switched on). */
const sellable = (p) => CONFIG.commerceEnabled && !!p.price;

const thumbs = (p) => (p.gallery?.length > 1
  ? `<div class="th" data-p="${p.id}">${p.gallery.map((src, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}" aria-label="Image ${i + 1}"><img src="${src}" alt=""></button>`).join("")}</div>` : "");

const variantPicker = (p) => (p.variants ? `<fieldset class="vars"><legend>${p.variantLabel}</legend>${p.variants.map((v, i) =>
  `<label class="var"><input type="radio" name="var" value="${v}"${i === 0 ? " checked" : ""}><span>${v}</span></label>`).join("")}</fieldset>` : "");

const buyBox = (p) => `<div class="buy"><p class="price"><b class="d">${inr(p.price)}</b><small>${CONFIG.useApi ? "" : "Sample price. "}Inclusive of taxes.</small></p>${variantPicker(p)}
  <div class="qrow"><div class="qty" role="group" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Decrease quantity">&minus;</button><output id="qv">1</output><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>
  <button class="btn" type="button" data-add="${p.id}"><span>Add to cart</span></button></div>
  <p class="dlv">Delivery ${CONFIG.deliveryIsFree ? `<s>${inr(CONFIG.deliveryFee)}</s> <b class="free">FREE</b>` : inr(CONFIG.deliveryFee)}</p></div>`;

export const productView = {
  match: (h) => byId(h) || null,
  title: (p) => `${p.name} | UNRIG`,
  render(p) {
    const specs = [...p.specs, ...(sellable(p) ? [] : [["Price", "Announced at launch"]])];
    const related = PRODUCTS.filter((x) => x !== p).slice(0, 4).map(tile).join("");
    return `<div class="wrap pdp">${crumb(p.name)}<div class="dg"><div class="g"><div class="main" id="mainimg">${media(p)}</div>${thumbs(p)}</div>
      <div class="i"><span class="chip"><span>${statusLabel(p)}</span></span><h1 class="d">${p.name}</h1><p class="tg">${p.tagline}</p>
      ${sellable(p) ? buyBox(p) : notifyForm(p)}${saveButton(p)}
      ${p.features.length ? `<ul>${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>` : ""}
      <dl>${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></div></div></div>
      <section class="sec soft"><div class="wrap"><div class="head"><h2 class="d">More from UNRIG</h2></div><div class="grid">${related}</div></div></section>`;
  }
};

// Gallery thumbnails swap the big image.
on("click", ".th button", (e, btn) => {
  const p = byId(btn.closest(".th").dataset.p);
  $("#mainimg img").src = p.gallery[+btn.dataset.i];
  btn.parentNode.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
});
