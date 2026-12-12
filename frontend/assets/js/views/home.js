/** @file views/home.js  The home page is static markup in index.html (fast first paint, crawlable). This only fills the two product grids. */
import { $ } from "../core/dom.js";
import { PRODUCTS } from "../data/catalog.js";
import { tile } from "../components/tile.js";

export function mountHome() {
  $("#g1").innerHTML = PRODUCTS.filter((p) => p.status === "first").map(tile).join("");
  $("#g2").innerHTML = PRODUCTS.filter((p) => p.status === "soon").map(tile).join("");
}
