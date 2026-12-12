/**
 * @file features/search.js
 * Header search with live suggestions (ARIA combobox: arrow keys, Enter, Escape, and "/" to focus).
 * Searches product names + taglines and a short list of pages (data/catalog.js PAGES).
 */
import { $ } from "../core/dom.js";
import { statusLabel } from "../core/format.js";
import { PRODUCTS, PAGES } from "../data/catalog.js";

export function initSearch() {
  const input = $("#q"), box = $("#sug");
  let active = -1;

  const open = () => { box.hidden = false; input.setAttribute("aria-expanded", "true"); };
  const close = () => { box.hidden = true; input.setAttribute("aria-expanded", "false"); };

  function render() {
    const v = input.value.trim().toLowerCase();
    const prods = PRODUCTS.filter((p) => !v || (p.name + " " + p.tagline).toLowerCase().includes(v));
    const pages = PAGES.filter(([label]) => v && label.toLowerCase().includes(v));
    let n = 0, h = v ? "" : "<h3>Popular</h3>";
    for (const p of prods) {
      h += `<a role="option" id="o${n++}" href="#${p.id}" aria-selected="false">${p.image ? `<img src="${p.image}" alt="">` : `<span class="ph">${p.art[0]}</span>`}<span><b>${p.name}</b><small>${statusLabel(p)}</small></span></a>`;
    }
    for (const [label, hash] of pages) h += `<a role="option" id="o${n++}" href="${hash}" aria-selected="false"><span><b>${label}</b><small>Page</small></span></a>`;
    box.innerHTML = n ? h : "<div class=\"none\">No match. Try “straps” or “mat”.</div>";
    active = -1; open();
  }
  function highlight(i) {
    const items = [...box.querySelectorAll("[role=option]")]; if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((el, k) => el.setAttribute("aria-selected", k === active));
    input.setAttribute("aria-activedescendant", items[active].id);
    items[active].scrollIntoView({ block: "nearest" });
  }

  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (box.hidden) render(); highlight(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
    else if (e.key === "Escape") close();
  });
  $("#sf").addEventListener("submit", (e) => { // Enter: go to the highlighted (or first) suggestion
    e.preventDefault();
    const target = [...box.querySelectorAll("[role=option]")][active < 0 ? 0 : active];
    if (!target) return;
    close(); input.blur();
    const hash = target.getAttribute("href");
    if (location.hash === hash) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash;
  });
  addEventListener("click", (e) => { if (!e.target.closest(".search")) close(); });
  addEventListener("hashchange", close);
  addEventListener("keydown", (e) => { if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); } });
}
