/**
 * @file src/server.js
 * HTTP server (Node's built-in `http` module, no framework). `createApp(config)` is also used by the tests.
 * Run:  cp .env.example .env && npm run seed && npm start
 */
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { buildConfig } from "./config.js";
import { openDb } from "./db.js";
import { baseHeaders, readBody, createRateLimiter } from "./http.js";
import { compiled } from "./routes.js";
import { HttpError } from "./validate.js";

export function createApp(overrides = {}) {
  const cfg = buildConfig(overrides);
  const db = openDb(cfg.dbPath);
  const limited = createRateLimiter(cfg);

  const server = createServer(async (req, res) => {
    const headers = baseHeaders(req, cfg);
    const send = (status, obj) => { res.writeHead(status, headers); res.end(obj === undefined ? "" : JSON.stringify(obj)); };
    try {
      if (req.method === "OPTIONS") return send(204);
      const url = new URL(req.url, "http://x");
      const ip = (process.env.TRUST_PROXY === "1" && req.headers["x-forwarded-for"]?.split(",")[0].trim()) || req.socket.remoteAddress;
      if (!limited(ip, req.method !== "GET")) throw new HttpError(429, "Too many requests. Please slow down.");

      for (const r of compiled) {
        const m = r.method === req.method && url.pathname.match(r.re);
        if (!m) continue;
        const parsed = req.method === "GET" ? { raw: "", json: {} } : await readBody(req, cfg.maxBodyBytes);
        const [status, out] = await r.handler({ db, cfg, req, params: m.groups || {}, query: url.searchParams, body: parsed.json, raw: parsed.raw });
        return send(status, out);
      }
      throw new HttpError(404, "Not found.");
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, { error: e.message, details: e.details });
      console.error(e); // unexpected: log the details, never leak them to the client
      send(500, { error: "Something went wrong on our side." });
    }
  });
  return { server, db, cfg };
}

// Start when run directly (not when imported by tests).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server, cfg } = createApp();
  server.listen(cfg.port, () => console.log(`UNRIG API listening on http://localhost:${cfg.port}`));
}
