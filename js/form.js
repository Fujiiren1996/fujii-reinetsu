/* 藤井冷熱 お問い合わせフォーム
   ご用件を選ぶと、その用件の質問だけを出す（ヒアリングシート）。
   送信は mailto。PDFは作らない。
   ── PDFをやめた理由 ──
   mailto は添付ができないので、作ったPDFは藤井冷熱には届かなかった。
   それなのに送信の瞬間にPDFの保存・表示が割り込み、人によっては
   そこで止まってしまう。届かないものに一番大事な場面を邪魔させていた。 */
(function () {
	'use strict';
	var ATE = 'fujiireinetu.5054@gmail.com';
	var d = document;
	var form = d.getElementById('sheetForm');
	if (!form) return;

	var $ = function (id) { return d.getElementById(id); };
	var F = {
		other: $('purposeOther'), company: $('company'), name: $('name'),
		email: $('email'), tel: $('tel'), body: $('body')
	};
	var sendBtn = $('sendBtn');
	var barBtn = d.querySelector('.c-sendbar .c-btn');
	var otherWrap = $('otherWrap');
	var qSets = [].slice.call(d.querySelectorAll('.f-set--q'));

	/* ── 入力を読む ─────────────────────────── */
	function purposeRadio() { return form.querySelector('input[name="purpose"]:checked'); }
	function purposeKey() { var r = purposeRadio(); return r ? r.getAttribute('data-key') : ''; }
	function purposeValue() {
		var r = purposeRadio();
		if (!r) return '';
		if (r.value === 'その他') {
			var t = (F.other.value || '').trim();
			return t ? 'その他（' + t + '）' : 'その他';
		}
		return r.value;
	}
	function values() {
		return {
			purpose: purposeValue(),
			company: (F.company.value || '').trim(),
			name: (F.name.value || '').trim(),
			email: (F.email.value || '').trim(),
			tel: (F.tel.value || '').trim(),
			body: (F.body.value || '').trim()
		};
	}

	/* 表示中の質問群から「質問：答え」を集める */
	function answers() {
		var out = [];
		qSets.forEach(function (set) {
			if (set.hidden) return;
			[].slice.call(set.querySelectorAll('.f-q')).forEach(function (q) {
				if (q.hidden) return;              // 出していない質問は送らない
				var label = q.getAttribute('data-q'), val = '';
				var boxes = q.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked');
				if (boxes.length) {
					val = [].slice.call(boxes).map(function (b) { return b.value; }).join('、');
				} else {
					var one = q.querySelector('select, input[type="text"]');
					if (one) val = (one.value || '').trim();
				}
				var unit = q.getAttribute('data-unit');   // 「120」→「120 m」
				if (val && unit) val += ' ' + unit;
				if (val) out.push([label, val]);
			});
		});
		return out;
	}

	/* ── ご用件に合わせて質問を出し分ける ───── */
	function switchSets() {
		var k = purposeKey();
		qSets.forEach(function (set) {
			var on = k && set.getAttribute('data-for').split(' ').indexOf(k) >= 0;
			set.hidden = !on;
			// 隠れている質問の答えは送らない（前に選んだものが残らないように消す）
			if (!on) {
				[].slice.call(set.querySelectorAll('input[type="checkbox"],input[type="radio"]'))
					.forEach(function (i) { i.checked = false; });
				[].slice.call(set.querySelectorAll('select,input[type="text"]'))
					.forEach(function (i) { i.value = ''; });
			}
		});
	}

	/* ── 枝分かれ ───────────────────────────
	   data-show="名前=値|値" が付いた質問は、その選択肢が選ばれている
	   ときだけ出す。たとえば「板金（ラッキング）」を選んだときだけ
	   「板金の材質」を出す、という具合。
	   出していない質問の答えは必ず消す。前に選んだものが
	   メールに紛れ込むのを防ぐため。 */
	var branches = [].slice.call(form.querySelectorAll('.f-q[data-show]'));
	function syncBranches() {
		// 枝の中にさらに枝がある場合があるので、変化がなくなるまで回す
		for (var pass = 0; pass < 3; pass++) {
			var moved = false;
			branches.forEach(function (q) {
				var c = q.getAttribute('data-show').split('=');
				var nm = c[0], want = (c[1] || '').split('|');
				var on = [].slice.call(form.querySelectorAll('input[name="' + nm + '"]:checked'))
					.some(function (i) { return want.indexOf(i.value) >= 0; });
				// 親の質問群が隠れているなら、この枝も出さない
				var set = q.closest('.f-set--q');
				if (set && set.hidden) on = false;
				if (q.hidden !== !on) {
					q.hidden = !on;
					moved = true;
					if (!on) {
						[].slice.call(q.querySelectorAll('input[type="checkbox"],input[type="radio"]'))
							.forEach(function (i) { i.checked = false; });
						[].slice.call(q.querySelectorAll('select,input[type="text"]'))
							.forEach(function (i) { i.value = ''; });
					}
				}
			});
			if (!moved) break;
		}
	}

	/* ── 右の確認カードを更新 ───────────────── */
	function paint() {
		syncBranches();
		var v = values();
		d.querySelectorAll('#preview dd').forEach(function (dd) {
			var t = v[dd.dataset.k];
			dd.textContent = t || '—';
			dd.classList.toggle('is-empty', !t);
		});
		var add = $('previewAdd');
		if (add) {
			add.innerHTML = '';
			answers().forEach(function (a) {
				var row = d.createElement('div');
				row.innerHTML = '<dt></dt><dd></dd>';
				row.querySelector('dt').textContent = a[0];
				row.querySelector('dd').textContent = a[1];
				add.appendChild(row);
			});
		}
		var ok = !!v.purpose && !!v.name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email);
		[sendBtn, barBtn].forEach(function (b) {
			if (!b) return;
			b.disabled = false;                       // 押せなくはしない
			b.classList.toggle('is-wait', !ok);
			b.setAttribute('aria-describedby', 'sendHint');
		});
		var hint = $('sendHint');
		if (hint) {
			hint.textContent = ok ? '' : '「ご用件」「お名前」「メールアドレス」が残っています';
			hint.hidden = ok;
		}
		return v;
	}

	form.addEventListener('input', paint);
	form.addEventListener('change', function (e) {
		if (e.target.name === 'purpose') {
			otherWrap.hidden = e.target.value !== 'その他';
			if (!otherWrap.hidden) F.other.focus();
			$('errPurpose').hidden = true;
			switchSets();
		}
		paint();
	});

	/* ── 入力漏れを知らせる ─────────────────── */
	function validate() {
		var v = values(), bad = null;
		$('errPurpose').hidden = !!v.purpose;
		if (!v.purpose) bad = bad || d.getElementById('purposeCards');
		var mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email);
		[[F.name, $('errName'), !!v.name], [F.email, $('errEmail'), mail]].forEach(function (x) {
			x[1].hidden = x[2];
			x[0].classList.toggle('is-bad', !x[2]);
			if (!x[2]) bad = bad || x[0];
		});
		if (bad) {
			bad.scrollIntoView({ block: 'center', behavior: 'smooth' });
			if (bad.focus) setTimeout(function () { bad.focus({ preventScroll: true }); }, 350);
			return null;
		}
		return v;
	}

	/* ── メールの本文 ───────────────────────── */
	function wide(s) { var w = 0, i; for (i = 0; i < s.length; i++) w += s.charCodeAt(i) > 255 ? 2 : 1; return w; }
	function rows(pairs) {
		// 項目名の長さをそろえる（いちばん長いものに合わせる）
		var max = 0;
		pairs.forEach(function (p) { max = Math.max(max, wide(p[0])); });
		return pairs.map(function (p) {
			return p[0] + ' '.repeat(Math.max(1, max - wide(p[0]) + 1)) + '：' + p[1];
		});
	}
	function mailBody(v) {
		var L = ['藤井冷熱　お問い合わせ', '', '【ご用件】' + v.purpose, ''];
		var c = [['お名前', v.name]];
		if (v.company) c.push(['会社名・屋号', v.company]);
		c.push(['メール', v.email]);
		if (v.tel) c.push(['お電話', v.tel]);
		L.push('■ ご連絡先');
		L = L.concat(rows(c));
		var a = answers();
		if (a.length) {
			L.push('');
			L.push('■ ' + ({ quote: 'お見積りについて', visit: '現場のご相談について',
			                 partner: 'お取引について', recruit: 'ご応募・ご質問について' }[purposeKey()] || 'ご記入内容'));
			L = L.concat(rows(a));
		}
		if (v.body) {
			L.push('');
			L.push('■ 書いておきたいこと');
			L.push(v.body.length > 600 ? v.body.slice(0, 600) + '…（続きは別途お送りします）' : v.body);
		}
		// ここは短く保つ。日本語1文字がURLでは約7文字に膨らみ、
		// 長くなるほど mailto が開かない端末が出てくる。
		L.push('', '──────────',
			'◆ 写真・図面・PDFがあれば、このメールに添付してください。',
			'このままご送信ください。');
		return L.join('\n');
	}

	/* ── 送る ───────────────────────────────── */
	// mailto で安全に渡せる長さ。日本語はURLにすると1文字が約7〜9文字に膨らむ。
	// ここを一律に短くすると、スマホのお客さんまで「要点だけ」になってしまう。
	//  ・Windows … 昔から 2048文字で切り捨てられる（OSがメールソフトに渡すときの制限）。
	//  ・iPhone / Android / Mac … 実機で約2,400文字をそのまま開けることを確認した（2026-12-11）。
	// なので端末で分ける。
	var URL_MAX = /Windows/i.test(navigator.userAgent) ? 1900 : 7000;

	function copyText(text, after) {
		if (navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(text).then(after, after);
		} else {
			var ta = d.createElement('textarea');
			ta.value = text; ta.setAttribute('readonly', '');
			ta.style.position = 'fixed'; ta.style.top = '-1000px';
			d.body.appendChild(ta); ta.select();
			try { d.execCommand('copy'); } catch (e) {}
			d.body.removeChild(ta); after && after();
		}
	}

	function buildUrl(subject, text) {
		return 'mailto:' + ATE
			+ '?subject=' + encodeURIComponent(subject)
			+ '&body=' + encodeURIComponent(text);
	}

	function send() {
		var v = validate();
		if (!v) return;
		var full = mailBody(v);
		var subject = '【お問い合わせ】' + v.purpose + '／' + (v.company ? v.company + '　' : '') + v.name;
		var raw = $('rawText'), wrap = $('rawWrap'), cut = $('cutMsg');

		// 下のコピー欄には、いつでも全文を置いておく
		if (raw) { raw.value = full; }

		var url = buildUrl(subject, full);
		var trimmed = false;

		if (url.length > URL_MAX) {
			// 長すぎる。要点だけメールに入れて、全文は手元（コピー欄＋クリップボード）に残す。
			var head = ['藤井冷熱　お問い合わせ', '', '【ご用件】' + v.purpose, '',
				'お名前：' + v.name + (v.company ? '（' + v.company + '）' : ''),
				'メール：' + v.email + (v.tel ? ' ／ お電話：' + v.tel : ''), ''];
			if (v.body) { head.push('■ 書いておきたいこと', v.body.slice(0, 300), ''); }
			head.push('※ 詳しいご記入内容はコピー済みです。この下に貼り付けてください。', '',
				'◆ 写真・図面・PDFがあれば、このメールにそのまま添付してください。');
			url = buildUrl(subject, head.join('\n'));
			trimmed = true;
			copyText(full);
		}

		window.location.href = url;
		setTimeout(function () {
			var done = $('doneMsg');
			if (done) done.hidden = false;
			if (wrap) wrap.hidden = false;
			if (cut) cut.hidden = !trimmed;
		}, 900);
	}
	[sendBtn, barBtn].forEach(function (b) { if (b) b.addEventListener('click', send); });

	/* ── 内容をコピー ───────────────────────── */
	var copyBtn = $('copyBtn');
	if (copyBtn) {
		copyBtn.addEventListener('click', function () {
			var v = values();
			var text = mailBody(v);
			copyText(text, function () {
				copyBtn.textContent = 'コピーしました';
				setTimeout(function () { copyBtn.textContent = '内容をコピー'; }, 2200);
			});
		});
	}

	/* ── 下の送信バーは、右のカードが見えている間は隠す ── */
	var bar = d.querySelector('.c-sendbar');
	var side = d.querySelector('.p-fside__in');
	if (bar && side && 'IntersectionObserver' in window) {
		new IntersectionObserver(function (es) {
			bar.classList.toggle('is-off', es[0].isIntersecting);
		}, { threshold: 0.3 }).observe(side);
	}

	switchSets();
	paint();
})();
