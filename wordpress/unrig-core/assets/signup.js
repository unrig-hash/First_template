/**
 * UNRIG signup forms (shortcode [unrig_signup]). Plain JavaScript, no jQuery.
 * Posts JSON to the WordPress REST route given in UNRIG_SIGNUP.endpoint and shows the result in the form's .msg element.
 */
(function () {
	'use strict';
	var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

	document.addEventListener('submit', function (e) {
		var form = e.target;
		if (!form.matches || !form.matches('form[data-unrig-signup]')) { return; }
		e.preventDefault();

		var msg = form.querySelector('.msg');
		function say(text, bad) { msg.textContent = text; msg.className = 'msg' + (bad ? ' err' : ''); }

		var email = form.elements.email.value.trim();
		if (!EMAIL.test(email)) { return say('Enter a valid email address, like name@email.com.', true); }
		if (!form.elements.consent.checked) { return say('Please tick the box to agree to receive emails.', true); }

		var interests = [].slice.call(form.querySelectorAll('input[name=interest]')).map(function (i) { return i.value; }).filter(Boolean);
		var button = form.querySelector('button[type=submit]');
		button.disabled = true; say('Sending...');

		fetch(UNRIG_SIGNUP.endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				email: email, consent: true, interests: interests, source: form.getAttribute('data-source') || 'site',
				_gotcha: form.elements._gotcha ? form.elements._gotcha.value : ''
			})
		}).then(function (res) {
			return res.json().then(function (data) { if (!res.ok) { throw new Error(data.message || 'Request failed'); } });
		}).then(function () {
			say('You are in. Thank you.'); form.reset();
			var go = form.getAttribute('data-redirect');
			if (go) { window.location.href = go; }
		}).catch(function (err) {
			say(err.message || 'That did not go through. Please try again.', true);
		}).then(function () { button.disabled = false; });
	});
})();
