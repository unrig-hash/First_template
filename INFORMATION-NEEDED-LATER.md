# Information and decisions needed before launch

Everything in this file is something the template **cannot invent** or that was **deliberately left for later**.
Tick items off as you supply them. "Where" says which file or setting to change.
Legend: **[ ]** needed · **(S)** the site currently shows a SAMPLE/placeholder value · **(L)** talk to a lawyer or accountant.

---

## 1. Business identity
| | Item | Where |
|---|---|---|
| [ ] | Registered business name, address, GSTIN (L) | footer, invoices, policy pages |
| [ ] | Support email, phone/WhatsApp number, support hours | Contact page, order emails |
| [ ] | Final logo files (vector/SVG, dark and light versions) | `assets/img/`; the current PNG has its own black background, so the header must stay pure black |
| [ ] | Instagram, other social links | footer |
| [ ] | Domain name | hosting, `index.html` meta, `ALLOWED_ORIGINS` |

## 2. Products, prices, photos
| | Item | Where |
|---|---|---|
| [ ] (S) | **Real prices** (sample: straps ₹799, wraps ₹699, mat ₹1,799, shaker ₹599) | `frontend/assets/js/data/catalog.js`, then `npm run build` (frontend) and `npm run seed` (backend); WooCommerce product price |
| [ ] | GST rate and HSN code per product; whether prices include GST (L) | WooCommerce tax settings, invoices |
| [ ] | Wrist wraps: all details (material, size range, how it is sold) and **photos** (currently a text tile) | `catalog.js` |
| [ ] | Final yoga mat design names (currently working names: Edge, Frame, Splatter, Slash, Contour), size, thickness, material | `catalog.js` |
| [ ] | Straps: sizes/length, webbing width; shaker: capacity, material; kettlebell weights/prices | `catalog.js` |
| [ ] | Coming-soon products (sandbags, pull-up bars, weight plates): any details you want public | `catalog.js` |
| [ ] | **Real product photos and videos** (current images are design renders) | `assets/img/`, product galleries |
| [ ] | Care instructions, FAQs per product, usage demonstrations | product pages |
| [ ] | Stock quantity and SKU per product/variant; weight and box size for shipping | WooCommerce inventory / future inventory feature |
| [ ] | Which shaker model is the free gift (you said you will control it) | rewards copy, order handling |

## 3. Delivery
| | Item | Where |
|---|---|---|
| [ ] (S) | Real delivery fee (sample ₹79) and whether it stays "free" (it must really be free if shown as free) | `frontend/site-settings.js` (`deliveryFee`, `deliveryIsFree`), `backend/src/config.js`, WooCommerce flat rate |
| [ ] | Courier / aggregator, serviceable PIN codes, delivery time promise (none is stated on the site) | shipping settings, Shipping page |
| [ ] | Cash on delivery: yes/no | checkout payment options |
| [ ] | Packaging inserts (Amazon boxes: brand story only; no website/offer wording) | packaging design |

## 4. Payments
| | Item | Where |
|---|---|---|
| [ ] | Payment gateway choice and merchant account/KYC approval | gateway dashboard |
| [ ] | API keys (test then live) and **webhook secret** | server `.env` (`PAYMENT_WEBHOOK_SECRET`) or WooCommerce gateway settings |
| [ ] | Build the payment step: create a payment session, redirect, handle webhook | `backend/src/payments.js` (see comments); WordPress: gateway plugin |
| [ ] | Refund and failed-payment handling | order status flow |

## 5. Legal and policy pages (L)
| | Item |
|---|---|
| [ ] | Privacy policy (what you collect: email, phone, address; why; how long; how to delete) and India data-protection compliance |
| [ ] | Terms of sale, Shipping policy, Returns/refund/cancellation policy |
| [ ] | Consent wording for emails (current text: "I agree to receive UNRIG launch emails. I can unsubscribe at any time.") and cookie notice if you add analytics/ads |
| [ ] | Grievance officer / contact details required for online sellers |
| [ ] | Offer terms page for the Founding Crew (see section 6) |

## 6. Offers and referral rules to confirm
Current rules (set in `frontend/site-settings.js` and `backend/src/config.js`; WordPress: `unrig_rules` filter):
20% off first order, any cart value · each friend who buys gives the referrer a 10% credit · max 2 credits per order · 20% max discount per order · credits last 6 months · free gear (strap, wrap or shaker) at 5 friends who buy.
| | Decision |
|---|---|
| [ ] (L) | **Margin check**: with 20% off plus free delivery, product cost + shipping + payment fees + returns must still be covered |
| [ ] | When does a friend "count"? Built as: when their order is **delivered**. Confirm, or choose payment time |
| [ ] | Minimum order value for a friend's purchase to earn a credit (stops tiny fake orders); not built yet |
| [ ] | Free-gift fulfilment: ships with which order, who is eligible, stock, and the exact terms (not built: handled manually today) |
| [ ] | One first-order discount per person: built as same email OR same phone; decide whether to add same address/payment card |
| [ ] | Offer end date, and the text of the Founding Crew terms |
| [ ] (L) | "Lucky buyers get a product free" banner message: a random prize tied to purchase can fall under lottery/prize rules. Get advice, publish rules, or remove the message (`bannerMessages` in `frontend/site-settings.js`) |
| [ ] (L) | GST treatment of discounts on invoices (see note in `class-unrig-woo.php`) |

## 7. Email
| | Item |
|---|---|
| [ ] | Email platform (Mailchimp, Brevo, MailPoet, etc.) and sender domain set-up (SPF, DKIM, DMARC) |
| [ ] | Welcome email, order confirmation and shipping emails (copy + design). The site currently only **stores** signups |
| [ ] | Segmented launch emails by interest (data is already stored: Strength Training, Training Accessories, Yoga & Mobility, Upcoming Collections) |
| [ ] | A working unsubscribe link inside every email (the site already stores unsubscribes; your email tool must honour them) |

## 8. Hosting, domain, accounts
| | Item |
|---|---|
| [ ] | Hosting provider. WordPress: PHP 8.1+, MySQL 8/MariaDB, HTTPS, daily backups, staging copy. Node API: any host with Node 22.5+ (VPS, Render, Railway...) |
| [ ] | HTTPS certificate, DNS, www/non-www redirect |
| [ ] | Production secrets: `ADMIN_TOKEN`, `PAYMENT_WEBHOOK_SECRET`, `ALLOWED_ORIGINS` (your real domain) |
| [ ] | Backups of the database and uploads, with a restore test |
| [ ] | Decide hosting route: (A) static front end + Node API, or (B) WordPress + WooCommerce |

## 9. WordPress / plugin set-up (route B)
| | Item |
|---|---|
| [ ] | **Test the theme and plugin on a staging site** (they were not run while building) |
| [ ] | WooCommerce: currency INR, tax, flat-rate shipping, categories `first-drop` and `coming-soon` |
| [ ] | Plugins to choose and install: payment gateway, shipping/tracking, GST invoice, wishlist (My list), product search with suggestions, email/marketing, SEO, caching, security, backup |
| [ ] | Wishlist plugin hooked to `unrig_wishlist_url` and `unrig_product_card_actions` (the heart + side toast in the demo are not part of the WordPress theme) |
| [ ] | The cart drawer from the demo is not in the WordPress theme (it links to the cart page); add a side-cart plugin if wanted |

## 10. Amazon channel
| | Item |
|---|---|
| [ ] | Trademark application for UNRIG (needed for Amazon Brand Registry) (L) |
| [ ] | Amazon listings, A+ content with brand story, advertising plan |
| [ ] | "Where to buy" section linking to Amazon listings once live (website to Amazon links are fine) |
| [ ] | Confirm with Seller Central in writing what may be printed on boxes (Instagram handle? website address?). Do not offer website-only discounts or sign-ups to Amazon buyers |
| [ ] | Amazon offers use Amazon's own tools (coupons, Brand Tailored Promotions); Amazon buyer emails are not available to you |

## 11. Analytics, SEO, social
| | Item | Where |
|---|---|---|
| [ ] | Google Analytics 4 ID, Search Console, any ad pixels (need cookie notice) | add a tracking script or plugin |
| [ ] | Page titles/descriptions per page, social share image (`assets/img/og-share.jpg`), Product structured data | `index.html` (static) / SEO plugin (WordPress) |
| [ ] | `sitemap.xml` and `robots.txt` | the static demo uses hash routes (#...), which search engines handle poorly; for SEO use the WordPress route, or add server-side pages |

## 12. Content to write
| | Item |
|---|---|
| [ ] | The UNRIG Standard page (why UNRIG exists, values, product principles, vision) |
| [ ] | Journal: first three substantial articles (training, mobility/recovery, equipment education) |
| [ ] | Behind the Build: real design, material and packaging stories (only confirmed facts) |
| [ ] | Community: real athlete stories and challenges (real participation only; no invented testimonials, ratings or reviews) |
| [ ] | Contact page, FAQ page, Shipping & Returns copy |
| [ ] | Real customer reviews can come only after verified purchases exist (future feature) |

## 13. Built in the preview but not yet in the codebase / not built at all
* Pages from the brief not built: Journal, Behind the Build, The Standard, Drops, Community pages; Build Your Kit was removed at your request.
* Not built: customer accounts and login, order tracking, inventory sync, admin dashboard for orders (the API has a status endpoint), real emails, GST invoices, returns flow, reviews.
* Rewards endpoints look customers up by email only: add login or an email code before exposing real customer data.
* Image optimisation (WebP/AVIF, responsive sizes) and a full accessibility and performance audit (Lighthouse) are still to do.
* Referral edge cases still manual: minimum order value, free-gift fulfilment, abuse review.

## 14. Final pre-launch checklist
- [ ] Replace every sample value (prices, delivery fee, copy marked "Sample price")
- [ ] Remove the demo "Preview controls" and "Preview: no real payment" labels (they disappear automatically in API mode; check the live site)
- [ ] Place a real test order in test mode, refund it, and confirm emails, stock, discounts and credits behave
- [ ] Switch `commerceEnabled` on only when payments, delivery, policies and emails are ready
- [ ] Test on real phones and a slow connection; run the automated tests (`npm test`)
