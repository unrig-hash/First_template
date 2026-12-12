/**
 * @file features/banner.js
 * The thin message strip at the very top. Messages come from CONFIG.bannerMessages and rotate every
 * CONFIG.ui.bannerIntervalMs. It pauses on hover/focus, and does not rotate for visitors who prefer reduced motion.
 */
import { CONFIG } from "../config.js";
import { $ } from "../core/dom.js";

export function initBanner() {
  const strip = $("#strip"), msg = $("#m"), list = CONFIG.bannerMessages;
  let i = 0, hold = false;
  const show = () => {
    msg.innerHTML = list[i]; // trusted HTML from config
    msg.classList.remove("in"); strip.classList.remove("flash"); void msg.offsetWidth; // restart the CSS animations
    msg.classList.add("in"); strip.classList.add("flash");
  };
  show();
  if (list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  setInterval(() => { if (!hold) { i = (i + 1) % list.length; show(); } }, CONFIG.ui.bannerIntervalMs);
  for (const [ev, v] of [["mouseenter", true], ["mouseleave", false], ["focusin", true], ["focusout", false]]) strip.addEventListener(ev, () => { hold = v; });
}
