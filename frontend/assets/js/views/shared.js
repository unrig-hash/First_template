/** @file views/shared.js  Pieces reused by several views: breadcrumb trail and a signup form block. */
import { esc } from "../core/dom.js";

/** Breadcrumbs: UNRIG / Shop / <current>. Pass shop=false for pages that are not part of the shop. */
export const crumb = (current, shop = true) =>
  `<nav class="crumbs" aria-label="Breadcrumb"><a href="#">UNRIG</a>${shop ? '<span aria-hidden="true">/</span><a href="#collection">Shop</a>' : ""}${current ? `<span aria-hidden="true">/</span><span aria-current="page">${esc(current)}</span>` : ""}</nav>`;

/** Standard consent checkbox row. */
export const consentRow = (text) => `<label class="cons"><input type="checkbox" name="consent" required><span>${text}</span></label>`;

/** "Notify me" email form for one product (coming-soon items, or any item while commerce is switched off). */
export const notifyForm = (p) => `<form class="f" data-signup data-source="product:${p.id}" novalidate>
  <input type="hidden" name="interest" value="${esc(p.name)}">
  <div class="r"><label for="de" class="sr">Email address</label><input id="de" name="email" type="email" placeholder="you@email.com" autocomplete="email" required>
  <button class="btn" type="submit"><span>Notify me</span></button></div>
  ${consentRow(`Email me when ${esc(p.name)} is live.`)}<p class="msg" role="status" aria-live="polite"></p></form>`;
