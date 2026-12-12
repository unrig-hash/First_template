<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Appearance > Customize > "UNRIG banner": one message per line (links allowed), and how long each stays. */
function unrig_customize( $wp_customize ) {
	$wp_customize->add_section( 'unrig_banner', array( 'title' => __( 'UNRIG banner', 'unrig' ), 'priority' => 30 ) );

	$wp_customize->add_setting(
		'unrig_banner_messages',
		array(
			'default'           => "Launching soon. <a href=\"/founding-crew/\">Join the Founding Crew: 20% off your first order</a>\nFree delivery on every order.",
			'sanitize_callback' => 'wp_kses_post',
		)
	);
	$wp_customize->add_control( 'unrig_banner_messages', array( 'section' => 'unrig_banner', 'label' => __( 'Messages (one per line)', 'unrig' ), 'type' => 'textarea' ) );

	$wp_customize->add_setting( 'unrig_banner_seconds', array( 'default' => 7, 'sanitize_callback' => 'absint' ) );
	$wp_customize->add_control( 'unrig_banner_seconds', array( 'section' => 'unrig_banner', 'label' => __( 'Seconds per message', 'unrig' ), 'type' => 'number' ) );
}
add_action( 'customize_register', 'unrig_customize' );

/** The configured messages as a clean array. */
function unrig_banner_messages() {
	$lines = preg_split( '/\r\n|\r|\n/', (string) get_theme_mod( 'unrig_banner_messages', '' ) );
	return array_values( array_filter( array_map( 'trim', $lines ) ) );
}
