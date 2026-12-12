/** @file src/http.js  Small HTTP helpers: JSON responses, body reading with a size limit, CORS, security headers, rate limiting. */
import { HttpError } from "./validate.js";

/** Headers added to every response. */
export function baseHeaders(req, cfg) {
  const h = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  const origin = req.headers.origin;
  if (origin && cfg.allowedOrigins.includes(origin)) { // CORS: only websites you list may call the API from a browser
    h["Access-Control-Allow-Origin"] = origin; h["Vary"] = "Origin";
    h["Access-Control-Allow-Methods"] = "GET,POST,PATCH,OPTIONS"; h["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
  }
  return h;
}

/** Read the request body (max cfg.maxBodyBytes). Returns { raw, json }. */
export function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0, tooBig = false; const chunks = [];
    // Too large: keep reading and discarding (so the client gets a clean 413 reply instead of a dropped connection).
    req.on("data", (c) => { size += c.length; if (size > max) { if (!tooBig) { tooBig = true; reject(new HttpError(413, "Request too large.")); } } else chunks.push(c); });
    req.on("end", () => {
      if (tooBig) return;
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({ raw, json: {} });
      try { resolve({ raw, json: JSON.parse(raw) }); } catch { reject(new HttpError(400, "Body must be valid JSON.")); }
    });
    req.on("error", reject);
  });
}

/** In-memory per-IP limiter (fine for one server process; use your proxy/CDN or Redis when you scale out). */
export function createRateLimiter(cfg) {
  const hits = new Map();
  return function check(ip, isWrite) {
    const t = Date.now(); let e = hits.get(ip);
    if (!e || t > e.reset) { e = { reset: t + cfg.rateLimit.windowMs, n: 0, w: 0 }; hits.set(ip, e); }
    e.n++; if (isWrite) e.w++;
    if (hits.size > 5000) for (const [k, v] of hits) if (t > v.reset) hits.delete(k);
    return e.n <= cfg.rateLimit.max && e.w <= cfg.rateLimit.maxWrites;
  };
}
