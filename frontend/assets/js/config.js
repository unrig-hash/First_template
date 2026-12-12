/**
 * @file config.js
 * Single place for every setting you are likely to change.
 * Nothing else in the codebase hard-codes prices, discount rules or URLs.
 *
 * You can override any value WITHOUT rebuilding: put it in site-settings.js (next to index.html).
 * Values below are the defaults; site-settings.js is merged on top of them.
 */
const DEFAULTS = {
  /** "" = demo mode (data kept in this browser). Set to your API origin, e.g. "https://api.unrig.example". */
  apiBase: "",
  /** true = talk to the backend in /backend through services/api.rest.js; false = demo adapter. */
  useApi: false,
  /** false = pre-launch: product pages show "Notify me" instead of "Add to cart", and the cart icon is hidden. */
  commerceEnabled: true,

  currency: "INR",
  locale: "en-IN",

  /** Flat delivery fee in rupees, and whether it is waived (shown struck through and marked FREE). */
  deliveryFee: 79,
  deliveryIsFree: true,

  /** Discount rules. The backend enforces the same numbers (backend/src/config.js): keep both in sync. */
  rules: {
    firstOrderPct: 20,       // % off a customer's first order, any cart value
    creditPct: 10,           // % each referral credit is worth
    maxCreditsPerOrder: 2,   // credits usable on one order
    maxDiscountPct: 20,      // hard cap on any order's discount
    creditValidityMonths: 6, // how long an earned credit lasts
    giftAtFriends: 5         // friends who bought before a free gift unlocks
  },

  ui: {
    bannerIntervalMs: 7000,  // how long each banner message stays
    wishlistToastMs: 2500,   // how long the "Saved to My list" panel stays
    maxQty: 10               // max quantity per cart line
  },

  /** Rotating messages in the top strip. Trusted HTML written by you (never put user input here). */
  bannerMessages: [
    'Launching soon. <a href="#early-access">Join the Founding Crew: 20% off your first order</a>',
    "Free delivery on every order.",
    'Earn 10% for every friend who buys. <a href="#crew">See how rewards work</a>'
  ],

  /** Prefix for every localStorage key, so several sites on one domain never clash. */
  storagePrefix: "unrig_"
};

/** Merge overrides onto defaults: plain objects merge key by key, everything else (numbers, arrays) is replaced. */
function merge(base, extra) {
  const out = { ...base };
  for (const [k, v] of Object.entries(extra || {})) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) && typeof base[k] === "object" ? merge(base[k], v) : v;
  }
  return out;
}

/** The settings the whole site uses: defaults + site-settings.js (window.UNRIG_SETTINGS). */
export const CONFIG = merge(DEFAULTS, globalThis.UNRIG_SETTINGS);
