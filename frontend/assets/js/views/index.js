/** @file views/index.js  Registers every route. To add a page: create a view file and add it to this list. */
import { addRoute } from "../core/router.js";
import { collectionView } from "./collection.js";
import { productView } from "./product.js";
import { cartView } from "./cartPage.js";
import { checkoutView } from "./checkout.js";
import { orderView } from "./orderPage.js";
import { crewView } from "./crew.js";
import { earlyAccessView } from "./earlyAccess.js";
import { wishlistView } from "./wishlistPage.js";

export function registerRoutes() {
  [collectionView, productView, cartView, checkoutView, orderView, crewView, earlyAccessView, wishlistView].forEach(addRoute);
}
