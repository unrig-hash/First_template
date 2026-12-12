<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
<footer>
	<div class="wrap footer-grid">
		<div class="footer-brand">
			<img src="<?php echo esc_url( get_theme_file_uri( 'assets/img/logo-mark-sm.png' ) ); ?>" alt="UNRIG" width="360" height="68">
			<p><?php esc_html_e( 'Performance-led training gear built to help you move stronger and recover smarter.', 'unrig' ); ?></p>
		</div>
		<div class="footer-col">
			<h3><?php esc_html_e( 'Shop', 'unrig' ); ?></h3>
			<?php
			wp_nav_menu(
				array(
					'theme_location' => 'footer',
					'container'      => 'nav',
					'container_aria_label' => __( 'Footer', 'unrig' ),
					'fallback_cb'    => false,
					'depth'          => 1,
				)
			);
			?>
		</div>
		<div class="footer-col">
			<h3><?php esc_html_e( 'Support', 'unrig' ); ?></h3>
			<nav aria-label="<?php esc_attr_e( 'Support links', 'unrig' ); ?>">
				<a href="#faq"><?php esc_html_e( 'FAQs', 'unrig' ); ?></a>
				<a href="#shipping"><?php esc_html_e( 'Shipping', 'unrig' ); ?></a>
				<a href="#returns"><?php esc_html_e( 'Returns', 'unrig' ); ?></a>
			</nav>
		</div>
		<div class="footer-col footer-contact">
			<h3><?php esc_html_e( 'Contact us', 'unrig' ); ?></h3>
			<a href="mailto:hello@unrig.com">hello@unrig.com</a>
			<a href="tel:+15551234567">+1 (555) 123-4567</a>
			<span>123 Bell St, Sydney NSW</span>
		</div>
	</div>
	<div class="wrap footer-meta">
		<span>&copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> UNRIG</span>
		<span><?php esc_html_e( 'All rights reserved.', 'unrig' ); ?></span>
		<a href="#privacy"><?php esc_html_e( 'Privacy', 'unrig' ); ?></a>
		<a href="#terms"><?php esc_html_e( 'Terms', 'unrig' ); ?></a>
	</div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
