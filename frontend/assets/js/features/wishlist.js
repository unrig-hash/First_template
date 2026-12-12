/**
 * @file features/wishlist.js
 * "My list": products a visitor saved with the heart. Stored on the device (no account needed).
 * Also owns the left-side toast that shows the item dropping into the list for a few seconds.
 * (Syncing a list across devices needs customer accounts: a later phase.)
 */
import { CONFIG } from "../config.js";
import { $, $$, on } from "../core/dom.js";
import { read, write } from "../core/storage.js";
import { emit, subscribe } from "../core/events.js";
import { statusLabel } from "../core/format.js";
import { byId } from "../data/catalog.js";
import { HEART } from "../components/tile.js";
import { renderRoute } from "../core/router.js";

let ids = read("list", []).filter(byId);
const save = () => { write("list", ids); emit("wishlist:changed"); };

export const wishlist = {
  all: () => [...ids],
  has: (id) => ids.includes(id),
  count: () => ids.length,
  /** Add if missing, remove if present. Returns true when the item was added. */
  toggle(id) {
    const i = ids.indexOf(id);
    if (i > -1) ids.splice(i, 1); else ids.push(id);
    save();
    return i === -1;
  }
};

/** Make every heart/save button on screen match the saved state, and update the header badge. */
export function syncHearts() {
  $$("[data-heart]").forEach((b) => {
    const p = byId(b.dataset.heart), on_ = wishlist.has(p.id);
    b.setAttribute("aria-pressed", on_);
    b.setAttribute("aria-label", `${on_ ? "Remove" : "Save"} ${p.name} ${on_ ? "from" : "to"} My list`);
    const t = $(".t", b); if (t) t.textContent = on_ ? "Saved" : "Save to My list";
  });
  const badge = $("#lc");
  badge.textContent = wishlist.count(); badge.hidden = !wishlist.count();
  $(".mylist").setAttribute("aria-label", `My list, ${wishlist.count()} ${wishlist.count() === 1 ? "item" : "items"}`);
}

/* ---------- left-side toast ---------- */
let timer;
const row = (p, isNew) => `<li class="srow${isNew ? " new" : ""}">${p.image ? `<img src="${p.image}" alt="">` : `<span class="ph">${p.art[0]}</span>`}<span><b>${p.name}</b><small>${statusLabel(p)}</small></span>${isNew ? '<em class="ck" aria-hidden="true">&#10003;</em>' : ""}</li>`;

/** Slide the panel in, drop the new item into the list, auto-hide after CONFIG.ui.wishlistToastMs. */
function showToast(p) {
  const side = $("#side"); clearTimeout(timer);
  const others = ids.filter((i) => i !== p.id).reverse().slice(0, 3).map((i) => row(byId(i), false)).join("");
  side.innerHTML = `<button class="sx" type="button" aria-label="Close">&times;</button><p class="sh">${HEART}<b class="d">Saved to My list</b></p>
    <ul class="rows">${row(p, true)}${others}</ul><a class="sl" href="#my-list">View My list (${wishlist.count()})</a><i class="timer"></i>`;
  side.hidden = false; side.classList.remove("show"); void side.offsetWidth; side.classList.add("show");
  timer = setTimeout(hideToast, CONFIG.ui.wishlistToastMs);
}
function hideToast() {
  const side = $("#side"); side.classList.remove("show"); clearTimeout(timer);
  timer = setTimeout(() => { side.hidden = true; }, 400);
}

export function initWishlist() {
  subscribe("wishlist:changed", syncHearts);
  subscribe("route", syncHearts); // new screens contain new hearts
  on("click", "[data-heart]", async (e, el) => {
    e.preventDefault();
    const added = wishlist.toggle(el.dataset.heart);
    if (added) {
      showToast(byId(el.dataset.heart));
      el.classList.remove("beat"); void el.offsetWidth; el.classList.add("beat"); // heart "pop" animation
    } else if (location.hash === "#my-list") {
      await renderRoute({ keepScroll: true });
    }
  });
  const side = $("#side");
  side.addEventListener("mouseenter", () => clearTimeout(timer)); // hovering keeps it open
  side.addEventListener("mouseleave", () => { clearTimeout(timer); timer = setTimeout(hideToast, 1200); });
  on("click", ".sx, .sl", hideToast, side);
  syncHearts();
}
