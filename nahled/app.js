/* Napojení webu na backend (Supabase): návštěvnost, odběr, online test, obchod, blog a termíny z administrace. */
(function () {
  var C = window.HP, FN = C.url + '/functions/v1/', REST = C.url + '/rest/v1/';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kc = function (n) { return n.toLocaleString('cs-CZ') + ' Kč'; };
  function post(fn, body, token) {
    return fetch(FN + fn, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  function get(path) {
    return fetch(REST + path, { headers: { apikey: C.key } }).then(function (r) { if (!r.ok) throw r; return r.json(); });
  }
  window.HPapi = { post: post, get: get, esc: esc, kc: kc };

  // ---------- nastavení webu z administrace ----------
  var SET = {};
  window.HPset = get('settings?select=key,value&key=in.(contact,announce,shop,newsletter)').then(function (r) { r.forEach(function (x) { SET[x.key] = x.value || {}; }); return SET; }).catch(function () { return SET; });
  var ICS = { facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v6h4v-6h3l1-4h-4V8z"/>', instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8"/>', youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/>' };
  function applySettings() {
    var c = SET.contact || {}, tel = (c.phone || '').replace(/\s/g, '');
    if (tel) document.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.href = 'tel:+420' + tel.replace(/^\+?420/, ''); var sp = a.querySelector('span'); if (/^[\d\s+]+$/.test((sp || a).textContent.trim())) (sp || a).textContent = c.phone; });
    if (tel) document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (a) { a.href = 'https://wa.me/420' + tel.replace(/^\+?420/, ''); });
    if (c.email) document.querySelectorAll('a[href^="mailto:"]:not(.lk2 a)').forEach(function (a) { if (/@/.test(a.textContent)) a.textContent = c.email; a.href = 'mailto:' + c.email; });
    var soc = ['facebook', 'instagram', 'youtube'].filter(function (k) { return /^https?:\/\//.test(c[k] || ''); });
    var adr = document.querySelector('.fo-adr');
    if (soc.length && adr && !document.querySelector('.fo-soc')) adr.insertAdjacentHTML('beforeend', '<span class="fo-soc">' + soc.map(function (k) { return '<a href="' + esc(c[k]) + '" target="_blank" rel="noopener" aria-label="' + k + '"><svg viewBox="0 0 24 24">' + ICS[k] + '</svg></a>'; }).join('') + '</span>');
    var sh = SET.shop || {};
    if (sh.shop_enabled === false) { document.querySelectorAll('a[href="obchod.html"]').forEach(function (a) { a.remove(); }); var g = document.getElementById('shop'); if (g) g.innerHTML = '<p class="sh-empty">Obchod je teď dočasně zavřený.</p>'; }
    var nl = SET.newsletter || {}, fs = document.querySelector('.fo-sub');
    if (fs) { if (nl.enabled === false) fs.remove(); else { if (nl.title) fs.querySelector('h3').textContent = nl.title; if (nl.text) fs.querySelector('p').textContent = nl.text; } }
    var an = SET.announce || {};
    if (an.enabled && an.text) {
      var key = 'hp-ann-' + an.text.length + an.text.slice(0, 20);
      try { if (sessionStorage.getItem(key)) return; } catch (e) {}
      var bar = document.createElement('div'); bar.className = 'ann'; bar.style.setProperty('--ann', /^#[0-9a-f]{3,8}$/i.test(an.color || '') ? an.color : '#2D3829');
      bar.innerHTML = '<span class="ann-dot"></span><span class="ann-t">' + esc(an.text) + '</span>' + (an.link ? '<a class="ann-l" href="' + esc(an.link) + '">' + esc(an.link_text || 'Více') + ' →</a>' : '') + '<button class="ann-x" type="button" aria-label="Zavřít">×</button>';
      document.body.appendChild(bar);
      if (window.gsap) gsap.fromTo(bar, { yPercent: 160, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, delay: 1.2, ease: 'expo.out' });
      bar.querySelector('.ann-x').onclick = function () { try { sessionStorage.setItem(key, 1); } catch (e) {} if (window.gsap) gsap.to(bar, { yPercent: 160, autoAlpha: 0, duration: .5, ease: 'power3.in', onComplete: function () { bar.remove(); } }); else bar.remove(); };
    }
  }
  window.HPset.then(applySettings);

  // ---------- cookies: nenápadná informace vlevo dole (web nepoužívá sledovací cookies) ----------
  function cookies(force) {
    var seen; try { seen = localStorage.getItem('hp-cookies'); } catch (e) {}
    if ((seen && !force) || document.querySelector('.ck')) return;
    var c = document.createElement('div'); c.className = 'ck'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Cookies');
    c.innerHTML = '<button class="ck-b" type="button" aria-expanded="false" aria-label="Informace o cookies"><svg viewBox="0 0 24 24"><path d="M20.5 12.5A8.5 8.5 0 1 1 11.5 3.5a3 3 0 0 0 4 3.5 3 3 0 0 0 5 5.5z"/><circle cx="8.5" cy="10" r="1"/><circle cx="12" cy="15.5" r="1"/><circle cx="15.5" cy="12" r="1"/></svg></button>' +
      '<div class="ck-p"><p><b>Jen nezbytné cookies.</b> Žádné sledování ani reklama – návštěvnost měřím anonymně.</p><div class="ck-a"><button class="ck-ok" type="button">Rozumím</button><a href="ochrana-udaju.html#cookies">Podrobnosti</a></div></div>';
    document.body.appendChild(c);
    var open = false, p = c.querySelector('.ck-p'), b = c.querySelector('.ck-b');
    var set = function (o) { open = o; b.setAttribute('aria-expanded', o); c.classList.toggle('open', o);
      if (window.gsap) { gsap.to(p, { width: o ? 'auto' : 0, autoAlpha: o ? 1 : 0, duration: o ? .7 : .45, ease: o ? 'expo.out' : 'power3.inOut' }); gsap.to(b.querySelector('svg'), { rotate: o ? -25 : 0, duration: .6, ease: 'back.out(2)' }); } };
    if (window.gsap) { gsap.set(p, { width: 0, autoAlpha: 0 }); gsap.fromTo(c, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, delay: force ? 0 : 2.4, ease: 'expo.out', onComplete: function () { set(true); } }); }
    else set(true);
    b.onclick = function () { set(!open); };
    c.querySelector('.ck-ok').onclick = function () { try { localStorage.setItem('hp-cookies', Date.now()); } catch (e) {}
      if (window.gsap) gsap.to(c, { y: 20, autoAlpha: 0, scale: .9, duration: .5, ease: 'power3.in', onComplete: function () { c.remove(); } }); else c.remove(); };
  }
  if (!/\/admin\//.test(location.pathname)) setTimeout(cookies, 0);
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-cookies]'); if (a) { e.preventDefault(); cookies(true); } });

  // návštěvnost (bez cookies)
  try { if (!/localhost|127\.0\.0\.1/.test(location.hostname) && !navigator.webdriver)
    post('track', { path: location.pathname, referrer: document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : null, lang: document.documentElement.lang }); } catch (e) {}

  // vstupní animace nových stránek (hlavní main.js je řeší jen u původních stránek)
  if (window.gsap) { var hd = document.querySelector('.qz-side,.sh-hd,.ok-w,.lg');
    if (hd) gsap.from(hd.children, { y: 34, autoAlpha: 0, duration: 1.1, stagger: .08, ease: 'expo.out', delay: .15 });
    if (document.querySelector('.qz')) gsap.from('.qz', { y: 60, autoAlpha: 0, duration: 1.3, ease: 'expo.out', delay: .3 }); }

  if (/[?&]r=1/.test(location.search)) document.querySelectorAll('.ok-ev').forEach(function (x) { x.hidden = false; x.nextElementSibling && (x.nextElementSibling.hidden = true); }); var em = document.querySelector('.ok-w h1 em'); if (em && /[?&]r=1/.test(location.search)) em.textContent = 'rezervaci.';

  // ---------- objednávkové okno: hlavička se shrnutím, lepší rozvržení, zamčené pozadí ----------
  document.querySelectorAll('dialog.by').forEach(function (d) {
    var f = d.querySelector('form'); if (!f || f.querySelector('.by-hd')) return;
    var hd = document.createElement('div'); hd.className = 'by-hd'; hd.innerHTML = '<div class="by-cv" aria-hidden="true"></div><div class="by-hm"></div>';
    var hm = hd.querySelector('.by-hm');
    ['.by-k', '.by-t', '.bk-when', '.by-p'].forEach(function (q) { var e = f.querySelector(q); if (e) hm.appendChild(e); });
    f.insertBefore(hd, f.querySelector('.by-x').nextSibling);
    var body = document.createElement('div'); body.className = 'by-bd';
    var ft = document.createElement('div'); ft.className = 'by-ft';
    [].slice.call(f.children).forEach(function (c) {
      if (c === hd || c.classList.contains('by-x') || c.type === 'hidden') return;
      if (c.matches('.bk-tot, [type=submit], .by-err, .by-s')) ft.appendChild(c); else body.appendChild(c);
    });
    if (!ft.querySelector('.bk-tot')) { var t = document.createElement('div'); t.className = 'bk-tot'; t.innerHTML = '<span>Celkem</span><b class="by-sumv"></b>'; ft.insertBefore(t, ft.firstChild); }
    f.appendChild(body); f.appendChild(ft);
    var lock = function (on) { document.documentElement.classList.toggle('by-lock', on); };
    new MutationObserver(function () {
      var open = d.hasAttribute('open'); lock(open); if (!open) return;
      var sv = d.querySelector('.by-sumv'), pr = d.querySelector('.by-p'); if (sv && pr) sv.textContent = pr.textContent;
      var cv = d.querySelector('.by-cv'), img = d.dataset.cover;
      cv.innerHTML = img ? '<img src="' + img + '" alt="">' : ''; cv.hidden = !img; d.classList.toggle('by-noimg', !img);
      if (window.gsap) { gsap.fromTo(d, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: 'expo.out' });
        gsap.from(d.querySelectorAll('.by-hd > *, .by-bd > *'), { y: 16, autoAlpha: 0, stagger: .035, duration: .6, delay: .1, ease: 'expo.out', clearProps: 'all' }); }
    }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });

  // odběr novinek (patička)
  document.querySelectorAll('form[data-subscribe]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var b = f.querySelector('button'), m = f.querySelector('.fs-msg');
      if (!f.consent.checked) { m.textContent = 'Zaškrtněte prosím souhlas.'; return; }
      b.disabled = true;
      post('subscribe', { email: f.email.value, consent: true, website: f.website.value, consent_text: f.querySelector('.fs-c span').textContent, source: 'web' })
        .then(function () { f.classList.add('done'); m.textContent = 'Děkuji, jste přihlášeni.'; })
        .catch(function () { m.textContent = 'Zkontrolujte prosím e-mail.'; b.disabled = false; });
    });
  });
})();

/* 2. 1. 2027: „V sedle“ – šířka fotky podle jejího poměru stran, aby se neořezávaly hlavy */
(function () { document.querySelectorAll('.ab-rg img').forEach(function (i) { var s = function () { if (i.naturalWidth) { i.parentNode.style.setProperty('--r', (i.naturalWidth / i.naturalHeight).toFixed(3)); } }; i.addEventListener('load', s); if (i.complete) s(); }); })();
