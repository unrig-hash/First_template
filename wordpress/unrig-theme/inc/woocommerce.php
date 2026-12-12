<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* Our own wrapper (woocommerce.php) replaces WooCommerce's default content wrappers. */
remove_action( 'woocommerce_before_main_content', 'woocommerce_output_content_wrapper', 10 );
remove_action( 'woocommerce_after_main_content', 'woocommerce_output_content_wrapper_end', 10 );

/** Product lists use the site's card grid instead of <ul class="products">. */
add_filter( 'woocommerce_product_loop_start', function () { return '<div class="grid">'; } );
add_filter( 'woocommerce_product_loop_end', function () { return '</div>'; } );
add_filter( 'loop_shop_columns', function () { return 4; } );

/** Number of items in the cart (0 when WooCommerce is missing). */
function unrig_cart_count() {
	return ( function_exists( 'WC' ) && WC()->cart ) ? (int) WC()->cart->get_cart_contents_count() : 0;
}

/** Keep the header cart badge current after "Add to cart" without a page reload (WooCommerce AJAX fragments). */
add_filter(
	'woocommerce_add_to_cart_fragments',
	function ( $fragments ) {
		$n = unrig_cart_count();
		$fragments['b.cart-count'] = '<b class="cart-count"' . ( $n ? '' : ' hidden' ) . '>' . $n . '</b>';
		return $fragments;
	}
);

/** "Launching first" or "Coming soon", from the product category slug. */
function unrig_status_label( $product ) {
	return has_term( 'coming-soon', 'product_cat', $product->get_id() ) ? __( 'Coming soon', 'unrig' ) : __( 'Launching first', 'unrig' );
}

/** Delivery line on the product page: "Delivery ₹79 FREE". Fee comes from the filter (default 79) and is shown only if delivery is waived. */
add_action(
	'woocommerce_single_product_summary',
	function () {
		global $product;
		if ( ! class_exists( 'UNRIG_Pricing' ) || ! $product || ! $product->is_purchasable() ) {
			return;
		}
		$rules = UNRIG_Pricing::rules();
		if ( ! empty( $rules['delivery_free'] ) ) {
			echo '<p class="dlv">' . esc_html__( 'Delivery', 'unrig' ) . ' <s>' . wp_kses_post( wc_price( (float) apply_filters( 'unrig_delivery_fee', 79 ) ) ) . '</s> <b class="free">' . esc_html__( 'FREE', 'unrig' ) . '</b></p>';
		}
	},
	25
);
