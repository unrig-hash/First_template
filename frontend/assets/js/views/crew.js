/** @file views/crew.js  #crew: the visitor's invite link, referral credits and progress to the free gift. */
import { CONFIG } from "../config.js";
import { esc, on, $ } from "../core/dom.js";
import { monthsUntil } from "../core/format.js";
import { read } from "../core/storage.js";
import { api } from "../services/api.js";
import { crumb } from "./shared.js";

export const crewView = {
  match: (h) => h === "crew" || null,
  title: () => "Rewards | UNRIG",
  async render() {
    let s;
    try { s = await api.getReferralSummary(read("email", "")); }
    catch { // no signup yet (or the server is unreachable): invite the visitor to join first
      return `<div class="wrap pdp">${crumb("Rewards", false)}<h1 class="d pt">Join the Founding Crew.</h1><p>Sign up to get your invite link and start earning credits.</p><a class="btn" href="#early-access"><span>Join the Crew</span></a></div>`;
    }
    const goal = CONFIG.rules.giftAtFriends, n = s.friendsBought, left = Math.max(0, goal - n), done = n >= goal;
    const link = `${location.origin}${location.pathname}?ref=${encodeURIComponent(s.code)}`;
    const share = "https://wa.me/?text=" + encodeURIComponent(`I joined the UNRIG Founding Crew. Join with my link: ${link}`);
    const creds = s.credits.map((c) => `<li><b class="d">${CONFIG.rules.creditPct}%</b><span>Expires in ${monthsUntil(c.expiresAt)} months</span></li>`).join("");
    return `<div class="wrap pdp">${crumb("Your credits", false)}<div class="crew">${s.preview ? '<span class="chip"><span>Preview data</span></span>' : ""}
      <h1 class="d pt">You&rsquo;re in the Crew.</h1>
      <p class="lbl" id="ll">Your invite link</p><div class="linkbox"><input id="lk" readonly value="${esc(link)}" aria-labelledby="ll"><button class="btn" type="button" data-copy><span>Copy link</span></button></div>
      <p class="msg" role="status" aria-live="polite" id="cm"></p><a class="btn wa" target="_blank" rel="noopener" href="${share}"><span>Share on WhatsApp</span></a>
      <h2 class="d sub">Your credits</h2>${creds ? `<ul class="creds">${creds}</ul>` : "<p class=\"note\">No credits yet. You earn one when a friend buys.</p>"}
      <p class="note">Use up to ${CONFIG.rules.maxCreditsPerOrder} credits on one order: ${CONFIG.rules.maxDiscountPct}% off at most.</p>
      <h2 class="d sub">Free gear at ${goal} friends</h2><div class="bar" role="img" aria-label="${n} of ${goal} friends have bought"><i style="width:${Math.min(100, (n / goal) * 100)}%"></i></div>
      <p class="count"><b class="d">${n}</b> of ${goal} friends have bought</p>
      <div class="gift${done ? " on" : ""}"><b class="d">Choose one, free</b><span>Lifting Straps, Wrist Wraps or Shaker Bottle</span><em>${done ? "Unlocked" : left + " more friends to go"}</em></div>
      <ol class="how"><li><b class="d">Friend joins</b><span>With your invite link.</span></li><li><b class="d">Friend buys</b><span>You earn a ${CONFIG.rules.creditPct}% credit.</span></li>
      <li><b class="d">You save</b><span>Use up to ${CONFIG.rules.maxCreditsPerOrder} credits per order. Each lasts ${CONFIG.rules.creditValidityMonths} months.</span></li></ol>
      <p class="fine">Your ${CONFIG.rules.firstOrderPct}% first-order discount is separate and already uses the ${CONFIG.rules.maxDiscountPct}% limit on that order. Credits count once your friend&rsquo;s order is delivered.</p></div></div>`;
  }
};

// "Copy link" button (falls back to a hint where the clipboard is blocked).
on("click", "[data-copy]", async () => {
  const input = $("#lk"), msg = $("#cm"); input.select();
  try { await navigator.clipboard.writeText(input.value); msg.textContent = "Link copied."; }
  catch { msg.textContent = "Press and hold the link to copy it."; }
});
