/**
 * @file features/signup.js
 * ONE handler for every signup/notify/unsubscribe form on the site. Mark a form up like this:
 *   <form data-signup data-source="home" data-redirect="#crew"> ...inputs named email, name, interest, consent... </form>
 *   data-source    where the visitor signed up (stored for your reports: home, early-access, product:kettlebells ...)
 *   data-redirect  optional hash to open after success
 *   data-mode="unsubscribe"  turns it into an unsubscribe form (no consent box needed)
 * Needs: an element with class "msg" inside or next to the form to show feedback.
 */
import { $, $$, on } from "../core/dom.js";
import { write } from "../core/storage.js";
import { api } from "../services/api.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initSignup() {
  on("submit", "form[data-signup]", async (e, form) => {
    e.preventDefault();
    const msg = $(".msg", form) || $(".msg", form.parentNode);
    const say = (text, bad) => { msg.textContent = text; msg.className = "msg" + (bad ? " err" : ""); };
    const mode = form.dataset.mode || "signup";
    const email = form.elements.email.value.trim();

    if (!EMAIL.test(email)) return say("Enter a valid email address, like name@email.com.", true);
    if (mode === "signup" && !form.elements.consent?.checked) return say("Please tick the box to agree to receive emails.", true);
    if (form.elements._gotcha?.value) return; // honeypot: bots fill hidden fields, people do not

    const interests = $$("input[name=interest]", form).filter((i) => i.type === "hidden" || i.checked).map((i) => i.value).filter(Boolean);
    const button = $("button[type=submit]", form); button.disabled = true; say("Sending...");
    try {
      if (mode === "unsubscribe") await api.unsubscribe(email);
      else await api.subscribe({ email, name: form.elements.name?.value.trim() || "", interests, consent: true, source: form.dataset.source || "site" });
      write("email", email); // remembered so rewards and returning-customer pricing can find this visitor
      say(mode === "unsubscribe" ? "Done. We will stop UNRIG emails to this address." : "You are in. Thank you.");
      form.reset();
      if (form.dataset.redirect) location.hash = form.dataset.redirect;
    } catch (err) {
      say(err.message || "That did not go through. Please try again.", true);
    } finally {
      button.disabled = false;
    }
  });
}
