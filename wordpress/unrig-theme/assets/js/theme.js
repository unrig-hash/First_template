/**
 * UNRIG theme script (plain JavaScript, no jQuery).
 *  1. Rotates the top message strip (messages come from Appearance > Customize > UNRIG banner).
 *  2. Pressing "/" focuses the search box.
 */
(function () {
	'use strict';

	var strip = document.getElementById('strip');
	var msg = document.getElementById('m');
	if (strip && msg) {
		var list = [];
		try { list = JSON.parse(strip.getAttribute('data-messages') || '[]'); } catch (e) { list = []; }
		var ms = (parseInt(strip.getAttribute('data-seconds'), 10) || 7) * 1000;
		var i = 0, hold = false;
		var show = function () {
			msg.innerHTML = list[i]; // Sanitised on the server with wp_kses_post before it reaches the page.
			msg.classList.remove('in'); strip.classList.remove('flash');
			void msg.offsetWidth; // Restart the CSS animations.
			msg.classList.add('in'); strip.classList.add('flash');
		};
		var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (list.length > 1 && !reduce) {
			setInterval(function () { if (!hold) { i = (i + 1) % list.length; show(); } }, ms);
			[['mouseenter', true], ['mouseleave', false], ['focusin', true], ['focusout', false]].forEach(function (p) {
				strip.addEventListener(p[0], function () { hold = p[1]; }); // Pause on hover/focus.
			});
		}
	}

	document.addEventListener('keydown', function (e) {
		var tag = document.activeElement ? document.activeElement.tagName : '';
		if (e.key === '/' && !/input|textarea|select/i.test(tag)) {
			var q = document.getElementById('q');
			if (q) { e.preventDefault(); q.focus(); }
		}
	});
})();
