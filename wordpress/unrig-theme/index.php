<?php
/** Fallback template (blog index, search results, archives). Pages use page.php; shop pages use woocommerce.php. */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
get_header();
?>
<main id="main"><div class="wrap pdp prose">
	<?php if ( have_posts() ) : ?>
		<?php while ( have_posts() ) : the_post(); ?>
			<article <?php post_class(); ?>>
				<h1 class="d pt"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h1>
				<?php the_excerpt(); ?>
			</article>
		<?php endwhile; ?>
		<?php the_posts_pagination(); ?>
	<?php else : ?>
		<h1 class="d pt"><?php esc_html_e( 'Nothing found', 'unrig' ); ?></h1>
		<p><?php esc_html_e( 'Try another search.', 'unrig' ); ?></p>
	<?php endif; ?>
</div></main>
<?php get_footer(); ?>
