/**
 * @file src/db.js
 * Opens the database and applies db/schema.sql. Uses Node's built-in SQLite (node:sqlite), so there is nothing to install.
 * To switch database engine, replace this file and src/repo.js (every SQL statement lives in repo.js).
 */
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SCHEMA = fileURLToPath(new URL("../db/schema.sql", import.meta.url));

export function openDb(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(readFileSync(SCHEMA, "utf8"));
  return db;
}

/**
 * Run `fn` as ONE all-or-nothing transaction: if anything throws, nothing is saved.
 * Used for placing an order, so a half-written order can never exist.
 */
export function transaction(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try { const out = fn(); db.exec("COMMIT"); return out; }
  catch (e) { db.exec("ROLLBACK"); throw e; }
}
