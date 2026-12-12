/** @file views/wishlistPage.js  #my-list: everything the visitor saved with the heart. */
import { byId } from "../data/catalog.js";
import { tile } from "../components/tile.js";
import { wishlist } from "../features/wishlist.js";
import { crumb } from "./shared.js";

export const wishlistView = {
  match: (h) => h === "my-list" || null,
  title: () => "My list | UNRIG",
  render() {
    const items = wishlist.all().reverse().map(byId);
    return `<div class="wrap pdp">${crumb("My list", false)}<h1 class="d pt">My list</h1>${items.length
      ? `<p class="note">${items.length} ${items.length === 1 ? "item" : "items"} saved on this device.</p><div class="grid">${items.map(tile).join("")}</div>`
      : '<div class="empty"><p>Nothing saved yet. Tap the heart on any product to keep it here.</p><a class="btn" href="#collection"><span>Browse the collection</span></a></div>'}</div>`;
  }
};
