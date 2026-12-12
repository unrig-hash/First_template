/** @file views/earlyAccess.js  #early-access: full Founding Crew signup (email, optional name, interests, consent). */
import { crumb, consentRow } from "./shared.js";

const INTERESTS = ["Strength Training", "Training Accessories", "Yoga &amp; Mobility", "Upcoming Collections"];

export const earlyAccessView = {
  match: (h) => h === "early-access" || null,
  title: () => "Founding Crew | UNRIG",
  render: () => `<div class="wrap pdp">${crumb("Founding Crew", false)}<div class="ea"><h1 class="d pt">Join the Founding Crew.</h1>
    <ul class="perks"><li><b>20% off</b> your first order, any cart value</li><li><b>10% credit</b> for every friend who buys</li><li><b>Free gear</b> at 5 friends who buy: strap, wrap or shaker</li></ul>
    <form class="f" data-signup data-source="early-access" data-redirect="#crew" novalidate>
      <fieldset class="chips"><legend>What do you want to hear about first?</legend>${INTERESTS.map((x) => `<label class="opt"><input type="checkbox" name="interest" value="${x}"><span>${x}</span></label>`).join("")}</fieldset>
      <label class="lbl" for="en">Name (optional)</label><input id="en" name="name" type="text" autocomplete="given-name">
      <label class="lbl" for="ee">Email address</label><div class="r"><input id="ee" name="email" type="email" placeholder="you@email.com" autocomplete="email" required><button class="btn" type="submit"><span>Notify me</span></button></div>
      ${consentRow("I agree to receive UNRIG launch emails. I can unsubscribe at any time.")}<p class="msg" role="status" aria-live="polite"></p></form></div></div>`
};
