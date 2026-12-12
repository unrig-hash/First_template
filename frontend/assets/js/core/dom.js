/** @file core/dom.js  Small DOM helpers. Every module uses these instead of repeating boilerplate. */

/** querySelector shortcut. */
export const $ = (selector, root = document) => root.querySelector(selector);
/** querySelectorAll returning a real array. */
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/**
 * Escape text before putting it in an HTML string. ALWAYS use this for anything a visitor typed
 * (names, addresses, emails) to prevent cross-site scripting.
 */
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * Event delegation: one listener on `root` handles events from any current or future element
 * matching `selector`. This is why re-rendering HTML never breaks click handlers.
 * @param {string} type      event name, e.g. "click"
 * @param {string} selector  CSS selector of the clickable element
 * @param {(e:Event, el:Element)=>void} handler
 */
export function on(type, selector, handler, root = document) {
  root.addEventListener(type, (e) => {
    const el = e.target.closest?.(selector);
    if (el && root.contains(el)) handler(e, el);
  });
}
