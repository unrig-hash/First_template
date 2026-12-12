<?php
/** Standard page (also used for the Founding Crew page: put the [unrig_signup source="early-access"] shortcode in its content). */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<main id="main"><div class="wrap pdp prose">
	<?php while ( have_posts() ) : the_post(); ?>
		<h1 class="d pt"><?php the_title(); ?></h1>
		<?php the_content(); ?>
	<?php endwhile; ?>
</div></main>
<?php get_footer(); ?>
