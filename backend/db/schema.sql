-- UNRIG database schema (SQLite). Money is stored as whole rupees (integers) to avoid rounding errors.
-- Applied automatically on start by src/db.js. Safe to run repeatedly (IF NOT EXISTS).
-- MySQL/Postgres: see db/schema.mysql.sql and the note in README.md.

CREATE TABLE IF NOT EXISTS products (
  id        TEXT PRIMARY KEY,                       -- slug, e.g. "lifting-straps"
  name      TEXT NOT NULL,
  status    TEXT NOT NULL CHECK (status IN ('first','soon')),  -- 'first' = sellable, 'soon' = notify only
  price     INTEGER,                                -- rupees, tax-inclusive; NULL for coming-soon products
  variants  TEXT,                                   -- JSON array of allowed variant names, or NULL
  data      TEXT NOT NULL,                          -- full product JSON for the storefront (images, copy, specs)
  active    INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS customers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,               -- stored lower-case
  name          TEXT,
  phone         TEXT,
  referral_code TEXT NOT NULL UNIQUE,               -- the customer's own invite code
  referred_by   INTEGER REFERENCES customers(id),   -- who invited them (set on their first order)
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id         TEXT NOT NULL UNIQUE,           -- what the customer sees, e.g. UNR-7K3M9Q
  customer_id       INTEGER NOT NULL REFERENCES customers(id),
  status            TEXT NOT NULL DEFAULT 'pending_payment'
                    CHECK (status IN ('pending_payment','paid','shipped','delivered','cancelled','refunded')),
  subtotal          INTEGER NOT NULL,
  discount_kind     TEXT NOT NULL,                  -- first-order | credits | none
  discount_pct      INTEGER NOT NULL,
  discount          INTEGER NOT NULL,
  credits_used      INTEGER NOT NULL DEFAULT 0,
  delivery_fee      INTEGER NOT NULL,
  delivery_discount INTEGER NOT NULL,
  total             INTEGER NOT NULL,
  payment_method    TEXT,
  ship_name         TEXT, ship_phone TEXT, ship_line1 TEXT, ship_city TEXT, ship_state TEXT, ship_pin TEXT,
  referral_code     TEXT,                           -- invite code used on this order (if any)
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);

CREATE TABLE IF NOT EXISTS order_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id     INTEGER NOT NULL REFERENCES orders(id),
  product_id   TEXT NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,                       -- copied so old orders never change if a product is renamed
  variant      TEXT,
  qty          INTEGER NOT NULL CHECK (qty > 0),
  unit_price   INTEGER NOT NULL                     -- price at the time of purchase
);

-- Referral credits: one row per friend whose order was delivered. Worth credit_pct % off a later order.
CREATE TABLE IF NOT EXISTS credits (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id     INTEGER NOT NULL REFERENCES customers(id),   -- the referrer who earned it
  source_order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id),  -- UNIQUE: one credit per friend order, never twice
  pct             INTEGER NOT NULL,
  earned_at       TEXT NOT NULL,
  expires_at      TEXT NOT NULL,
  used_order_id   INTEGER REFERENCES orders(id)    -- NULL until spent
);
CREATE INDEX IF NOT EXISTS idx_credits_customer ON credits(customer_id);

CREATE TABLE IF NOT EXISTS signups (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  email           TEXT NOT NULL UNIQUE,
  name            TEXT,
  interests       TEXT,                             -- JSON array
  consent         INTEGER NOT NULL,                 -- 1 = agreed to marketing email (required to sign up)
  source          TEXT,                             -- home | early-access | product:kettlebells ...
  created_at      TEXT NOT NULL,
  unsubscribed_at TEXT
);
