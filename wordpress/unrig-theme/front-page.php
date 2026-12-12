<?php
/**
 * Home page. Needs WooCommerce product categories with these slugs:
 *   first-drop   products launching first (sellable)       coming-soon   products shown as "Coming soon"
 * The signup block uses the [unrig_signup] shortcode from the UNRIG Core plugin.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();

/** Print product cards for one category slug (uses woocommerce/content-product.php). */
function unrig_home_cards( $category ) {
	if ( ! function_exists( 'wc_get_products' ) ) {
		return;
	}
	foreach ( wc_get_products( array( 'status' => 'publish', 'limit' => 8, 'category' => array( $category ) ) ) as $item ) {
		$GLOBALS['product'] = $item;
		$GLOBALS['post']    = get_post( $item->get_id() ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		setup_postdata( $GLOBALS['post'] );
		wc_get_template_part( 'content', 'product' );
	}
	wp_reset_postdata();
}
$shop_url = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'shop' ) : home_url( '/shop/' );
$crew_url = apply_filters( 'unrig_crew_url', home_url( '/founding-crew/' ) );
?>
<main id="main">
	<section class="hero">
		<div class="bg"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/img/st-hand.jpg' ) ); ?>" alt="<?php esc_attr_e( 'Hand gripping a barbell with an UNRIG lifting strap', 'unrig' ); ?>" fetchpriority="high"></div>
		<span class="slash" aria-hidden="true"></span>
		<div class="in">
			<h1 class="d"><?php echo wp_kses( __( 'Break the<br>standard.', 'unrig' ), array( 'br' => array() ) ); ?></h1>
			<p><?php esc_html_e( 'The first drop is straps, wrist wraps, yoga mats and shaker bottles.', 'unrig' ); ?></p>
			<div class="cta">
				<a class="btn" href="<?php echo esc_url( $shop_url ); ?>"><span><?php esc_html_e( 'Explore the Collection', 'unrig' ); ?></span></a>
				<a class="btn ghost" href="<?php echo esc_url( $crew_url ); ?>"><span><?php esc_html_e( 'Join the Crew', 'unrig' ); ?></span></a>
			</div>
		</div>
	</section>

	<section class="sec" id="first"><div class="wrap">
		<div class="head"><h2 class="d"><?php esc_html_e( 'First drop', 'unrig' ); ?></h2><p><?php esc_html_e( 'Launching first.', 'unrig' ); ?></p></div>
		<div class="grid"><?php unrig_home_cards( 'first-drop' ); ?></div>
	</div></section>

	<section class="sec dark" id="soon"><div class="wrap">
		<div class="head"><h2 class="d"><?php esc_html_e( 'Coming soon', 'unrig' ); ?></h2><p><?php esc_html_e( 'Next in line.', 'unrig' ); ?></p></div>
		<div class="grid soon"><?php unrig_home_cards( 'coming-soon' ); ?></div>
	</div></section>

	<section class="access" id="access"><div class="wrap">
		<div><h2 class="d"><?php esc_html_e( 'Join the Founding Crew.', 'unrig' ); ?></h2><p class="offer"><?php esc_html_e( '20% off your first order. Earn 10% for every friend who buys.', 'unrig' ); ?></p></div>
		<div><?php echo do_shortcode( '[unrig_signup source="home"]' ); ?></div>
	</div></section>
</main>
<?php get_footer(); ?>
