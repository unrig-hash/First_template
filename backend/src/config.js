/**
 * @file src/config.js
 * Reads settings from environment variables (see .env.example) and holds the business rules.
 * The `rules` and delivery numbers MUST match frontend/assets/js/config.js: the browser only displays them,
 * this server is what actually charges.
 */
import { readFileSync, existsSync } from "node:fs";

/** Tiny .env loader (no dotenv dependency): KEY=value lines, # comments. Real environment variables win. */
function loadEnvFile(path = ".env") {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnvFile();

export function buildConfig(overrides = {}) {
  const env = process.env;
  return {
    port: Number(env.PORT || 3000),
    dbPath: env.DB_PATH || "./data/unrig.db",
    allowedOrigins: (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    adminToken: env.ADMIN_TOKEN || "",
    paymentWebhookSecret: env.PAYMENT_WEBHOOK_SECRET || "",
    maxBodyBytes: 20_000,
    rateLimit: { windowMs: 60_000, max: 120, maxWrites: 20 }, // per IP: reads+writes / writes only, per window
    deliveryFee: 79,
    deliveryIsFree: true,
    maxQty: 10,
    rules: {
      firstOrderPct: 20, creditPct: 10, maxCreditsPerOrder: 2, maxDiscountPct: 20, creditValidityMonths: 6, giftAtFriends: 5
    },
    ...overrides
  };
}
