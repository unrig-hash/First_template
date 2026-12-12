/** @file views/collection.js  #collection: every product, grouped into launching first and coming soon. */
import { PRODUCTS } from "../data/catalog.js";
import { tile } from "../components/tile.js";
import { crumb } from "./shared.js";

export const collectionView = {
  match: (h) => h === "collection" || null,
  title: () => "The Collection | UNRIG",
  render: () => `<div class="wrap pdp">${crumb("")}<h1 class="d pt">The Collection</h1></div>
    <section class="sec"><div class="wrap"><div class="head"><h2 class="d">First drop</h2><p>Launching first.</p></div>
    <div class="grid">${PRODUCTS.filter((p) => p.status === "first").map(tile).join("")}</div></div></section>
    <section class="sec dark"><div class="wrap"><div class="head"><h2 class="d">Coming soon</h2><p>Next in line.</p></div>
    <div class="grid soon">${PRODUCTS.filter((p) => p.status === "soon").map(tile).join("")}</div></div></section>`
};
