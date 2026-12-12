# UNRIG on WordPress + WooCommerce

Two parts, deliberately separate:

* **`unrig-theme/`** is the design (header, home, product cards, shop styling). Swap it later without losing business logic.
* **`unrig-core/`** is a plugin with the business rules: first-order discount, referral credits (max 20% per order, 6-month expiry),
  free-delivery display, pre-launch switch, signups, `[unrig_signup]` and `[unrig_rewards]` shortcodes, admin page + CSV export.

> **Status: written but not run.** No PHP/WordPress was available while building this, so it has only had a syntax-balance check.
> Install on a **staging copy** first.

## Install

1. Install WordPress 6+ (PHP 7.4+, 8.1+ recommended) and the **WooCommerce** plugin. Set currency to INR.
2. Zip `unrig-core/` and `unrig-theme/` separately (or copy the folders into `wp-content/plugins/` and `wp-content/themes/`).
   Activate **UNRIG Core** first (it creates two tables), then the **UNRIG** theme.
3. WooCommerce > Products > Categories: create slugs **`first-drop`** (sellable) and **`coming-soon`** (notify only).
   Assign every product to one of them. Products in `coming-soon` show "Notify me" instead of "Add to cart".
4. WooCommerce > Settings > Shipping: add a **Flat rate** costing the real delivery fee (79 in the preview). The plugin shows it
   struck through and FREE. To charge delivery later, filter `unrig_rules` with `delivery_free => false`.
5. Create a page "Founding Crew" (slug `founding-crew`) containing `[unrig_signup source="early-access"]`.
   Optional rewards page: `[unrig_rewards]` (logged-in customers see their invite link and credits).
6. Appearance > Menus: optional "Category bar" and "Footer links" menus. Appearance > Customize > UNRIG banner: top message strip.
7. WooCommerce > UNRIG: the launch switch. **Untick "Shop is open" until payments are tested**; the cart icon and Add to cart disappear.

## Plugins to add (all standard WordPress plugins; the theme/plugin are built to work with them)

| Need | Add | Hook points already in place |
|---|---|---|
| Payments (UPI, cards) | your gateway's WooCommerce plugin (Razorpay, PayU, Cashfree...) | standard WooCommerce checkout |
| Shipping + tracking | courier/aggregator plugin | flat-rate label filter keeps working |
| GST invoices | a GST invoice plugin | see tax note in `class-unrig-woo.php` |
| My list (wishlist) | any WooCommerce wishlist plugin | filter `unrig_wishlist_url`, action `unrig_product_card_actions` |
| Search suggestions | a product-search plugin | header search already uses `post_type=product` |
| Emails / campaigns | Mailchimp, Brevo or MailPoet | WooCommerce > UNRIG > Download CSV |
| SEO, caching, security, backups | SEO plugin, cache plugin, security plugin, backup plugin | standard |

## Rules and filters

`UNRIG_Pricing::rules()` can be overridden without editing the plugin:
```php
add_filter( 'unrig_rules', function ( $r ) { $r['first_order_pct'] = 15; return $r; } );
```
Other filters: `unrig_wishlist_url`, `unrig_crew_url`, `unrig_delivery_fee`.
