/**
 * @file core/router.js
 * Minimal hash router (#collection, #lifting-straps ...). Hash routing needs no server setup.
 * (The WordPress theme replaces this with real URLs, which are better for search engines.)
 *
 * A route is: { match(hash) -> params|null, title(params) -> string, render(params) -> html | {redirect} | Promise }
 * The home page is static markup in index.html (#home); every other route renders into #view.
 */
import { $ } from "./dom.js";
import { emit } from "./events.js";

const routes = [];
const DEFAULT_TITLE = document.title;

/** Register a route. First matching route wins. */
export const addRoute = (route) => routes.push(route);

/**
 * Render the route for the current URL hash.
 * @param {{keepScroll?:boolean}} opts  keepScroll: re-render in place (e.g. quantity change) without jumping to top
 */
export async function renderRoute({ keepScroll = false } = {}) {
  const hash = location.hash.slice(1);
  const home = $("#home"), view = $("#view");
  const hit = routes.map((r) => ({ r, params: r.match(hash) })).find((x) => x.params);

  if (!hit) { // no route = home page
    home.hidden = false; view.hidden = true; view.innerHTML = "";
    document.title = DEFAULT_TITLE;
    if (!keepScroll) scrollTo(0, 0);
    emit("route", { hash });
    return;
  }
  const out = await hit.r.render(hit.params);
  if (out && out.redirect !== undefined) { location.hash = out.redirect; return; }

  const y = scrollY;
  view.innerHTML = out;
  home.hidden = true; view.hidden = false;
  document.title = hit.r.title(hit.params);
  if (keepScroll) scrollTo(0, y);
  else { scrollTo(0, 0); const h1 = $("h1", view); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } }
  emit("route", { hash });
}

/** Start listening for URL changes and render the first screen. */
export function startRouter() {
  addEventListener("hashchange", () => renderRoute());
  return renderRoute();
}
