/**
 * @file src/validate.js
 * Input checks. NEVER trust the browser: every field is checked here, and prices are looked up in the database,
 * so a visitor editing JavaScript cannot change what they pay or order something that is not for sale.
 */
export class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
const bad = (msg, details) => { throw new HttpError(400, msg, details); };

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const PAYMENT_METHODS = ["UPI", "Debit or credit card", "Net banking"];

export function email(v) {
  const e = String(v ?? "").trim().toLowerCase();
  if (!EMAIL.test(e) || e.length > 254) bad("Enter a valid email address.");
  return e;
}
const text = (v, field, max) => {
  const s = String(v ?? "").trim();
  if (!s || s.length > max) bad(`Enter a valid ${field}.`);
  return s;
};

/**
 * Validate cart lines and attach the real product from the database.
 * @param raw  [{id, variant, qty}] from the browser
 * @param find (id) -> product | null   (repo.getProduct bound to the db)
 */
export function items(raw, cfg, find) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) bad("Your cart is empty or too large.");
  return raw.map((r) => {
    const qty = Number(r?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > cfg.maxQty) bad(`Quantity must be 1 to ${cfg.maxQty}.`);
    const product = find(String(r?.id ?? ""));
    if (!product || product.status !== "first" || product.price == null) bad(`"${r?.id}" is not available to order.`);
    const variant = String(r?.variant ?? "");
    if (product.variants ? !product.variants.includes(variant) : variant !== "") bad(`Choose a valid option for ${product.name}.`);
    return { product, variant, qty };
  });
}

export function customer(raw) {
  const phone = String(raw?.phone ?? "").trim();
  if (!/^[6-9]\d{9}$/.test(phone)) bad("Enter a 10-digit mobile number.");
  return { email: email(raw?.email), phone, name: text(raw?.name, "name", 120) };
}
export function address(raw) {
  const pin = String(raw?.pin ?? "").trim();
  if (!/^\d{6}$/.test(pin)) bad("Enter a 6-digit PIN code.");
  return { line1: text(raw?.line1, "address", 200), city: text(raw?.city, "city", 100), state: text(raw?.state, "state", 60), pin };
}
export function paymentMethod(v) {
  if (!PAYMENT_METHODS.includes(v)) bad("Choose a payment method.");
  return v;
}
export function signup(raw) {
  if (raw?.consent !== true) bad("Please agree to receive emails to sign up.");
  const interests = Array.isArray(raw.interests) ? raw.interests.slice(0, 10).map((i) => String(i).slice(0, 60)) : [];
  return { email: email(raw.email), name: String(raw.name ?? "").trim().slice(0, 120), interests, source: String(raw.source ?? "site").slice(0, 80) };
}
