<?php
/**
 * Top message strip. Messages are edited in Appearance > Customize > UNRIG banner and rotated by assets/js/theme.js.
 * The first message is printed here so it is visible even before JavaScript runs.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
$messages = isset( $args['messages'] ) ? (array) $args['messages'] : array();
if ( ! $messages ) {
	return;
}
$seconds = max( 3, (int) get_theme_mod( 'unrig_banner_seconds', 7 ) );
?>
<div class="util" id="strip" role="region" aria-label="<?php esc_attr_e( 'Announcements', 'unrig' ); ?>" aria-live="off" data-seconds="<?php echo esc_attr( $seconds ); ?>" data-messages="<?php echo esc_attr( wp_json_encode( array_map( 'wp_kses_post', $messages ) ) ); ?>">
	<p class="m" id="m"><?php echo wp_kses_post( $messages[0] ); ?></p>
</div>
