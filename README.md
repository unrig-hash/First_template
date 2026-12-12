# UNRIG website template

A premium, performance-led fitness-brand storefront: shop, cart, checkout, order confirmation, My list, referral rewards,
Founding Crew signup, search and a rotating message strip. It ships in **three parts that share one design**:

| Folder | What it is | Needs | Use it when |
|---|---|---|---|
| `frontend/` | The website as modular, commented JavaScript (ES modules) + layered CSS | any static host, or `python3 -m http.server` | Demo now, or as the storefront for the Node API |
| `backend/` | Order API + database: products, server-side prices and discount rules, orders, signups, referral credits | Node 22.5+, no npm packages | You want your own database and full control |
| `wordpress/` | `unrig-theme` (design) + `unrig-core` (business rules plugin) for WordPress + WooCommerce | WordPress 6+, WooCommerce, PHP 7.4+ | You want plugins and your host's admin panel |

Read **`INFORMATION-NEEDED-LATER.md`** next: everything that must be supplied or decided before launch.

---

## Quick start (demo, 10 seconds)

**Double-click `frontend/index.html`.** It works straight from the folder (and on any static host).
Demo mode keeps everything in your browser (`localStorage`); no payment is taken and no order leaves your device.

How that works: the source is split into many small ES modules (`frontend/assets/js/`), but browsers refuse to load modules from a
double-clicked file, so `index.html` loads **one ready-made script, `assets/js/app.bundle.js`**, built from those modules.
* **Changed a module or the product catalogue?** Rebuild it: `cd frontend && npm run build` (or `node tools/bundle.mjs`; needs Node 18+, no packages).
* **Only changing a setting** (pre-launch switch, delivery fee, banner text, API address)? Edit `frontend/site-settings.js`. No rebuild needed.

## Run the real API + database

```bash
cd backend
cp .env.example .env              # set ADMIN_TOKEN, ALLOWED_ORIGINS=http://localhost:8765, etc.
npm run seed                      # loads products into the database (data/unrig.db)
npm start                         # http://localhost:3000
npm test                          # 16 tests: pricing rules + the whole API
```
Then in `frontend/site-settings.js` set `useApi: true` and `apiBase: "http://localhost:3000"` (no rebuild needed).
The server recalculates every price and discount, so the browser cannot change what a customer pays.

## WordPress

See `wordpress/README.md` (install steps, required WooCommerce settings, recommended plugins).

---

## How the front end is organised (`frontend/assets/js/`)

```
main.js              entry: builds the page, wires features, starts the router
config.js            defaults for EVERY setting (override them in ../../site-settings.js without rebuilding)
data/catalog.js      products (single source of truth; also seeds the database)
core/                router, DOM helpers (escape + event delegation), safe storage, formatting, event bus
services/
  pricing.js         the discount rules as one pure function
  api.js             THE door to data: picks api.local.js (demo) or api.rest.js (real server)
  api.local.js       demo adapter       api.rest.js   server adapter (same methods)
features/            behaviour: cart (state), cartUi (drawer + buttons), wishlist (My list + toast),
                     banner, search, header, signup
components/          reusable HTML builders: tile (product card), summary (totals, cart lines)
views/               one file per page/route: product, collection, cart, checkout, order, crew, early-access, my-list
```
CSS (`assets/css/`) is layered; `index.html` loads the files in order and **later files override earlier ones**:
`01-base` tokens/reset, `02-header`, `03-hero`, `04-sections-cards`, `05-pages`, `06-rewards`, `07-features`, `08-commerce`.
To re-brand, edit the variables at the top of `01-base.css`.

### Common changes
* **Change a price / add a product:** edit `frontend/assets/js/data/catalog.js`, run `npm run build` in `frontend/`, and `npm run seed` in `backend/`.
* **Change a discount rule:** `frontend/site-settings.js` (`rules`) **and** `backend/src/config.js` (`rules`); `npm test` guards the maths. In WordPress use the `unrig_rules` filter.
* **Go pre-launch (no cart):** `commerceEnabled: false` in `frontend/site-settings.js` (WordPress: WooCommerce > UNRIG > untick "Shop is open").
* **Change banner messages:** `bannerMessages` in `frontend/site-settings.js` (WordPress: Appearance > Customize > UNRIG banner).
* **Add a page:** create `views/yourPage.js` exporting `{ match, title, render }` and add it to `views/index.js`.
* **Add a new data source** (WooCommerce REST, Shopify, Supabase...): write an adapter with the methods listed in `services/api.js`.

## Backend API (`backend/`)

`src/server.js` (HTTP) → `src/routes.js` (endpoints, listed at the top of the file) → `src/validate.js` (input checks) →
`src/pricing.js` (rules) → `src/repo.js` (**all SQL**) → `src/db.js` (SQLite via Node's built-in `node:sqlite`).
`db/schema.sql` defines the tables; `db/schema.mysql.sql` is a reference for MySQL/MariaDB. `src/payments.js` is the **payment
integration point** (a stub: no money moves yet). To use MySQL or Postgres, rewrite `repo.js` and `db.js` only.

## Security notes

* Prices, discounts, first-order status and credits are decided on the server; client-sent amounts are ignored (tested).
* Everything a visitor types is escaped before display (`esc()`), validated on the server, size-limited and rate-limited.
* Payment confirmation must come only from the signed webhook (`/api/payments/webhook`), never from the browser.
* **Before going live** add login or an email one-time code to the rewards/customer-status endpoints (today they are looked up by email only), serve over HTTPS, set strong `ADMIN_TOKEN` and `PAYMENT_WEBHOOK_SECRET`, and back up the database.

## What was tested here, and what was not

* **Tested:** front end flows in a real browser (browse, search, My list, cart, discounts, checkout validation, order, rewards, signup; five screen widths 320 to 1920 px with no sideways scrolling); backend (16 automated tests); front end + backend + database together end to end.
* **NOT tested:** the WordPress theme and plugin. There was no PHP or WordPress available when they were written; they were checked only for balanced syntax. Install them on a **staging site first** and expect small fixes.
* **Not built:** real payment, real emails, order tracking, customer accounts/login, inventory, admin dashboard (see `INFORMATION-NEEDED-LATER.md`).
