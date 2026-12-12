<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * WooCommerce integration. Everything here uses standard WooCommerce hooks, so it works with any theme and
 * alongside other plugins (payment gateways, shipping, invoices, wishlists...).
 *
 * WooCommerce SETTINGS you still need (WooCommerce > Settings):
 *   - Currency INR; "Enter prices inclusive of tax" as your accountant advises.
 *   - Shipping: one "Flat rate" method costing 79 (the real fee). This plugin shows it struck through and FREE.
 *   - Product categories with these exact slugs:  first-drop  (sellable)  and  coming-soon  (notify only).
 *
 * NOTE ON TAX: the discount is added as a negative cart fee. For GST-exact invoices, ask your accountant whether
 * discounts must reduce the taxable value; if so, replace add_fee() with a programmatic coupon.
 */
class UNRIG_Woo {

	/** Result of the most recent discount calculation (saved onto the order when it is placed). */
	private static $last = array( 'kind' => 'none', 'credits_used' => 0, 'pct' => 0, 'discount' => 0 );

	public static function init() {
		add_action( 'init', array( __CLASS__, 'capture_referral' ) );
		add_action( 'woocommerce_cart_calculate_fees', array( __CLASS__, 'apply_discount' ), 20 );
		add_filter( 'woocommerce_package_rates', array( __CLASS__, 'waive_delivery' ), 20 );
		add_filter( 'woocommerce_cart_shipping_method_full_label', array( __CLASS__, 'delivery_label' ), 10, 2 );
		add_filter( 'woocommerce_is_purchasable', array( __CLASS__, 'purchasable' ), 10, 2 );
		add_action( 'woocommerce_single_product_summary', array( __CLASS__, 'notify_form' ), 31 );
		add_action( 'woocommerce_checkout_order_processed', array( __CLASS__, 'on_order_created' ), 10, 3 );
		add_action( 'woocommerce_order_status_completed', array( __CLASS__, 'on_completed' ) );
		foreach ( array( 'cancelled', 'failed', 'refunded' ) as $status ) {
			add_action( 'woocommerce_order_status_' . $status, array( __CLASS__, 'on_voided' ) );
		}
	}

	/** Pre-launch switch: false = no product can be bought (cart/checkout stay off). Toggle in WooCommerce > UNRIG. */
	public static function commerce_enabled() {
		return '1' === get_option( 'unrig_commerce_enabled', '1' );
	}

	/* ------------------------- referral link (?ref=CODE) ------------------------- */

	/** Remember an invite code for 30 days so it is still known when the visitor checks out. */
	public static function capture_referral() {
		if ( ! isset( $_GET['ref'] ) || ! is_string( $_GET['ref'] ) || headers_sent() ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$code = strtoupper( preg_replace( '/[^A-Za-z0-9]/', '', wp_unslash( $_GET['ref'] ) ) ); // phpcs:ignore WordPress.Security.NonceVerification
		if ( strlen( $code ) >= 4 && strlen( $code ) <= 12 ) {
			setcookie( 'unrig_ref', $code, time() + 30 * DAY_IN_SECONDS, COOKIEPATH ? COOKIEPATH : '/', COOKIE_DOMAIN, is_ssl(), true );
		}
	}

	/* ------------------------- discount ------------------------- */

	/** Email of the current shopper (logged-in account, else the billing email typed at checkout), or "". */
	private static function current_email() {
		if ( is_user_logged_in() ) {
			return strtolower( wp_get_current_user()->user_email );
		}
		if ( function_exists( 'WC' ) && WC()->customer ) {
			return strtolower( (string) WC()->customer->get_billing_email() );
		}
		return '';
	}

	/** First order = no processing/on-hold/completed order for this email yet. Unknown email counts as first. */
	private static function is_first_order( $email ) {
		if ( '' === $email ) {
			return true;
		}
		$ids = wc_get_orders(
			array(
				'billing_email' => $email,
				'status'        => array( 'processing', 'on-hold', 'completed' ),
				'limit'         => 1,
				'return'        => 'ids',
			)
		);
		return empty( $ids );
	}

	/** Add the negative "Founding Crew / Referral credits" fee to the cart. Runs on every cart recalculation. */
	public static function apply_discount( $cart ) {
		if ( ( is_admin() && ! defined( 'DOING_AJAX' ) ) || ! self::commerce_enabled() ) {
			return;
		}
		$subtotal = (float) $cart->get_subtotal() + (float) $cart->get_subtotal_tax();
		if ( $subtotal <= 0 ) {
			return;
		}
		$email   = self::current_email();
		$credits = $email ? UNRIG_DB::credits_available( $email ) : 0;
		$r       = UNRIG_Pricing::calculate( $subtotal, self::is_first_order( $email ), $credits );
		self::$last = $r;
		if ( $r['discount'] > 0 ) {
			$label = 'first-order' === $r['kind']
				/* translators: %d: discount percent */
				? sprintf( __( 'Founding Crew: first order (%d%%)', 'unrig-core' ), $r['pct'] )
				/* translators: 1: credits used, 2: discount percent */
				: sprintf( __( 'Referral credits ×%1$d (%2$d%%)', 'unrig-core' ), $r['credits_used'], $r['pct'] );
			$cart->add_fee( $label, -$r['discount'], false );
		}
	}

	/* ------------------------- delivery ------------------------- */

	/** Set flat-rate delivery to 0 but remember the real fee so the label can show it struck through. */
	public static function waive_delivery( $rates ) {
		$r = UNRIG_Pricing::rules();
		if ( empty( $r['delivery_free'] ) || ! self::commerce_enabled() ) {
			return $rates;
		}
		foreach ( $rates as $rate ) {
			if ( 'flat_rate' === $rate->get_method_id() ) {
				$rate->add_meta_data( 'unrig_original_cost', (string) $rate->get_cost(), true );
				$rate->set_cost( 0 );
				$rate->set_taxes( array() );
			}
		}
		return $rates;
	}

	/** "Standard delivery: ₹79 FREE" (₹79 struck through). */
	public static function delivery_label( $label, $method ) {
		$meta = $method->get_meta_data();
		if ( isset( $meta['unrig_original_cost'] ) && (float) $meta['unrig_original_cost'] > 0 ) {
			return esc_html( $method->get_label() ) . ': <s>' . wc_price( (float) $meta['unrig_original_cost'] ) . '</s> <strong class="free">' . esc_html__( 'FREE', 'unrig-core' ) . '</strong>';
		}
		return $label;
	}

	/* ------------------------- pre-launch gating ------------------------- */

	/** Coming-soon products (category slug "coming-soon") and everything while commerce is off cannot be bought. */
	public static function purchasable( $purchasable, $product ) {
		if ( ! self::commerce_enabled() ) {
			return false;
		}
		$id = $product->is_type( 'variation' ) ? $product->get_parent_id() : $product->get_id();
		return has_term( 'coming-soon', 'product_cat', $id ) ? false : $purchasable;
	}

	/** On a product page that cannot be bought, show the "Notify me" signup instead of Add to cart. */
	public static function notify_form() {
		global $product;
		if ( $product && ! $product->is_purchasable() ) {
			echo do_shortcode( '[unrig_signup source="product:' . esc_attr( $product->get_slug() ) . '" interest="' . esc_attr( $product->get_name() ) . '"]' );
		}
	}

	/* ------------------------- order lifecycle ------------------------- */

	/** Order placed: save which discount applied, spend credits, remember the invite code (first orders only). */
	public static function on_order_created( $order_id, $posted, $order ) {
		$email = strtolower( $order->get_billing_email() );
		$order->update_meta_data( '_unrig_kind', self::$last['kind'] );
		$order->update_meta_data( '_unrig_credits_used', (int) self::$last['credits_used'] );

		if ( self::$last['credits_used'] > 0 ) {
			UNRIG_DB::consume_credits( $email, (int) self::$last['credits_used'], $order_id );
		}
		if ( 'first-order' === self::$last['kind'] && ! empty( $_COOKIE['unrig_ref'] ) ) {
			$code     = strtoupper( sanitize_text_field( wp_unslash( $_COOKIE['unrig_ref'] ) ) );
			$referrer = UNRIG_DB::email_for_code( $code );
			if ( $referrer && $referrer !== $email ) { // Self-referral earns nothing.
				$order->update_meta_data( '_unrig_ref_code', $code );
			}
		}
		UNRIG_DB::code_for_email( $email ); // Every buyer gets their own invite code.
		$order->save();
	}

	/** Order completed (delivered): the referrer earns one credit. */
	public static function on_completed( $order_id ) {
		$order = wc_get_order( $order_id );
		$code  = $order ? $order->get_meta( '_unrig_ref_code' ) : '';
		if ( $code ) {
			$referrer = UNRIG_DB::email_for_code( $code );
			if ( $referrer ) {
				UNRIG_DB::award_credit( $referrer, $order_id );
			}
		}
	}

	/** Order cancelled/failed/refunded: give back credits it spent, and withdraw the credit it earned (if unspent). */
	public static function on_voided( $order_id ) {
		UNRIG_DB::release_credits( $order_id );
		UNRIG_DB::withdraw_credit( $order_id );
	}
}
