<?php
/**
 * UNRIG theme bootstrap.
 *
 * FILE MAP
 *   functions.php          theme support, menus, loading CSS/JS (this file)
 *   inc/customizer.php     Appearance > Customize > "UNRIG banner" (top message strip)
 *   inc/woocommerce.php    product grid markup, cart count refresh, delivery line
 *   header.php, footer.php shared page frame        front-page.php   the home page
 *   woocommerce.php        wrapper around all shop pages     woocommerce/content-product.php   product card
 *   assets/css/*.css       the design, loaded in numeric order (later files override earlier ones)
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'UNRIG_THEME_VERSION', '1.0.0' );

require get_template_directory() . '/inc/customizer.php';
require get_template_directory() . '/inc/woocommerce.php';

/** Features this theme turns on. */
function unrig_setup() {
	load_theme_textdomain( 'unrig', get_template_directory() . '/languages' );
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'html5', array( 'search-form', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support( 'woocommerce' );
	add_theme_support( 'wc-product-gallery-zoom' );
	add_theme_support( 'wc-product-gallery-lightbox' );
	add_theme_support( 'wc-product-gallery-slider' );
	register_nav_menus(
		array(
			'shop'   => __( 'Category bar (under the header)', 'unrig' ),
			'footer' => __( 'Footer links', 'unrig' ),
		)
	);
}
add_action( 'after_setup_theme', 'unrig_setup' );

/** Load fonts, the layered CSS (order matters), and the small theme script. */
function unrig_assets() {
	wp_enqueue_style( 'unrig-fonts', 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;1,700;1,800&family=Barlow:wght@400;500;600&display=swap', array(), null );

	$layers = array( '01-base', '02-header', '03-hero', '04-sections-cards', '05-pages', '06-rewards', '07-features', '08-commerce' );
	$prev   = 'unrig-fonts';
	foreach ( $layers as $layer ) {
		$handle = 'unrig-' . $layer;
		wp_enqueue_style( $handle, get_theme_file_uri( 'assets/css/' . $layer . '.css' ), array( $prev ), UNRIG_THEME_VERSION ); // Dependency chain = guaranteed order.
		$prev = $handle;
	}
	// Maps WooCommerce's own markup (cart table, checkout form, single product) onto the same look.
	wp_enqueue_style( 'unrig-woocommerce', get_theme_file_uri( 'assets/css/woocommerce.css' ), array( $prev ), UNRIG_THEME_VERSION );

	wp_enqueue_script( 'unrig-theme', get_theme_file_uri( 'assets/js/theme.js' ), array(), UNRIG_THEME_VERSION, true );
}
add_action( 'wp_enqueue_scripts', 'unrig_assets' );

/**
 * Category bar under the header: uses the "Category bar" menu if you built one,
 * otherwise lists product categories (without "coming-soon", which gets its own link at the right).
 */
function unrig_category_bar() {
	$locations = get_nav_menu_locations();
	$out       = '';
	if ( ! empty( $locations['shop'] ) ) {
		foreach ( (array) wp_get_nav_menu_items( $locations['shop'] ) as $item ) {
			$out .= '<a href="' . esc_url( $item->url ) . '">' . esc_html( $item->title ) . '</a>';
		}
	} elseif ( taxonomy_exists( 'product_cat' ) ) {
		$terms = get_terms( array( 'taxonomy' => 'product_cat', 'hide_empty' => true, 'exclude' => array_filter( array( (int) get_option( 'default_product_cat' ) ) ) ) );
		foreach ( is_wp_error( $terms ) ? array() : $terms as $term ) {
			if ( 'coming-soon' !== $term->slug ) {
				$out .= '<a href="' . esc_url( get_term_link( $term ) ) . '">' . esc_html( $term->name ) . '</a>';
			}
		}
		$soon = get_term_by( 'slug', 'coming-soon', 'product_cat' );
		if ( $soon ) {
			$out .= '<span class="sp"></span><a class="soon" href="' . esc_url( get_term_link( $soon ) ) . '">' . esc_html__( 'Coming soon', 'unrig' ) . '</a>';
		}
	}
	echo $out; // phpcs:ignore WordPress.Security.EscapeOutput -- every part escaped above.
}
