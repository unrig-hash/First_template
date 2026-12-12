/** @file components/tile.js  Product card, heart (save) button and image-or-text media block. */
import { statusLabel, priceLabel } from "../core/format.js";

/** Heart icon (inline SVG so it inherits colour from CSS). */
export const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.6 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21z"/></svg>';

/** Two-line text tile used when a product has no photo yet. */
export const artTile = (p, cls) => `<div class="${cls}">${p.art[0]}<i>${p.art[1]}</i></div>`;
/** Product photo, or the text tile when there is none. */
export const media = (p, cls = "art") => (p.image ? `<img src="${p.image}" alt="" loading="lazy">` : artTile(p, cls));

/** Round heart button over a card. Its pressed state is kept in sync by features/wishlist.js. */
export const heartButton = (p) => `<button class="heart" type="button" data-heart="${p.id}" aria-pressed="false">${HEART}</button>`;
/** "Save to My list" button for the product page. */
export const saveButton = (p) => `<button class="savebtn" type="button" data-heart="${p.id}" aria-pressed="false">${HEART}<span class="t">Save to My list</span></button>`;

/** A product card: link to the product page + heart button. */
export function tile(p) {
  return `<div class="tw"><a class="tile" href="#${p.id}" aria-label="${p.name}, ${statusLabel(p).toLowerCase()}">
    <span class="pic">${media(p)}<span class="chip"><span>${statusLabel(p)}</span></span></span>
    <span class="meta"><h3 class="d">${p.name}</h3><span class="pr">${priceLabel(p)}</span><span class="view">View product</span></span></a>${heartButton(p)}</div>`;
}
