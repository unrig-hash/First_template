<?php
/**
 * Site header: message strip, logo, search, My list (if a wishlist plugin supplies a URL), cart, Founding Crew button, category bar.
 * Integration points (use add_filter in a snippet or child theme):
 *   unrig_wishlist_url   return the wishlist page URL to show the "My list" link
 *   unrig_crew_url       URL of the Founding Crew page (default /founding-crew/)
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$messages  = function_exists( 'unrig_banner_messages' ) ? unrig_banner_messages() : array();
$wishlist  = apply_filters( 'unrig_wishlist_url', '' );
$crew_url  = apply_filters( 'unrig_crew_url', home_url( '/founding-crew/' ) );
$cart_url  = function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/cart/' );
$count     = function_exists( 'unrig_cart_count' ) ? unrig_cart_count() : 0;
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
	<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230b0b0c'/%3E%3Ctext x='50%25' y='52%25' text-anchor='middle' dominant-baseline='middle' font-family='Barlow Condensed, Arial, sans-serif' font-size='28' font-style='italic' font-weight='800'%3E%3Ctspan fill='%23ffffff'%3EU%3C/tspan%3E%3Ctspan fill='%23E32636'%3ER%3C/tspan%3E%3C/text%3E%3C/svg%3E">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="screen-reader-text" href="#main"><?php esc_html_e( 'Skip to content', 'unrig' ); ?></a>

<?php get_template_part( 'template-parts/announcement', null, array( 'messages' => $messages ) ); ?>

<header class="top">
	<div class="wrap row">
		<a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="<?php esc_attr_e( 'UNRIG home', 'unrig' ); ?>"><img src="<?php echo esc_url( get_theme_file_uri( 'assets/img/logo-mark-sm.png' ) ); ?>" alt="UNRIG" width="360" height="68"></a>

		<form class="search" role="search" method="get" action="<?php echo esc_url( home_url( '/' ) ); ?>">
			<input id="q" type="search" name="s" value="<?php echo esc_attr( get_search_query() ); ?>" placeholder="<?php esc_attr_e( 'Search UNRIG gear', 'unrig' ); ?>" aria-label="<?php esc_attr_e( 'Search UNRIG gear', 'unrig' ); ?>">
			<input type="hidden" name="post_type" value="product">
			<button class="go" type="submit" aria-label="<?php esc_attr_e( 'Search', 'unrig' ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button>
		</form>

		<div class="nav-cta">
			<?php if ( $wishlist ) : ?>
				<a class="mylist" href="<?php echo esc_url( $wishlist ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.6 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21z"/></svg><span class="lbl"><?php esc_html_e( 'My list', 'unrig' ); ?></span></a>
			<?php endif; ?>
			<?php if ( ! class_exists( 'UNRIG_Woo' ) || UNRIG_Woo::commerce_enabled() ) : // Pre-launch: hide the cart icon. ?>
				<a class="cartbtn" href="<?php echo esc_url( $cart_url ); ?>" aria-label="<?php esc_attr_e( 'Cart', 'unrig' ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><b class="cart-count"<?php echo $count ? '' : ' hidden'; ?>><?php echo (int) $count; ?></b></a>
			<?php endif; ?>
			<a class="btn" href="<?php echo esc_url( $crew_url ); ?>"><span><span class="lg"><?php esc_html_e( 'Founding Crew', 'unrig' ); ?></span><span class="sm"><?php esc_html_e( 'Join', 'unrig' ); ?></span></span></a>
		</div>
	</div>
	<nav class="cats" aria-label="<?php esc_attr_e( 'Shop', 'unrig' ); ?>"><div class="wrap" id="catnav"><?php unrig_category_bar(); ?></div></nav>
</header>
