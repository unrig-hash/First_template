<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Custom tables and every query on them (the only place SQL appears in this plugin).
 *   {prefix}unrig_credits  one row per friend order that earned a referral credit
 *   {prefix}unrig_signups  marketing signups (email, interests, consent, source) and each person's invite code
 */
class UNRIG_DB {

	/** Full table name with the site's prefix, e.g. wp_unrig_credits. */
	public static function table( $name ) {
		global $wpdb;
		return $wpdb->prefix . 'unrig_' . $name;
	}

	/** Create or update the tables (runs on activation). dbDelta is picky about spacing: keep the format. */
	public static function install() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$charset = $wpdb->get_charset_collate();

		dbDelta(
			'CREATE TABLE ' . self::table( 'credits' ) . " (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			email VARCHAR(190) NOT NULL,
			source_order_id BIGINT UNSIGNED NOT NULL,
			pct SMALLINT UNSIGNED NOT NULL,
			earned_at DATETIME NOT NULL,
			expires_at DATETIME NOT NULL,
			used_order_id BIGINT UNSIGNED NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY source_order_id (source_order_id),
			KEY email (email)
		) $charset;"
		);

		dbDelta(
			'CREATE TABLE ' . self::table( 'signups' ) . " (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			email VARCHAR(190) NOT NULL,
			name VARCHAR(120) NULL,
			interests TEXT NULL,
			consent TINYINT(1) NOT NULL DEFAULT 0,
			source VARCHAR(80) NULL,
			code VARCHAR(12) NOT NULL,
			created_at DATETIME NOT NULL,
			unsubscribed_at DATETIME NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY email (email),
			UNIQUE KEY code (code)
		) $charset;"
		);
	}

	/* ------------------------------ credits ------------------------------ */

	/** Credits this email can spend now (unspent and not expired). */
	public static function credits_available( $email ) {
		global $wpdb;
		$t = self::table( 'credits' );
		return (int) $wpdb->get_var(
			$wpdb->prepare( "SELECT COUNT(*) FROM $t WHERE email = %s AND used_order_id IS NULL AND expires_at > %s", strtolower( $email ), current_time( 'mysql', true ) )
		);
	}

	/** Friends whose orders earned this email a credit (spent or not). */
	public static function credits_earned( $email ) {
		global $wpdb;
		$t = self::table( 'credits' );
		return (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM $t WHERE email = %s", strtolower( $email ) ) );
	}

	/** Mark up to $n of the earliest-expiring credits as spent on $order_id. */
	public static function consume_credits( $email, $n, $order_id ) {
		global $wpdb;
		$t = self::table( 'credits' );
		$wpdb->query(
			$wpdb->prepare(
				"UPDATE $t SET used_order_id = %d WHERE email = %s AND used_order_id IS NULL AND expires_at > %s ORDER BY expires_at ASC LIMIT %d",
				$order_id,
				strtolower( $email ),
				current_time( 'mysql', true ),
				$n
			)
		);
	}

	/** Give the credits spent on a cancelled/failed/refunded order back to the customer. */
	public static function release_credits( $order_id ) {
		global $wpdb;
		$wpdb->update( self::table( 'credits' ), array( 'used_order_id' => null ), array( 'used_order_id' => $order_id ) );
	}

	/** Referrer earns a credit when a friend's order is completed. The UNIQUE key makes it one credit per order, ever. */
	public static function award_credit( $referrer_email, $order_id ) {
		global $wpdb;
		$r   = UNRIG_Pricing::rules();
		$now = current_time( 'mysql', true );
		$exp = gmdate( 'Y-m-d H:i:s', strtotime( '+' . (int) $r['credit_months'] . ' months', strtotime( $now ) ) );
		$wpdb->query(
			$wpdb->prepare(
				'INSERT IGNORE INTO ' . self::table( 'credits' ) . ' (email, source_order_id, pct, earned_at, expires_at) VALUES (%s, %d, %d, %s, %s)',
				strtolower( $referrer_email ),
				$order_id,
				(int) $r['credit_pct'],
				$now,
				$exp
			)
		);
	}

	/** Withdraw a credit that came from an order that was cancelled/refunded (only if not yet spent). */
	public static function withdraw_credit( $order_id ) {
		global $wpdb;
		$t = self::table( 'credits' );
		$wpdb->query( $wpdb->prepare( "DELETE FROM $t WHERE source_order_id = %d AND used_order_id IS NULL", $order_id ) );
	}

	/** Active credit expiry dates for an email (for the rewards page). */
	public static function credit_expiries( $email ) {
		global $wpdb;
		$t = self::table( 'credits' );
		return $wpdb->get_col(
			$wpdb->prepare( "SELECT expires_at FROM $t WHERE email = %s AND used_order_id IS NULL AND expires_at > %s ORDER BY expires_at ASC", strtolower( $email ), current_time( 'mysql', true ) )
		);
	}

	/* ------------------------------ signups & invite codes ------------------------------ */

	/** Random 6-character code without look-alike characters (no 0/O/1/I). */
	private static function new_code() {
		$alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
		$code     = '';
		for ( $i = 0; $i < 6; $i++ ) {
			$code .= $alphabet[ wp_rand( 0, strlen( $alphabet ) - 1 ) ];
		}
		return $code;
	}

	/** Invite code for an email. Creates a (consent = 0) row if the person never signed up, so every buyer can refer friends. */
	public static function code_for_email( $email ) {
		global $wpdb;
		$t     = self::table( 'signups' );
		$email = strtolower( $email );
		$code  = $wpdb->get_var( $wpdb->prepare( "SELECT code FROM $t WHERE email = %s", $email ) );
		if ( $code ) {
			return $code;
		}
		do {
			$code = self::new_code();
		} while ( $wpdb->get_var( $wpdb->prepare( "SELECT 1 FROM $t WHERE code = %s", $code ) ) );
		$wpdb->insert( $t, array( 'email' => $email, 'consent' => 0, 'code' => $code, 'created_at' => current_time( 'mysql', true ) ) );
		return $code;
	}

	/** Email that owns an invite code, or null. */
	public static function email_for_code( $code ) {
		global $wpdb;
		$t = self::table( 'signups' );
		return $wpdb->get_var( $wpdb->prepare( "SELECT email FROM $t WHERE code = %s", strtoupper( $code ) ) );
	}

	/** Save or refresh a marketing signup (consent is required by the caller). */
	public static function save_signup( $email, $name, $interests, $source ) {
		global $wpdb;
		$email = strtolower( $email );
		$code  = self::code_for_email( $email ); // Ensures the row exists.
		$wpdb->update(
			self::table( 'signups' ),
			array(
				'name'            => $name,
				'interests'       => wp_json_encode( $interests ),
				'consent'         => 1,
				'source'          => $source,
				'unsubscribed_at' => null,
			),
			array( 'email' => $email )
		);
		return $code;
	}

	public static function unsubscribe( $email ) {
		global $wpdb;
		$wpdb->update( self::table( 'signups' ), array( 'unsubscribed_at' => current_time( 'mysql', true ) ), array( 'email' => strtolower( $email ) ) );
	}

	/** Latest signups for the admin page. */
	public static function recent_signups( $limit = 200 ) {
		global $wpdb;
		$t = self::table( 'signups' );
		return $wpdb->get_results( $wpdb->prepare( "SELECT * FROM $t WHERE consent = 1 ORDER BY id DESC LIMIT %d", $limit ), ARRAY_A );
	}
}
