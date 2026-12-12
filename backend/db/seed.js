/**
 * @file db/seed.js
 * Loads the product catalogue into the database. Reuses the storefront's catalogue file as the single source of truth.
 * Run after changing prices/products:  npm run seed
 * (If you deploy backend and frontend separately, copy catalog.js next to this file and change the import path.)
 */
import { PRODUCTS } from "../../frontend/assets/js/data/catalog.js";
import { buildConfig } from "../src/config.js";
import { openDb } from "../src/db.js";
import { upsertProduct } from "../src/repo.js";

export function seed(db) { PRODUCTS.forEach((p) => upsertProduct(db, p)); return PRODUCTS.length; }

import { fileURLToPath } from "node:url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = openDb(buildConfig().dbPath);
  console.log(`Seeded ${seed(db)} products.`);
}
