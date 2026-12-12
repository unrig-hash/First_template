/**
 * @file services/api.js
 * The ONE door to data. Views and features import `api` from here and never care where data lives.
 *
 * Contract (both adapters implement every method, all return Promises):
 *   getProducts()                      -> Product[]
 *   getCustomer(email)                 -> { isFirstOrder:boolean, credits:number }
 *   quote(items, email)                -> totals            items: [{id, variant, qty}]
 *   placeOrder({items, customer, address, paymentMethod, referralCode}) -> order
 *   getOrder(id, email)                -> order
 *   subscribe({email, name, interests, consent, source}) / unsubscribe(email)
 *   getReferralSummary(email)          -> { code, friendsBought, credits:[{expiresAt}] }
 *
 * To plug in a different backend (WooCommerce REST, Shopify, Supabase...) write a new adapter with these methods.
 */
import { CONFIG } from "../config.js";
import { localApi } from "./api.local.js";
import { restApi } from "./api.rest.js";

export const api = CONFIG.useApi ? restApi : localApi;
