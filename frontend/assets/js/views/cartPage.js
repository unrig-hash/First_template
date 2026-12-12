/** @file views/cartPage.js  #cart: full cart with quantity controls and order summary. */
import { cart, getTotals } from "../features/cart.js";
import { totalsHtml, linesHtml, previewControls, emptyCart } from "../components/summary.js";
import { crumb } from "./shared.js";

export const cartView = {
  match: (h) => h === "cart" || null,
  title: () => "Cart | UNRIG",
  async render() {
    const head = `<div class="wrap pdp">${crumb("Cart")}<h1 class="d pt">Your cart</h1>`;
    if (cart.isEmpty()) return head + emptyCart() + "</div>";
    return `${head}<div class="cgrid"><ul class="cls">${linesHtml(cart.detailed())}</ul>
      <aside class="sum"><h2 class="d">Order summary</h2>${totalsHtml(await getTotals())}<a class="btn" href="#checkout"><span>Checkout</span></a>${await previewControls()}</aside></div></div>`;
  }
};
