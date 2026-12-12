<?php
/**
 * Product card used in every product list (shop, categories, home). Overrides WooCommerce's template of the same name.
 * Extension point: do_action( 'unrig_product_card_actions', $product ) lets a wishlist plugin add its heart button here.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
global $product;
if ( empty( $product ) || ! $product->is_visible() ) {
	return;
}
$soon  = has_term( 'coming-soon', 'product_cat', $product->get_id() );
$image = get_the_post_thumbnail_url( $product->get_id(), 'woocommerce_single' );
$name  = $product->get_name();
?>
<div class="tw">
	<a class="tile" href="<?php echo esc_url( get_permalink( $product->get_id() ) ); ?>" aria-label="<?php echo esc_attr( $name . ', ' . strtolower( unrig_status_label( $product ) ) ); ?>">
		<span class="pic">
			<?php if ( $image ) : ?>
				<img src="<?php echo esc_url( $image ); ?>" alt="" loading="lazy">
			<?php else : ?>
				<div class="art"><?php echo esc_html( $name ); ?></div>
			<?php endif; ?>
			<span class="chip"><span><?php echo esc_html( unrig_status_label( $product ) ); ?></span></span>
		</span>
		<span class="meta">
			<h3 class="d"><?php echo esc_html( $name ); ?></h3>
			<span class="pr"><?php echo $soon ? esc_html__( 'Price at launch', 'unrig' ) : wp_kses_post( $product->get_price_html() ); ?></span>
			<span class="view"><?php esc_html_e( 'View product', 'unrig' ); ?></span>
		</span>
	</a>
	<?php do_action( 'unrig_product_card_actions', $product ); ?>
</div>
