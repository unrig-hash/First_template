/** @file core/storage.js  Safe localStorage wrapper (private browsing or blocked storage never throws). */
import { CONFIG } from "../config.js";

/** Read a JSON value, or `fallback` if missing or unreadable. */
export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(CONFIG.storagePrefix + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
/** Write a JSON value. Failures are ignored on purpose: storage is a convenience, never required. */
export function write(key, value) {
  try {
    localStorage.setItem(CONFIG.storagePrefix + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: ignore */
  }
}
