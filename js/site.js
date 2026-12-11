/* 藤井冷熱 — site.js（2026-11-25）
   動きは「ここを見て」と指すためだけ。飾りには使わない。 */
(function () {
	'use strict';
	var d = document;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ── 引き出しメニュー ───────────────────────────── */
	var burger = d.querySelector('.js-burger');
	var drawer = d.getElementById('drawer');
	if (burger && drawer) {
		burger.addEventListener('click', function () {
			var open = burger.getAttribute('aria-expanded') === 'true';
			burger.setAttribute('aria-expanded', String(!open));
			drawer.classList.toggle('is-open', !open);
			d.documentElement.style.overflow = !open ? 'hidden' : '';
		});
		drawer.addEventListener('click', function (e) {
			if (e.target.closest('a')) {
				burger.setAttribute('aria-expanded', 'false');
				drawer.classList.remove('is-open');
				d.documentElement.style.overflow = '';
			}
		});
		d.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && drawer.classList.contains('is-open')) burger.click();
		});
	}

	/* ── スクロールで出てくる（1セクションの中はずらす） ── */
	var targets = d.querySelectorAll('.r, .r--ph, .p-step');
	// 「隠す」のは、ここで見張ると決めた要素だけにする。
	// 見張っていない要素に隠すCSSが当たると、合図が来ず消えたままになる。
	// （実際 .p-trio__ph は .r が無く、写真が4枚消えていた）
	targets.forEach(function (t) { t.classList.add('is-rev'); });
	if (!reduce && 'IntersectionObserver' in window) {
		d.querySelectorAll('[data-stagger]').forEach(function (g) {
			var step = parseInt(g.dataset.stagger, 10) || 90;
			Array.prototype.forEach.call(g.children, function (c, i) {
				var el = c.matches('.r, .p-step') ? c : c.querySelector('.r, .p-step');
				if (el && !el.style.getPropertyValue('--d')) {
					el.style.setProperty('--d', (i * step) + 'ms');
					el.style.setProperty('--i', i);   // スクロール連動のときのずらしに使う
				}
			});
		});
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
			});
		}, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
		targets.forEach(function (t) { io.observe(t); });
	} else {
		targets.forEach(function (t) { t.classList.add('is-in'); });
	}
	// 保険：2.5秒たっても出ていない要素のうち、
	// 「すでに画面に入っている／通り過ぎた」ものだけを出す。
	// ここで全部に is-in を付けてしまうと、画面外も含めて
	// 2.5秒で出し終わってしまい、スクロールしても何も動かなくなる。
	setTimeout(function () {
		targets.forEach(function (t) {
			if (t.classList.contains('is-in')) return;
			var r = t.getBoundingClientRect();
			if (r.top < window.innerHeight) t.classList.add('is-in');
		});
	}, 2500);

	/* ── 数字のカウントアップ ─────────────────────── */
	var nums = d.querySelectorAll('[data-count]');
	if (nums.length && !reduce && 'IntersectionObserver' in window) {
		var nio = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (!e.isIntersecting) return;
				nio.unobserve(e.target);
				var el = e.target, to = parseFloat(el.dataset.count), t0 = null;
				function tick(ts) {
					if (!t0) t0 = ts;
					var p = Math.min(1, (ts - t0) / 900);
					el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
					if (p < 1) requestAnimationFrame(tick);
				}
				requestAnimationFrame(tick);
			});
		}, { threshold: 0.4 });
		nums.forEach(function (n) { nio.observe(n); });
	}

	/* ── FAQ の開け閉め ───────────────────────────── */
	d.querySelectorAll('.c-acc__q').forEach(function (q) {
		q.addEventListener('click', function () {
			q.setAttribute('aria-expanded', q.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
		});
	});

	/* ── スマホの電話バー（1画面こえたら出す） ───────── */
	var bar = d.querySelector('.c-callbar');
	if (bar) {
		var atGoal = false, ticking = false;
		var goal = d.querySelector('.p-cta');
		if (goal && 'IntersectionObserver' in window) {
			// 最後の電話CTAが見えている間は、バーを引っこめる（同じ出口を二重に見せない）
			new IntersectionObserver(function (es) {
				atGoal = es[0].isIntersecting;
				check();
			}, { threshold: 0.12 }).observe(goal);
		}
		function check() {
			var y = window.scrollY || 0;
			bar.classList.toggle('is-up', y > window.innerHeight * 0.7 && !atGoal);
			ticking = false;
		}
		window.addEventListener('scroll', function () {
			if (!ticking) { ticking = true; requestAnimationFrame(check); }
		}, { passive: true });
		check();
	}
})();
