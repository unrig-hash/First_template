/**
 * @file data/catalog.js
 * Product catalogue used in demo mode and as the fallback in API mode.
 * In production the same shape comes from GET /api/products (see backend/db/seed.js).
 *
 * Product fields
 *   id        URL-safe slug; also the route (#lifting-straps)
 *   status    "first" = launches first (sellable)  |  "soon" = coming soon (notify only)
 *   price     rupees, tax-inclusive. Omit for coming-soon products. SAMPLE PRICES: replace before launch.
 *   variantLabel / variants   optional picker (colour, design...)
 *   image / gallery           image paths. Products without an image use `art` (two-line text tile)
 *   tagline, features[], specs[[label, value]]   copy for the product page. Only publish confirmed facts.
 */
const IMG = "assets/img/";

export const PRODUCTS = [
  {
    id: "lifting-straps", name: "Lifting Straps", status: "first", price: 799,
    variantLabel: "Colour", variants: ["Black", "White", "Red"],
    image: IMG + "st-card.jpg", gallery: [IMG + "st-card.jpg", IMG + "st-colours.jpg", IMG + "st-hand.jpg"],
    tagline: "Grip. Lift. Repeat.",
    features: ["Reinforced wrist loop", "Durable cotton webbing", "BREAK THE STANDARD lettering along the strap", "Clean, simple finish"],
    specs: [["Material", "Durable cotton webbing"], ["Colours", "Black, white, red"]]
  },
  {
    id: "wrist-wraps", name: "Wrist Wraps", status: "first", price: 699,
    art: ["Wrist", "Wraps"], tagline: "Details on the way.", features: [], specs: []
  },
  {
    id: "yoga-mats", name: "Yoga Mats", status: "first", price: 1799,
    variantLabel: "Design (working names)", variants: ["Edge", "Frame", "Splatter", "Slash", "Contour"],
    image: IMG + "mat-card.jpg", gallery: [IMG + "mat-card.jpg"],
    tagline: "Five designs. Pick your floor.",
    features: ["Black surface with a red edge trim", "UNRIG logo and tagline at the head of the mat", "Ribbed texture", "Five launch designs"],
    specs: [["Designs", "Edge, Frame, Splatter, Slash, Contour (working names)"], ["Size and thickness", "Announced at launch"]]
  },
  {
    id: "shaker-bottle", name: "Shaker Bottle", status: "first", price: 599,
    image: IMG + "sh-hero.jpg", gallery: [IMG + "sh-hero.jpg", IMG + "sh-anatomy.jpg"],
    tagline: "Fuel your progress.",
    features: ["Leak-proof flip cap", "Secure-lock lid", "Mixing grid for smooth shakes", "Pill box for supplements", "Two stacked containers for powder and snacks"],
    specs: [["Cup material", "Premium food-grade plastic"], ["Colours", "Black with red"], ["Capacity", "Announced at launch"]]
  },
  {
    id: "kettlebells", name: "Kettlebells", status: "soon",
    image: IMG + "kb-card.jpg", gallery: [IMG + "kb-card.jpg", IMG + "kb-lineup.jpg"],
    tagline: "Five weights. One standard.",
    features: ["Gym-grade cast iron", "Matte, textured finish", "Embossed logo and weight in coloured grooves"],
    specs: [["Weights", "4, 6, 8, 10 and 12 kg"]]
  },
  { id: "sandbags", name: "Sandbags", status: "soon", art: ["Sand", "bags"], tagline: "Details on the way.", features: [], specs: [] },
  { id: "pull-up-bars", name: "Pull-up Bars", status: "soon", art: ["Pull-up", "Bars"], tagline: "Details on the way.", features: [], specs: [] },
  { id: "weight-plates", name: "Weight Plates", status: "soon", art: ["Weight", "Plates"], tagline: "Details on the way.", features: [], specs: [] }
];

/** Non-product pages that appear in search suggestions: [label, hash]. */
export const PAGES = [
  ["The Collection", "#collection"],
  ["Founding Crew", "#early-access"],
  ["Rewards", "#crew"],
  ["My list", "#my-list"]
];

/** Look up one product by id. */
export const byId = (id) => PRODUCTS.find((p) => p.id === id);
