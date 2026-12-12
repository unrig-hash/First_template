/**
 * @file features/cart.js
 * Cart STATE only (no HTML here): what is in the cart, quantities, persistence.
 * Screens listen for the "cart:changed" event (core/events.js) and redraw themselves.
 * A cart line is { id, variant, qty }. Prices are NOT stored: they are looked up from the catalogue/server,
 * so a stale cart can never keep an old price.
 */
import { CONFIG } from "../config.js";
import { read, write } from "../core/storage.js";
import { emit } from "../core/events.js";
import { byId } from "../data/catalog.js";
import { api } from "../services/api.js";

const MAX = CONFIG.ui.maxQty;
let lines = read("cart", []).filter((l) => byId(l.id)?.price); // drop anything no longer sellable
const save = () => { write("cart", lines); emit("cart:changed"); };
const clamp = (n) => Math.min(MAX, Math.max(1, n));

export const cart = {
  /** Plain copy of the lines. */
  lines: () => lines.map((l) => ({ ...l })),
  /** Lines joined with their product, plus their index (used by the +/- and Remove buttons). */
  detailed: () => lines.map((l, index) => ({ index, ...l, product: byId(l.id) })),
  count: () => lines.reduce((n, l) => n + l.qty, 0),
  isEmpty: () => lines.length === 0,
  /** Add a product; the same product+variant merges into one line. */
  add(id, variant, qty) {
    const hit = lines.find((l) => l.id === id && l.variant === variant);
    if (hit) hit.qty = clamp(hit.qty + qty); else lines.push({ id, variant, qty: clamp(qty) });
    save();
  },
  /** Change a line's quantity by +1 / -1 (kept between 1 and MAX; use remove() to delete). */
  change(index, delta) { if (lines[index]) { lines[index].qty = clamp(lines[index].qty + delta); save(); } },
  remove(index) { lines.splice(index, 1); save(); },
  clear() { lines = []; save(); }
};

/** Authoritative totals for the current cart (server in API mode, local rules in demo mode). */
export const getTotals = () => api.quote(cart.lines(), read("email", ""));
