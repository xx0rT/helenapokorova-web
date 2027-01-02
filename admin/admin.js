/* Administrace webu Heleny Pokorové – Supabase (přístup hlídá RLS) + GSAP pro veškerý pohyb. */
(function () {
  'use strict';
  var sb = supabase.createClient(HP.url, HP.key);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var main = $('#main'), EASE = 'expo.out', MOB = matchMedia('(max-width: 900px)');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.globalTimeline.timeScale(20);
  gsap.defaults({ ease: EASE, duration: .7 });

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kc = function (n) { return Math.round(n || 0).toLocaleString('cs-CZ') + ' Kč'; };
  var dts = function (s) { return s ? new Date(s).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' }) : ''; };
  var dtl = function (s) { return s ? new Date(s).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''; };
  var slugify = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var media = function (p) { return HP.url + '/storage/v1/object/public/media/' + p; };
  function chk(r) { if (r.error) { toast(r.error.message, true); throw r.error; } return r.data; }
  function localIso(s) { if (!s) return ''; var d = new Date(s); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }

  var I = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>', cart: '<path d="M4 5h2l2 10h10l2-7H7"/><circle cx="10" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.4 3.2-5 6-5s5.2 1.6 6 5M16 5.5a3 3 0 0 1 0 5.6M18 14c1.6.6 2.6 2 3 5"/>', quiz: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.2"/>',
    box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>', pen: '<path d="M5 19l1-4 10-10 3 3-10 10zM14 7l3 3"/>', cal: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.6-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.4 5.8 4.4 0 1.3-1.3 2.1-3 2.1-1.3 0-2.5-.6-3-1.6M12 6v1.7M12 16.3V18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', chev: '<path d="M9 6l6 6-6 6"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', dl: '<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>',
    img: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/>', file: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M10 12h5M10 15.5h5"/>',
    quote: '<path d="M5 18.5V13c0-4 2-6.5 5.5-7.5M13.5 18.5V13c0-4 2-6.5 5.5-7.5M5 13h4.5v5.5H5zM13.5 13H18v5.5h-4.5z"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>'
  };
  var ic = function (n, cls) { return '<svg viewBox="0 0 24 24"' + (cls ? ' class="' + cls + '"' : '') + '>' + I[n] + '</svg>'; };

  // ---------- toast ----------
  function toast(m, bad) {
    var t = $('#toast'); t.innerHTML = (bad ? '' : ic('check')) + '<span>' + esc(m) + '</span>'; t.hidden = false;
    gsap.killTweensOf(t); gsap.fromTo(t, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5 });
    gsap.to(t, { y: 20, autoAlpha: 0, delay: 2.6, duration: .4, ease: 'power2.in', onComplete: function () { t.hidden = true; } });
  }

  // ---------- přihlášení ----------
  async function boot() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return showLogin();
    var adm = await sb.rpc('is_admin');
    if (!adm.data) { await sb.auth.signOut(); showLogin('Tento účet nemá přístup do administrace.'); return; }
    $('#login').hidden = true; $('#app').hidden = false; buildNav();
    if (MOB.matches) gsap.set('.sd', { xPercent: -105 }); else gsap.from('.sd', { x: -30, autoAlpha: 0, duration: .9 });
    gsap.from('.tab', { x: -14, autoAlpha: 0, stagger: .04, delay: .15 });
    show(location.hash.slice(1) || 'prehled', true);
  }
  function showLogin(msg) {
    $('#app').hidden = true; $('#login').hidden = false; $('.err').textContent = msg || '';
    gsap.from('.lg-f', { y: 40, autoAlpha: 0, duration: 1 }); gsap.from('.lg-f > *', { y: 14, autoAlpha: 0, stagger: .05, delay: .15 });
    $$('.lg-mark path, .lg-mark circle').forEach(function (p) { var L = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.6, delay: .3, ease: 'power2.inOut' }); });
  }
  $('.lg-f').addEventListener('submit', async function (e) {
    e.preventDefault(); var f = e.target, b = $('[type=submit]', f); b.disabled = true; $('.err').textContent = '';
    var r = await sb.auth.signInWithPassword({ email: f.email.value, password: f.password.value }); b.disabled = false;
    if (r.error) { $('.err').textContent = 'Špatný e-mail nebo heslo.'; gsap.fromTo('.lg-f', { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return; }
    gsap.to('.lg-f', { y: -20, autoAlpha: 0, duration: .4, ease: 'power2.in', onComplete: boot });
  });
  $('#forgot').onclick = async function () {
    var em = $('.lg-f').email.value; if (!em) { $('.err').textContent = 'Napište nahoru svůj e-mail.'; return; }
    await sb.auth.resetPasswordForEmail(em, { redirectTo: location.href.split('#')[0] }); $('.err').textContent = 'Pokud účet existuje, přišel Vám e-mail s odkazem.';
  };
  sb.auth.onAuthStateChange(function (ev) {
    if (ev === 'PASSWORD_RECOVERY') setTimeout(function () { openDrawer('Nové heslo', '<form class="stack" id="pwf"><label class="fl"><span>Nové heslo <small>(alespoň 10 znaků)</small></span><input name="p" type="password" minlength="10" required></label><div class="dr-ft"><button class="b">Uložit heslo</button></div></form>', function (b) {
      $('#pwf', b).onsubmit = async function (e) { e.preventDefault(); chk(await sb.auth.updateUser({ password: e.target.p.value })); closeDrawer(); toast('Heslo změněno'); };
    }); }, 0);
  });
  $('#logout').onclick = async function () { await sb.auth.signOut(); location.hash = ''; gsap.to('#app', { autoAlpha: 0, duration: .3, onComplete: function () { gsap.set('#app', { autoAlpha: 1 }); showLogin(); } }); };

  // ---------- navigace ----------
  var TABS = [['prehled', 'Přehled', 'home'], ['objednavky', 'Objednávky', 'cart'], ['odberatele', 'Odběratelé', 'users'], ['test', 'Online testy', 'quiz'],
    ['produkty', 'Produkty', 'box'], ['blog', 'Blog', 'pen'], ['zpetne-vazby', 'Zpětné vazby', 'quote'], ['seo', 'SEO', 'search'], ['newsletter', 'Newsletter', 'doc'], ['osloveni', 'Oslovení klubů', 'users'], ['temata', 'Témata seminářů', 'pen'], ['terminy', 'Termíny seminářů', 'cal'], ['nastaveni', 'Nastavení', 'cog']];
  function buildNav() {
    if ($('.tab')) return;
    $('#tabs').insertAdjacentHTML('beforeend', TABS.map(function (t) { return '<a class="tab" href="#' + t[0] + '" data-t="' + t[0] + '">' + ic(t[2]) + '<span>' + t[1] + '</span></a>'; }).join(''));
    // vizuální editor celého webu (samostatná stránka visual.html)
    $('#tabs').insertAdjacentHTML('beforeend', '<a class="tab" href="visual.html" title="Upravit texty a fotky přímo na stránkách"><svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="12" rx="1.6"/><path d="M8 20h8M12 16.5V20M9 12.5l1.2-3.2 4.6-1.8-1.8 4.6z"/></svg><span>Upravit web</span></a>');
    sb.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'paid').gte('paid_at', new Date(Date.now() - 7 * 864e5).toISOString()).then(function (r) {
      if (r.count) $('.tab[data-t=objednavky]').insertAdjacentHTML('beforeend', '<span class="cnt">' + r.count + '</span>'); });
  }
  function moveInd(t, instant) {
    var a = $('.tab[data-t="' + t + '"]'); if (!a) return;
    $$('.tab').forEach(function (x) { x.classList.toggle('on', x === a); });
    gsap.to('.tab-ind', { y: a.offsetTop, height: a.offsetHeight, duration: instant ? 0 : .55, ease: 'expo.out' });
  }
  window.addEventListener('hashchange', function () { show(location.hash.slice(1) || 'prehled'); });
  var sdOpen = false;
  $('#mb').onclick = function () { sdOpen = !sdOpen; gsap.to('.sd', { xPercent: sdOpen ? 0 : -105, duration: .6 }); gsap.to('#mb i:first-child', { y: sdOpen ? 3.3 : 0, rotate: sdOpen ? 45 : 0, duration: .4 }); gsap.to('#mb i:last-child', { y: sdOpen ? -3.3 : 0, rotate: sdOpen ? -45 : 0, duration: .4 }); };
  MOB.addEventListener('change', function () { sdOpen = false; gsap.set('.sd', { xPercent: MOB.matches ? -105 : 0 }); });
  $('#tabs').addEventListener('click', function () { if (sdOpen) $('#mb').click(); });

  var cur = null, busy = false;
  var OPEN = null;   // odkaz z editoru webu: #blog?open=<slug>, #produkty?open=<slug> → rovnou otevře editor článku/produktu
  function show(t, first) {
    var qm = /^([\w-]+)\?open=([\w-]+)/.exec(t || ''); if (qm) { t = qm[1]; OPEN = qm[2]; }
    if (!V[t]) t = 'prehled'; moveInd(t, first); cur = t;
    var go = function () { main.innerHTML = '<div class="empty" style="min-height:40vh">Načítám…</div>'; V[t]().then(enter).catch(function (e) { console.error(e); }); };
    if (first || !main.children.length) return go();
    gsap.to(main.children, { y: -10, autoAlpha: 0, duration: .22, ease: 'power2.in', stagger: .02, onComplete: go });
  }
  function enter() {
    gsap.from(main.querySelectorAll('.vh, .kp > *, .dash > *, .card, .toolbar, .rw, .tbl, .ty, .types + .vh, .evc, .evh, .stn a, .oh, .op, .ot, .ob2'), { y: 18, autoAlpha: 0, duration: .8, stagger: .045, clearProps: 'transform,opacity,visibility' });
  }
  var head = function (title, sub, actions) { return '<header class="vh"><div class="vh-t"><h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (actions || '') + '</header>'; };
  var empty = function (icon, txt) { return '<div class="empty">' + ic(icon) + '<p>' + txt + '</p></div>'; };

  // ---------- šuplík (editace) ----------
  var dr = $('#drawer');
  function openDrawer(title, html, init) {
    $('#drt').textContent = title; $('#drb').innerHTML = html; dr.hidden = false; init && init($('#drb'));
    gsap.fromTo('.dr-bg', { autoAlpha: 0 }, { autoAlpha: 1, duration: .35, ease: 'power1.out' });
    gsap.fromTo('.dr-p', { xPercent: 104 }, { xPercent: 0, duration: .7 });
    gsap.from('#drb .fl, #drb .sw, #drb .dz, #drb .an-r, #drb .dr-ft', { y: 14, autoAlpha: 0, stagger: .03, delay: .15, duration: .6, clearProps: 'all' });
    setTimeout(function () { var f = $('#drb input:not([type=file]):not([type=checkbox]), #drb textarea'); f && f.focus({ preventScroll: true }); }, 350);
  }
  function closeDrawer() {
    gsap.to('.dr-bg', { autoAlpha: 0, duration: .3 });
    gsap.to('.dr-p', { xPercent: 104, duration: .45, ease: 'power3.in', onComplete: function () { dr.hidden = true; $('#drb').innerHTML = ''; } });
  }
  dr.addEventListener('click', function (e) { if (e.target.closest('[data-x]') || e.target.classList.contains('dr-bg')) closeDrawer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dr.hidden) closeDrawer(); });

  // ---------- čísla a grafy ----------
  function countUp(el, to, fmt) { var o = { v: 0 }; gsap.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: function () { el.textContent = fmt ? fmt(o.v) : Math.round(o.v).toLocaleString('cs-CZ'); } }); }
  function lineChart(box, pts, unit) {   // pts: [{label, v}]
    var W = box.clientWidth || 700, H = 260, pl = 34, pr = 10, pt = 14, pb = 28, n = pts.length;
    var max = Math.max(4, Math.max.apply(null, pts.map(function (p) { return p.v; })));
    var step = Math.pow(10, Math.floor(Math.log10(max))); max = Math.ceil(max / step) * step;
    var X = function (i) { return pl + i * (W - pl - pr) / (n - 1); }, Y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    var P = pts.map(function (p, i) { return [X(i), Y(p.v)]; }), d = 'M' + P[0];
    for (var i = 1; i < n; i++) { var p0 = P[i - 1], p1 = P[i], cx = (p0[0] + p1[0]) / 2; d += ' C' + cx + ',' + p0[1] + ' ' + cx + ',' + p1[1] + ' ' + p1[0] + ',' + p1[1]; }
    var g = '', ax = '';
    for (var k = 0; k <= 4; k++) { var v = max * k / 4, y = Y(v); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/>'; ax += '<text x="' + (pl - 10) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(v) + '</text>'; }
    pts.forEach(function (p, i) { if (i % Math.ceil(n / 7) === 0 || i === n - 1) ax += '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + p.label + '</text>'; });
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#A3492A" stop-opacity=".22"/><stop offset="1" stop-color="#A3492A" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="cl"><rect x="0" y="0" width="0" height="' + H + '"/></clipPath></defs><g class="grid">' + g + '</g><g class="ax">' + ax + '</g>' +
      '<path class="ar" fill="url(#ga)" clip-path="url(#cl)" d="' + d + ' L' + X(n - 1) + ',' + Y(0) + ' L' + X(0) + ',' + Y(0) + 'Z"/><path class="ln" d="' + d + '"/>' +
      '<line class="hv" y1="' + pt + '" y2="' + (H - pb) + '"/><circle class="dot" r="5" cx="0" cy="0" opacity="0"/></svg><div class="tip"></div>';
    var ln = $('.ln', box), L = ln.getTotalLength();
    gsap.fromTo(ln, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' });
    gsap.to($('#cl rect', box), { attr: { width: W }, duration: 1.8, ease: 'power2.inOut' });
    var svg = $('svg', box), tip = $('.tip', box), hv = $('.hv', box), dot = $('.dot', box);
    svg.addEventListener('mousemove', function (e) {
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, i = Math.max(0, Math.min(n - 1, Math.round((x - pl) / ((W - pl - pr) / (n - 1)))));
      gsap.to(hv, { attr: { x1: P[i][0], x2: P[i][0] }, opacity: .35, duration: .25 }); gsap.to(dot, { attr: { cx: P[i][0], cy: P[i][1] }, opacity: 1, duration: .25 });
      tip.innerHTML = '<b>' + pts[i].v + '</b>' + pts[i].label + ' · ' + (unit || 'zobrazení'); gsap.to(tip, { left: P[i][0] / W * r.width, top: P[i][1] / H * r.height, opacity: 1, duration: .25 });
    });
    svg.addEventListener('mouseleave', function () { gsap.to([hv, tip], { opacity: 0, duration: .25 }); gsap.to(dot, { opacity: 0, duration: .2 }); });
  }
  function donut(box, parts, label) {
    var tot = parts.reduce(function (s, p) { return s + p.v; }, 0), C = 2 * Math.PI * 64, off = 0;
    box.innerHTML = '<div class="donut"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="64" stroke="#EFE9DD"/>' + parts.map(function (p) {
      var len = tot ? p.v / tot * C : 0, s = '<circle cx="85" cy="85" r="64" stroke="' + p.c + '" stroke-dasharray="0 ' + C + '" data-len="' + Math.max(0, len - 3) + '" data-off="' + (-off) + '" stroke-dashoffset="' + (-off) + '" stroke-linecap="round"/>';
      off += len; return s;
    }).join('') + '</svg><div class="donut-c"><b>' + tot + '</b><span>' + label + '</span></div></div><div class="lgd">' +
      parts.map(function (p) { return '<div><i style="background:' + p.c + '"></i>' + p.l + '<b>' + (tot ? Math.round(p.v / tot * 100) : 0) + ' %</b></div>'; }).join('') + '</div>';
    $$('circle[data-len]', box).forEach(function (c, i) { gsap.to(c, { attr: { 'stroke-dasharray': c.dataset.len + ' ' + C }, duration: 1.3, delay: .2 + i * .15, ease: 'power3.inOut' }); });
  }
  function bars(box, rows) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat(1));
    box.innerHTML = rows.length ? '<div class="bars">' + rows.map(function (r) { return '<div class="bar"><div class="bar-t"><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b></div><div class="bar-tr"><div class="bar-fl" style="width:' + (r[1] / mx * 100) + '%"></div></div></div>'; }).join('') + '</div>' : empty('eye', 'Zatím žádná data');
    gsap.from($$('.bar-fl', box), { scaleX: 0, duration: 1.2, stagger: .07, delay: .3 });
  }
  function segInit(seg, cb) {
    var ind = $('.seg-i', seg), place = function (b, inst) { $$('button', seg).forEach(function (x) { x.classList.toggle('on', x === b); }); gsap.to(ind, { x: b.offsetLeft - 3, width: b.offsetWidth, duration: inst ? 0 : .45 }); };
    place($('button.on', seg) || $('button', seg), true);
    seg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { place(b); cb(b.dataset.v); } });
  }

  var V = {};
  // ---------- PŘEHLED ----------
  V.prehled = async function () {
    var since = new Date(Date.now() - 90 * 864e5).toISOString();
    var R = await Promise.all([sb.from('page_views').select('created_at,path,referrer,device').gte('created_at', since).limit(100000),
      sb.from('orders').select('total_czk,paid_at').eq('status', 'paid'), sb.from('subscribers').select('consent_at').is('unsubscribed_at', null), sb.from('quiz_submissions').select('created_at')]);
    var views = chk(R[0]), paid = chk(R[1]), subs = chk(R[2]), quiz = chk(R[3]);
    var d30 = Date.now() - 30 * 864e5, in30 = function (s) { return new Date(s) >= d30; };
    var v30 = views.filter(function (v) { return in30(v.created_at); }), o30 = paid.filter(function (o) { return in30(o.paid_at); });
    main.innerHTML = head('Dobrý den', 'Jak se daří webu za posledních 30 dní') +
      '<div class="kp">' + [['eye', 'Zobrazení stránek', v30.length, null, ''], ['coin', 'Tržby', o30.reduce(function (s, o) { return s + o.total_czk; }, 0), kc, o30.length + ' objednávek'],
        ['users', 'Odběratelé', subs.length, null, '+' + subs.filter(function (s) { return in30(s.consent_at); }).length + ' za 30 dní'], ['quiz', 'Vyplněné testy', quiz.filter(function (q) { return in30(q.created_at); }).length, null, quiz.length + ' celkem']].map(function (k, i) {
        return '<div class="card kpi"><span class="kpi-ic">' + ic(k[0]) + '</span><span>' + k[1] + '</span><b data-k="' + i + '">0</b><small>' + k[4] + '</small></div>'; }).join('') + '</div>' +
      '<div class="dash"><div class="card"><div class="card-h"><h3>Návštěvnost</h3><div class="seg" id="rng"><span class="seg-i"></span><button data-v="7">7 dní</button><button data-v="30" class="on">30 dní</button><button data-v="90">90 dní</button></div></div><div class="ch" id="ch"></div></div>' +
      '<div class="card"><div class="card-h"><h3>Zařízení</h3></div><div id="dn"></div></div></div>' +
      '<div class="dash" style="grid-template-columns:1fr 1fr"><div class="card"><div class="card-h"><h3>Nejčtenější stránky</h3></div><div id="tp"></div></div><div class="card"><div class="card-h"><h3>Odkud lidé přišli</h3></div><div id="rf"></div></div></div>';
    var vals = [v30.length, o30.reduce(function (s, o) { return s + o.total_czk; }, 0), subs.length, quiz.filter(function (q) { return in30(q.created_at); }).length];
    $$('[data-k]').forEach(function (b, i) { countUp(b, vals[i], i === 1 ? kc : null); });
    function draw(days) {
      var m = {}, arr = [];
      for (var i = days - 1; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5), k = d.toISOString().slice(0, 10); m[k] = arr.length; arr.push({ label: d.getDate() + '. ' + (d.getMonth() + 1) + '.', v: 0 }); }
      views.forEach(function (v) { var k = v.created_at.slice(0, 10); if (k in m) arr[m[k]].v++; });
      lineChart($('#ch'), arr);
    }
    draw(30); segInit($('#rng'), function (v) { draw(+v); });
    var dev = { desktop: 0, mobile: 0, tablet: 0 }; v30.forEach(function (v) { dev[v.device] = (dev[v.device] || 0) + 1; });
    donut($('#dn'), [{ l: 'Počítač', v: dev.desktop, c: '#2D3829' }, { l: 'Mobil', v: dev.mobile, c: '#A3492A' }, { l: 'Tablet', v: dev.tablet, c: '#C4892F' }], 'návštěv');
    var top = function (key, map) { var o = {}; v30.forEach(function (v) { var k = v[key]; if (k) o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6).map(function (e) { return [map ? map(e[0]) : e[0], e[1]]; }); };
    var names = { '/': 'Úvod', '/index.html': 'Úvod' };
    bars($('#tp'), top('path', function (p) { return names[p] || p.replace(/^\/|\.html$/g, '').replace(/-/g, ' ') || 'Úvod'; }));
    bars($('#rf'), top('referrer', function (r) { return r.replace(/^www\./, ''); }));
  };

  // ---------- SEO ----------
  V.seo = async function () {
    var R = await Promise.all([sb.from('seo_meta').select('key,value,updated_at'),
      sb.from('seo_gsc').select('day,dim,key,clicks,impressions,position').gte('day', new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10)).limit(100000),
      sb.from('page_views').select('created_at,path,referrer,device').gte('created_at', new Date(Date.now() - 90 * 864e5).toISOString()).limit(100000),
      sb.from('posts').select('slug,title,published_at,created_at,updated_at,seo').order('created_at', { ascending: false })]);
    var M = {}; chk(R[0]).forEach(function (m) { M[m.key] = m.value; M[m.key + '_at'] = m.updated_at; });
    var G = chk(R[1]), PV = chk(R[2]), P = chk(R[3]);
    var A = M.audit || { summary: {}, pages: [] }, S = M.gsc_status || {}, IX = M.gsc_index || { pages: [] };
    var nf = function (n) { return Math.round(n).toLocaleString('cs-CZ'); }, pc = function (n) { return (n * 100).toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) + ' %'; };
    var pos = function (n) { return n ? n.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : '–'; };
    var nice = function (p) { return p === '/' || p === '/index.html' ? 'Úvod' : String(p).replace(/^\/|\.html$/g, '').replace(/-/g, ' '); };
    var pend = P.filter(function (p) { return (p.seo || {}).review === 'pending'; }), auto = P.filter(function (p) { return (p.seo || {}).auto; });
    var SE = /google|seznam|bing|duckduckgo|yahoo|ecosia|yandex|brave|qwant|startpage/i;
    main.innerHTML = head('SEO', 'Jak Vás lidé nacházejí ve vyhledávání a v jaké kondici je web',
        '<div class="seg" id="sx"><span class="seg-i"></span><button data-v="g" class="on">Google</button><button data-v="v">Návštěvy</button><button data-v="a">Technický audit</button><button data-v="i">Indexace</button><button data-v="c">Články</button></div>') +
      '<div class="kp">' +
        '<div class="card kpi"><span class="kpi-ic">' + ic('search') + '</span><span>Search Console</span><b style="font-size:1.4rem;padding-top:6px">' + (S.connected ? 'Připojeno' : 'Čeká na připojení') + '</b><small>' + (S.last_sync ? 'Data k ' + dtl(S.last_sync) : 'Napojení dokončí Denis') + '</small></div>' +
        '<div class="card kpi"><span class="kpi-ic">' + ic('check') + '</span><span>Stránky bez chyb</span><b>' + (A.summary.ok || 0) + ' / ' + (A.summary.pages || 0) + '</b><small>' + (A.summary.issues || 0) + ' doporučení k opravě</small></div>' +
        '<div class="card kpi"><span class="kpi-ic">' + ic('doc') + '</span><span>Stránek k indexaci</span><b>' + (A.summary.sitemap || 0) + '</b><small>' + nf(A.summary.words || 0) + ' slov obsahu · sitemap ' + (A.summary.robots_ok ? 'OK' : 'chyba') + '</small></div>' +
        '<div class="card kpi"><span class="kpi-ic">' + ic('pen') + '</span><span>Články ke schválení</span><b>' + pend.length + '</b><small>' + auto.length + ' napsáno automaticky</small></div></div><div id="sxp"></div>';

    // agregace GSC za období
    function period(days, offset) { var to = Date.now() - (offset || 0) * days * 864e5, fr = to - days * 864e5; return function (d) { var t = new Date(d + 'T12:00:00').getTime(); return t > fr && t <= to; }; }
    function agg(dim, inP) {
      var o = {}; G.forEach(function (r) { if (r.dim !== dim || !inP(r.day)) return; var x = o[r.key] || (o[r.key] = { k: r.key, c: 0, i: 0, pw: 0 }); x.c += r.clicks; x.i += r.impressions; x.pw += r.position * r.impressions; });
      return Object.values(o).map(function (x) { x.ctr = x.i ? x.c / x.i : 0; x.p = x.i ? x.pw / x.i : 0; return x; });
    }
    function tbl(rows, cols, empt) {
      return '<div class="tbl"><table><thead><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="r"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (rows.length ? rows.map(function (r) { return '<tr' + (r._q ? ' data-q="' + esc(r._q) + '" class="clk"' : '') + '>' + cols.map(function (c) { return '<td' + (c[2] ? ' class="r"' : '') + '>' + c[1](r) + '</td>'; }).join('') + '</tr>'; }).join('')
          : '<tr><td colspan="' + cols.length + '">' + empty('eye', empt || 'Zatím žádná data') + '</td></tr>') + '</tbody></table></div>';
    }
    var delta = function (now, prev, inv) { if (!prev) return ''; var d = now - prev; if (Math.abs(d) < (inv ? .05 : .5)) return ''; var good = inv ? d < 0 : d > 0;
      return ' <small class="dl ' + (good ? 'up' : 'dn') + '">' + (d > 0 ? '+' : '') + (inv ? d.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) : nf(d)) + '</small>'; };

    var panels = {};
    panels.g = function (box) {
      if (!G.length) {
        box.innerHTML = '<div class="card note"><h3>Data z Google Search Console tu budou brzy</h3><p>Jakmile web propojíme se službou Google Search Console, uvidíte tady každý den aktualizované:</p><ul>' +
          '<li><b>kolikrát se web zobrazil</b> ve výsledcích Googlu a kolikrát na něj lidé klikli,</li><li><b>na jaké dotazy</b> Vás lidé našli (např. „chiropraxe koní Beroun“) a na jaké pozici,</li>' +
          '<li><b>které stránky</b> přivádějí nejvíc lidí, z jakých zařízení a zemí,</li><li><b>příležitosti</b> – dotazy, kde jste těsně pod první stránkou a stačí málo, aby se web posunul nahoru,</li><li><b>stav indexace</b> každé stránky (jestli ji Google zná a kdy ji naposledy navštívil).</li></ul>' +
          '<p class="mut">' + (S.connected ? 'Služba je připojená, Google data zpracovává (první čísla se obvykle objeví do 2–3 dnů).' : 'Propojení teď nastavuje Denis.') + '</p></div>';
        return;
      }
      box.innerHTML = '<div class="toolbar"><div class="seg" id="gr"><span class="seg-i"></span><button data-v="7">7 dní</button><button data-v="28" class="on">28 dní</button><button data-v="90">3 měsíce</button></div><span class="mut" style="margin-left:auto">Zdroj: Google Search Console' + (S.last_sync ? ' · aktualizováno ' + dtl(S.last_sync) : '') + '</span></div><div id="gb"></div>';
      function draw(days) {
        var cur = period(days, 0), prv = period(days, 1), t = agg('total', cur)[0] || { c: 0, i: 0, ctr: 0, p: 0 }, tp = agg('total', prv)[0] || {};
        var q = agg('query', cur), qp = {}; agg('query', prv).forEach(function (x) { qp[x.k] = x; });
        var pg = agg('page', cur), dev = agg('device', cur), ctry = agg('country', cur);
        var opp = q.filter(function (x) { return x.i >= 5 && x.p >= 4 && x.p <= 20; }).sort(function (a, b) { return b.i - a.i; }).slice(0, 15);
        $('#gb').innerHTML = '<div class="kp">' + [['Kliknutí', nf(t.c) + delta(t.c, tp.c)], ['Zobrazení ve výsledcích', nf(t.i) + delta(t.i, tp.i)], ['Míra prokliku (CTR)', pc(t.ctr)], ['Průměrná pozice', pos(t.p) + delta(t.p, tp.p, true)]].map(function (k) {
            return '<div class="card kpi"><span>' + k[0] + '</span><b>' + k[1] + '</b><small>oproti předchozím ' + days + ' dnům</small></div>'; }).join('') + '</div>' +
          '<div class="dash"><div class="card"><div class="card-h"><h3>Vývoj ve vyhledávání</h3><div class="seg" id="gm"><span class="seg-i"></span><button data-v="c" class="on">Kliknutí</button><button data-v="i">Zobrazení</button><button data-v="p">Pozice</button></div></div><div class="ch" id="gch"></div></div>' +
          '<div class="card"><div class="card-h"><h3>Zařízení</h3></div><div id="gdn"></div></div></div>' +
          '<div class="card"><div class="card-h"><h3>Dotazy, na které Vás lidé našli</h3><label class="search" style="max-width:260px">' + ic('search') + '<input type="search" id="gq" placeholder="Hledat dotaz"></label></div><div id="gqt"></div><p class="mut sm">Klikněte na dotaz pro detail – na které stránky vede a jak se vyvíjel.</p></div>' +
          '<div class="dash" style="grid-template-columns:1fr 1fr"><div class="card"><div class="card-h"><h3>Příležitosti</h3></div><p class="mut sm">Dotazy na 4.–20. pozici s dostatkem zobrazení. Vylepšením textu nebo novým článkem se dají dostat na první stránku.</p><div id="gop"></div></div>' +
          '<div class="card"><div class="card-h"><h3>Země</h3></div><div id="gco"></div></div></div>' +
          '<div class="card"><div class="card-h"><h3>Stránky ve vyhledávání</h3></div><div id="gpt"></div></div>';
        function chart(m) {
          var o = {}, arr = []; for (var i = days - 1; i >= 0; i--) { var d = new Date(Date.now() - (i + 2) * 864e5), k = d.toISOString().slice(0, 10); o[k] = arr.length; arr.push({ label: d.getDate() + '. ' + (d.getMonth() + 1) + '.', v: 0 }); }
          G.forEach(function (r) { if (r.dim === 'total' && r.day in o) arr[o[r.day]].v = m === 'c' ? r.clicks : m === 'i' ? r.impressions : Math.round(r.position * 10) / 10; });
          lineChart($('#gch'), arr, m === 'c' ? 'kliknutí' : m === 'i' ? 'zobrazení' : 'průměrná pozice');
        }
        chart('c'); segInit($('#gm'), chart);
        donut($('#gdn'), [{ l: 'Mobil', v: (dev.find(function (x) { return x.k === 'MOBILE'; }) || {}).c || 0, c: '#A3492A' }, { l: 'Počítač', v: (dev.find(function (x) { return x.k === 'DESKTOP'; }) || {}).c || 0, c: '#2D3829' },
          { l: 'Tablet', v: (dev.find(function (x) { return x.k === 'TABLET'; }) || {}).c || 0, c: '#C4892F' }], 'kliknutí');
        var CN = { cze: 'Česko', svk: 'Slovensko', deu: 'Německo', aut: 'Rakousko', pol: 'Polsko', gbr: 'Velká Británie', usa: 'USA' };
        bars($('#gco'), ctry.sort(function (a, b) { return b.i - a.i; }).slice(0, 7).map(function (x) { return [CN[x.k] || x.k.toUpperCase(), x.i]; }));
        var qcols = [['Dotaz', function (r) { return '<b>' + esc(r.k) + '</b>'; }], ['Kliknutí', function (r) { return nf(r.c); }, 1], ['Zobrazení', function (r) { return nf(r.i); }, 1],
          ['CTR', function (r) { return pc(r.ctr); }, 1], ['Pozice', function (r) { return pos(r.p) + (qp[r.k] ? delta(r.p, qp[r.k].p, true) : ' <small class="dl new">nový</small>'); }, 1]];
        function qt() { var f = ($('#gq').value || '').toLowerCase(); $('#gqt').innerHTML = tbl(q.filter(function (x) { return !f || x.k.indexOf(f) > -1; }).sort(function (a, b) { return b.c - a.c || b.i - a.i; }).slice(0, 60).map(function (x) { x._q = x.k; return x; }), qcols); }
        qt(); $('#gq').oninput = qt;
        $('#gop').innerHTML = tbl(opp.map(function (x) { x._q = x.k; return x; }), [['Dotaz', function (r) { return '<b>' + esc(r.k) + '</b>'; }], ['Zobrazení', function (r) { return nf(r.i); }, 1], ['Pozice', function (r) { return pos(r.p); }, 1]], 'Zatím žádné příležitosti');
        $('#gpt').innerHTML = tbl(pg.sort(function (a, b) { return b.c - a.c || b.i - a.i; }).slice(0, 40), [['Stránka', function (r) { return '<b>' + esc(nice(r.k)) + '</b><small>' + esc(r.k) + '</small>'; }],
          ['Kliknutí', function (r) { return nf(r.c); }, 1], ['Zobrazení', function (r) { return nf(r.i); }, 1], ['CTR', function (r) { return pc(r.ctr); }, 1], ['Pozice', function (r) { return pos(r.p); }, 1]]);
        box.onclick = function (e) {
          var tr = e.target.closest('tr[data-q]'); if (!tr) return; var qq = tr.dataset.q;
          var pages = agg('query_page', cur).filter(function (x) { return x.k.split('\t')[0] === qq; }).map(function (x) { x.k = x.k.split('\t')[1]; return x; }).sort(function (a, b) { return b.i - a.i; });
          var days2 = G.filter(function (r) { return r.dim === 'query' && r.key === qq && cur(r.day); }).sort(function (a, b) { return a.day < b.day ? -1 : 1; });
          openDrawer('„' + qq + '“', '<div class="ch" id="qch" style="height:200px"></div>' + tbl(pages, [['Stránka', function (r) { return esc(nice(r.k)); }], ['Kliknutí', function (r) { return nf(r.c); }, 1], ['Zobrazení', function (r) { return nf(r.i); }, 1], ['Pozice', function (r) { return pos(r.p); }, 1]]), function (b) {
            if (days2.length > 1) lineChart($('#qch', b), days2.map(function (r) { var d = new Date(r.day); return { label: d.getDate() + '. ' + (d.getMonth() + 1) + '.', v: Math.round(r.position * 10) / 10 }; }), 'pozice'); else $('#qch', b).remove();
          });
        };
      }
      draw(28); segInit($('#gr'), function (v) { draw(+v); });
    };
    panels.v = function (box) {
      var d30 = Date.now() - 30 * 864e5, v30 = PV.filter(function (v) { return new Date(v.created_at) >= d30; }), s30 = v30.filter(function (v) { return SE.test(v.referrer || ''); });
      var eng = {}; s30.forEach(function (v) { var e = (v.referrer.match(SE) || ['?'])[0].toLowerCase(); e = e[0].toUpperCase() + e.slice(1); eng[e] = (eng[e] || 0) + 1; });
      var land = {}; s30.forEach(function (v) { land[v.path] = (land[v.path] || 0) + 1; });
      var ref = {}; v30.forEach(function (v) { var r = v.referrer ? v.referrer.replace(/^www\./, '') : '(přímo / záložka)'; if (/helenapokorova|surge\.sh/.test(r)) return; ref[r] = (ref[r] || 0) + 1; });
      box.innerHTML = '<div class="kp">' + [['Návštěvy z vyhledávačů', nf(s30.length)], ['Podíl na všech návštěvách', v30.length ? pc(s30.length / v30.length) : '–'], ['Z Googlu', nf(eng.Google || 0)], ['Ze Seznamu', nf(eng.Seznam || 0)]].map(function (k) {
          return '<div class="card kpi"><span>' + k[0] + '</span><b>' + k[1] + '</b><small>posledních 30 dní · vlastní měření bez cookies</small></div>'; }).join('') + '</div>' +
        '<div class="dash"><div class="card"><div class="card-h"><h3>Návštěvy z vyhledávačů po dnech</h3></div><div class="ch" id="vch"></div></div><div class="card"><div class="card-h"><h3>Vyhledávače</h3></div><div id="ven"></div></div></div>' +
        '<div class="dash" style="grid-template-columns:1fr 1fr"><div class="card"><div class="card-h"><h3>Kam lidé z vyhledávání přicházejí</h3></div><div id="vla"></div></div><div class="card"><div class="card-h"><h3>Všechny zdroje návštěv</h3></div><div id="vre"></div></div></div>';
      var o = {}, arr = []; for (var i = 29; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5), k = d.toISOString().slice(0, 10); o[k] = arr.length; arr.push({ label: d.getDate() + '. ' + (d.getMonth() + 1) + '.', v: 0 }); }
      s30.forEach(function (v) { var k = v.created_at.slice(0, 10); if (k in o) arr[o[k]].v++; }); lineChart($('#vch'), arr, 'návštěv z vyhledávačů');
      bars($('#ven'), Object.entries(eng).sort(function (a, b) { return b[1] - a[1]; }));
      bars($('#vla'), Object.entries(land).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10).map(function (e) { return [nice(e[0]), e[1]]; }));
      bars($('#vre'), Object.entries(ref).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10));
    };
    panels.a = function (box) {
      var s = A.summary || {};
      box.innerHTML = '<div class="card note"><div class="chk">' + [[s.robots_ok, 'robots.txt povoluje indexaci a odkazuje na sitemap'], [s.sitemap > 0, 'sitemap.xml: ' + (s.sitemap || 0) + ' stránek'], [s.https, 'HTTPS a přesměrování na helenapokorova.cz'], [s.llms, 'llms.txt pro AI vyhledávače (ChatGPT, Perplexity…)'],
          [S.connected, 'Google Search Console ' + (S.connected ? 'připojena' : 'čeká na připojení')]].map(function (c) { return '<span class="chip ' + (c[0] ? 'ok' : 'wait') + '">' + c[1] + '</span>'; }).join('') + '</div><p class="mut sm">Kontrola proběhla ' + (s.checked ? dtl(s.checked) : '–') + ' (po každé změně webu).</p></div>' +
        '<div class="toolbar"><div class="seg" id="af"><span class="seg-i"></span><button data-v="all" class="on">Všechny stránky</button><button data-v="bad">S doporučením</button><button data-v="ok">Bez chyb</button><button data-v="ni">Neindexované</button></div><label class="search">' + ic('search') + '<input type="search" id="aq" placeholder="Hledat stránku"></label></div><div id="at"></div>';
      var mode = 'all';
      function lenChip(n, lo, hi) { return '<span class="chip ' + (!n ? 'bad' : n < lo || n > hi ? 'wait' : 'ok') + '">' + n + '</span>'; }
      function render() {
        var f = ($('#aq').value || '').toLowerCase();
        var rows = (A.pages || []).filter(function (p) { return (mode === 'all' || (mode === 'bad' && p.issues.length) || (mode === 'ok' && !p.issues.length) || (mode === 'ni' && !p.indexable)) && (!f || (p.path + p.title).toLowerCase().indexOf(f) > -1); });
        $('#at').innerHTML = tbl(rows, [['Stránka', function (p) { return '<b>' + esc(p.title || nice(p.path)) + '</b><small>' + esc(p.path) + '</small>'; }], ['Title', function (p) { return lenChip(p.tl, 30, 60); }, 1], ['Popis', function (p) { return lenChip(p.dl, 70, 160); }, 1],
          ['H1', function (p) { return lenChip(p.h1, 1, 1); }, 1], ['Slov', function (p) { return nf(p.words); }, 1], ['Strukturovaná data', function (p) { return '<small>' + esc((p.schema || []).join(', ') || '–') + '</small>'; }],
          ['Stav', function (p) { return !p.indexable ? '<span class="chip off">noindex</span>' : p.issues.length ? p.issues.map(function (i) { return '<span class="chip wait">' + esc(i) + '</span>'; }).join(' ') : '<span class="chip ok">V pořádku</span>'; }]], 'Žádné stránky');
      }
      render(); segInit($('#af'), function (v) { mode = v; render(); }); $('#aq').oninput = render;
    };
    panels.i = function (box) {
      var pg = IX.pages || [];
      if (!pg.length) { box.innerHTML = '<div class="card note"><h3>Stav indexace</h3><p>Po propojení s Google Search Console tu u každé stránky uvidíte, jestli ji Google zaindexoval, kdy ji naposledy navštívil a jakou adresu považuje za hlavní. Kontroluje se jednou denně.</p></div>'; return; }
      var V2 = { PASS: ['ok', 'V indexu'], NEUTRAL: ['wait', 'Není v indexu'], FAIL: ['bad', 'Chyba'], ERROR: ['bad', 'Nelze ověřit'] };
      var cnt = {}; pg.forEach(function (p) { cnt[p.verdict] = (cnt[p.verdict] || 0) + 1; });
      box.innerHTML = '<div class="kp">' + [['V indexu Googlu', cnt.PASS || 0], ['Zatím mimo index', cnt.NEUTRAL || 0], ['S chybou', (cnt.FAIL || 0) + (cnt.ERROR || 0)]].map(function (k) { return '<div class="card kpi"><span>' + k[0] + '</span><b>' + k[1] + '</b><small>z ' + pg.length + ' stránek v sitemap</small></div>'; }).join('') + '</div>' +
        tbl(pg.sort(function (a, b) { return (a.verdict === 'PASS') - (b.verdict === 'PASS'); }), [['Stránka', function (p) { return '<b>' + esc(nice(p.url)) + '</b><small>' + esc(p.url) + '</small>'; }], ['Stav', function (p) { var v = V2[p.verdict] || ['off', p.verdict || '–']; return '<span class="chip ' + v[0] + '">' + v[1] + '</span>'; }],
          ['Podrobnosti', function (p) { return '<small>' + esc(p.coverage || '') + '</small>'; }], ['Naposledy navštíveno Googlem', function (p) { return p.lastCrawl ? dtl(p.lastCrawl) : '<span class="mut">–</span>'; }]]) +
        '<p class="mut sm">Zkontrolováno ' + dtl(IX.checked) + '.</p>';
    };
    panels.c = function (box) {
      box.innerHTML = '<div class="card note"><p>Každé ráno se automaticky napíše jeden nový odborný článek na témata, která lidé hledají (chiropraxe, kulhání, komunikace s koňmi, péče o koně). Článek se uloží jako <b>koncept ke schválení</b> – na webu se objeví, až ho v sekci <a href="#blog">Blog</a> schválíte. Prosím hlavně o kontrolu odborných tvrzení.</p></div>' +
        tbl(P.filter(function (p) { return p.seo && (p.seo.keyword || p.seo.auto || p.seo.review); }), [['Článek', function (p) { return '<b>' + esc(p.title) + '</b><small>' + esc((p.seo || {}).keyword ? 'klíčové slovo: ' + p.seo.keyword : p.slug) + '</small>'; }],
          ['Vznik', function (p) { return (p.seo || {}).auto ? '<span class="chip">automaticky</span>' : '<span class="chip off">ručně</span>'; }], ['Vytvořeno', function (p) { return dts(p.created_at); }],
          ['Stav', function (p) { var r = (p.seo || {}).review; return r === 'pending' ? '<span class="chip wait">Čeká na schválení</span>' : p.published_at ? '<span class="chip ok">Zveřejněno</span>' : '<span class="chip off">Koncept</span>'; }]], 'Zatím žádné články');
    };
    function showP(k) { var box = $('#sxp'); box.onclick = null; panels[k](box); gsap.from(box.children, { y: 14, autoAlpha: 0, duration: .6, stagger: .05, clearProps: 'all' }); }
    showP('g'); segInit($('#sx'), showP);
  };

  // ---------- OBJEDNÁVKY ----------
  V.objednavky = async function () {
    var o = chk(await sb.from('orders').select('id,created_at,paid_at,name,email,company,total_czk,status,gift_email,gift_name,order_items(title,qty),invoices(number,pdf_path)').order('created_at', { ascending: false }).limit(500));
    var paid = o.filter(function (x) { return x.status === 'paid'; });
    main.innerHTML = head('Objednávky', paid.length + ' zaplacených · ' + kc(paid.reduce(function (s, x) { return s + x.total_czk; }, 0)) + ' celkem') +
      '<div class="toolbar"><div class="seg" id="of"><span class="seg-i"></span><button data-v="paid" class="on">Zaplacené</button><button data-v="all">Všechny</button></div><label class="search">' + ic('search') + '<input type="search" placeholder="Hledat jméno, e-mail nebo kód z vodoznaku" id="oq"></label></div><div class="tbl"><table><thead><tr><th>Datum</th><th>Zákazník</th><th>Položky</th><th>Částka</th><th>Stav</th><th>Faktura</th></tr></thead><tbody></tbody></table></div>';
    var mode = 'paid', st = { paid: ['ok', 'Zaplaceno'], pending: ['wait', 'Čeká na platbu'], cancelled: ['off', 'Zrušeno'], refunded: ['bad', 'Vráceno'] };
    function render() {
      var q = $('#oq').value.toLowerCase(), rows = o.filter(function (x) { return (mode === 'all' || x.status === 'paid') && (!q || (x.name + x.email + (x.company || '') + x.id.replace(/-/g, '')).toLowerCase().indexOf(q.replace(/^hp-/, '').replace(/\s/g, '')) > -1); });
      $('tbody', main).innerHTML = rows.map(function (x) {
        var inv = Array.isArray(x.invoices) ? x.invoices[0] : x.invoices;
        return '<tr><td>' + dtl(x.paid_at || x.created_at) + '<small title="Kód ve vodoznaku e-knihy">' + x.id.replace(/-/g, '').slice(0, 10).toUpperCase() + '</small></td><td><b>' + esc(x.company || x.name) + '</b><small>' + esc(x.email) + '</small></td><td>' + x.order_items.map(function (i) { return esc(i.title) + (i.qty > 1 ? ' × ' + i.qty : ''); }).join('<br>') + (x.gift_email ? '<small>Dárek pro ' + esc((x.gift_name ? x.gift_name + ', ' : '') + x.gift_email) + '</small>' : '') + '</td><td>' + kc(x.total_czk) + '</td><td><span class="chip ' + st[x.status][0] + '">' + st[x.status][1] + '</span></td><td>' +
          (inv && inv.number ? '<button class="b g" data-pdf="' + esc(inv.pdf_path) + '" style="height:34px;padding:0 12px">' + ic('doc') + inv.number + '</button>' : '<span class="mut">–</span>') + (x.status === 'paid' ? ' <button class="b g" data-resend="' + x.id + '" style="height:34px;padding:0 12px" title="Poslat zákazníkovi znovu potvrzení, fakturu a odkaz ke stažení">Poslat znovu</button>' : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="6">' + empty('cart', 'Zatím tu nejsou žádné objednávky. Jakmile někdo nakoupí, objeví se tady i s fakturou.') + '</td></tr>';
      gsap.from($$('tbody tr', main), { y: 8, autoAlpha: 0, stagger: .025, duration: .5, clearProps: 'all' });
    }
    render(); segInit($('#of'), function (v) { mode = v; render(); }); $('#oq').oninput = render;
    main.onclick = async function (e) {
      var rs = e.target.closest('[data-resend]'); if (rs) { rs.disabled = true; rs.textContent = 'Posílám…'; var t = (await sb.auth.getSession()).data.session.access_token;
        var j = await fetch(HP.url + '/functions/v1/order-resend', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t, apikey: HP.key }, body: JSON.stringify({ id: rs.dataset.resend }) }).then(function (r) { return r.json(); }).catch(function () { return {}; });
        rs.disabled = false; rs.textContent = 'Poslat znovu'; return toast(j.ok ? 'Potvrzení odesláno zákazníkovi' : 'Odeslání se nepodařilo', !j.ok); }
      var b = e.target.closest('[data-pdf]'); if (!b) return; var r = chk(await sb.storage.from('invoices').createSignedUrl(b.dataset.pdf, 120)); window.open(r.signedUrl, '_blank'); };
  };

  // ---------- ODBĚRATELÉ ----------
  V.odberatele = async function () {
    var s = chk(await sb.from('subscribers').select('email,source,consent_at,unsubscribed_at').order('consent_at', { ascending: false }));
    var act = s.filter(function (x) { return !x.unsubscribed_at; }), src = { test: 'Online test', web: 'Web', eshop: 'Obchod', klienti: 'Moji klienti' };
    main.innerHTML = head('Odběratelé', act.length + ' aktivních · ' + (s.length - act.length) + ' odhlášených', '<button class="b g" id="csv">' + ic('dl') + 'Stáhnout CSV</button><button class="b" id="addk">' + ic('plus') + 'Přidat kontakty</button>') +
      '<div class="toolbar"><label class="search">' + ic('search') + '<input type="search" placeholder="Hledat e-mail" id="sq"></label></div><div class="tbl"><table><thead><tr><th>E-mail</th><th>Zdroj</th><th>Přihlášen</th><th>Stav</th></tr></thead><tbody></tbody></table></div>';
    function render() {
      var q = $('#sq').value.toLowerCase();
      $('tbody', main).innerHTML = s.filter(function (x) { return !q || x.email.indexOf(q) > -1; }).map(function (x) {
        return '<tr><td><b>' + esc(x.email) + '</b></td><td>' + (src[x.source] || esc(x.source)) + '</td><td>' + dts(x.consent_at) + '</td><td>' + (x.unsubscribed_at ? '<span class="chip off">Odhlášen</span>' : '<span class="chip ok">Aktivní</span>') + '</td></tr>'; }).join('') ||
        '<tr><td colspan="4">' + empty('users', 'Zatím žádní odběratelé. Přibývají z online testu a z formuláře v patičce webu.') + '</td></tr>';
    }
    render(); $('#sq').oninput = render;
    $('#addk').onclick = function () {
      openDrawer('Přidat kontakty', '<form class="stack"><p class="mut">Vložte e-maily tak, jak je máte – pod sebou, oddělené čárkou i s jmény. Adresy si najdu sama a stejné přeskočím.</p><label class="fl full"><span>E-maily</span><textarea name="t" style="min-height:240px" placeholder="jana@email.cz, Petr Novák &lt;petr@email.cz&gt;"></textarea></label><p class="mut" id="kn">Zatím žádné adresy.</p><label class="sw full"><input type="checkbox" name="ok"><i></i><span><b>Jsou to moji klienti nebo lidé, kteří s novinkami souhlasili</b><small>Jiným lidem novinky posílat nejde. Kdo se odhlásí, tomu už nic nepřijde.</small></span></label><div class="dr-ft"><button class="b" type="submit">Přidat</button></div></form>', function (b) {
        var f = $('form', b), find = function () { var m = (f.t.value.toLowerCase().match(/[a-z0-9._%+\-]+@[a-z0-9\-]+(?:\.[a-z0-9\-]+)*\.[a-z]{2,}/g) || []), o = {}; m.forEach(function (x) { o[x] = 1; }); return Object.keys(o); };
        f.t.oninput = function () { var n = find(), have = {}; s.forEach(function (x) { have[x.email] = 1; }); var nw = n.filter(function (x) { return !have[x]; }).length; $('#kn', b).textContent = n.length ? 'Nalezeno ' + n.length + ' adres, z toho nových ' + nw + '.' : 'Zatím žádné adresy.'; };
        f.onsubmit = async function (e) { e.preventDefault(); var n = find(); if (!n.length) return toast('Nenašla jsem žádnou e-mailovou adresu', true); if (!f.ok.checked) return toast('Potvrďte prosím, že jde o Vaše klienty', true);
          var rows = n.map(function (x) { return { email: x, source: 'klienti', consent_text: 'Přidáno v administraci: klient nebo souhlas s novinkami (potvrdila Helena Pokorová)' }; });
          chk(await sb.from('subscribers').upsert(rows, { onConflict: 'email', ignoreDuplicates: true })); closeDrawer(); toast('Hotovo'); V.odberatele().then(enter); };
      });
    };
    $('#csv').onclick = function () {
      var csv = 'email;zdroj;prihlasen\n' + act.map(function (x) { return [x.email, x.source, x.consent_at.slice(0, 10)].join(';'); }).join('\n');
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'odberatele.csv'; a.click();
    };
  };

  // ---------- ONLINE TEST ----------
  var TC = ['#A3492A', '#2D3829', '#C4892F', '#7D8B67', '#5A6C85'];
  V.test = async function () {
    var R = await Promise.all([sb.from('quizzes').select('*,quiz_questions(count),quiz_types(name_cs,color)').order('created_at'), sb.from('quiz_submissions').select('quiz_id,created_at')]);
    var qz = chk(R[0]), subs = chk(R[1]), cnt = {}, c30 = {}, d30 = Date.now() - 30 * 864e5;
    subs.forEach(function (x) { cnt[x.quiz_id] = (cnt[x.quiz_id] || 0) + 1; if (new Date(x.created_at) >= d30) c30[x.quiz_id] = (c30[x.quiz_id] || 0) + 1; });
    main.innerHTML = head('Online testy', 'Každý test má vlastní otázky a výsledky. Výsledek přijde vyplňujícímu e-mailem a jeho adresa se uloží do odběratelů.', '<button class="b" id="addqz">' + ic('plus') + 'Nový test</button>') +
      '<div class="evg">' + qz.map(function (q) {
        var nq = (q.quiz_questions[0] || {}).count || 0;
        return '<article class="evc qzc" data-id="' + q.id + '"><div class="evc-img qz-img"' + (q.cover_path ? ' style="background-image:url(' + media(q.cover_path) + ')"' : '') + '><span class="qz-dots">' + q.quiz_types.map(function (t) { return '<i style="background:' + (t.color || '#A3492A') + '" title="' + esc(t.name_cs) + '"></i>'; }).join('') + '</span>' +
          '<span class="chip ' + (q.published ? 'ok' : 'wait') + ' evc-st">' + (q.published ? 'Na webu' : 'Skrytý') + '</span></div>' +
          '<div class="evc-b"><h3>' + esc(q.title) + '</h3><div class="evc-m"><span>' + ic('quiz') + nq + ' otázek</span><span>' + q.quiz_types.length + ' výsledků</span></div></div>' +
          '<div class="evc-f"><span class="evc-p">' + (cnt[q.id] || 0) + '<small class="mut" style="font:400 .8rem var(--a)"> × vyplněno</small></span><span class="mut" style="font-size:.82rem">' + (c30[q.id] ? '+' + c30[q.id] + ' za 30 dní' : '') + '</span></div></article>'; }).join('') + '</div>' +
      (qz.length ? '' : empty('quiz', 'Zatím žádný test.'));
    var openQ = function (q) { HPquiz.open(q, { sb: sb, toast: toast, slugify: slugify, after: function () { V.test().then(enter); } }); };
    main.onclick = async function (e) {
      if (e.target.closest('#addqz')) { var n = chk(await sb.from('quizzes').insert({ title: 'Nový test', slug: 'test-' + Date.now().toString(36), published: false }).select().single()); return openQ(n); }
      var c = e.target.closest('.qzc'); if (c) openQ(qz.find(function (x) { return x.id === c.dataset.id; }));
    };
  };

  // ---------- obecný seznam + šuplík ----------
  function fieldHtml(f, v) {
    v = v == null ? '' : v; var full = f.full ? ' full' : '';
    if (f.t === 'textarea') return '<label class="fl full"><span>' + f.l + '</span><textarea name="' + f.k + '" style="min-height:' + (f.h || 120) + 'px">' + esc(v) + '</textarea></label>';
    if (f.t === 'bool') return '<label class="sw full"><input type="checkbox" name="' + f.k + '"' + (v ? ' checked' : '') + '><i></i>' + f.l + '</label>';
    if (f.t === 'select') return '<label class="fl' + full + '"><span>' + f.l + '</span><select name="' + f.k + '">' + f.o.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>';
    if (f.t === 'file') { var isImg = f.b === 'media';
      return '<label class="fl full"><span>' + f.l + '</span><span class="dz"><input type="file" name="' + f.k + '" accept="' + (f.acc || '') + '"><span class="dz-th"' + (isImg && v ? ' style="background-image:url(' + media(v) + ')"' : '') + '>' + (isImg && v ? '' : ic(isImg ? 'img' : 'file')) + '</span><span class="dz-t"><b>' + (v ? 'Nahrát jiný soubor' : 'Vybrat nebo přetáhnout soubor') + '</b><small>' + (v ? esc(v.split('/').pop()) : (f.hint || '')) + '</small></span></span></label>'; }
    if (f.t === 'datetime') return '<label class="fl' + full + '"><span>' + f.l + '</span><input type="datetime-local" name="' + f.k + '" value="' + localIso(v) + '"></label>';
    return '<label class="fl' + full + '"><span>' + f.l + (f.hint ? ' <small>' + f.hint + '</small>' : '') + '</span><input name="' + f.k + '" type="' + (f.t || 'text') + '" value="' + esc(v) + '"' + (f.ph ? ' placeholder="' + f.ph + '"' : '') + '></label>';
  }
  function collection(o) {
    return async function () {
      var rows = chk(await sb.from(o.table).select('*').order(o.order, { ascending: o.asc }));
      main.innerHTML = head(o.title, o.sub(rows), '<button class="b" id="add">' + ic('plus') + o.addLabel + '</button>') +
        '<div class="rows">' + (rows.map(function (r) { return '<div class="rw" data-id="' + r.id + '">' + o.row(r) + '<div class="rw-r">' + (o.right ? o.right(r) : '') + ic('chev', 'chev') + '</div></div>'; }).join('') || empty(o.icon, o.emptyText)) + '</div>';
      if (OPEN && o.table === 'products') { var op = rows.find(function (r) { return r.slug === OPEN; }); OPEN = null; if (op) setTimeout(function () { edit(op); }, 350); }
      main.onclick = function (e) {
        if (e.target.closest('#add')) return edit(o.blank());
        var rw = e.target.closest('.rw'); if (rw) edit(rows.find(function (r) { return r.id === rw.dataset.id; }));
      };
      function edit(r) {
        openDrawer(r.id ? o.editTitle : o.newTitle, '<form class="grid2">' + o.fields.map(function (f) { return fieldHtml(f, r[f.k]); }).join('') +
          '<div class="dr-ft full"><button class="b">' + (r.id ? 'Uložit změny' : 'Přidat') + '</button>' + (r.id && o.pageBtn ? '<button type="button" class="b g" data-page>' + o.pageBtn + '</button>' : '') + (r.id ? '<button type="button" class="b d" data-del>Smazat</button>' : '') + '</div></form>', function (b) {
          $$('.dz', b).forEach(function (z) {
            var inp = $('input', z);
            ['dragenter', 'dragover'].forEach(function (ev) { z.addEventListener(ev, function () { z.classList.add('over'); }); });
            ['dragleave', 'drop'].forEach(function (ev) { z.addEventListener(ev, function () { z.classList.remove('over'); }); });
            inp.addEventListener('change', function () { var f = inp.files[0]; if (!f) return; $('.dz-t b', z).textContent = 'Připraveno k nahrání'; $('.dz-t small', z).textContent = f.name + ' · ' + Math.round(f.size / 1024) + ' kB';
              if (/^image\//.test(f.type)) { var th = $('.dz-th', z); th.innerHTML = ''; th.style.backgroundImage = 'url(' + URL.createObjectURL(f) + ')'; }
              gsap.fromTo($('.dz-th', z), { scale: .6 }, { scale: 1, duration: .6, ease: 'back.out(2)' }); });
          });
          b.onclick = async function (e) { if (e.target.closest('[data-page]')) { closeDrawer(); return setTimeout(function () { o.page(r); }, 450); }
            if (e.target.closest('[data-del]') && confirm('Opravdu smazat? Tohle nejde vrátit.')) { chk(await sb.from(o.table).delete().eq('id', r.id)); closeDrawer(); toast('Smazáno'); V[o.view]().then(enter); } };
          $('form', b).onsubmit = async function (e) {
            e.preventDefault(); var f = e.target, rec = {}, btn = $('.b', f); btn.disabled = true; btn.textContent = 'Ukládám…';
            try {
              for (var i = 0; i < o.fields.length; i++) {
                var fd = o.fields[i], el = f.elements[fd.k];
                if (fd.t === 'file') {
                  var file = el.files[0]; if (!file) continue;
                  var path = fd.dir + '/' + Date.now() + '-' + slugify(file.name.replace(/\.[^.]+$/, '')) + '.' + file.name.split('.').pop().toLowerCase();
                  chk(await sb.storage.from(fd.b).upload(path, file, { contentType: file.type })); rec[fd.k] = path;
                } else if (fd.t === 'bool') rec[fd.k] = el.checked;
                else if (fd.t === 'number') rec[fd.k] = el.value === '' ? null : +el.value;
                else if (fd.t === 'datetime') rec[fd.k] = el.value ? new Date(el.value).toISOString() : null;
                else rec[fd.k] = el.value.trim() || null;
              }
              if (o.fix) o.fix(rec, r);
              chk(r.id ? await sb.from(o.table).update(rec).eq('id', r.id) : await sb.from(o.table).insert(rec));
              closeDrawer(); toast(r.id ? 'Změny uloženy' : 'Přidáno'); V[o.view]().then(enter);
            } catch (err) { btn.disabled = false; btn.textContent = 'Zkusit znovu'; }
          };
        });
      }
    };
  }
  var KIND = { ebook: 'E-kniha', course: 'Online kurz', consultation: 'Konzultace', other: 'Jiné' };
  V.produkty = collection({ pageBtn: 'Upravit stránku produktu', page: function (r) { HPeditor.open(r, { kind: 'product', sb: sb, toast: toast, slugify: slugify, after: function () { V.produkty().then(enter); } }); }, view: 'produkty', table: 'products', order: 'sort', asc: true, icon: 'box', title: 'Produkty', addLabel: 'Nový produkt', editTitle: 'Upravit produkt', newTitle: 'Nový produkt',
    emptyText: 'Zatím žádné produkty. Přidejte první e-knihu.', sub: function (r) { return r.filter(function (x) { return x.active; }).length + ' v obchodě'; },
    blank: function () { return { kind: 'ebook', active: true }; },
    row: function (r) { return '<span class="rw-th"' + (r.cover_path ? ' style="background-image:url(' + media(r.cover_path) + ')">' : '>' + esc(r.title_cs.charAt(0))) + '</span><div class="rw-m"><b>' + esc(r.title_cs) + '</b><span>' + KIND[r.kind] + (r.file_path ? ' · soubor nahraný' : ' · <span style="color:#B33A2A">chybí soubor</span>') + '</span></div>'; },
    right: function (r) { return '<span class="chip ' + (r.active ? 'ok' : 'off') + '">' + (r.active ? 'V obchodě' : 'Skrytý') + '</span><span class="rw-p">' + kc(r.price_czk) + '</span>'; },
    fields: [{ k: 'title_cs', l: 'Název', full: true }, { k: 'subtitle', l: 'Podtitul', full: true, ph: 'Např. Jak tělo koně mluví o jeho duši' }, { k: 'price_czk', l: 'Cena (Kč)', t: 'number' }, { k: 'kind', l: 'Druh', t: 'select', o: Object.entries(KIND) },
      { k: 'format', l: 'Formát', ph: 'PDF, 120 stran' }, { k: 'cover_color', l: 'Barva obálky', hint: '– když nemáte obrázek', ph: '#2D3829' },
      { k: 'description_cs', l: 'Popis', t: 'textarea', h: 100 }, { k: 'file_path', l: 'Soubor ke stažení', t: 'file', b: 'downloads', dir: 'ebooks', acc: '.pdf,.epub,.zip', hint: 'PDF, EPUB nebo ZIP' },
      { k: 'cover_path', l: 'Obálka', t: 'file', b: 'media', dir: 'covers', acc: 'image/*', hint: 'JPG nebo PNG, ideálně na výšku' }, { k: 'sort', l: 'Pořadí', t: 'number' }, { k: 'slug', l: 'Adresa', hint: '– vyplní se sama' }, { k: 'active', l: 'Zobrazit v obchodě', t: 'bool' }],
    fix: function (r) { if (!r.slug) r.slug = slugify(r.title_cs || 'produkt'); if (r.price_czk == null) r.price_czk = 0; if (r.sort == null) r.sort = 0; if (!r.title_cs) r.title_cs = 'Bez názvu'; } });
  V.blog = async function () {
    var rows = chk(await sb.from('posts').select('*').order('created_at', { ascending: false }));
    var now = new Date(), pub = function (r) { return r.published_at && new Date(r.published_at) <= now; };
    main.innerHTML = head('Blog', rows.filter(pub).length + ' zveřejněných · ' + rows.filter(function (r) { return !pub(r); }).length + ' konceptů' + (rows.filter(function (r) { return (r.seo || {}).review === 'pending'; }).length ? ' · ' + rows.filter(function (r) { return (r.seo || {}).review === 'pending'; }).length + ' čeká na schválení' : ''), '<button class="b" id="add">' + ic('plus') + 'Nový článek</button>') +
      '<div class="rows">' + (rows.map(function (r) {
        return '<div class="rw" data-id="' + r.id + '"><span class="rw-th"' + (r.cover_path ? ' style="background-image:url(' + media(r.cover_path) + ')">' : '>' + esc((r.title || '?').charAt(0))) + '</span><div class="rw-m"><b>' + esc(r.title) + '</b><span>' +
          esc(r.excerpt || (r.body || '').slice(0, 110)) + '</span></div><div class="rw-r"><span class="chip ' + (pub(r) ? 'ok' : r.published_at ? 'wait' : 'off') + '">' + (pub(r) ? 'Zveřejněno ' + dts(r.published_at) : r.published_at ? 'Naplánováno ' + dts(r.published_at) : 'Koncept') + '</span>' +
          ((r.seo || {}).review === 'pending' ? '<span class="chip wait" title="Článek připravený k odsouhlasení – na ostrém webu se zobrazí až po schválení">Čeká na schválení</span><button class="b g" data-approve="' + r.id + '" data-stop style="height:32px;padding:0 12px">Schválit</button>' : '') +
          (pub(r) ? '<a class="ic-b" href="../clanek.html?s=' + encodeURIComponent(r.slug) + '" target="_blank" title="Zobrazit na webu" data-stop>' + ic('eye') + '</a>' : '') + '<button class="ic-b" data-del="' + r.id + '" title="Smazat"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>' + ic('chev', 'chev') + '</div></div>'; }).join('') ||
        empty('pen', 'Zatím žádné články. Klikněte na „Nový článek“ – otevře se editor, kde článek poskládáte z bloků jako ve WordPressu.')) + '</div>';
    var openEd = function (p) { HPeditor.open(p, { sb: sb, toast: toast, slugify: slugify, after: function () { V.blog().then(enter); } }); };
    if (OPEN) { var op = rows.find(function (r) { return r.slug === OPEN; }); OPEN = null; if (op) setTimeout(function () { openEd(op); }, 350); }
    main.onclick = async function (e) {
      var ap = e.target.closest('[data-approve]');
      if (ap) { var rr = rows.find(function (r) { return r.id === ap.dataset.approve; }); if (rr && confirm('Schválit článek „' + rr.title + '“? Po schválení se zobrazí i na ostrém webu.')) { var sd = Object.assign({}, rr.seo || {}, { review: 'approved', approved_at: new Date().toISOString() }); chk(await sb.from('posts').update({ seo: sd }).eq('id', rr.id)); toast('Článek schválen'); V.blog().then(enter); } return; }
      if (e.target.closest('[data-stop]')) return;
      var d = e.target.closest('[data-del]'); if (d) { if (confirm('Smazat článek? Tohle nejde vrátit.')) { chk(await sb.from('posts').delete().eq('id', d.dataset.del)); toast('Článek smazán'); V.blog().then(enter); } return; }
      if (e.target.closest('#add')) return openEd({});
      var rw = e.target.closest('.rw'); if (rw) openEd(rows.find(function (r) { return r.id === rw.dataset.id; }));
    };
  };
  // ---------- SEMINÁŘE: termíny, cena, kapacita, rezervace s platbou ----------
  var MON = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
  var tm = function (d) { return d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); };
  V.terminy = async function () {
    var R = await Promise.all([sb.from('events').select('*').order('starts_at', { ascending: true }),
      sb.from('order_items').select('event_id,qty,price_czk,title,orders!inner(id,status,name,email,phone,note,paid_at,created_at)').not('event_id', 'is', null).eq('orders.status', 'paid')]);
    var evs = chk(R[0]), bk = chk(R[1]), now = new Date(), sold = {}, rev = {};
    bk.forEach(function (x) { sold[x.event_id] = (sold[x.event_id] || 0) + x.qty; rev[x.event_id] = (rev[x.event_id] || 0) + x.qty * x.price_czk; });
    var up = evs.filter(function (e) { return e.starts_at && new Date(e.starts_at) >= now; }), past = evs.filter(function (e) { return !(e.starts_at && new Date(e.starts_at) >= now); }).reverse();
    var card = function (e) {
      var d = e.starts_at ? new Date(e.starts_at) : null, n = sold[e.id] || 0, cap = e.capacity, full = cap && n >= cap, isPast = d && d < now;
      var st = isPast ? ['off', 'Proběhlo'] : !e.published ? ['wait', 'Skryté'] : full ? ['bad', 'Vyprodáno'] : e.booking_enabled && e.price_czk ? ['ok', 'Rezervace běží'] : ['ok', 'Na webu'];
      return '<article class="evc' + (isPast ? ' past' : '') + '" data-id="' + e.id + '"><div class="evc-img"' + (e.cover_path ? ' style="background-image:url(' + media(e.cover_path) + ')"' : '') + '>' +
        (d ? '<span class="evc-d"><b>' + d.getDate() + '</b><span>' + MON[d.getMonth()] + '</span></span>' : '') + '<span class="chip ' + st[0] + ' evc-st">' + st[1] + '</span></div>' +
        '<div class="evc-b"><h3>' + esc(e.title) + '</h3><div class="evc-m">' + (d ? '<span>' + ic('cal') + d.toLocaleDateString('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' · ' + tm(d) + '</span>' : '') + (e.place ? '<span>' + ic('home') + esc(e.place) + '</span>' : '') + '</div>' +
        (cap ? '<div class="cap"><div class="cap-t"><span>' + n + ' z ' + cap + ' míst obsazeno</span><b>' + (cap - n > 0 ? (cap - n) + ' volných' : 'plno') + '</b></div><div class="cap-tr"><div class="cap-fl" style="width:' + Math.min(100, n / cap * 100) + '%"></div></div></div>' : '<div class="cap"><div class="cap-t"><span>' + n + ' rezervací</span><span class="mut">bez limitu míst</span></div></div>') + '</div>' +
        '<div class="evc-f"><span class="evc-p">' + (e.price_czk ? kc(e.price_czk) : '<span class="mut" style="font-size:.9rem">bez ceny</span>') + '</span><button class="b g evc-pp" type="button" data-ppl="' + e.id + '">' + ic('users') + 'Přihlášení' + (n ? ' · ' + n : '') + '</button></div></article>';
    };
    var tot = up.reduce(function (s, e) { return s + (sold[e.id] || 0); }, 0), money = up.reduce(function (s, e) { return s + (rev[e.id] || 0); }, 0);
    main.innerHTML = head('Semináře', up.length + ' nadcházejících termínů · ' + tot + ' rezervovaných míst · ' + kc(money), '<button class="b" id="add">' + ic('plus') + 'Nový termín</button>') +
      (up.length ? '<div class="evg">' + up.map(card).join('') + '</div>' : empty('cal', 'Zatím žádné nadcházející termíny. Přidejte první – na webu se objeví s cenou a tlačítkem pro rezervaci místa.')) +
      (past.length ? '<h3 class="evh">Proběhlé</h3><div class="evg">' + past.map(card).join('') + '</div>' : '');
    gsap.from($$('.cap-fl', main), { scaleX: 0, duration: 1.3, stagger: .08, delay: .35, ease: 'power3.out' });
    var openEd = function (ev) { var n = sold[ev.id] || 0;
      HPeditor.open(ev, { kind: 'event', sb: sb, toast: toast, slugify: slugify, after: function () { V.terminy().then(enter); },
        delWarn: n ? 'Na termín je přihlášeno ' + n + ' lidí. Peníze se automaticky nevrátí. Opravdu smazat?' : 'Smazat termín?' }); };
    main.onclick = function (e) {
      var pp = e.target.closest('[data-ppl]'); if (pp) return people(evs.find(function (x) { return x.id === pp.dataset.ppl; }));
      if (e.target.closest('#add')) return openEd({ published: true, booking_enabled: true, capacity: 12 });
      var c = e.target.closest('.evc'); if (c) openEd(evs.find(function (x) { return x.id === c.dataset.id; }));
    };
    function people(ev) {
      var ppl = bk.filter(function (x) { return x.event_id === ev.id; }), n = ppl.reduce(function (s, x) { return s + x.qty; }, 0);
      openDrawer('Přihlášení', '<div class="stack"><div><b style="font:400 1.3rem var(--s)">' + esc(ev.title) + '</b><p class="mut" style="margin:4px 0 0">' + (ev.starts_at ? new Date(ev.starts_at).toLocaleString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '') + ' · ' + n + (ev.capacity ? ' z ' + ev.capacity : '') + ' míst</p></div>' +
        (ppl.length ? '<div class="ppl">' + ppl.map(function (x) { var o = x.orders;
          return '<div class="ppl-r"><span class="ppl-a">' + esc(o.name.charAt(0)) + '</span><div><b>' + esc(o.name) + (x.qty > 1 ? ' <span class="mut">× ' + x.qty + '</span>' : '') + '</b><small><a href="mailto:' + esc(o.email) + '">' + esc(o.email) + '</a>' + (o.phone ? ' · ' + esc(o.phone) : '') + '</small>' + (o.note ? '<small>„' + esc(o.note) + '“</small>' : '') + '</div><span class="mut" style="font-size:.8rem">' + dts(o.paid_at) + '</span></div>'; }).join('') +
          '</div><button type="button" class="b g" id="ppcsv" style="justify-self:start">' + ic('dl') + 'Seznam do CSV</button>' : empty('users', 'Zatím se nikdo nepřihlásil.')) + '</div>', function (b) {
        gsap.from($$('.ppl-r', b), { x: 20, autoAlpha: 0, stagger: .05, delay: .3 });
        var c = $('#ppcsv', b); if (c) c.onclick = function () { var csv = 'jmeno;email;telefon;mist;poznamka\n' + ppl.map(function (x) { var o = x.orders; return [o.name, o.email, o.phone || '', x.qty, (o.note || '').replace(/;/g, ',')].join(';'); }).join('\n');
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); a.download = 'prihlaseni-' + slugify(ev.title) + '.csv'; a.click(); };
      });
    }
  };

  // ---------- TÉMATA SEMINÁŘŮ ----------
  // settings „topics“ = { v, items: [{ id, slug, name, sub, perex, text, points, place, who, img, gallery, quote, quote_by, show }], hidden: [slug] } – stránky z nich staví build5.py
  var TP_BUILT = [['pout-s-konem-2', 'Pouť s koněm 2'], ['vedoma-fyzioterapie-koni', 'Vědomá fyzioterapie koní'], ['komunikace-s-konmi', 'Komunikace s koňmi'], ['pet-roli-pastevce', '5 rolí pastevce'], ['asertivita-a-hranice', 'Asertivita a hranice'], ['somatopsychologie-uvolneni', 'Somatopsychologie koní: Uvolnění koně'], ['kurz-pro-lektory', 'Kurz pro lektory']];
  V.temata = async function () {
    var r = chk(await sb.from('settings').select('value').eq('key', 'topics').maybeSingle()), v0 = (r && r.value) || {}, items = v0.items || [], hidden = v0.hidden || [];
    async function store(msg) { chk(await sb.from('settings').upsert({ key: 'topics', value: { v: new Date().toISOString(), items: items, hidden: hidden } })); toast(msg || 'Uloženo – na webu do půl hodiny'); paint(); }
    function paint() {
      main.innerHTML = head('Témata seminářů', 'Každé téma má na webu svou stránku a řádek v přehledu Semináře. Změny se ukážou do půl hodiny.', '<button class="b" id="tpadd" type="button">' + ic('plus') + 'Přidat téma</button>') +
        '<div class="tm-l">' + items.map(function (t, i) {
          return '<article class="card tm-r' + (t.show === false ? ' off' : '') + '" data-i="' + i + '">' + (t.img ? '<span class="tm-r-im" style="background-image:url(\'' + esc(tmImg(t.img)) + '\')"></span>' : '<span class="tm-r-im q">' + ic('cal') + '</span>') +
            '<div class="tm-r-t"><p><b>' + esc(t.name) + '</b></p><small>' + esc(t.perex || t.sub || '') + '</small><div class="tm-r-ch">' + (t.show === false ? '<span class="chip off">Skryté</span>' : '<span class="chip ok">Na webu</span>') + '</div></div>' +
            '<div class="tm-r-a"><button class="ic-b" type="button" data-mv="-1" title="Posunout výš"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button><button class="ic-b" type="button" data-mv="1" title="Posunout níž"' + (i < items.length - 1 ? '' : ' disabled') + '>' + ic('down') + '</button><button class="b g" type="button" data-ed>Upravit</button><button class="ic-b" type="button" data-del title="Smazat">' + ic('trash') + '</button></div></article>';
        }).join('') + '</div><h3 style="margin:34px 0 6px">Původní témata</h3><p class="mut" style="margin-bottom:14px">Texty a fotky těchto témat upravíte v části <a href="visual.html">Upravit web</a>. Tady je můžete skrýt.</p><div class="card" style="padding:8px 20px">' +
        TP_BUILT.map(function (b) { return '<label class="sw full" style="padding:10px 0"><input type="checkbox" data-h="' + b[0] + '"' + (hidden.indexOf(b[0]) < 0 ? ' checked' : '') + '><i></i><span><b>' + b[1] + '</b></span></label>'; }).join('') + '</div>';
      $('#tpadd').onclick = function () { edit(-1); };
      $$('[data-h]', main).forEach(function (c) { c.onchange = function () { hidden = hidden.filter(function (x) { return x !== c.dataset.h; }); if (!c.checked) hidden.push(c.dataset.h); store(c.checked ? 'Téma bude zase na webu' : 'Téma je skryté'); }; });
      $$('.tm-r', main).forEach(function (el) { var i = +el.dataset.i;
        $('[data-ed]', el).onclick = function () { edit(i); };
        $('[data-del]', el).onclick = function () { if (!confirm('Smazat téma ' + items[i].name + '? Z webu zmizí.')) return; items.splice(i, 1); store('Smazáno'); };
        $$('[data-mv]', el).forEach(function (b) { b.onclick = function () { var j = i + +b.dataset.mv; if (j < 0 || j >= items.length) return; var x = items[i]; items[i] = items[j]; items[j] = x; store('Pořadí uloženo'); }; }); });
    }
    function edit(i) {
      var t = i >= 0 ? Object.assign({}, items[i]) : { id: 'tp' + Date.now().toString(36), name: '', show: true };
      var inp = function (k, l, ph, hint) { return '<label class="fl full"><span>' + l + (hint ? ' <small>' + hint + '</small>' : '') + '</span><input name="' + k + '" value="' + esc(t[k] || '') + '" placeholder="' + esc(ph || '') + '"></label>'; };
      var ta = function (k, l, hint, h) { return '<label class="fl full"><span>' + l + ' <small>' + hint + '</small></span><textarea name="' + k + '" style="min-height:' + h + 'px">' + esc(t[k] || '') + '</textarea></label>'; };
      openDrawer(i >= 0 ? 'Upravit téma' : 'Nové téma', '<form class="stack tm-f" novalidate>' + inp('name', 'Název tématu', 'např. Spojení') + inp('sub', 'Podtitul', 'např. Zážitkový seminář', '(nepovinné)') + ta('perex', 'Jedna věta do přehledu', '(ukáže se v seznamu témat)', 70) + ta('text', 'Text stránky', '– odstavce oddělte prázdným řádkem', 220) + ta('points', 'Co lidi čeká', '– každý bod na nový řádek, nepovinné', 110) +
        inp('place', 'Místo', 'např. Beroun nebo Líšnice') + inp('who', 'Kdo seminář vede', 'MVDr. Helena Pokorová') + ta('quote', 'Zpětná vazba účastníka', '(nepovinné)', 90) + inp('quote_by', 'Podpis pod zpětnou vazbu', 'např. Bára') +
        '<div class="fl full"><span>Fotka</span><div class="tm-ph-e"><span class="dz"><input type="file" accept="image/*" id="tpfile"><span class="dz-th" id="tpth"' + (t.img ? ' style="background-image:url(\'' + esc(tmImg(t.img)) + '\')"' : '') + '>' + (t.img ? '' : ic('img')) + '</span><span class="dz-t"><b id="tplb">' + (t.img ? 'Nahrát jinou fotku' : 'Vybrat nebo přetáhnout fotku') + '</b><small>JPG, PNG nebo WebP, zmenší se sama</small></span></span></div></div>' +
        '<label class="sw full"><input type="checkbox" name="show"' + (t.show !== false ? ' checked' : '') + '><i></i><span><b>Zobrazit na webu</b></span></label><div class="dr-ft"><button class="b" type="submit">' + (i >= 0 ? 'Uložit změny' : 'Přidat téma') + '</button></div></form>', function (b) {
          var f = $('form', b);
          $('#tpfile', b).onchange = async function () { var file = this.files[0]; if (!file) return; if (!/^image\//.test(file.type)) return toast('Tohle není obrázek', true); $('#tplb', b).textContent = 'Nahrávám…';
            var path = 'site/' + Date.now() + '-tema.webp', up = await sb.storage.from('media').upload(path, await tmShrink(file), { contentType: 'image/webp', cacheControl: '31536000' });
            if (up.error) { $('#tplb', b).textContent = 'Vybrat fotku'; return toast('Nahrání se nepovedlo: ' + up.error.message, true); } t.img = media(path); $('#tpth', b).style.backgroundImage = 'url(\'' + t.img + '\')'; $('#tpth', b).innerHTML = ''; $('#tplb', b).textContent = 'Nahrát jinou fotku'; };
          f.onsubmit = async function (e) { e.preventDefault(); ['name', 'sub', 'perex', 'text', 'points', 'place', 'who', 'quote', 'quote_by'].forEach(function (k) { t[k] = f[k].value.replace(/\r/g, '').trim(); }); t.show = f.show.checked;
            if (!t.name) return toast('Napište název tématu', true); if (!t.text && !t.perex) return toast('Napište aspoň pár vět', true); if (!t.slug) t.slug = slugify(t.name);
            if (items.some(function (x, k) { return k !== i && x.slug === t.slug; }) || TP_BUILT.some(function (x) { return x[0] === t.slug; })) return toast('Téma s tímto názvem už existuje', true);
            if (i >= 0) items[i] = t; else items.push(t); closeDrawer(); await store(i >= 0 ? 'Téma uloženo – na webu do půl hodiny' : 'Téma přidáno – na webu do půl hodiny'); };
        });
    }
    paint();
  };

  // ---------- NEWSLETTER ----------
  V.newsletter = async function () {
    var R = await Promise.all([sb.from('newsletters').select('id,subject,preheader,status,recipients,failed,sent_at,updated_at,audience,blocks,style').order('created_at', { ascending: false }),
      sb.from('subscribers').select('source').is('unsubscribed_at', null), sb.from('settings').select('value').eq('key', 'owner_email').maybeSingle(), sb.auth.getUser()]);
    var list = chk(R[0]), subs = chk(R[1]), counts = { all: subs.length, test: 0, web: 0, eshop: 0, klienti: 0 }; subs.forEach(function (x) { counts[x.source] = (counts[x.source] || 0) + 1; });
    var testTo = (R[2].data && R[2].data.value) || ((R[3].data || {}).user || {}).email || '';
    var sent = list.filter(function (x) { return x.status === 'sent'; }), tot = sent.reduce(function (s, x) { return s + (x.recipients || 0); }, 0);
    main.innerHTML = head('Newsletter', counts.all + ' odběratelů · ' + sent.length + ' odeslaných e-mailů · ' + tot + ' doručení celkem', '<button class="b" id="addnl">' + ic('plus') + 'Nový e-mail</button>') +
      '<div class="kp nlk">' + [['users', 'Všichni odběratelé', counts.all], ['quiz', 'Z online testů', counts.test], ['home', 'Z formuláře na webu', counts.web], ['users', 'Moji klienti', counts.klienti]].map(function (k) { return '<div class="card kpi"><span class="kpi-ic">' + ic(k[0]) + '</span><span>' + k[1] + '</span><b>' + k[2] + '</b></div>'; }).join('') + '</div>' +
      '<div class="rows">' + (list.map(function (n) { var st = n.status === 'sent' ? ['ok', 'Odesláno ' + dts(n.sent_at)] : n.status === 'sending' ? ['wait', 'Odesílá se po částech' + (n.recipients ? ' · zatím ' + n.recipients : '')] : ['off', 'Koncept'];
        return '<div class="rw" data-id="' + n.id + '"><span class="rw-th nl-th">' + ic('doc') + '</span><div class="rw-m"><b>' + esc(n.subject || 'Bez předmětu') + '</b><span>' + esc(n.preheader || ((n.blocks || []).length + ' bloků · upraveno ' + dts(n.updated_at))) + '</span></div><div class="rw-r">' +
          (n.status === 'sent' ? '<span class="mut" style="font-size:.84rem">' + n.recipients + ' příjemců</span>' : '') + '<span class="chip ' + st[0] + '">' + st[1] + '</span>' + ic('chev', 'chev') + '</div></div>'; }).join('') ||
        empty('doc', 'Zatím žádné e-maily. Klikněte na „Nový e-mail“ – poskládáte ho z bloků stejně jako článek na blog.')) + '</div>' +
      '<p class="mut" style="font-size:.82rem;margin-top:18px">Větší rozesílka odchází po částech, nejvýš 80 e-mailů denně, další den pokračuje sama. Každý e-mail obsahuje odkaz na odhlášení.</p>';
    var call = async function (action, body) { var t = (await sb.auth.getSession()).data.session.access_token;
      var r = await fetch(HP.url + '/functions/v1/newsletter-send', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t, apikey: HP.key }, body: JSON.stringify(Object.assign({ action: action }, body)) });
      return r.json().catch(function () { return {}; }); };
    var openEd = function (n) { HPeditor.open(n, { kind: 'newsletter', sb: sb, toast: toast, slugify: slugify, counts: counts, testTo: testTo, call: call, after: function () { V.newsletter().then(enter); } }); };
    main.onclick = function (e) {
      if (e.target.closest('#addnl')) return openEd({ audience: 'all', style: { font: 'sans' }, blocks: [{ type: 'paragraph', html: 'Dobrý den,' }, { type: 'paragraph', html: '' }] });
      var rw = e.target.closest('.rw'); if (rw) openEd(list.find(function (x) { return x.id === rw.dataset.id; }));
    };
  };

  // ---------- OSLOVENÍ KLUBŮ: kampaň, trychtýř, pipeline (drag & drop), detail kontaktu ----------
  var OS = { new: ['Nové', '#8A8472'], sent: ['Osloveno', '#5A6C85'], opened: ['Otevřeno', '#5A6C85'], clicked: ['Kliknuto', '#5A6C85'], replied: ['Odpověděl', '#C4892F'], interested: ['Zájem', '#7D8B67'], won: ['Objednávka', '#2D3829'], declined: ['Nezájem', '#B33A2A'], unsubscribed: ['Odhlásil', '#B33A2A'], bounced: ['Nedoručeno', '#B33A2A'] };
  var COLS = [['new', 'Nové', ['new']], ['sent', 'Osloveno', ['sent', 'opened', 'clicked']], ['replied', 'Odpověděl', ['replied']], ['interested', 'Zájem', ['interested']], ['won', 'Objednávka', ['won']], ['declined', 'Bez zájmu', ['declined', 'unsubscribed', 'bounced']]];
  var EV = { sent: 'Odeslán e-mail', opened: 'Otevřel e-mail', clicked: 'Klikl na odkaz', unsubscribed: 'Odhlásil se', error: 'Chyba odeslání', status: 'Změna stavu', note: 'Poznámka' };
  var oCall = async function (body) { var t = (await sb.auth.getSession()).data.session.access_token;
    return fetch(HP.url + '/functions/v1/outreach', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t, apikey: HP.key }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).catch(function () { return {}; }); };
  V.osloveni = async function () {
    var R = await Promise.all([sb.from('outreach_contacts').select('*').order('updated_at', { ascending: false }).limit(3000), sb.from('outreach_campaign').select('*').eq('id', 1).single(), oCall({ action: 'preview' })]);
    var C = chk(R[0]), K = chk(R[1]), quota = R[2].quota || K.daily_limit;
    var G = [['todo', 'Čekají na oslovení', ['new'], 'Klubům jsem zatím nenapsala.'], ['sent', 'Oslovené', ['sent', 'opened', 'clicked'], 'E-mail odešel, čekám na odpověď.'],
      ['replied', 'Odpověděli', ['replied'], 'Ozvali se – rozhodněte, jestli mají zájem.'], ['int', 'Mají zájem', ['interested'], 'Domluvte termín ošetření nebo semináře.'],
      ['won', 'Domluveno', ['won'], 'Hotovo – máte zakázku.'], ['no', 'Bez zájmu', ['declined', 'unsubscribed', 'bounced'], 'Těm už nic neposílám.']];
    var grp = function (c) { return G.find(function (g) { return g[2].indexOf(c.status) > -1; })[0]; };
    var cnt = {}; G.forEach(function (g) { cnt[g[0]] = 0; }); C.forEach(function (c) { cnt[grp(c)]++; });
    var reached = C.length - cnt.todo - C.filter(function (c) { return c.status === 'declined' && !c.step; }).length, read = C.filter(function (c) { return c.opened_at || c.clicked_at; }).length;
    var answered = cnt.replied + cnt.int + cnt.won + C.filter(function (c) { return c.status === 'declined' && c.replied_at; }).length;
    var todayN = C.filter(function (c) { return c.sent_at && new Date(c.sent_at).toDateString() === new Date().toDateString(); }).length;
    var tab = (location.hash.split('/')[1]) || (cnt.replied ? 'replied' : cnt.int ? 'int' : 'todo');
    var hero = K.active
      ? '<b>Oslovování běží.</b> Dnes odešlo ' + todayN + ' z ' + quota + ' e-mailů. Posílám je sama postupně v pracovní dny mezi ' + K.hour_from + ' a ' + K.hour_to + ' hodinou – nemusíte nic dělat, jen odpovídat klubům, které se ozvou.'
      : '<b>Oslovování je pozastavené.</b> Až budete spokojená s textem e-mailu, zapněte ho tlačítkem vpravo. E-maily pak odcházejí samy, postupně a v malém množství, aby nevypadaly jako hromadná pošta.';
    main.innerHTML =
      '<header class="vh"><div class="vh-t"><h1>Oslovení klubů a stájí</h1><p>Jezdecké kluby a stáje dostanou od Vás krátké představení e-mailem. Tady vidíte, kdo už ho dostal a kdo se ozval.</p></div></header>' +
      '<section class="oh ' + (K.active ? 'on' : '') + '"><span class="oh-dot"></span><p>' + hero + '</p><button class="b oh-b" id="oact">' + (K.active ? 'Pozastavit' : 'Spustit oslovování') + '</button></section>' +
      '<div class="ob2"><button class="b g" id="oedit">' + ic('pen') + 'Upravit text e-mailu</button><button class="b g" id="oprev">' + ic('eye') + 'Jak e-mail vypadá</button><button class="b g" id="otest">Poslat si zkoušku</button><button class="b g" id="oimp">' + ic('plus') + 'Přidat kluby</button></div>' +
      '<div class="op"><div class="op-t"><span>Oslovila jste <b>' + reached + '</b> z <b>' + C.length + '</b> klubů</span><span class="mut">' + (C.length ? Math.round(reached / C.length * 100) : 0) + ' %</span></div><div class="op-tr"><i style="width:' + (C.length ? reached / C.length * 100 : 0) + '%"></i></div></div>' +
      '<div class="os4">' + [['Napsala jsem', reached, 'klubům odešel e-mail'], ['Přečetli si', read, 'otevřeli e-mail (orientačně)'], ['Odpověděli', answered, 'ozvali se zpátky'], ['Domluveno', cnt.won, 'ošetření nebo seminář']].map(function (x, i) {
        return '<div class="os4-c"><span class="os4-n">' + (i + 1) + '</span><b data-k="' + x[1] + '">0</b><span class="os4-l">' + x[0] + '</span><small>' + x[2] + '</small></div>'; }).join('<span class="os4-a">→</span>') + '</div>' +
      (cnt.replied ? '<section class="oa"><b>' + cnt.replied + (cnt.replied === 1 ? ' klub se ozval' : ' kluby se ozvaly') + '</b> – mrkněte do e-mailu a tady označte, jestli mají zájem.<button class="lnk" data-tab="replied">Zobrazit →</button></section>' : '') +
      '<div class="ot"><nav class="ot-n"><span class="ot-i"></span>' + G.map(function (g) { return '<button type="button" data-tab="' + g[0] + '"' + (g[0] === tab ? ' class="on"' : '') + '>' + g[1] + '<b>' + cnt[g[0]] + '</b></button>'; }).join('') + '</nav>' +
      '<div class="ot-h"><p class="mut" id="ohint"></p><label class="search">' + ic('search') + '<input type="search" id="oq" placeholder="Hledat klub nebo město"></label></div><div class="ol" id="ol"></div></div>';
    $$('[data-k]', main).forEach(function (x) { countUp(x, +x.dataset.k); });
    gsap.from($('.op-tr i', main), { width: 0, duration: 1.4, delay: .3, ease: 'expo.out' });
    gsap.from($$('.os4-c', main), { y: 20, autoAlpha: 0, stagger: .08, duration: .8, delay: .1, ease: 'expo.out' });
    var ACT = { todo: [['declined', 'Neoslovovat']], sent: [['replied', 'Odpověděli']], replied: [['interested', 'Mají zájem', 1], ['declined', 'Nemají zájem']], int: [['won', 'Domluveno', 1], ['declined', 'Nemají zájem']], won: [], no: [['new', 'Vrátit mezi neoslovené']] };
    var ago = function (d) { if (!d) return ''; var n = Math.floor((Date.now() - new Date(d)) / 864e5); return n <= 0 ? 'dnes' : n === 1 ? 'včera' : 'před ' + n + ' dny'; };
    function row(c) {
      var g = grp(c), info = g === 'todo' ? '' : g === 'sent' ? 'Napsala jsem ' + ago(c.sent_at) + (c.opened_at || c.clicked_at ? ' · <span class="ok-t">přečetli si ho</span>' : '') + (c.step === 2 ? ' · poslána i připomínka' : '') :
        g === 'replied' ? 'Odpověděli ' + ago(c.replied_at || c.updated_at) : g === 'won' ? (c.value_czk ? kc(c.value_czk) : 'domluveno') : g === 'no' ? OS[c.status][0] : 'zájem ' + ago(c.updated_at);
      return '<div class="or" data-id="' + c.id + '"><div class="or-m"><b>' + esc(c.name) + '</b><span>' + esc(c.city || '') + (info ? ' · ' + info : '') + (c.notes ? ' · <i>„' + esc(c.notes.slice(0, 60)) + '“</i>' : '') + '</span></div>' +
        '<div class="or-a">' + ACT[g].map(function (a) { return '<button type="button" class="b' + (a[2] ? '' : ' g') + '" data-to="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '<button type="button" class="ic-b" data-open title="Detail">' + ic('chev') + '</button></div></div>';
    }
    function list(anim) {
      var g = G.find(function (x) { return x[0] === tab; }), q = ($('#oq', main).value || '').toLowerCase();
      var L = C.filter(function (c) { return grp(c) === tab && (!q || (c.name + ' ' + (c.city || '')).toLowerCase().indexOf(q) > -1); });
      $('#ohint', main).textContent = g[3]; $('#ol', main).innerHTML = L.slice(0, 150).map(row).join('') + (L.length > 150 ? '<p class="mut ol-m">a dalších ' + (L.length - 150) + ' – použijte hledání</p>' : '') + (L.length ? '' : '<div class="empty">' + ic('users') + '<p>Tady zatím nikdo není.</p></div>');
      var on = $('.ot-n button.on', main); gsap.to($('.ot-i', main), { x: on.offsetLeft, width: on.offsetWidth, duration: anim === 'first' ? 0 : .5, ease: 'expo.out' });
      if (anim) gsap.from($$('.or', main).slice(0, 20), { y: 12, autoAlpha: 0, stagger: .02, duration: .45, ease: 'expo.out', clearProps: 'all' });
    }
    setTimeout(function () { list('first'); }, 30); $('#oq', main).oninput = function () { list(); };
    async function setStatus(c, to) {
      var up = { status: to, updated_at: new Date().toISOString() }; if (to === 'replied' && !c.replied_at) up.replied_at = up.updated_at;
      Object.assign(c, up); chk(await sb.from('outreach_contacts').update(up).eq('id', c.id)); await sb.from('outreach_events').insert({ contact_id: c.id, type: 'status', meta: { to: to } });
    }
    main.onclick = async function (e) {
      var t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; $$('.ot-n button', main).forEach(function (x) { x.classList.toggle('on', x.dataset.tab === tab); }); list(true); if (!t.closest('.ot-n')) $('.ot', main).scrollIntoView({ behavior: 'smooth' }); return; }
      var r = e.target.closest('.or'), to = e.target.closest('[data-to]');
      if (r && to) { var c = C.find(function (x) { return x.id === r.dataset.id; });
        if (to.dataset.to === 'won') { var v = prompt('Domluveno! Kolik zakázka zhruba dělá? (Kč, nepovinné)', ''); if (v === null) return; if (+v) { c.value_czk = +v; await sb.from('outreach_contacts').update({ value_czk: +v }).eq('id', c.id); } }
        await setStatus(c, to.dataset.to); toast(c.name + ' → ' + OS[to.dataset.to][0]);
        gsap.to(r, { x: 40, autoAlpha: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginBottom: 0, duration: .45, ease: 'power3.in', onComplete: function () { V.osloveni().then(function () { list(); }); } }); return; }
      if (r) return detail(C.find(function (x) { return x.id === r.dataset.id; }));
      if (e.target.closest('#oact')) {
        if (!K.active && !confirm('Spustit oslovování?\n\nE-maily začnou odcházet samy – nejdřív ' + K.daily_limit + ' denně, postupně víc. Kdykoli to můžete pozastavit.')) return;
        chk(await sb.from('outreach_campaign').update({ active: !K.active, started_at: !K.active && !K.started_at ? new Date().toISOString() : K.started_at, updated_at: new Date().toISOString() }).eq('id', 1));
        toast(!K.active ? 'Oslovování běží' : 'Oslovování pozastaveno'); return V.osloveni().then(enter); }
      if (e.target.closest('#oedit')) return edit();
      if (e.target.closest('#oimp')) return imp();
      if (e.target.closest('#oprev')) { var pv = await oCall({ action: 'preview' }); return openDrawer('Takhle e-mail uvidí klub', '<p class="mut" style="margin:0 0 4px">Předmět</p><p style="margin:0 0 16px;font-size:1.05rem"><b>' + esc(pv.subject || '') + '</b></p><div class="opv">' + (pv.html || '') + '</div><p class="mut" style="font-size:.84rem">Místo „Jezdecký klub Ukázka“ a „Berouna“ se u každého doplní jeho název a město.</p>'); }
      if (e.target.closest('#otest')) { var em = prompt('Na jaký e-mail Vám mám poslat zkoušku?', K.reply_to || ''); if (!em) return; var r2 = await oCall({ action: 'test', to: em }); return toast(r2.ok ? 'Zkouška je na cestě do ' + em : 'Nepodařilo se odeslat', !r2.ok); }
    };
    function detail(c) {
      openDrawer(c.name, '<div class="stack"><div class="od-i">' + [['Město', esc(c.city || '')], ['E-mail', '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>'], ['Telefon', c.phone ? '<a href="tel:' + esc(c.phone) + '">' + esc(c.phone) + '</a>' : ''], ['Web', c.web ? '<a href="' + esc(c.web) + '" target="_blank">' + esc(c.web.replace(/^https?:\/\/(www\.)?/, '')) + '</a>' : '']].filter(function (x) { return x[1]; }).map(function (x) { return '<div><span>' + x[0] + '</span>' + x[1] + '</div>'; }).join('') + '</div>' +
        '<div class="fl"><span>Jak to s nimi vypadá?</span><div class="chips2">' + [['new', 'Ještě nenapsáno'], ['sent', 'Napsala jsem'], ['replied', 'Odpověděli'], ['interested', 'Mají zájem'], ['won', 'Domluveno'], ['declined', 'Nemají zájem']].map(function (x) { return '<button type="button" data-st="' + x[0] + '"' + (grp(c) === grp({ status: x[0] }) ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<label class="fl"><span>Poznámka pro Vás</span><textarea id="odn" placeholder="Např. chtějí seminář na jaře, zavolat paní Novákové…">' + esc(c.notes || '') + '</textarea></label>' +
        '<label class="fl"><span>Kolik zakázka dělá (Kč)</span><input type="number" id="odv" value="' + (c.value_czk || '') + '" placeholder="nepovinné"></label><button class="b" id="ods" style="justify-self:start">Uložit</button>' +
        '<div class="fl"><span>Co se dělo</span><ol class="tl" id="otl"><li class="mut">Načítám…</li></ol></div></div>', async function (b) {
        b.onclick = async function (e) { var st = e.target.closest('[data-st]'); if (st) { await setStatus(c, st.dataset.st); $$('[data-st]', b).forEach(function (x) { x.classList.toggle('on', x === st); }); toast('Uloženo'); }
          if (e.target.closest('#ods')) { var up = { notes: $('#odn', b).value.trim() || null, value_czk: +$('#odv', b).value || null, updated_at: new Date().toISOString() }; Object.assign(c, up); chk(await sb.from('outreach_contacts').update(up).eq('id', c.id)); toast('Uloženo'); } };
        var W = { sent: function (m) { return m && m.step === 2 ? 'Poslala jsem připomínku' : 'Poslala jsem e-mail'; }, opened: function () { return 'Přečetli si e-mail'; }, clicked: function () { return 'Klikli na odkaz v e-mailu'; }, unsubscribed: function () { return 'Nechtějí další e-maily'; },
          error: function () { return 'E-mail se nepodařilo doručit'; }, status: function (m) { return 'Označeno: ' + (OS[m && m.to] || ['?'])[0]; } };
        var ev = chk(await sb.from('outreach_events').select('type,meta,created_at').eq('contact_id', c.id).order('created_at', { ascending: false }).limit(50));
        $('#otl', b).innerHTML = ev.map(function (x) { return '<li><i></i><b>' + (W[x.type] ? W[x.type](x.meta) : x.type) + '</b><span>' + dtl(x.created_at) + '</span></li>'; }).join('') + '<li><i></i><b>Přidán do seznamu</b><span>' + dtl(c.created_at) + '</span></li>';
        gsap.from($$('#otl li', b), { x: 14, autoAlpha: 0, stagger: .04, duration: .5, ease: 'expo.out' });
      });
    }
    function edit() {
      var prev = function (t) { return esc(String(t || '').replace(/\{\{nazev\}\}/g, 'Jezdecký klub Podkova').replace(/\{\{mesto\}\}/g, 'Berouna')).split(/\n\s*\n/).map(function (x) { return '<p>' + x.replace(/\n/g, '<br>') + '</p>'; }).join(''); };
      var ins = '<div class="oins"><span>Vložit:</span><button type="button" data-ins="{{nazev}}">název klubu</button><button type="button" data-ins="{{mesto}}">město</button></div>';
      openDrawer('Text e-mailu pro kluby', '<form class="stack" id="okf">' +
        '<div class="fl"><span>Předmět</span><input data-k="subject" value="' + esc(K.subject || '') + '"></div>' +
        '<div class="fl"><span>Co klubům napíšete</span>' + ins + '<textarea data-k="body" style="min-height:280px">' + esc(K.body || '') + '</textarea></div>' +
        '<div class="fl"><span>Takhle to klub uvidí</span><div class="opv" id="olp">' + prev(K.body) + '</div></div>' +
        '<label class="sw"><input type="checkbox" id="ofu"' + (K.followup_body ? ' checked' : '') + '><i></i>Když neodpoví, po ' + K.followup_days + ' dnech jim pošlu krátkou připomínku</label>' +
        '<div class="fl" id="ofb"' + (K.followup_body ? '' : ' hidden') + '><span>Text připomínky</span><textarea data-k="followup_body" style="min-height:140px">' + esc(K.followup_body || '') + '</textarea></div>' +
        '<label class="fl"><span>Odpovědi Vám přijdou na</span><input data-k="reply_to" type="email" value="' + esc(K.reply_to || '') + '"></label>' +
        '<details class="oadv"><summary>Pokročilé nastavení</summary><div class="grid2">' + [['daily_limit', 'Kolik e-mailů denně na začátku'], ['ramp', 'O kolik přidat každé 2 dny'], ['max_daily', 'Nejvýš e-mailů denně'], ['followup_days', 'Připomínka po kolika dnech'], ['hour_from', 'Posílat od (hodin)'], ['hour_to', 'Posílat do (hodin)']].map(function (x) { return '<label class="fl"><span>' + x[1] + '</span><input type="number" data-k="' + x[0] + '" value="' + K[x[0]] + '"></label>'; }).join('') +
        '<label class="fl full"><span>Jméno odesílatele</span><input data-k="from_name" value="' + esc(K.from_name || '') + '"></label><label class="fl full"><span>Předmět připomínky</span><input data-k="followup_subject" value="' + esc(K.followup_subject || '') + '"></label></div></details>' +
        '<div class="dr-ft"><button class="b">Uložit text</button></div></form>', function (b) {
        var ta = $('[data-k=body]', b), lp = $('#olp', b);
        ta.oninput = function () { lp.innerHTML = prev(ta.value); };
        b.onclick = function (e) { var i = e.target.closest('[data-ins]'); if (i) { var p0 = ta.selectionStart; ta.setRangeText(i.dataset.ins, p0, ta.selectionEnd, 'end'); ta.focus(); ta.oninput(); } };
        $('#ofu', b).onchange = function () { $('#ofb', b).hidden = !this.checked; };
        $('#okf', b).onsubmit = async function (e) { e.preventDefault(); var up = { updated_at: new Date().toISOString() };
          $$('[data-k]', b).forEach(function (x) { up[x.dataset.k] = x.type === 'number' ? +x.value : x.value.trim() || null; }); if (!$('#ofu', b).checked) up.followup_body = null;
          chk(await sb.from('outreach_campaign').update(up).eq('id', 1)); closeDrawer(); toast('Text uložen'); V.osloveni().then(enter); };
      });
    }
    function imp() {
      openDrawer('Přidat kluby', '<form class="stack" id="oif"><p class="mut" style="margin:0">Vyplňte klub, nebo jich vložte víc najednou – každý na nový řádek ve tvaru <b>název; e-mail; město</b>.</p>' +
        '<div class="grid2"><label class="fl full"><span>Název klubu nebo stáje</span><input id="oin"></label><label class="fl"><span>E-mail</span><input id="oie" type="email"></label><label class="fl"><span>Město</span><input id="oic"></label></div>' +
        '<details class="oadv"><summary>Vložit víc klubů najednou</summary><textarea id="oit" style="min-height:160px" placeholder="Jezdecký klub Podkova; info@jkpodkova.cz; Beroun"></textarea></details><div class="dr-ft"><button class="b">Přidat</button></div></form>', function (b) {
        $('#oif', b).onsubmit = async function (e) { e.preventDefault();
          var rows = $('#oit', b).value.split('\n').concat([$('#oin', b).value + ';' + $('#oie', b).value + ';' + $('#oic', b).value]).map(function (l) { var x = l.split(/[;\t]/).map(function (y) { return y.trim(); });
            return /\S+@\S+\.\S+/.test(x[1] || '') ? { name: x[0] || x[1], email: x[1].toLowerCase(), city: x[2] || null, source: 'ručně', segment: 'jezdecký klub / stáj' } : null; }).filter(Boolean);
          if (!rows.length) return toast('Vyplňte prosím aspoň název a e-mail', true);
          chk(await sb.from('outreach_contacts').upsert(rows, { onConflict: 'email', ignoreDuplicates: true })); closeDrawer(); toast(rows.length === 1 ? 'Klub přidán' : 'Přidáno ' + rows.length + ' klubů'); V.osloveni().then(enter); };
      });
    }
  };

  // ---------- NASTAVENÍ ----------
  // ---------- zpětné vazby (22. 12. 2026) ----------
  // settings „testimonials“ = { v: čas uložení, items: [{ id, text, name, about, img, chat, chat_title, home, show }] }
  // web (build5.py + tm.js) je ukazuje na úvodu (home) a na stránce Zpětné vazby (show); pořadí = pořadí v seznamu.
  var TM_KEY = 'testimonials';
  function tmImg(p) { return !p ? '' : /^https?:/.test(p) ? p : '../' + p; }
  function tmShrink(file) {   // max 1600 px, WebP
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(function (b) { ok(b || file); }, 'image/webp', .85); }; im.onerror = function () { ok(file); }; im.src = URL.createObjectURL(file);
    });
  }
  V['zpetne-vazby'] = async function () {
    var r = chk(await sb.from('settings').select('value').eq('key', TM_KEY).maybeSingle());
    var D = r && r.value && Array.isArray(r.value.items) ? r.value : { v: '', items: [] }, items = D.items;
    async function store(msg) {
      D = { v: new Date().toISOString(), items: items };
      chk(await sb.from('settings').upsert({ key: TM_KEY, value: D }));
      toast(msg || 'Uloženo – na webu hned'); paint();
    }
    function row(t, i) {
      var ex = String(t.text || '').replace(/\s+/g, ' ').trim(); if (ex.length > 240) ex = ex.slice(0, 239) + '…';
      return '<article class="card tm-r' + (t.show === false ? ' off' : '') + '" data-i="' + i + '">' + (t.img ? '<span class="tm-r-im" style="background-image:url(\'' + esc(tmImg(t.img)) + '\')"></span>' : '<span class="tm-r-im q">' + ic('quote') + '</span>') +
        '<div class="tm-r-t"><p>„' + esc(ex) + '“</p><small><b>' + esc(t.name || '') + '</b>' + (t.about ? ' · ' + esc(t.about) : '') + '</small>' +
        '<div class="tm-r-ch">' + (t.show === false ? '<span class="chip off">Skrytá – na webu není</span>' : '<span class="chip ok">Na webu</span>') + (t.show !== false && t.home !== false ? '<span class="chip ok">Na úvodu</span>' : '') + (t.chat ? '<span class="chip">Jako zpráva</span>' : '') + '</div></div>' +
        '<div class="tm-r-a"><button class="ic-b" type="button" data-mv="-1" title="Posunout výš"' + (i ? '' : ' disabled') + '>' + ic('up') + '</button><button class="ic-b" type="button" data-mv="1" title="Posunout níž"' + (i < items.length - 1 ? '' : ' disabled') + '>' + ic('down') + '</button>' +
        '<button class="b g" type="button" data-ed>Upravit</button><button class="ic-b" type="button" data-del title="Smazat">' + ic('trash') + '</button></div></article>';
    }
    function paint() {
      var nh = items.filter(function (t) { return t.show !== false && t.home !== false; }).length;
      main.innerHTML = head('Zpětné vazby', items.length ? items.length + ' na webu · ' + nh + ' na úvodní stránce. Pořadí změníte šipkami.' : 'Co o seminářích a ošetření píšou lidé', '<button class="b" id="tmadd" type="button">' + ic('plus') + 'Přidat zpětnou vazbu</button>') +
        (items.length ? '<div class="tm-l">' + items.map(row).join('') + '</div>' : empty('quote', 'Zatím tu nic není. Přidejte první zpětnou vazbu.')) +
        '<p class="mut tm-tip">Uložené změny se na webu ukážou hned. Na úvodu jsou zpětné vazby s volbou „Na úvodu“, na stránce <a href="../zpetne-vazby.html" target="_blank">Zpětné vazby</a> všechny, které nejsou skryté.</p>';
      $('#tmadd').onclick = function () { edit(-1); };
      $$('.tm-r', main).forEach(function (el) {
        var i = +el.dataset.i;
        $('[data-ed]', el).onclick = function () { edit(i); };
        $('[data-del]', el).onclick = async function () { if (!confirm('Smazat zpětnou vazbu od ' + (items[i].name || '') + '? Z webu zmizí.')) return; items.splice(i, 1); await store('Smazáno'); };
        $$('[data-mv]', el).forEach(function (b) { b.onclick = async function () { var j = i + +b.dataset.mv; if (j < 0 || j >= items.length) return; var x = items[i]; items[i] = items[j]; items[j] = x; await store('Pořadí uloženo'); }; });
      });
    }
    function edit(i) {
      var t = i >= 0 ? Object.assign({}, items[i]) : { id: 'tm' + Date.now().toString(36), text: '', name: '', about: '', img: '', chat: false, chat_title: '', home: true, show: true };
      var sw = function (k, l, hint, on) { return '<label class="sw full"><input type="checkbox" name="' + k + '"' + (on ? ' checked' : '') + '><i></i><span><b>' + l + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</span></label>'; };
      openDrawer(i >= 0 ? 'Upravit zpětnou vazbu' : 'Nová zpětná vazba', '<form class="stack tm-f" novalidate>' +
        '<label class="fl full"><span>Text zpětné vazby <small>– odstavce oddělte prázdným řádkem</small></span><textarea name="text" style="min-height:190px" placeholder="Sem vložte, co Vám napsali…">' + esc(t.text) + '</textarea></label>' +
        '<div class="grid2"><label class="fl"><span>Jméno</span><input name="name" value="' + esc(t.name) + '" placeholder="např. Jana + Bella"></label>' +
        '<label class="fl"><span>Seminář nebo ošetření <small>(nepovinné)</small></span><input name="about" value="' + esc(t.about) + '" list="tm-ab" placeholder="např. seminář Komunikace s koňmi"></label></div>' +
        '<datalist id="tm-ab"><option value="po chiropraxi"><option value="seminář Komunikace s koňmi"><option value="seminář Somatopsychologie koní"><option value="seminář Tanec s koněm"><option value="seminář Vědomá fyzioterapie koní"><option value="seminář 5 rolí pastevce"><option value="seminář Asertivita a hranice"><option value="Pouť s koněm"><option value="online konzultace"></datalist>' +
        '<div class="fl full"><span>Fotka <small>(nepovinné – jen se svolením)</small></span><div class="tm-ph-e"><span class="dz"><input type="file" accept="image/*" id="tmfile"><span class="dz-th" id="tmth"' + (t.img ? ' style="background-image:url(\'' + esc(tmImg(t.img)) + '\')"' : '') + '>' + (t.img ? '' : ic('img')) + '</span><span class="dz-t"><b id="tmlb">' + (t.img ? 'Nahrát jinou fotku' : 'Vybrat nebo přetáhnout fotku') + '</b><small>JPG, PNG nebo WebP – zmenší se samo</small></span></span>' +
        '<button class="lnk" type="button" id="tmnoimg"' + (t.img ? '' : ' hidden') + '>Odebrat fotku</button></div></div>' +
        sw('show', 'Zobrazit na webu', 'Vypnuté = schovaná, nikde se neukazuje.', t.show !== false) +
        sw('home', 'Zobrazit i na úvodní stránce', 'V sekci „Co píšou lidé“ na úvodu.', t.home !== false) +
        sw('chat', 'Zobrazit jako zprávu z chatu', 'Pro zpětné vazby z Messengeru nebo WhatsAppu – každý odstavec bude jedna bublina.', !!t.chat) +
        '<label class="fl full tm-cht"' + (t.chat ? '' : ' hidden') + '><span>Název chatu nebo skupiny</span><input name="chat_title" value="' + esc(t.chat_title || '') + '" placeholder="např. Nebřichačky"></label>' +
        '<div class="dr-ft">' + (i >= 0 ? '<button class="b g" type="button" id="tmdel">Smazat</button>' : '') + '<button class="b" type="submit">' + (i >= 0 ? 'Uložit změny' : 'Přidat na web') + '</button></div></form>',
        function (b) {
          var f = $('form', b);
          f.chat.onchange = function () { $('.tm-cht', b).hidden = !this.checked; };
          $('#tmfile', b).onchange = async function () {
            var file = this.files[0]; if (!file) return;
            if (!/^image\//.test(file.type)) return toast('Tohle není obrázek', true);
            $('#tmlb', b).textContent = 'Nahrávám…';
            var blob = await tmShrink(file), path = 'site/' + Date.now() + '-zpetna-vazba.webp';
            var up = await sb.storage.from('media').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
            if (up.error) { $('#tmlb', b).textContent = 'Vybrat nebo přetáhnout fotku'; return toast('Nahrání se nepovedlo: ' + up.error.message, true); }
            t.img = media(path); $('#tmth', b).style.backgroundImage = 'url(\'' + t.img + '\')'; $('#tmth', b).innerHTML = ''; $('#tmlb', b).textContent = 'Nahrát jinou fotku'; $('#tmnoimg', b).hidden = false;
          };
          $('#tmnoimg', b).onclick = function () { t.img = ''; $('#tmth', b).style.backgroundImage = ''; $('#tmth', b).innerHTML = ic('img'); this.hidden = true; $('#tmlb', b).textContent = 'Vybrat nebo přetáhnout fotku'; };
          if ($('#tmdel', b)) $('#tmdel', b).onclick = async function () { if (!confirm('Smazat tuto zpětnou vazbu? Z webu zmizí.')) return; items.splice(i, 1); closeDrawer(); await store('Smazáno'); };
          f.onsubmit = async function (e) {
            e.preventDefault();
            t.text = f.text.value.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); t.name = f.name.value.trim(); t.about = f.about.value.trim();
            t.show = f.show.checked; t.home = f.home.checked; t.chat = f.chat.checked; t.chat_title = f.chat_title.value.trim();
            if (!t.text) return toast('Napište text zpětné vazby', true);
            if (!t.name) return toast('Napište jméno (nebo třeba jen křestní jméno a jméno koně)', true);
            var sb0 = $('[type=submit]', f); sb0.disabled = true;
            if (i >= 0) items[i] = t; else items.unshift(t);
            try { await store(i >= 0 ? 'Zpětná vazba uložena – na webu hned' : 'Zpětná vazba přidána – na webu hned'); closeDrawer(); } catch (x) { sb0.disabled = false; if (i < 0) items.shift(); }
          };
        });
    }
    paint();
  };

  V.nastaveni = async function () {
    var R = await Promise.all([sb.from('settings').select('*'), sb.auth.getUser(), sb.from('subscribers').select('id', { count: 'exact', head: true }).is('unsubscribed_at', null)]);
    var st = chk(R[0]), me = (R[1].data || {}).user || {}, subN = R[2].count || 0;
    var S = {}; st.forEach(function (x) { S[x.key] = x.value; });
    ['contact', 'announce', 'shop', 'newsletter', 'email', 'invoice_supplier'].forEach(function (k) { S[k] = Object.assign({}, S[k] || {}); });
    S.owner_email = S.owner_email || '';
    var orig = JSON.stringify(S);
    var SW = ['#2D3829', '#A3492A', '#7D8B67', '#C4892F', '#22261C', '#5A6C85'];
    var f = function (sec, k, l, o) { o = o || {}; var v = sec ? S[sec][k] : S[k];
      if (o.t === 'bool') return '<label class="sw' + (o.full ? ' full' : '') + '"><input type="checkbox" data-s="' + sec + '" data-k="' + k + '"' + (v !== false && (v || o.def) ? ' checked' : '') + '><i></i><span><b>' + l + '</b>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</span></label>';
      if (o.t === 'area') return '<label class="fl full"><span>' + l + '</span><textarea data-s="' + sec + '" data-k="' + k + '" style="min-height:' + (o.h || 80) + 'px" placeholder="' + esc(o.ph || '') + '">' + esc(v || '') + '</textarea></label>';
      return '<label class="fl' + (o.full ? ' full' : '') + '"><span>' + l + (o.hint ? ' <small>' + o.hint + '</small>' : '') + '</span>' + (o.pre ? '<span class="inp-pre">' + o.pre : '') + '<input data-s="' + sec + '" data-k="' + k + '" type="' + (o.type || 'text') + '" value="' + esc(v || '') + '" placeholder="' + esc(o.ph || '') + '">' + (o.pre ? '</span>' : '') + '</label>'; };
    var SOC = { facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v6h4v-6h3l1-4h-4V8z"/>', instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/>', youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/>' };
    var soc = function (k, l) { return f('contact', k, l, { pre: '<svg viewBox="0 0 24 24">' + SOC[k] + '</svg>', ph: 'https://' + k + '.com/…', full: 1 }); };
    var SECS = [
      ['kontakt', 'Kontakt a sítě', 'users', 'Telefon a e-mail se propíšou do menu, patičky i e-mailů. Odkazy na sítě se ukážou v patičce.',
        f('contact', 'name', 'Jméno', { full: 1 }) + f('contact', 'phone', 'Telefon', { type: 'tel' }) + f('contact', 'email', 'E-mail', { type: 'email' }) + f('contact', 'address', 'Kde působíte', { full: 1 }) + soc('facebook', 'Facebook') + soc('instagram', 'Instagram') + soc('youtube', 'YouTube')],
      ['oznameni', 'Oznámení na webu', 'eye', 'Krátká zpráva, která návštěvníkům vyjede dole na stránce – nový termín, dovolená, sleva na e-knihu.',
        f('announce', 'enabled', 'Zobrazit oznámení', { t: 'bool', full: 1, hint: 'Návštěvník ho může zavřít, pak se mu už neukáže.' }) + f('announce', 'text', 'Text oznámení', { full: 1, ph: 'Např. Nový termín semináře Komunikace s koňmi – 14. března' }) +
        f('announce', 'link', 'Odkaz', { ph: 'seminare.html' }) + f('announce', 'link_text', 'Text odkazu', { ph: 'Více' }) +
        '<div class="fl full"><span>Barva</span><div class="sws" data-sw="announce.color">' + SW.map(function (c) { return '<button type="button" data-v="' + c + '" style="background:' + c + '"' + ((S.announce.color || '#2D3829') === c ? ' class="on"' : '') + '></button>'; }).join('') + '</div></div>' +
        '<div class="full pvb"><div class="pvb-top"><i></i><i></i><i></i><span>helenapokorova.cz</span></div><div class="pvb-pg"><b></b><b></b><b class="s"></b><div class="pvb-ann" id="pvann"><span class="d"></span><span class="t"></span><span class="l"></span><span class="x">×</span></div></div></div>'],
      ['obchod', 'Obchod a rezervace', 'cart', 'Když potřebujete pauzu, obchod nebo rezervace jednoduše vypnete – web se zařídí sám.',
        f('shop', 'shop_enabled', 'Obchod s e-knihami je otevřený', { t: 'bool', full: 1, def: 1, hint: 'Když je vypnutý, zmizí z menu a nákup nepůjde dokončit.' }) +
        f('shop', 'bookings_enabled', 'Rezervace seminářů s platbou jsou spuštěné', { t: 'bool', full: 1, def: 1, hint: 'Když je vypnuté, u termínů se místo tlačítka ukáže text níže.' }) +
        f('shop', 'bookings_note', 'Text místo tlačítka, když jsou rezervace vypnuté', { full: 1 })],
      ['novinky', 'Odběr novinek', 'quiz', 'Formulář v patičce webu. Teď máte <b>' + subN + '</b> ' + (subN === 1 ? 'odběratele' : 'odběratelů') + '.',
        f('newsletter', 'enabled', 'Zobrazit formulář v patičce', { t: 'bool', full: 1, def: 1 }) + f('newsletter', 'title', 'Nadpis', { full: 1 }) + f('newsletter', 'text', 'Text', { t: 'area', h: 70 })],
      ['emaily', 'E-maily', 'doc', 'Jak se podepisujete v e-mailech, které web posílá – výsledky testů, potvrzení objednávek a rezervací.',
        f('email', 'greeting', 'Rozloučení', { ph: 'S pozdravem' }) + f('email', 'signature', 'Podpis', { ph: 'Helena Pokorová' }) +
        '<div class="full pvm"><span class="pvm-g" id="pvg"></span><span class="pvm-s" id="pvs"></span><span class="pvm-f">Líšnice 33 · IČO 02571960 · <span id="pvp"></span></span></div>'],
      ['fakturace', 'Fakturace', 'coin', 'Údaje na fakturách, které obchod vystavuje automaticky po zaplacení.',
        f('invoice_supplier', 'name', 'Jméno a příjmení', { full: 1 }) + f('invoice_supplier', 'street', 'Ulice a číslo') + f('invoice_supplier', 'city', 'Obec') + f('invoice_supplier', 'zip', 'PSČ') + f('invoice_supplier', 'ico', 'IČO') +
        f('invoice_supplier', 'dic', 'DIČ', { hint: '– jen plátce DPH' }) + f('invoice_supplier', 'bank', 'Číslo účtu') + f('invoice_supplier', 'iban', 'IBAN', { full: 1 }) + f('invoice_supplier', 'note', 'Poznámka na faktuře', { full: 1 }) +
        f('', 'owner_email', 'Kopie každé objednávky přijde na', { type: 'email', full: 1 })],
      ['ucet', 'Účet a zabezpečení', 'cog', 'Přihlášená jako <b>' + esc(me.email || '') + '</b>.',
        '<label class="fl"><span>Nové heslo</span><input type="password" id="pw1" autocomplete="new-password" placeholder="alespoň 10 znaků"></label><label class="fl"><span>Nové heslo znovu</span><input type="password" id="pw2" autocomplete="new-password"></label>' +
        '<div class="full row" style="margin:0"><button type="button" class="b g" id="pwb">Změnit heslo</button><button type="button" class="b g" id="outall">Odhlásit ze všech zařízení</button></div>']];
    main.innerHTML = head('Nastavení', 'Všechno, co se týká webu, obchodu a e-mailů, na jednom místě') +
      '<div class="stw"><nav class="stn"><span class="stn-i"></span>' + SECS.map(function (x, i) { return '<a href="#nastaveni" data-go="' + x[0] + '"' + (i ? '' : ' class="on"') + '>' + ic(x[2]) + x[1] + '</a>'; }).join('') + '</nav>' +
      '<div class="sts">' + SECS.map(function (x) { return '<section class="card stc" id="st-' + x[0] + '"><header class="stc-h"><span class="kpi-ic">' + ic(x[2]) + '</span><div><h3>' + x[1] + '</h3><p>' + x[3] + '</p></div></header><div class="grid2">' + x[4] + '</div></section>'; }).join('') + '</div></div>' +
      '<div class="sbar" id="sbar"><span class="sbar-t"><i></i>Máte neuložené změny</span><button type="button" class="b g" id="sundo">Zahodit</button><button type="button" class="b" id="ssave">Uložit změny</button></div>';
    var nav = $('.stn', main), ind = $('.stn-i', main), bar = $('#sbar'), shown = false;
    gsap.set(bar, { yPercent: 200, xPercent: -50, autoAlpha: 0 });
    var mark = function (k) { var a = $('[data-go="' + k + '"]', nav); if (!a) return; $$('a', nav).forEach(function (x) { x.classList.toggle('on', x === a); }); gsap.to(ind, { y: a.offsetTop, height: a.offsetHeight, duration: .5, ease: 'expo.out' }); };
    setTimeout(function () { mark('kontakt'); }, 50);
    nav.onclick = function (e) { var a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); var t = $('#st-' + a.dataset.go); scrollTo({ top: t.getBoundingClientRect().top + scrollY - 24, behavior: 'smooth' }); mark(a.dataset.go);
      gsap.fromTo(t, { boxShadow: '0 0 0 0px rgba(163,73,42,.0)' }, { boxShadow: '0 0 0 3px rgba(163,73,42,.25)', duration: .4, yoyo: true, repeat: 1, delay: .35, clearProps: 'boxShadow' }); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id.slice(3)); }); }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.stc', main).forEach(function (s) { io.observe(s); });
    var obs = new MutationObserver(function () { if (!document.body.contains(nav)) { io.disconnect(); obs.disconnect(); gsap.set(bar, { autoAlpha: 0 }); } }); obs.observe(main, { childList: true });
    function dirty() {
      var d = JSON.stringify(S) !== orig; if (d === shown) return; shown = d;
      gsap.to(bar, { yPercent: d ? 0 : 200, autoAlpha: d ? 1 : 0, duration: d ? .7 : .4, ease: d ? 'back.out(1.4)' : 'power3.in' });
    }
    function preview() {
      var a = S.announce, el = $('#pvann'), c = S.contact, e = S.email;
      el.style.background = a.color || '#2D3829'; $('.t', el).textContent = a.text || 'Text oznámení…'; $('.l', el).textContent = a.link ? (a.link_text || 'Více') + ' →' : '';
      gsap.to(el, { autoAlpha: a.enabled ? 1 : .25, y: a.enabled ? 0 : 6, duration: .4 });
      $('#pvg').textContent = e.greeting || 'S pozdravem'; $('#pvs').textContent = e.signature || 'Helena Pokorová'; $('#pvp').textContent = c.phone || '';
      $('[data-s="shop"][data-k="bookings_note"]').closest('.fl').style.opacity = S.shop.bookings_enabled === false ? 1 : .45;
    }
    preview();
    main.oninput = main.onchange = function (e) {
      var t = e.target, sec = t.dataset.s, k = t.dataset.k; if (k === undefined || sec === undefined) return;
      var v = t.type === 'checkbox' ? t.checked : t.value; if (sec) S[sec][k] = v; else S[k] = v;
      if (t.type === 'checkbox') gsap.fromTo(t.nextElementSibling, { scale: .9 }, { scale: 1, duration: .5, ease: 'elastic.out(1,.5)' });
      preview(); dirty();
    };
    main.onclick = async function (e) {
      var sw = e.target.closest('[data-sw] [data-v]');
      if (sw) { var p = sw.parentNode.dataset.sw.split('.'); S[p[0]][p[1]] = sw.dataset.v; $$('button', sw.parentNode).forEach(function (b) { b.classList.toggle('on', b === sw); }); gsap.fromTo(sw, { scale: .7 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); preview(); dirty(); return; }
      if (e.target.closest('#pwb')) { var a = $('#pw1').value, b = $('#pw2').value; if (a.length < 10) return toast('Heslo musí mít alespoň 10 znaků', true); if (a !== b) return toast('Hesla se neshodují', true);
        chk(await sb.auth.updateUser({ password: a })); $('#pw1').value = $('#pw2').value = ''; return toast('Heslo změněno'); }
      if (e.target.closest('#outall')) { if (!confirm('Odhlásit ze všech zařízení včetně tohoto?')) return; await sb.auth.signOut({ scope: 'global' }); location.hash = ''; return location.reload(); }
    };
    $('#sundo').onclick = function () { V.nastaveni().then(enter); gsap.to(bar, { yPercent: 200, autoAlpha: 0, duration: .3 }); };
    $('#ssave').onclick = async function () {
      var btn = this; btn.disabled = true; btn.textContent = 'Ukládám…';
      try {
        chk(await sb.from('settings').upsert(['contact', 'announce', 'shop', 'newsletter', 'email', 'invoice_supplier'].map(function (k) { var v = {}; Object.keys(S[k]).forEach(function (x) { if (S[k][x] !== '' && S[k][x] != null) v[x] = typeof S[k][x] === 'string' ? S[k][x].trim() : S[k][x]; }); return { key: k, value: v }; })
          .concat([{ key: 'owner_email', value: (S.owner_email || '').trim() }])));
        orig = JSON.stringify(S); btn.innerHTML = ic('check') + 'Uloženo'; toast('Nastavení uloženo – na webu se projeví hned');
        setTimeout(function () { shown = true; dirty(); btn.disabled = false; btn.textContent = 'Uložit změny'; }, 900);
      } catch (err) { btn.disabled = false; btn.textContent = 'Uložit změny'; }
    };
  };

  boot();
})();
