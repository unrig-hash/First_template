<?php
/**
 * Wrapper for every WooCommerce page (shop, category, single product, cart, checkout, account).
 * WooCommerce prints its own content inside woocommerce_content(); the CSS in assets/css/woocommerce.css restyles it.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<main id="main"><div class="wrap pdp">
	<?php
	woocommerce_breadcrumb();
	woocommerce_content();
	?>
</div></main>
<?php get_footer(); ?>
