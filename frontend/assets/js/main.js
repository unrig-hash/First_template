/**
 * @file main.js
 * Application entry point. Order matters: build the static parts, wire features, then start the router.
 *
 *   index.html  -> loads this file
 *   config.js   -> settings        data/catalog.js -> products        services/ -> pricing + API adapters
 *   core/       -> router, DOM helpers, storage    features/ -> behaviour    views/ -> screens (one file per route)
 */
import { write } from "./core/storage.js";
import { startRouter } from "./core/router.js";
import { initHeader } from "./features/header.js";
import { initBanner } from "./features/banner.js";
import { initSearch } from "./features/search.js";
import { initWishlist } from "./features/wishlist.js";
import { initCartUi } from "./features/cartUi.js";
import { initSignup } from "./features/signup.js";
import { mountHome } from "./views/home.js";
import { registerRoutes } from "./views/index.js";

// Remember a referral code from an invite link (?ref=CODE). Checkout sends it with the order.
const ref = new URLSearchParams(location.search).get("ref");
if (ref) write("ref", ref.slice(0, 32));

mountHome();
initHeader();
initBanner();
initSearch();
initWishlist();
initCartUi();
initSignup();
registerRoutes();
startRouter();
