<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Email signups ("Founding Crew" / "Notify me"):
 *   REST   POST /wp-json/unrig/v1/signups   and   /unsubscribe
 *   Shortcodes  [unrig_signup source="home" interest="" redirect=""]   [unrig_rewards]
 *   Admin  WooCommerce > UNRIG: pre-launch switch, signup list, CSV export
 * Sending the emails is done by your email plugin (Mailchimp, Brevo, MailPoet...): export the CSV or connect it to the table.
 */
class UNRIG_Signups {

	const NS = 'unrig/v1';

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
		add_shortcode( 'unrig_signup', array( __CLASS__, 'shortcode_signup' ) );
		add_shortcode( 'unrig_rewards', array( __CLASS__, 'shortcode_rewards' ) );
		add_action( 'admin_menu', array( __CLASS__, 'admin_menu' ) );
		add_action( 'admin_post_unrig_export', array( __CLASS__, 'export_csv' ) );
		add_action( 'admin_post_unrig_save_settings', array( __CLASS__, 'save_settings' ) );
	}

	/* ------------------------------ REST ------------------------------ */

	public static function routes() {
		foreach ( array( 'signups' => 'handle_signup', 'unsubscribe' => 'handle_unsubscribe' ) as $path => $method ) {
			register_rest_route(
				self::NS,
				'/' . $path,
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, $method ),
					'permission_callback' => '__return_true', // Public form; protected by validation, a honeypot and a rate limit.
				)
			);
		}
	}

	/** Allow ~20 requests per IP per minute (stored in short-lived transients). */
	private static function rate_limited() {
		$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		$key = 'unrig_rl_' . md5( $ip );
		$n   = (int) get_transient( $key );
		set_transient( $key, $n + 1, MINUTE_IN_SECONDS );
		return $n >= 20;
	}

	public static function handle_signup( WP_REST_Request $req ) {
		$p = (array) $req->get_json_params();
		if ( ! empty( $p['_gotcha'] ) ) { // Honeypot: real visitors never see or fill this field.
			return rest_ensure_response( array( 'ok' => true ) );
		}
		if ( self::rate_limited() ) {
			return new WP_Error( 'unrig_rate', __( 'Too many requests. Please slow down.', 'unrig-core' ), array( 'status' => 429 ) );
		}
		$email = isset( $p['email'] ) ? sanitize_email( $p['email'] ) : '';
		if ( ! is_email( $email ) ) {
			return new WP_Error( 'unrig_email', __( 'Enter a valid email address.', 'unrig-core' ), array( 'status' => 400 ) );
		}
		if ( true !== ( $p['consent'] ?? false ) ) {
			return new WP_Error( 'unrig_consent', __( 'Please agree to receive emails to sign up.', 'unrig-core' ), array( 'status' => 400 ) );
		}
		$interests = array();
		foreach ( array_slice( (array) ( $p['interests'] ?? array() ), 0, 10 ) as $i ) {
			$interests[] = sanitize_text_field( $i );
		}
		UNRIG_DB::save_signup(
			$email,
			sanitize_text_field( $p['name'] ?? '' ),
			$interests,
			sanitize_text_field( $p['source'] ?? 'site' )
		);
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_unsubscribe( WP_REST_Request $req ) {
		$email = sanitize_email( $req->get_json_params()['email'] ?? '' );
		if ( is_email( $email ) && ! self::rate_limited() ) {
			UNRIG_DB::unsubscribe( $email );
		}
		return rest_ensure_response( array( 'ok' => true ) ); // Same reply whether or not the address existed.
	}

	/* ------------------------------ shortcodes ------------------------------ */

	/** [unrig_signup source="home" interest="Strength Training" redirect="/rewards/"] */
	public static function shortcode_signup( $atts ) {
		$a = shortcode_atts( array( 'source' => 'site', 'interest' => '', 'redirect' => '', 'button' => __( 'Notify me', 'unrig-core' ) ), $atts, 'unrig_signup' );

		static $enqueued = false; // Load the script once per page, however many forms there are.
		if ( ! $enqueued ) {
			wp_enqueue_script( 'unrig-signup', UNRIG_CORE_URL . 'assets/signup.js', array(), UNRIG_CORE_VERSION, true );
			wp_localize_script( 'unrig-signup', 'UNRIG_SIGNUP', array( 'endpoint' => esc_url_raw( rest_url( self::NS . '/signups' ) ) ) );
			$enqueued = true;
		}
		$id = wp_unique_id( 'unrig-email-' );
		ob_start();
		?>
		<form class="f" data-unrig-signup data-source="<?php echo esc_attr( $a['source'] ); ?>" data-redirect="<?php echo esc_url( $a['redirect'] ); ?>" novalidate>
			<?php if ( $a['interest'] ) : ?>
				<input type="hidden" name="interest" value="<?php echo esc_attr( $a['interest'] ); ?>">
			<?php endif; ?>
			<input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
			<div class="r">
				<label class="sr" for="<?php echo esc_attr( $id ); ?>"><?php esc_html_e( 'Email address', 'unrig-core' ); ?></label>
				<input id="<?php echo esc_attr( $id ); ?>" name="email" type="email" placeholder="you@email.com" autocomplete="email" required>
				<button class="btn" type="submit"><span><?php echo esc_html( $a['button'] ); ?></span></button>
			</div>
			<label class="cons"><input type="checkbox" name="consent" required><span><?php esc_html_e( 'I agree to receive UNRIG emails. I can unsubscribe at any time.', 'unrig-core' ); ?></span></label>
			<p class="msg" role="status" aria-live="polite"></p>
		</form>
		<?php
		return ob_get_clean();
	}

	/** [unrig_rewards]: the logged-in customer's invite link, friends who bought, and active credits. */
	public static function shortcode_rewards() {
		if ( ! is_user_logged_in() ) {
			return '<p>' . esc_html__( 'Log in to see your invite link and credits.', 'unrig-core' ) . '</p>';
		}
		$email = strtolower( wp_get_current_user()->user_email );
		$code  = UNRIG_DB::code_for_email( $email );
		$link  = add_query_arg( 'ref', $code, home_url( '/' ) );
		$rules = UNRIG_Pricing::rules();
		ob_start();
		?>
		<div class="unrig-rewards">
			<p><strong><?php esc_html_e( 'Your invite link', 'unrig-core' ); ?></strong><br><input type="text" readonly value="<?php echo esc_attr( $link ); ?>" onclick="this.select()" style="width:100%"></p>
			<p>
				<?php
				/* translators: %d: number of friends */
				printf( esc_html__( '%d friends have bought with your link.', 'unrig-core' ), (int) UNRIG_DB::credits_earned( $email ) );
				?>
			</p>
			<ul>
				<?php foreach ( UNRIG_DB::credit_expiries( $email ) as $expires ) : ?>
					<li>
						<?php
						/* translators: 1: credit percent, 2: expiry date */
						printf( esc_html__( '%1$d%% credit, expires %2$s', 'unrig-core' ), (int) $rules['credit_pct'], esc_html( date_i18n( get_option( 'date_format' ), strtotime( $expires ) ) ) );
						?>
					</li>
				<?php endforeach; ?>
			</ul>
		</div>
		<?php
		return ob_get_clean();
	}

	/* ------------------------------ admin ------------------------------ */

	public static function admin_menu() {
		add_submenu_page( 'woocommerce', 'UNRIG', 'UNRIG', 'manage_woocommerce', 'unrig', array( __CLASS__, 'admin_page' ) );
	}

	public static function admin_page() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			return;
		}
		$rows = UNRIG_DB::recent_signups();
		?>
		<div class="wrap">
			<h1>UNRIG</h1>
			<h2><?php esc_html_e( 'Launch switch', 'unrig-core' ); ?></h2>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="unrig_save_settings">
				<?php wp_nonce_field( 'unrig_settings' ); ?>
				<label><input type="checkbox" name="commerce" value="1" <?php checked( UNRIG_Woo::commerce_enabled() ); ?>> <?php esc_html_e( 'Shop is open (products can be added to cart and bought). Untick for pre-launch: visitors see "Notify me" instead.', 'unrig-core' ); ?></label>
				<?php submit_button( __( 'Save', 'unrig-core' ), 'primary', 'submit', false ); ?>
			</form>
			<h2><?php esc_html_e( 'Signups', 'unrig-core' ); ?></h2>
			<p><a class="button" href="<?php echo esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=unrig_export' ), 'unrig_export' ) ); ?>"><?php esc_html_e( 'Download CSV', 'unrig-core' ); ?></a></p>
			<table class="widefat striped">
				<thead><tr><th>Email</th><th>Name</th><th>Interests</th><th>Source</th><th>Date (UTC)</th><th>Unsubscribed</th></tr></thead>
				<tbody>
				<?php foreach ( $rows as $r ) : ?>
					<tr>
						<td><?php echo esc_html( $r['email'] ); ?></td><td><?php echo esc_html( $r['name'] ); ?></td>
						<td><?php echo esc_html( implode( ', ', (array) json_decode( (string) $r['interests'], true ) ) ); ?></td>
						<td><?php echo esc_html( $r['source'] ); ?></td><td><?php echo esc_html( $r['created_at'] ); ?></td><td><?php echo esc_html( $r['unsubscribed_at'] ); ?></td>
					</tr>
				<?php endforeach; ?>
				</tbody>
			</table>
		</div>
		<?php
	}

	public static function save_settings() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( esc_html__( 'Not allowed.', 'unrig-core' ), 403 );
		}
		check_admin_referer( 'unrig_settings' );
		update_option( 'unrig_commerce_enabled', isset( $_POST['commerce'] ) ? '1' : '0' );
		wp_safe_redirect( admin_url( 'admin.php?page=unrig' ) );
		exit;
	}

	/** CSV download. Cells starting with = + - @ are prefixed with ' so spreadsheets never run them as formulas. */
	public static function export_csv() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( esc_html__( 'Not allowed.', 'unrig-core' ), 403 );
		}
		check_admin_referer( 'unrig_export' );
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename=unrig-signups-' . gmdate( 'Y-m-d' ) . '.csv' );
		$out  = fopen( 'php://output', 'w' );
		$safe = static function ( $v ) {
			$v = (string) $v;
			return preg_match( '/^[=+\-@]/', $v ) ? "'" . $v : $v;
		};
		fputcsv( $out, array( 'email', 'name', 'interests', 'source', 'created_at_utc', 'unsubscribed_at_utc' ) );
		foreach ( UNRIG_DB::recent_signups( 100000 ) as $r ) {
			fputcsv( $out, array_map( $safe, array( $r['email'], $r['name'], implode( '; ', (array) json_decode( (string) $r['interests'], true ) ), $r['source'], $r['created_at'], $r['unsubscribed_at'] ) ) );
		}
		fclose( $out );
		exit;
	}
}
