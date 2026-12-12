/**
 * @file views/checkout.js
 * #checkout: contact + address form, delivery, payment choice, summary. Submitting validates the fields, sends the order
 * to the API (server recalculates the total), clears the cart and opens #order.
 * PAYMENT: this build only records a payment METHOD. To take real money, create a payment session on the server
 * (backend/src/payments.js) and redirect to your gateway's hosted page before calling placeOrder.
 */
import { CONFIG } from "../config.js";
import { esc, on, $ } from "../core/dom.js";
import { inr } from "../core/format.js";
import { read, write } from "../core/storage.js";
import { api } from "../services/api.js";
import { cart, getTotals } from "../features/cart.js";
import { totalsHtml, linesHtml, previewControls } from "../components/summary.js";
import { crumb } from "./shared.js";
import { cartView } from "./cartPage.js";

const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const field = (name, label, attrs = "") => `<label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" ${attrs}>`;
const PAYMENTS = ["UPI", "Debit or credit card", "Net banking"];

export const checkoutView = {
  match: (h) => h === "checkout" || null,
  title: () => "Checkout | UNRIG",
  async render() {
    if (cart.isEmpty()) return cartView.render(); // nothing to check out: show the empty cart
    const t = await getTotals();
    return `<div class="wrap pdp">${crumb("Checkout")}<h1 class="d pt">Checkout</h1>${CONFIG.useApi ? "" : '<span class="chip"><span>Preview: no real payment</span></span>'}
      <div class="cgrid"><form class="co" data-checkout novalidate>
      <fieldset><legend>Contact</legend>${field("email", "Email", 'type="email" autocomplete="email" required')}${field("phone", "Mobile number", 'inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit number" required')}</fieldset>
      <fieldset><legend>Delivery address</legend>${field("name", "Full name", 'autocomplete="name" required')}${field("addr", "Address", 'autocomplete="street-address" required')}${field("city", "City", 'autocomplete="address-level2" required')}
        <label for="f-state">State</label><select id="f-state" name="state" autocomplete="address-level1" required><option value="">Select state</option>${STATES.map((s) => `<option>${s}</option>`).join("")}</select>
        ${field("pin", "PIN code", 'inputmode="numeric" maxlength="6" autocomplete="postal-code" required')}</fieldset>
      <fieldset><legend>Delivery</legend><label class="opt2"><input type="radio" name="ship" checked><span><b>Standard delivery</b> ${t.deliveryDiscount ? `<s>${inr(t.deliveryFee)}</s> <b class="free">FREE</b>` : inr(t.deliveryFee)}</span></label></fieldset>
      <fieldset><legend>Payment</legend>${PAYMENTS.map((p, i) => `<label class="opt2"><input type="radio" name="pay" value="${p}"${i === 0 ? " checked" : ""}><span>${p}</span></label>`).join("")}
        ${CONFIG.useApi ? "" : '<p class="fine">In the live store a secure payment page opens here. Nothing is charged in this preview.</p>'}</fieldset>
      <p class="err" role="alert" id="coerr"></p><button class="btn" type="submit"><span>Place order &middot; ${inr(t.total)}</span></button></form>
      <aside class="sum"><h2 class="d">Order summary</h2><ul class="cls mini">${linesHtml(cart.detailed(), true)}</ul>${totalsHtml(t)}<a class="alink2" href="#cart">Edit cart</a>${await previewControls()}</aside></div></div>`;
  }
};

/** Check every field; returns [fieldName, message] for each problem (empty array = valid). */
function validate(v) {
  const bad = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) bad.push(["email", "Enter a valid email address."]);
  if (!/^[6-9]\d{9}$/.test(v.phone)) bad.push(["phone", "Enter a 10-digit mobile number."]);
  if (!v.name) bad.push(["name", "Enter your full name."]);
  if (!v.addr) bad.push(["addr", "Enter your address."]);
  if (!v.city) bad.push(["city", "Enter your city."]);
  if (!v.state) bad.push(["state", "Select your state."]);
  if (!/^\d{6}$/.test(v.pin)) bad.push(["pin", "Enter a 6-digit PIN code."]);
  return bad;
}

on("submit", "form[data-checkout]", async (e, form) => {
  e.preventDefault();
  const v = Object.fromEntries(["email", "phone", "name", "addr", "city", "state", "pin"].map((n) => [n, form.elements[n].value.trim()]));
  form.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
  const err = $("#coerr"), bad = validate(v);
  if (bad.length) {
    bad.forEach(([n]) => form.elements[n].setAttribute("aria-invalid", "true"));
    err.textContent = bad[0][1]; form.elements[bad[0][0]].focus(); return;
  }
  err.textContent = "";
  const button = $("button[type=submit]", form); button.disabled = true;
  try {
    const order = await api.placeOrder({
      items: cart.lines(),
      customer: { email: v.email, phone: v.phone, name: v.name },
      address: { line1: v.addr, city: v.city, state: v.state, pin: v.pin },
      paymentMethod: form.elements.pay.value,
      referralCode: read("ref", "") // captured from ?ref= in main.js
    });
    write("lastOrder", order); write("email", v.email);
    cart.clear();
    location.hash = "order";
  } catch (ex) {
    err.textContent = ex.message || "We could not place the order. Please try again.";
    button.disabled = false;
  }
});
