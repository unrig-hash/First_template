/**
 * @file src/repo.js
 * REPOSITORY: every SQL statement in the project lives here, so swapping the database means rewriting only this file.
 * Functions take the `db` handle first and return plain objects. Nothing here knows about HTTP.
 */
import { randomBytes } from "node:crypto";

const now = () => new Date().toISOString();
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O/1/I so codes are easy to read aloud
const makeCode = (n) => Array.from(randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join("");
const addMonths = (iso, n) => { const d = new Date(iso); d.setMonth(d.getMonth() + n); return d.toISOString(); };

/* ------------------------------ products ------------------------------ */

/** Insert or update a product from the storefront catalogue shape (see frontend/assets/js/data/catalog.js). */
export function upsertProduct(db, p) {
  db.prepare(`INSERT INTO products (id,name,status,price,variants,data,active) VALUES (?,?,?,?,?,?,1)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name,status=excluded.status,price=excluded.price,variants=excluded.variants,data=excluded.data`)
    .run(p.id, p.name, p.status, p.price ?? null, p.variants ? JSON.stringify(p.variants) : null, JSON.stringify(p));
}
export const listProducts = (db) => db.prepare("SELECT data FROM products WHERE active = 1").all().map((r) => JSON.parse(r.data));
/** Minimal product record used to price and validate orders. */
export function getProduct(db, id) {
  const r = db.prepare("SELECT id,name,status,price,variants FROM products WHERE id = ? AND active = 1").get(id);
  return r ? { ...r, variants: r.variants ? JSON.parse(r.variants) : null } : null;
}

/* ------------------------------ customers ------------------------------ */

export const findCustomer = (db, email) => db.prepare("SELECT * FROM customers WHERE email = ?").get(email);
const findByCode = (db, code) => db.prepare("SELECT * FROM customers WHERE referral_code = ?").get(code);

function uniqueCode(db) {
  for (;;) { const c = makeCode(6); if (!findByCode(db, c)) return c; }
}
/** Find the customer by email, creating them (with their own invite code) if new. Updates name/phone when given. */
export function ensureCustomer(db, { email, name, phone }) {
  let c = findCustomer(db, email);
  if (!c) {
    db.prepare("INSERT INTO customers (email,name,phone,referral_code,created_at) VALUES (?,?,?,?,?)").run(email, name || null, phone || null, uniqueCode(db), now());
  } else if (name || phone) {
    db.prepare("UPDATE customers SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?").run(name || null, phone || null, c.id);
  }
  return findCustomer(db, email);
}

/**
 * Is this a first-time customer, and how many credits can they spend?
 * ANTI-ABUSE: "first order" is false if the same email OR the same phone number already has a non-cancelled order,
 * so a new email address alone cannot claim the first-order discount twice.
 */
export function customerStatus(db, { email, phone }) {
  const e = (email || "").toLowerCase(), ph = phone || "";
  const prior = db.prepare(`SELECT 1 FROM orders o JOIN customers c ON c.id = o.customer_id
    WHERE o.status != 'cancelled' AND (c.email = ? OR (? != '' AND c.phone = ?)) LIMIT 1`).get(e, ph, ph);
  const c = e ? findCustomer(db, e) : null;
  const credits = c ? db.prepare("SELECT COUNT(*) AS n FROM credits WHERE customer_id = ? AND used_order_id IS NULL AND expires_at > ?").get(c.id, now()).n : 0;
  return { isFirstOrder: !prior, credits };
}

/* ------------------------------ orders ------------------------------ */

/** Turn a DB order row into the JSON the storefront expects. */
function shapeOrder(db, row) {
  const items = db.prepare("SELECT product_id AS id, variant, qty FROM order_items WHERE order_id = ?").all(row.id).map((i) => ({ ...i, variant: i.variant || "" }));
  const c = db.prepare("SELECT email,name FROM customers WHERE id = ?").get(row.customer_id);
  return {
    id: row.public_id, status: row.status, createdAt: row.created_at, items,
    customer: { email: c.email, name: row.ship_name, phone: row.ship_phone },
    address: { line1: row.ship_line1, city: row.ship_city, state: row.ship_state, pin: row.ship_pin },
    paymentMethod: row.payment_method,
    totals: { subtotal: row.subtotal, discountPct: row.discount_pct, discountKind: row.discount_kind, discount: row.discount, creditsUsed: row.credits_used,
      deliveryFee: row.delivery_fee, deliveryDiscount: row.delivery_discount, total: row.total, savings: row.discount + row.delivery_discount }
  };
}

/**
 * Save an order. Call inside transaction() so order, items, spent credits and referral link are saved together or not at all.
 * @param lines   [{product, variant, qty}] already validated and priced from the database
 * @param totals  result of calculateTotals() computed on the server
 */
export function createOrder(db, { customer, lines, totals, address, paymentMethod, referralCode }) {
  const t = now(), publicId = "UNR-" + makeCode(6);
  // Referral: only on a customer's first order, never self-referral, and only if they were not already referred.
  let usedRef = null;
  if (referralCode && totals.discountKind === "first-order" && !customer.referred_by) {
    const ref = findByCode(db, referralCode);
    if (ref && ref.id !== customer.id) {
      db.prepare("UPDATE customers SET referred_by = ? WHERE id = ?").run(ref.id, customer.id);
      usedRef = ref.referral_code;
    }
  }
  const id = db.prepare(`INSERT INTO orders (public_id,customer_id,status,subtotal,discount_kind,discount_pct,discount,credits_used,delivery_fee,delivery_discount,total,
      payment_method,ship_name,ship_phone,ship_line1,ship_city,ship_state,ship_pin,referral_code,created_at,updated_at)
      VALUES (?,?, 'pending_payment', ?,?,?,?,?,?,?,?, ?,?,?,?,?,?,?, ?,?,?)`)
    .run(publicId, customer.id, totals.subtotal, totals.discountKind, totals.discountPct, totals.discount, totals.creditsUsed, totals.deliveryFee, totals.deliveryDiscount, totals.total,
      paymentMethod, address.name, address.phone, address.line1, address.city, address.state, address.pin, usedRef, t, t).lastInsertRowid;
  for (const l of lines) {
    db.prepare("INSERT INTO order_items (order_id,product_id,product_name,variant,qty,unit_price) VALUES (?,?,?,?,?,?)").run(id, l.product.id, l.product.name, l.variant || null, l.qty, l.product.price);
  }
  // Spend the credits that earned this discount (earliest-expiring first).
  if (totals.creditsUsed) {
    const ids = db.prepare("SELECT id FROM credits WHERE customer_id = ? AND used_order_id IS NULL AND expires_at > ? ORDER BY expires_at LIMIT ?").all(customer.id, t, totals.creditsUsed);
    for (const { id: cid } of ids) db.prepare("UPDATE credits SET used_order_id = ? WHERE id = ?").run(id, cid);
  }
  return getOrder(db, publicId);
}

/** Fetch an order. Pass `email` to require that it belongs to that customer (used by the public endpoint). */
export function getOrder(db, publicId, email) {
  const row = db.prepare("SELECT o.* FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.public_id = ? AND (? IS NULL OR c.email = ?)").get(publicId, email ?? null, email ?? null);
  return row ? shapeOrder(db, row) : null;
}

/**
 * Change an order's status (admin or payment webhook).
 *  - delivered: if the order used an invite code, the referrer earns a credit (valid creditValidityMonths). One credit per order, ever.
 *  - cancelled / refunded: any credit that order earned is withdrawn if it has not been spent yet.
 */
export function setOrderStatus(db, publicId, status, cfg) {
  const o = db.prepare("SELECT * FROM orders WHERE public_id = ?").get(publicId);
  if (!o) return null;
  const t = now();
  db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").run(status, t, o.id);
  if (status === "delivered" && o.referral_code) {
    const ref = findByCode(db, o.referral_code);
    if (ref) db.prepare("INSERT OR IGNORE INTO credits (customer_id,source_order_id,pct,earned_at,expires_at) VALUES (?,?,?,?,?)")
      .run(ref.id, o.id, cfg.rules.creditPct, t, addMonths(t, cfg.rules.creditValidityMonths));
  }
  if (status === "cancelled" || status === "refunded") db.prepare("DELETE FROM credits WHERE source_order_id = ? AND used_order_id IS NULL").run(o.id);
  return getOrder(db, publicId);
}

/* ------------------------------ signups & referrals ------------------------------ */

/** Save (or refresh) a marketing signup. Also creates the customer so they get an invite code. */
export function saveSignup(db, s) {
  ensureCustomer(db, { email: s.email, name: s.name });
  db.prepare(`INSERT INTO signups (email,name,interests,consent,source,created_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(email) DO UPDATE SET name=excluded.name, interests=excluded.interests, consent=excluded.consent, source=excluded.source, unsubscribed_at=NULL`)
    .run(s.email, s.name || null, JSON.stringify(s.interests), 1, s.source || null, now());
}
export const unsubscribe = (db, email) => db.prepare("UPDATE signups SET unsubscribed_at = ? WHERE email = ?").run(now(), email).changes > 0;

/** Invite code, friends whose order was delivered, and credits still spendable. */
export function referralSummary(db, email) {
  const c = findCustomer(db, email);
  if (!c) return null;
  const friendsBought = db.prepare("SELECT COUNT(*) AS n FROM credits WHERE customer_id = ?").get(c.id).n;
  const credits = db.prepare("SELECT expires_at FROM credits WHERE customer_id = ? AND used_order_id IS NULL AND expires_at > ? ORDER BY expires_at").all(c.id, now()).map((r) => ({ expiresAt: r.expires_at }));
  return { code: c.referral_code, friendsBought, credits };
}
