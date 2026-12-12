<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Discount rules as one pure function (no WordPress calls inside calculate(), so it is easy to test).
 * Mirrors backend/src/pricing.js and frontend/assets/js/services/pricing.js. Keep the three in step.
 */
class UNRIG_Pricing {

	/**
	 * The business rules. Override any value with:
	 *   add_filter( 'unrig_rules', function ( $r ) { $r['first_order_pct'] = 15; return $r; } );
	 *
	 * @return array
	 */
	public static function rules() {
		return apply_filters(
			'unrig_rules',
			array(
				'first_order_pct'  => 20,   // % off a first order, any cart value.
				'credit_pct'       => 10,   // % each referral credit is worth.
				'max_credits'      => 2,    // credits usable on one order.
				'max_discount_pct' => 20,   // hard cap on any order's discount.
				'credit_months'    => 6,    // how long an earned credit lasts.
				'delivery_free'    => true, // show the flat-rate delivery fee as waived (struck through, FREE).
			)
		);
	}

	/**
	 * @param float $subtotal   Cart value (products only, no shipping).
	 * @param bool  $is_first   True if this customer has no earlier order.
	 * @param int   $credits    Credits the customer can spend.
	 * @param array $rules      Optional rules (defaults to self::rules()).
	 * @return array { pct, kind ("first-order"|"credits"|"none"), discount, credits_used }
	 */
	public static function calculate( $subtotal, $is_first, $credits, $rules = null ) {
		$r    = $rules ? $rules : self::rules();
		$pct  = 0;
		$kind = 'none';
		$used = 0;

		if ( $is_first ) {
			$pct  = (int) $r['first_order_pct'];
			$kind = 'first-order';
		} else {
			$used = min( (int) $r['max_credits'], max( 0, (int) $credits ) );
			$pct  = $used * (int) $r['credit_pct'];
			if ( $used > 0 ) {
				$kind = 'credits';
			}
		}
		$pct = min( $pct, (int) $r['max_discount_pct'] ); // The cap can never be exceeded.

		return array(
			'pct'          => $pct,
			'kind'         => $kind,
			'discount'     => round( $subtotal * $pct / 100 ),
			'credits_used' => $used,
		);
	}
}
