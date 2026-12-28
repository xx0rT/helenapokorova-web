/* Vizuální editor webu Heleny Pokorové – „klikni a uprav“ (v2, 21. 12. 2026).
   Plátno se všemi stránkami webu (iframy ze stejné domény), zoom/posun jako ve Figmě, úprava textů, obrázků, pozadí sekcí a SEO přímo na stránce.
   – stránky se načítají líně: živé jsou jen ty, které jsou vidět (max MAX_LIVE), ostatní jsou šedé obdélníky s názvem
   – kostra webu (menu, podmenu, patička) má kotvy gt:/gi: → úprava se uloží s page='*' a platí na všech stránkách
   – obsah z jiných sekcí administrace (data-hpdyn) je šedý se štítkem a odkazem
   Úpravy: Supabase page_edits (zápis jen admin přes RLS); dokud migrace není aplikovaná, záložně settings „pe|stránka|druh|kotva“.
   Kotvy data-e přidává po buildu web/edits.py, ten úpravy taky natrvalo zapéká. */
(function () {
  'use strict';
  var sb = supabase.createClient(HP.url, HP.key);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var E = window.HPEdits;
  var W = 1440, H0 = 900, GAP = 200, COLS = 6, EDIT_Z = 0.28, LOAD_Z = 0.09, MAX_LIVE = 5, MAXH = 30000, GH = 700;
  var media = function (p) { return HP.url + '/storage/v1/object/public/media/' + p; };
  var NAMES = { 'index.html': 'Úvod', 'leceni-koni.html': 'Léčení koní', 'chiropraxe.html': 'Chiropraxe', 'seminare.html': 'Semináře', 'online-knihy.html': 'Online & Knihy',
    'o-mne.html': 'O mně', 'lektorky.html': 'Lektorky', 'zpetne-vazby.html': 'Zpětné vazby', 'kontakt.html': 'Kontakt', 'obchod.html': 'Obchod', 'publikace.html': 'Publikace', 'testy.html': 'Testy',
    'blog.html': 'Blog – výpis článků', 'dekuji.html': 'Děkuji (po zaplacení)', '404.html': 'Stránka nenalezena (404)', 'obchodni-podminky.html': 'Obchodní podmínky', 'ochrana-udaju.html': 'Ochrana osobních údajů (GDPR)',
    'mapa-stranek.html': 'Mapa stránek', 'ajurveda-test.html': 'Ájurvéda – online test' };
  var GROUPS = [['main', 'Hlavní stránky'], ['sem', 'Semináře'], ['shop', 'Obchod a e-knihy'], ['blog', 'Blog a články'], ['other', 'Ostatní']];
  // obsah spravovaný jinde v administraci: [název sekce, odkaz, co tam je]
  var DYN = { produkty: ['Produkty', 'index.html#produkty', 'Název, popis, cena a obálka e-knihy'], terminy: ['Semináře', 'index.html#terminy', 'Termíny, ceny a rezervace'],
    blog: ['Blog', 'index.html#blog', 'Text článku a jeho nadpis'], test: ['Online testy', 'index.html#test', 'Otázky a výsledky testu'],
    kontakt: ['Nastavení → Kontakt', '#kontakt', 'Telefon a e-mail – změníte je tady v editoru vlevo dole (Kontakt) nebo v Nastavení'], newsletter: ['Nastavení → Newsletter', 'index.html#nastaveni', 'Nadpis a text přihlášky k odběru novinek'],
    'zpetne-vazby': ['Zpětné vazby', 'index.html#zpetne-vazby', 'Texty zpětných vazeb, jména, pořadí a co se ukáže na úvodu – přidáte tam i novou'] };
  var IC = {
    text: '<svg viewBox="0 0 24 24"><path d="M5 6h14M12 6v13M9 19h6"/></svg>', image: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.2"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 16V5M7 10l5-5 5 5M5 19h14"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2"/></svg>',
    meta: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>', bg: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 15l5-5 4 4 3-3 5 5"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/></svg>'
  };

  var BASE = '../', STORE = 't', UID = null, STATE = { pages: [], info: [], orig: {}, orphans: [] }, INFO = {}, SET = {};
  var boards = [], byPage = {}, saved = {}, pending = {}, view = { x: 40, y: 80, z: .1 }, cur = null, panel = null;
  var vp, world, hl, tb, side, sbar, editing = null, imgSel = null, spaceDown = false, gestureT = 0, live = [];
  var K = function (page, kind, anchor) { return page + '|' + kind + '|' + anchor; };
  var isG = function (a) { return /^g[ti]:/.test(a || ''); };
  var pk = function (b, a) { return isG(a) ? '*' : b.page; };   // klíč stránky pro úpravu (globální prvky = '*')

  // ---------- drobnosti ----------
  function toast(m, bad) {
    var t = $('#toast'); t.innerHTML = '<span>' + esc(m) + '</span>'; t.hidden = false; t.style.background = bad ? '#8E2F21' : '';
    gsap.killTweensOf(t); gsap.fromTo(t, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45 });
    gsap.to(t, { y: 20, autoAlpha: 0, delay: bad ? 4.5 : 2.6, duration: .4, onComplete: function () { t.hidden = true; } });
  }
  var plain = function (h) { var d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
  var short = function (s, n) { s = plain(s); n = n || 60; return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  var when = function (s) { return s ? new Date(s).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''; };
  var slug = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'foto'; };
  var pname = function (p) { if (p === '*') return 'Celý web (menu a patička)'; var i = INFO[p]; return NAMES[p] || (i && i.t) || p.replace(/\.html$/, ''); };
  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var debounce = function (fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; };
  var hcache = {}; try { hcache = JSON.parse(localStorage.getItem('hpv-h') || '{}'); } catch (x) {}
  var saveH = debounce(function () { try { localStorage.setItem('hpv-h', JSON.stringify(hcache)); } catch (x) {} }, 800);

  // ---------- start ----------
  if (innerWidth < 1000) { $('#small').hidden = false; return; }
  async function boot() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return showLogin();
    var adm = await sb.rpc('is_admin');
    if (!adm.data) { await sb.auth.signOut(); return showLogin('Tento účet nemá přístup do administrace.'); }
    UID = s.user.id; $('#login').hidden = true; $('#app').hidden = false;
    vp = $('#vp'); world = $('#world'); hl = $('#hl'); tb = $('#tb'); side = $('#side'); sbar = $('#sbar');
    var r = await Promise.all([detectBase(), detectStore(), fetch('edits-orig.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }), loadSettings()]);
    if (r[2]) STATE = r[2];
    (STATE.info || []).forEach(function (i) { INFO[i.p] = i; });
    var pages = (STATE.pages && STATE.pages.length) ? STATE.pages : Object.keys(NAMES);
    await loadSaved();
    pages.forEach(addBoard); layout(); bindCanvas(); renderList(); renderSide();
    var start = byPage[(location.hash.match(/p=([\w.-]+)/) || [])[1]] || byPage['index.html'] || boards[0];
    focusBoard(start, 0, true);
    window.addEventListener('beforeunload', function (e) { if (Object.keys(pending).length || editing) { e.preventDefault(); e.returnValue = ''; } });
  }
  function showLogin(msg) { $('#app').hidden = true; $('#login').hidden = false; $('.err').textContent = msg || ''; }
  $('.lg-f').addEventListener('submit', async function (e) {
    e.preventDefault(); var f = e.target, b = $('[type=submit]', f); b.disabled = true;
    var r = await sb.auth.signInWithPassword({ email: f.email.value, password: f.password.value }); b.disabled = false;
    if (r.error) { $('.err').textContent = 'Špatný e-mail nebo heslo.'; return; }
    boot();
  });
  async function detectBase() {   // na helenapokorova.cz je web zatím schovaný → stránky bereme z /nahled/
    try { var r = await fetch('../nahled/index.html', { method: 'HEAD', cache: 'no-store' }); if (r.ok) BASE = '../nahled/'; } catch (x) {}
  }
  async function detectStore() {
    var r = await sb.from('page_edits').select('id').limit(1);
    STORE = r.error && (r.error.code === 'PGRST205' || r.error.code === '42P01' || /schema cache|does not exist/i.test(r.error.message || '')) ? 's' : 't';
  }
  async function loadSaved() {
    saved = {};
    if (STORE === 't') {
      var r = await sb.from('page_edits').select('*').order('updated_at');
      if (r.error) { toast('Úpravy se nepodařilo načíst: ' + r.error.message, true); return; }
      r.data.forEach(function (x) { saved[K(x.page, x.kind, x.anchor)] = x; });
    } else {
      var q = await sb.from('settings').select('key,value').like('key', 'pe|%');
      if (q.error) { toast('Úpravy se nepodařilo načíst: ' + q.error.message, true); return; }
      q.data.forEach(function (x) { var v = x.value; v.id = x.key; saved[K(v.page, v.kind, v.anchor)] = v; });
    }
  }
  async function loadSettings() {
    var r = await sb.from('settings').select('key,value').in('key', ['contact', 'announce']);
    (r.data || []).forEach(function (x) { SET[x.key] = x.value || {}; });
    SET.contact = SET.contact || {}; SET.announce = SET.announce || {};
  }

  // ---------- plátno ----------
  function addBoard(page, i) {
    var el = document.createElement('div'); el.className = 'ab'; el.dataset.page = page;
    var inf = INFO[page] || {};
    el.innerHTML = '<div class="ab-h"><b>' + esc(pname(page)) + '</b><small>' + esc(page) + '</small></div><div class="ab-f"><div class="ab-ph"><div><b>' + esc(pname(page)) + '</b><small>' + esc((GROUPS.find(function (g) { return g[0] === inf.g; }) || ['', ''])[1]) + '</small><i></i><i></i><i></i><span class="ab-ld">Načítám…</span></div></div><div class="ab-sh" title="Dvojklikem přiblížíte"></div></div>';
    world.appendChild(el);
    var b = { page: page, i: i, g: inf.g || 'other', el: el, frame: $('.ab-f', el), h: hcache[page] || 3600, x: 0, y: 0, doc: null, win: null, raw: null, ready: false, loading: false, used: 0 };
    boards.push(b); byPage[page] = b;
    $('.ab-sh', el).addEventListener('dblclick', function (e) { e.stopPropagation(); focusBoard(b); });
    $('.ab-sh', el).addEventListener('click', function () { select(b); });
  }
  var labels = {};
  function layout() {
    var anchor = cur && cur.y != null ? { b: cur, y: cur.y } : null;
    var y = 0;
    GROUPS.forEach(function (g) {
      var bs = boards.filter(function (b) { return b.g === g[0]; }); if (!bs.length) return;
      var lb = labels[g[0]]; if (!lb) { lb = labels[g[0]] = document.createElement('div'); lb.className = 'grp'; world.appendChild(lb); }
      lb.innerHTML = '<b>' + esc(g[1]) + '</b><small>' + bs.length + ' ' + (bs.length === 1 ? 'stránka' : bs.length < 5 ? 'stránky' : 'stránek') + '</small>';
      lb.style.top = y + 'px'; y += GH;
      for (var r = 0; r * COLS < bs.length; r++) {
        var row = bs.slice(r * COLS, r * COLS + COLS), mh = 0;
        row.forEach(function (b, c) { b.x = c * (W + GAP); b.y = y; b.el.style.left = b.x + 'px'; b.el.style.top = b.y + 'px'; b.frame.style.height = b.h + 'px'; mh = Math.max(mh, b.h); });
        y += mh + GAP * 1.3;
      }
      y += GAP;
    });
    if (anchor && anchor.b.y !== anchor.y && !anim) { view.y -= (anchor.b.y - anchor.y) * view.z; }
    apply();
  }
  function apply() {
    clampView();
    world.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')';
    world.style.setProperty('--z', view.z);
    $('#zval').textContent = Math.round(view.z * 100) + ' %';
    var ed = view.z >= EDIT_Z; vp.classList.toggle('edit', ed); world.classList.toggle('far', view.z < .15);
    $('#hint').textContent = ed ? 'Klikněte na text nebo obrázek. Posun: kolečko, posuvník vpravo nebo tažení myší' : 'Dvojklikem na stránku ji přiblížíte';
    if (!ed) hideHl();
    placeTb(); placeHl(); placeSbar(); schedule();
  }
  function bounds() {
    var w = 0, h = 0; boards.forEach(function (b) { w = Math.max(w, b.x + W); h = Math.max(h, b.y + b.h); }); return { w: w, h: h };
  }
  function clampView() {   // nedovolit „uletět“ z plátna do prázdna
    if (!vp) return; var r = vp.getBoundingClientRect(), bb = bounds(), z = view.z;
    var c = function (v, lo, hi) { return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)); };
    view.x = c(view.x, r.width * .35 - bb.w * z, r.width * .65);
    view.y = c(view.y, r.height * .4 - bb.h * z, r.height * .6);
  }
  var anim = null;
  function animTo(x, y, z, instant) {   // x může být funkce → cíl se počítá v každém snímku (stránky se během přesunu přeměřují a posouvají)
    gsap.killTweensOf(view); if (anim) { anim.kill(); anim = null; }
    var tgt = typeof x === 'function' ? x : function () { return { x: x, y: y, z: z }; };
    if (instant) { var t0 = tgt(); view.x = t0.x; view.y = t0.y; view.z = t0.z; apply(); return; }
    var s0 = { x: view.x, y: view.y, z: view.z }, pr = { t: 0 };
    anim = gsap.to(pr, { t: 1, duration: .7, ease: 'expo.out', onUpdate: function () { var t = tgt(), k = pr.t; view.z = s0.z + (t.z - s0.z) * k; view.x = s0.x + (t.x - s0.x) * k; view.y = s0.y + (t.y - s0.y) * k; apply(); }, onComplete: function () { anim = null; } });
  }
  function stopAnim() { gsap.killTweensOf(view); if (anim) { anim.kill(); anim = null; } }
  function fit(instant) {
    // přehled: na šířku plátna, dolů se posouvá po skupinách (60 stránek na výšku by bylo nečitelných)
    var r = vp.getBoundingClientRect(), bb = bounds(), z = Math.max(.03, Math.min((r.width - 80) / bb.w, .3));
    var y0 = cur ? Math.min(60, (r.height * .3) - cur.y * z) : 60;
    animTo((r.width - bb.w * z) / 2, y0, z, instant);
  }
  function focusBoard(b, top, instant) {
    if (!b) return; var r = vp.getBoundingClientRect(), z = Math.min(1, (r.width - 80) / W);
    select(b); animTo(function () { return { x: (r.width - W * z) / 2 - b.x * z, y: 46 - (b.y + (top || 0)) * z, z: z }; }, 0, 0, instant);
  }
  function zoomAt(f, cx, cy) {
    stopAnim();
    var z = Math.min(2, Math.max(.012, view.z * f)); f = z / view.z;
    view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.z = z; apply();
  }
  function select(b) {
    if (cur === b) return;
    cur = b; boards.forEach(function (x) { x.el.classList.toggle('on', x === b); });
    $$('#plist button[data-page]').forEach(function (x) { x.classList.toggle('on', x.dataset.page === (b && b.page)); });
    if (b && !b.raw) fetchRaw(b).then(function () { if (cur === b && !editing && !imgSel) renderSide(); }).catch(function () {});
    if (!editing && !imgSel) { panel = null; renderSide(); }
  }
  // stránka uprostřed obrazovky = aktuální (pravý panel, posuvník)
  var autoSel = debounce(function () {
    if (view.z < EDIT_Z || editing || imgSel) return;
    var r = vp.getBoundingClientRect(), cx = (r.width / 2 - view.x) / view.z, cy = (r.height / 2 - view.y) / view.z;
    var b = boards.find(function (b) { return cx >= b.x && cx <= b.x + W && cy >= b.y - 200 && cy <= b.y + b.h + 200; });
    if (b && b !== cur) select(b);
  }, 250);
  // kolečko: deltaMode řádky/stránky → pixely (Firefox, myši s „řádkovým“ kolečkem)
  function delta(e) { var k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vp.clientHeight : 1; return { x: e.deltaX * k, y: e.deltaY * k }; }
  function onWheel(e, ox, oy) {   // ox/oy = poloha kurzoru v plátně
    e.preventDefault();
    var d = delta(e);
    if (e.ctrlKey || e.metaKey) {   // Ctrl+kolečko a sevření prstů na touchpadu (Chrome/Firefox posílají ctrlKey)
      if (Date.now() - gestureT < 300) return;   // Safari už zoomuje přes gesture* události
      zoomAt(Math.exp(-d.y * .0025 * (e.ctrlKey && Math.abs(d.y) < 50 ? 4 : 1)), ox, oy);
    } else {
      stopAnim();
      var dx = e.shiftKey && !d.x ? d.y : d.x, dy = e.shiftKey && !d.x ? 0 : d.y;
      view.x -= dx; view.y -= dy; apply(); autoSel();
    }
  }
  function gestures(target, toVp) {   // Safari na Macu: sevření prstů = gesturestart/change (bez wheel)
    var last = 1;
    target.addEventListener('gesturestart', function (e) { e.preventDefault(); last = 1; gestureT = Date.now(); }, { passive: false });
    target.addEventListener('gesturechange', function (e) { e.preventDefault(); gestureT = Date.now(); var p = toVp(e); zoomAt(e.scale / last, p.x, p.y); last = e.scale; }, { passive: false });
    target.addEventListener('gestureend', function (e) { e.preventDefault(); gestureT = Date.now(); }, { passive: false });
  }
  function scrollBy(dy) { stopAnim(); var t = { y: view.y }; gsap.to(t, { y: view.y - dy, duration: .35, ease: 'power2.out', onUpdate: function () { view.y = t.y; apply(); autoSel(); } }); }
  function bindCanvas() {
    vp.addEventListener('wheel', function (e) { if (e.target.closest('.vx-sb')) return; var r = vp.getBoundingClientRect(); onWheel(e, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    gestures(vp, function (e) { var r = vp.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });   // Safari: nezvětšovat celou administraci
    var drag = null;
    vp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.vx-tb, .vx-sb')) return;
      var onBoard = e.target.closest('.ab-sh');
      if (e.button === 1 || spaceDown || (!onBoard && e.button === 0) || (onBoard && view.z < EDIT_Z && e.button === 0)) {
        stopAnim();
        drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; vp.setPointerCapture(e.pointerId); vp.classList.add('panning');
        if (!onBoard && !spaceDown) { finishText(); }
      }
    });
    vp.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.x = drag.vx + dx; view.y = drag.vy + dy; apply(); autoSel();
    });
    var end = function () { if (drag) { vp.classList.remove('panning'); drag = null; } };
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    $('#zin').onclick = function () { var r = vp.getBoundingClientRect(); zoomAt(1.25, r.width / 2, r.height / 2); };
    $('#zout').onclick = function () { var r = vp.getBoundingClientRect(); zoomAt(.8, r.width / 2, r.height / 2); };
    $('#zval').onclick = function () { var r = vp.getBoundingClientRect(); zoomAt(1 / view.z, r.width / 2, r.height / 2); };
    $('#zfit').onclick = function () { finishText(); fit(); };
    document.addEventListener('keydown', keys); window.addEventListener('keyup', keyup);
    window.addEventListener('resize', function () { apply(); });
    $('#save').onclick = save; $('#discard').onclick = discard;
    var shh = $('#shh'); if (shh) { shh.checked = SH; shh.onchange = function () { setSH(this.checked); toast(this.checked ? 'Skryté texty (popisky po najetí myší) jsou teď vidět' : 'Skryté texty schované jako na webu'); }; }
    $('#pq').addEventListener('input', renderList);
    $$('[data-site]').forEach(function (x) { x.onclick = function () { finishText(); imgSel && imgClose(); panel = x.dataset.site; renderSide(); }; });
    bindToolbar(); bindSbar();
  }
  function keys(e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === ' ' && !typing && !editing) { if (!spaceDown) { spaceDown = true; vp.classList.add('pan'); } e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && !typing) {
      var r = vp.getBoundingClientRect();
      if (e.key === '0') { e.preventDefault(); fit(); } else if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomAt(1.25, r.width / 2, r.height / 2); } else if (e.key === '-') { e.preventDefault(); zoomAt(.8, r.width / 2, r.height / 2); }
      else if (e.key === 's') { e.preventDefault(); save(); }
      return;
    }
    if (!typing && !editing) {   // klávesnice: šipky, PageUp/PageDown, Home/End posouvají stránkou
      var h = vp.clientHeight;
      var m = { ArrowDown: 80, ArrowUp: -80, PageDown: h * .85, PageUp: -h * .85 }[e.key];
      if (m) { e.preventDefault(); scrollBy(m); return; }
      if ((e.key === 'Home' || e.key === 'End') && cur) { e.preventDefault(); toEdge(e.key === 'End'); return; }
    }
    if (e.key === 'Escape' && !editing && (imgSel || panel)) { if (imgSel) imgClose(); panel = null; hideHl(); renderSide(); }
  }
  function keyup(e) { if (e.key === ' ') { spaceDown = false; vp.classList.remove('pan'); } }
  function toEdge(bottom) {
    if (!cur) return; var vh = vp.clientHeight, b = cur;
    animTo(function () { return { x: view.x, y: bottom ? -(b.y + b.h) * view.z + vh - 30 : -b.y * view.z + 46, z: view.z }; });
  }

  // ---------- posuvník aktuální stránky (vpravo na plátně) ----------
  function sbGeom() {
    if (!cur || view.z < EDIT_Z) return null;
    var vh = vp.clientHeight, z = view.z, ph = cur.h * z, top = -view.y - cur.y * z;   // kolik px stránky je nad horním okrajem
    if (ph <= vh * 1.05) return null;
    var tr = vh - 24, th = Math.max(40, tr * vh / ph), max = ph - vh, ratio = Math.min(1, Math.max(0, top / max));
    return { tr: tr, th: th, pos: ratio * (tr - th), max: max, ratio: ratio };
  }
  function placeSbar() {
    if (!sbar) return; var g = sbGeom();
    sbar.hidden = !g; $('#ends').hidden = !g; if (!g) return;
    var th = $('i', sbar); th.style.height = g.th + 'px'; th.style.transform = 'translateY(' + g.pos + 'px)';
    sbar.title = pname(cur.page) + ' – ' + Math.round(g.ratio * 100) + ' %';
  }
  function bindSbar() {
    var th = $('i', sbar), d = null;
    th.addEventListener('pointerdown', function (e) { var g = sbGeom(); if (!g) return; e.preventDefault(); e.stopPropagation(); stopAnim(); d = { y: e.clientY, pos: g.pos, g: g }; th.setPointerCapture(e.pointerId); sbar.classList.add('on'); });
    th.addEventListener('pointermove', function (e) { if (!d) return; var p = Math.min(d.g.tr - d.g.th, Math.max(0, d.pos + e.clientY - d.y)), ratio = p / (d.g.tr - d.g.th);
      view.y = -(cur.y * view.z) - ratio * d.g.max; apply(); });
    var up = function () { d = null; sbar.classList.remove('on'); };
    th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up);
    sbar.addEventListener('pointerdown', function (e) { if (e.target !== sbar) return; var g = sbGeom(); if (!g) return; var r = sbar.getBoundingClientRect(); scrollBy((e.clientY - r.top < g.pos ? -1 : 1) * vp.clientHeight * .85); });
    sbar.addEventListener('wheel', function (e) { e.preventDefault(); var d0 = delta(e); view.y -= d0.y; apply(); }, { passive: false });
    $('#toTop').onclick = function () { toEdge(false); }; $('#toEnd').onclick = function () { toEdge(true); };
  }

  // ---------- seznam stránek (skupiny + hledání) ----------
  function renderList() {
    var q = fold($('#pq').value.trim()), html = '';
    var cnt = function (p) { var n = 0; [saved, pending].forEach(function (o) { Object.keys(o).forEach(function (k) { if (k.indexOf(p + '|') === 0) n++; }); }); return n; };
    GROUPS.forEach(function (g) {
      var bs = boards.filter(function (b) { return b.g === g[0] && (!q || fold(pname(b.page) + ' ' + b.page).indexOf(q) >= 0); });
      if (!bs.length) return;
      html += '<details class="vx-grp" data-g="' + g[0] + '"' + (q || openG[g[0]] || (openG[g[0]] == null && (g[0] === 'main' || (cur && cur.g === g[0]))) ? ' open' : '') + '><summary>' + esc(g[1]) + '<small>' + bs.length + '</small></summary>' + bs.map(function (b) {
        var n = cnt(b.page);
        return '<button type="button" data-page="' + esc(b.page) + '" class="' + (b.ready ? 'ld' : '') + (cur === b ? ' on' : '') + '" title="' + esc(b.page) + '"><i></i><span>' + esc(pname(b.page)) + '</span>' + (n ? '<em>' + n + '</em>' : '') + '</button>';
      }).join('') + '</details>';
    });
    var gn = cnt('*');
    $('#plist').innerHTML = html || '<p class="vx-none">Nic nenalezeno.</p>';
    $('#gcnt').textContent = gn ? gn : ''; $('#gcnt').hidden = !gn;
    $$('#plist button').forEach(function (x) { x.onclick = function () { finishText(); focusBoard(byPage[x.dataset.page]); }; });
    $$('#plist details').forEach(function (x) { x.addEventListener('toggle', function () { if (!$('#pq').value) openG[x.dataset.g] = x.open; }); });
  }
  var openG = {};
  function markList() { $$('#plist button[data-page]').forEach(function (x) { var b = byPage[x.dataset.page]; x.classList.toggle('ld', !!(b && b.ready)); }); }

  // ---------- líné načítání: živé iframy jen u viditelných stránek ----------
  var schedule = debounce(tick, 160), queue = [], active = 0;
  function visibleBoards(margin) {
    var r = vp.getBoundingClientRect(), z = view.z, m = margin || 0;
    var x0 = (-view.x - r.width * m) / z, x1 = (r.width * (1 + m) - view.x) / z, y0 = (-view.y - r.height * m) / z, y1 = (r.height * (1 + m) - view.y) / z;
    return boards.filter(function (b) { return b.x < x1 && b.x + W > x0 && b.y < y1 && b.y + b.h > y0; });
  }
  function tick() {
    if (!vp) return;
    var r = vp.getBoundingClientRect(), cx = (r.width / 2 - view.x) / view.z, cy = (r.height / 2 - view.y) / view.z;
    var vis = view.z >= LOAD_Z ? visibleBoards(.25) : (cur && view.z >= LOAD_Z / 2 ? [cur] : []);
    vis.sort(function (a, b) { var da = Math.hypot(a.x + W / 2 - cx, Math.max(0, a.y - cy, cy - a.y - a.h)), db = Math.hypot(b.x + W / 2 - cx, Math.max(0, b.y - cy, cy - b.y - b.h)); return da - db; });
    vis = vis.slice(0, MAX_LIVE);
    var now = Date.now(); vis.forEach(function (b) { b.used = now; });
    queue = vis.filter(function (b) { return !b.iframe && !b.loading && (b.tries || 0) < 3; });
    pump();
    // uvolnit paměť: odstranit iframy, které nejsou vidět (kromě rozpracované stránky)
    var keep = function (b) { return vis.indexOf(b) >= 0 || b === cur || (editing && editing.b === b) || (imgSel && imgSel.b === b) || b.loading; };
    var alive = boards.filter(function (b) { return b.iframe; });
    if (alive.length > MAX_LIVE) alive.filter(function (b) { return !keep(b); }).sort(function (a, b) { return a.used - b.used; }).slice(0, alive.length - MAX_LIVE).forEach(unloadBoard);
    $('#load').style.visibility = boards.some(function (b) { return b.loading; }) ? 'visible' : 'hidden';
  }
  function pump() {
    while (active < 2 && queue.length) {
      var b = queue.shift(); if (b.iframe || b.loading) continue;
      active++;
      (function (b) {
        loadBoard(b).then(function () { b.failed = false; b.tries = 0; }, function (e) { console.error('Stránka ' + b.page + ': ' + e); b.failed = true; b.tries = (b.tries || 0) + 1;
            var w = $('.ab-ld', b.el); if (w) w.textContent = b.tries < 3 ? 'Načítám znovu…' : 'Stránku se nepodařilo načíst – zkuste obnovit editor';
            if (b.tries < 3) setTimeout(schedule, 1500); })
          .then(function () { active--; pump(); $('#load').style.visibility = boards.some(function (x) { return x.loading; }) ? 'visible' : 'hidden'; });
      })(b);
    }
  }
  function unloadBoard(b) {
    if (!b.iframe) return;
    try { if (b.ro) b.ro.disconnect(); } catch (x) {}
    b.iframe.remove(); b.iframe = null; b.doc = null; b.win = null; b.ready = false; b.el.classList.remove('live');
    if (hlCur && hlCur.b === b) hideHl();
    markList();
  }
  function fetchRaw(b) {
    if (b.rawP) return b.rawP;
    b.rawP = fetch(BASE + b.page, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) { b.raw = parseRaw(t); return b.raw; }).catch(function (e) { b.rawP = null; throw e; });
    return b.rawP;
  }
  function loadBoard(b) {
    b.loading = true; b.el.classList.add('loading');
    return new Promise(function (ok, bad) {
      var f = document.createElement('iframe'); f.title = pname(b.page); f.setAttribute('loading', 'eager'); f.style.height = H0 + 'px'; f.setAttribute('tabindex', '-1');
      var raw = fetchRaw(b), done = false, t0 = Date.now();
      var go = function () {
        if (done) return; done = true; clearTimeout(to); clearInterval(poll);
        if (b.iframe !== f) return ok();   // mezitím uvolněno
        raw.then(function () { return setup(b, f); }).then(ok, bad);
      };
      var to = setTimeout(function () { if (!done) { done = true; clearInterval(poll); bad(new Error('timeout')); } }, 45000);
      // „load“ čeká na všechno (pomalý obrázek, písmo, mapa…) – když je stránka hotová jinak, nečekat déle než pár sekund
      var dcl = 0, poll = setInterval(function () { try { var d = f.contentDocument; if (d && d.body && d.readyState !== 'loading' && /hpedit/.test(f.contentWindow.location.search)) { dcl = dcl || Date.now(); if (Date.now() - dcl > 3000) go(); } } catch (x) {} }, 400);
      f.onload = go;
      f.src = BASE + b.page + '?hpedit=1'; b.frame.insertBefore(f, b.frame.firstChild); b.iframe = f;
    }).then(function () { b.loading = false; b.el.classList.remove('loading'); }, function (e) { b.loading = false; b.el.classList.remove('loading'); unloadBoard(b); throw e; });
  }
  function parseRaw(txt) {   // čistý (neanimovaný) obsah prvků přesně tak, jak je v HTML na webu
    var d = new DOMParser().parseFromString(txt, 'text/html'), m = {};
    $$('[data-e]', d).forEach(function (el) { var a = el.getAttribute('data-e'); if (m[a]) return;
      m[a] = el.tagName === 'IMG' ? { src: el.getAttribute('src'), alt: el.getAttribute('alt') || '' } : /^b:/.test(a) ? { style: el.getAttribute('style') || '' } : { h: el.innerHTML, href: el.getAttribute('href') }; });
    var ds = d.querySelector('meta[name="description"]');
    m['meta:title'] = { h: d.title || '' }; m['meta:desc'] = { h: ds ? ds.getAttribute('content') || '' : '' };
    return m;
  }
  function freeze(win) {   // zastaví animace (GSAP/ScrollTrigger) a nechá vše v konečném stavu
    try {
      if (win.ScrollTrigger) win.ScrollTrigger.getAll().forEach(function (t) { var a = t.animation; t.kill(false); if (a) { a.progress(1); a.kill(); } });
      if (win.gsap) win.gsap.globalTimeline.getChildren(true, true, true).forEach(function (t) { try { t.progress(1); t.kill(); } catch (x) {} });
    } catch (x) {}
  }
  function freezeVh(doc, win) {   // výšky ve vh by v dlouhém iframu narostly → zafixovat na hodnotu pro okno 900 px
    var fix = [];
    [].forEach.call(doc.styleSheets, function (ss) {
      var rules; try { rules = ss.cssRules; } catch (x) { return; }
      (function walk(rs) {
        [].forEach.call(rs || [], function (r) {
          if (r.cssRules && (!r.media || win.matchMedia(r.media.mediaText).matches)) walk(r.cssRules);
          if (!r.style || !r.selectorText) return;
          ['height', 'min-height', 'max-height'].forEach(function (p) { if (/\d(s|d|l)?vh/.test(r.style.getPropertyValue(p))) fix.push([r.selectorText, p]); });
        });
      })(rules);
    });
    var vals = [];
    fix.forEach(function (x) { try { $$(x[0], doc).forEach(function (el) { vals.push([el, x[1], win.getComputedStyle(el).getPropertyValue(x[1])]); }); } catch (e) {} });
    vals.forEach(function (v) { if (v[2] && v[2] !== 'none' && v[2] !== 'auto') v[0].style.setProperty(v[1], v[2], 'important'); });
  }
  function measure(b) {   // výška stránky – i později (obrázky, písma, termíny načtené skriptem)
    if (!b.doc || !b.iframe) return;
    // spodní okraj obsahu (bez prvků position:fixed – ty by „natáhly“ výšku na velikost iframu); scrollHeight dokumentu nikdy neklesne pod výšku iframu
    var d = b.doc, w = b.win, bot = H0;
    if (d.body) [].forEach.call(d.body.children, function (c) { if (c.classList.contains('hpdyn-b')) return; var cs = w.getComputedStyle(c); if (cs.position === 'fixed' || cs.display === 'none') return; var r = c.getBoundingClientRect(); if (r.height) bot = Math.max(bot, r.bottom + (parseFloat(cs.marginBottom) || 0)); });
    var h = Math.min(MAXH, Math.ceil(bot));
    if (Math.abs(h - b.h) > 3) { b.h = h; b.iframe.style.height = h + 'px'; hcache[b.page] = h; saveH(); relayout(); }
    else if (parseInt(b.iframe.style.height, 10) !== b.h) b.iframe.style.height = b.h + 'px';
    markDyn(b); placeBadges(b);
  }
  var relayout = debounce(layout, 120);
  function setup(b, f) {
    var doc = f.contentDocument, win = f.contentWindow; b.doc = doc; b.win = win;
    var st = doc.createElement('style');
    // .nm = mobilní menu (position:fixed přes celou výšku iframu) a .tr = přechodová clona: „zmrazení“ animací je otevře a zakryjí spodek stránky i patičku
    st.textContent = 'html,body{overflow:hidden!important;scroll-behavior:auto!important}.ck,.ann,.by-ov,#hpc,.nm,.tr{display:none!important}' +
      '[data-e]{cursor:pointer}[data-e^="b:"]{cursor:default}[contenteditable=true],[data-hpe-w]{outline:2px solid #A3492A!important;outline-offset:5px;border-radius:2px;cursor:text!important;caret-color:#A3492A}' +
      '[data-hpe-on]{outline:2px dashed #2D3829!important;outline-offset:3px}' +
      '[data-hpdyn]:not([data-hpdyn=kontakt]){filter:grayscale(1);opacity:.5;cursor:not-allowed!important}[data-hpdyn=kontakt]{cursor:help}' +
      '.hpdyn-b{position:absolute;z-index:9998;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:99px;background:#22261C;color:#F4EFE6;font:500 15px/1.2 system-ui,sans-serif;box-shadow:0 8px 20px -8px rgba(0,0,0,.4);pointer-events:none;white-space:nowrap}' +
      '.hpdyn-b::before{content:"";width:8px;height:8px;border-radius:50%;background:#C4892F}' +
      // režim „Ukázat skryté texty“: popisky po najetí myší (např. na koni) natrvalo vidět, čárkovaně orámované
      'html.hpe-sh [data-hpe-hider]{opacity:1!important;visibility:visible!important}html.hpe-sh [data-hpe-hider-h]{height:auto!important;overflow:visible!important}html.hpe-sh [data-hpe-hider-x]{transform:none!important;flex-wrap:wrap!important;width:auto!important;max-width:100%!important;row-gap:60px!important}html.hpe-sh [data-hpe-hider-xa]{height:auto!important;max-height:none!important;overflow:visible!important;transform:none!important;position:relative!important;top:auto!important;left:auto!important;padding-bottom:0!important}html.hpe-sh section[data-hpe-hider-xa]{padding-bottom:clamp(80px,9vw,120px)!important}html.hpe-sh .u-spot i{transform:none!important}html.hpe-sh .u-spot b{opacity:1!important;transform:none!important}' +
      'html.hpe-sh .u-spot:hover{z-index:5}html.hpe-sh .u-spot b{box-shadow:0 0 0 1.5px #F4EFE6}' +
      'html.hpe-sh [data-hpe-hid="po najetí myší"],html.hpe-sh [data-hpe-hider-h]{outline:1.5px dashed #5A6C85;outline-offset:3px}[data-hpe-rv]{outline:2px solid #A3492A!important;outline-offset:4px}';
    doc.head.appendChild(st);
    freeze(win); freezeVh(doc, win);
    // úpravy uložené po poslední přestavbě (zapečené už v HTML jsou) + neuložené
    Object.keys(saved).forEach(function (k) { var s = saved[k]; if (s.page === b.page || s.page === '*') E.applyOne(doc, s); });
    Object.keys(pending).forEach(function (k) { var p = pending[k]; if ((p.page === b.page || p.page === '*') && !p.del) E.applyOne(doc, p); });
    b.noAnchors = !doc.querySelector('[data-e]');
    bindDoc(b);
    return new Promise(function (ok) {
      setTimeout(function () {
        freeze(win);
        scanHidden(b); applySH(b);
        b.ready = true; b.el.classList.add('live'); b.title = (doc.title || '').split(/\s[–|-]\s/)[0];
        measure(b);
        try { b.ro = new ResizeObserver(debounce(function () { measure(b); }, 150)); b.ro.observe(doc.body); } catch (x) {}
        [800, 2500, 6000].forEach(function (t) { setTimeout(function () { if (b.doc === doc) { freeze(win); scanHidden(b); measure(b); } }, t); });
        apply(); markList(); if (cur === b && !editing && !imgSel) renderSide();
        ok();
      }, 300);
    });
  }
  // stejná pravidla jako edits.py (dyn_key) – skripty stránky (dyn.js, obchod.js) obsah po načtení překreslí a značky z buildu zmizí
  function markDyn(b) {
    var d = b.doc, i = INFO[b.page] || {}; if (!d) return;
    var m = function (sel, k) { try { $$(sel, d).forEach(function (el) { if (!el.closest('[data-hpdyn]') || el.getAttribute('data-hpdyn') === k) { el.setAttribute('data-hpdyn', k); $$('[data-e]', el).forEach(function (x) { x.removeAttribute('data-e'); }); } }); } catch (x) {} };
    if (i.k === 'post') m('#article > .at-h, #article .at-b, .at > .at-h, .at > .at-b', 'blog');
    if (i.k === 'product') m('#product', 'produkty');
    m('#shop, .sh-g, #stack', 'produkty'); m('#events-db, .ev-g, .evx, .pc-t', 'terminy'); m('.bg-list, .u-bl', 'blog'); m('.qz, #quiz', 'test'); m('.fo-sub', 'newsletter'); m('.tm-dyn', 'zpetne-vazby');
    $$('a[href^="tel:"], a[href^="mailto:"]', d).forEach(function (a) { if (/[\d@]/.test(a.textContent) && !a.closest('[data-hpdyn]:not(a)') && !a.closest('[data-e]:not(a)')) { a.setAttribute('data-hpdyn', 'kontakt'); a.removeAttribute('data-e'); } });
  }
  function placeBadges(b) {   // štítky „Upravuje se v sekci …“ nad dynamickým obsahem
    var doc = b.doc; if (!doc || !doc.body) return;
    $$('.hpdyn-b', doc).forEach(function (x) { x.remove(); });
    $$('[data-hpdyn]', doc).forEach(function (el) {
      var k = el.getAttribute('data-hpdyn'); if (k === 'kontakt') return;
      var r = el.getBoundingClientRect(); if (r.height < 30 || r.width < 60) return;
      var t = doc.createElement('div'); t.className = 'hpdyn-b'; t.textContent = 'Upravuje se v sekci ' + (DYN[k] || [k])[0];
      t.style.left = Math.max(8, r.left + 12) + 'px'; t.style.top = (r.top + (doc.documentElement.scrollTop || 0) + 12) + 'px';
      doc.body.appendChild(t);
    });
  }

  // ---------- události uvnitř stránky ----------
  function hit(doc, e) {   // → {el, t: 'text'|'image'|'bg'|'dyn'}
    var t = e.target && e.target.closest ? e.target : null, el;
    if (t && (el = t.closest('[data-hpdyn]'))) return { el: el, t: 'dyn' };
    el = t ? t.closest('[data-e]:not([data-e^="b:"])') : null;
    if (!el && doc.elementsFromPoint) el = doc.elementsFromPoint(e.clientX, e.clientY).find(function (x) { return x.hasAttribute && x.hasAttribute('data-e') && !/^b:/.test(x.getAttribute('data-e')); }) || null;
    if (el) return { el: el, t: /^g?i:/.test(el.getAttribute('data-e')) ? 'image' : 'text' };
    el = t ? t.closest('[data-e^="b:"]') : null;
    return el ? { el: el, t: 'bg' } : null;
  }
  function bindDoc(b) {
    var doc = b.doc, fr = b.iframe;
    var toVp = function (e) { var r = fr.getBoundingClientRect(), v = vp.getBoundingClientRect(); return { x: r.left - v.left + e.clientX * view.z, y: r.top - v.top + e.clientY * view.z }; };
    doc.addEventListener('wheel', function (e) { var p = toVp(e); onWheel(e, p.x, p.y); }, { passive: false });
    gestures(doc, toVp);
    doc.addEventListener('keydown', function (e) {
      if (e.key === ' ' && !editing) { spaceDown = true; vp.classList.add('pan'); e.preventDefault(); }
      if (editing && editing.b === b) textKeys(e);
      else keys(e);
    });
    doc.addEventListener('keyup', keyup);
    // tažení myší po stránce = posun (jako „ruka“); klik bez pohybu = úprava
    var drag = null, dragged = false;
    doc.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (editing && editing.b === b && editing.root.contains(e.target)) return;
      if (e.button !== 0 && e.button !== 1) return;
      var h = hit(doc, e);
      if (e.button === 0 && !spaceDown && h && h.t !== 'bg' && h.t !== 'dyn') return;   // na textu/obrázku: klik = úprava
      stopAnim();
      drag = { x: e.screenX, y: e.screenY, vx: view.x, vy: view.y, id: e.pointerId };
      if (e.button === 1) e.preventDefault();
    });
    doc.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.screenX - drag.x, dy = e.screenY - drag.y;
      if (!dragged && Math.abs(dx) + Math.abs(dy) > 5) { dragged = true; try { doc.documentElement.setPointerCapture(drag.id); } catch (x) {} doc.documentElement.style.cursor = 'grabbing'; hideHl(); }
      if (dragged) { view.x = drag.vx + dx; view.y = drag.vy + dy; apply(); autoSel(); e.preventDefault(); }
    });
    var end = function () { if (drag) { drag = null; doc.documentElement.style.cursor = ''; } };
    doc.addEventListener('pointerup', end); doc.addEventListener('pointercancel', end);
    doc.addEventListener('mousemove', function (e) {
      if (view.z < EDIT_Z || spaceDown || drag) return hideHl();
      var h = hit(doc, e);
      if (h && editing && editing.el === h.el) return hideHl();
      if (h) showHl(b, h.el, h.t); else hideHl();
    });
    doc.addEventListener('mouseleave', hideHl);
    ['click', 'dblclick', 'submit', 'auxclick'].forEach(function (ev) {
      doc.addEventListener(ev, function (e) {
        if (editing && editing.b === b && editing.root.contains(e.target)) return;   // klik do upravovaného textu = kurzor
        e.preventDefault(); e.stopPropagation();
        if (ev !== 'click' || dragged) return;
        var h = hit(doc, e);
        select(b);
        if (!h) { finishText(); return; }
        if (h.t === 'image') { finishText(); openImage(b, h.el); }
        else if (h.t === 'bg') { finishText(); if (imgSel) imgClose(); panel = { t: 'sec', b: b, el: h.el }; renderSide(); }
        else if (h.t === 'dyn') { finishText(); if (imgSel) imgClose(); var k = h.el.getAttribute('data-hpdyn'); panel = k === 'kontakt' ? 'kontakt' : { t: 'dyn', k: k, b: b }; renderSide(); }
        else startText(b, h.el, e);
      }, true);
    });
    doc.addEventListener('paste', function (e) {
      if (!editing || editing.b !== b) return; e.preventDefault();
      var t = (e.clipboardData || window.clipboardData).getData('text/plain'); doc.execCommand('insertText', false, t.replace(/\s*\n\s*/g, ' '));
    });
    doc.addEventListener('drop', function (e) { e.preventDefault(); });
  }
  function rectOf(b, el) {
    var fr = b.iframe.getBoundingClientRect(), v = vp.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { l: fr.left - v.left + r.left * view.z, t: fr.top - v.top + r.top * view.z, w: r.width * view.z, h: r.height * view.z };
  }
  var hlCur = null;
  function showHl(b, el, t) {
    hlCur = { b: b, el: el }; t = t || 'text';
    var g = isG(el.getAttribute('data-e'));
    hl.className = 'vx-hl ' + t + (g ? ' glob' : '');
    var lab = t === 'image' ? 'Obrázek – klikněte pro výměnu' : t === 'bg' ? 'Sekce – klikněte pro změnu pozadí' : t === 'dyn' ? (el.getAttribute('data-hpdyn') === 'kontakt' ? 'Kontakt – mění se v Nastavení (klikněte)' : 'Upravuje se v sekci ' + (DYN[el.getAttribute('data-hpdyn')] || ['?'])[0]) :
      (el.tagName === 'A' || el.tagName === 'BUTTON' || /\bbtn\b/.test(el.className) ? 'Tlačítko' : 'Text') + ' – klikněte a pište';
    var hid = t === 'text' && el.getAttribute('data-hpe-hid');
    $('span', hl).textContent = lab + (g && t !== 'dyn' ? ' · na všech stránkách' : '') + (hid ? ' · skrytý text (' + hid + ')' : '');
    placeHl();
  }
  function placeHl() {
    if (!hlCur || !hlCur.b.iframe) return;
    var r = rectOf(hlCur.b, hlCur.el); hl.style.display = 'block';
    hl.style.left = (r.l - 4) + 'px'; hl.style.top = (r.t - 4) + 'px'; hl.style.width = (r.w + 8) + 'px'; hl.style.height = (r.h + 8) + 'px';
  }
  function hideHl() { hlCur = null; if (hl) hl.style.display = 'none'; }
  function eachDoc(page, fn) {   // všechny načtené stránky, kterých se úprava týká
    boards.forEach(function (b) { if (b.ready && b.doc && (page === '*' || b.page === page)) fn(b); });
  }

  // ---------- úprava textu ----------
  function rawOf(b, a) { return (b.raw && b.raw[a]) || {}; }
  function baseline(b, a, kind) {   // co je teď uloženo (bez neuložených změn)
    var s = saved[K(pk(b, a), kind || 'text', a)];
    if (s) return s.value;
    return rawOf(b, a).h || '';
  }
  function original(b, a) {   // původní text z buildu (před jakoukoli úpravou)
    var o = STATE.orig && STATE.orig[pk(b, a)] && STATE.orig[pk(b, a)][a];
    if (o && o.h != null) return o.h;
    return rawOf(b, a).h != null ? rawOf(b, a).h : null;
  }
  function startText(b, el, ev) {
    if (editing && editing.el === el) return;
    finishText(); if (imgSel) imgClose(); panel = null; hideHl();
    var a = el.getAttribute('data-e'), page = pk(b, a), k = K(page, 'text', a), p = pending[k];
    var curv = p && !p.del ? p.value : (p && p.del ? (original(b, a) || baseline(b, a)) : baseline(b, a));
    var isPlain = el.getAttribute('data-em') === 'p', root = el, before;
    if (isPlain) {
      E.setPlain(el, plain(curv) || plain(el.innerHTML));
      var w = b.doc.createTreeWalker(el, 4), n; while ((n = w.nextNode())) { if (n.nodeValue.trim() && !(n.parentNode.closest && n.parentNode.closest('svg'))) break; }
      if (!n) return;
      var sp = b.doc.createElement('span'); sp.setAttribute('data-hpe-w', ''); n.parentNode.insertBefore(sp, n); sp.appendChild(n);
      root = sp; before = el.innerHTML;
    } else {
      el.innerHTML = E.sanitize(curv, b.doc) || el.innerHTML; before = el.innerHTML;
    }
    root.contentEditable = 'true'; root.spellcheck = true;
    editing = { b: b, el: el, root: root, a: a, page: page, plain: isPlain, before: before, startHtml: before };
    root.focus();
    try {   // kurzor tam, kam Helena klikla
      var rg = ev && b.doc.caretRangeFromPoint ? b.doc.caretRangeFromPoint(ev.clientX, ev.clientY) : null;
      var sel = b.win.getSelection(); sel.removeAllRanges();
      if (rg && root.contains(rg.startContainer)) sel.addRange(rg); else { rg = b.doc.createRange(); rg.selectNodeContents(root); rg.collapse(false); sel.addRange(rg); }
    } catch (x) {}
    $$('[data-cmd=bold],[data-cmd=italic],[data-cmd=link]', tb).forEach(function (x) { x.hidden = isPlain; });
    tb.hidden = false; $('#lf').hidden = true; placeTb();
    gsap.fromTo(tb, { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .3 });
    renderSide();
  }
  function placeTb() {
    if (!editing || !tb || tb.hidden || !editing.b.iframe) return;
    var r = rectOf(editing.b, editing.el), v = vp.getBoundingClientRect();
    var top = r.t - 54; if (top < 8) top = r.t + r.h + 12;
    tb.style.left = Math.max(8, Math.min(v.width - tb.offsetWidth - 8, r.l)) + 'px'; tb.style.top = Math.max(8, Math.min(v.height - 60, top)) + 'px';
  }
  function textKeys(e) {
    if (e.key === 'Escape') { e.preventDefault(); cancelText(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey && !editing.plain) editing.b.doc.execCommand('insertLineBreak'); else finishText();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && /^[bi]$/i.test(e.key) && editing.plain) e.preventDefault();
    if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); finishText(); save(); }
  }
  function cancelText() {
    if (!editing) return; var ed = editing; editing = null;
    ed.root.removeAttribute('contenteditable');
    ed.el.innerHTML = ed.startHtml; if (ed.plain) unwrap(ed.el);
    tb.hidden = true; renderSide();
  }
  function unwrap(el) { $$('[data-hpe-w]', el).forEach(function (s) { while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s); s.remove(); }); }
  function finishText() {
    if (!editing) return; var ed = editing, b = ed.b; editing = null; tb.hidden = true;
    ed.root.removeAttribute('contenteditable');
    var val;
    if (ed.plain) { val = ed.root.textContent.replace(/\s+/g, ' ').trim(); unwrap(ed.el); }
    else { val = E.sanitize(ed.el.innerHTML.replace(/&nbsp;/g, ' '), b.doc).replace(/(<br>\s*)+$/, ''); }
    if (!plain(val)) { toast('Text nemůže zůstat prázdný – vracím ho zpět.', true); ed.el.innerHTML = ed.startHtml; if (ed.plain) unwrap(ed.el); renderSide(); return; }
    if (!ed.plain) ed.el.innerHTML = val;
    var k = K(ed.page, 'text', ed.a), base = baseline(b, ed.a);
    var same = ed.plain ? plain(base) === val : E.sanitize(base, b.doc) === val;
    if (same && !(pending[k] && pending[k].del)) delete pending[k];
    else if (!same || pending[k]) pending[k] = { page: ed.page, kind: 'text', anchor: ed.a, value: val, alt: null, label: short(val) };
    if (pending[k] && ed.page === '*') eachDoc('*', function (x) { E.applyOne(x.doc, pending[k]); });   // menu/patička: ukázat hned na všech stránkách
    refresh();
  }
  function bindToolbar() {
    tb.addEventListener('mousedown', function (e) { if (!e.target.closest('input')) e.preventDefault(); });   // neztratit výběr v textu
    tb.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cmd]'); if (!c || !editing) return; var d = editing.b.doc;
      var cmd = c.dataset.cmd;
      if (cmd === 'bold' || cmd === 'italic') { d.execCommand(cmd); editing.root.focus(); }
      else if (cmd === 'undo') { d.execCommand('undo'); editing.root.focus(); }
      else if (cmd === 'done') finishText();
      else if (cmd === 'cancel') cancelText();
      else if (cmd === 'link') {
        var sel = editing.b.win.getSelection(); editing.range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
        var a = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentNode).closest('a');
        if (!a && (!editing.range || editing.range.collapsed)) { toast('Nejdřív v textu označte slova, ze kterých má být odkaz.', true); return; }
        var f = $('#lf'); f.hidden = false; f.href.value = a ? a.getAttribute('href') : ''; f.href.focus(); editing.linkEl = a;
      }
    });
    $('#lf').addEventListener('submit', function (e) {
      e.preventDefault(); if (!editing) return; var d = editing.b.doc, h = E.safeHref(this.href.value);
      if (!h) { toast('Adresa musí začínat https://, mailto:, tel: nebo být stránka webu (např. kontakt.html).', true); return; }
      restoreRange();
      if (editing.linkEl) editing.linkEl.setAttribute('href', h); else d.execCommand('createLink', false, h);
      this.hidden = true; editing.root.focus();
    });
    $('[data-unlink]', $('#lf')).onclick = function () { if (!editing) return; restoreRange(); if (editing.linkEl) { var a = editing.linkEl; while (a.firstChild) a.parentNode.insertBefore(a.firstChild, a); a.remove(); } else editing.b.doc.execCommand('unlink'); $('#lf').hidden = true; editing.root.focus(); };
  }
  function restoreRange() { if (editing.range) { var s = editing.b.win.getSelection(); s.removeAllRanges(); s.addRange(editing.range); } }

  // ---------- obrázek a pozadí sekce ----------
  // 22. 12. (Helena: „změním obrázek a okamžitě se vrátí ten původní“): výběr fotky byl jen náhled až do tlačítka „Použít“ (schované pod galerií),
  // „Uložit“ bylo do té doby šedé a jakékoli další kliknutí (znovu na fotku, na text, Esc) výměnu zrušilo. Teď se každá volba hned zapíše
  // jako neuložená změna (Uložit se rozsvítí), kliknutí jinam ji nechá a vrátit ji jde jen tlačítkem „Zrušit výměnu“.
  function openImage(b, el, isBg) {
    if (imgSel) imgClose(); panel = null;
    var a = el.getAttribute('data-e'), kind = isBg ? 'bg' : 'image', page = pk(b, a), k = K(page, kind, a), p = pending[k], s = saved[k];
    var v = p && !p.del ? p : (s && !(p && p.del) ? s : null), u = v ? E.imgUrl(v.value) : null;
    var raw = rawOf(b, a), orig = (STATE.orig[page] && STATE.orig[page][a]) || null;
    var pos = (u && u.pos ? u.pos : '50% 50%').split(' ').map(function (x) { return parseInt(x, 10); });
    var cs = isBg ? b.win.getComputedStyle(el).backgroundImage : '', m = /url\(["']?([^"')]+)["']?\)/.exec(cs || '');
    imgSel = { b: b, el: el, a: a, page: page, kind: kind, src: u ? u.src : isBg ? (m ? m[1] : '') : el.getAttribute('src'), alt: isBg ? (v ? v.alt || '' : 'light') : (v ? (v.alt || el.alt) : el.alt), px: pos[0], py: pos[1],
      first: isBg ? { style: el.getAttribute('style') } : { src: el.getAttribute('src'), alt: el.alt, pos: el.style.objectPosition }, orig: orig || (s ? null : raw),
      prev: p ? JSON.parse(JSON.stringify(p)) : null, told: false };
    if (!isBg) el.removeAttribute('loading');   // líně načítaný obrázek by novou fotku ukázal až po „doscrollování“
    if (!isBg) el.setAttribute('data-hpe-on', ''); showHl(b, el, isBg ? 'bg' : 'image');
    renderSide(); loadGallery();
  }
  function absU(s) { if (!s.src) return ''; try { return new URL(s.src, s.b.iframe.contentWindow.location.href).href; } catch (x) { return s.src; } }   // relativní img/… vůči stránce, ne vůči /admin/
  function imgPreview() {
    if (!imgSel) return; var el = imgSel.el;
    if (imgSel.kind === 'bg') { if (imgSel.src) E.applyEl(imgSel.b.doc, el, { kind: 'bg', value: imgSel.src + '#p=' + imgSel.px + ',' + imgSel.py, alt: imgSel.alt }); }
    else { el.removeAttribute('srcset'); el.removeAttribute('sizes'); el.removeAttribute('loading'); if (el.parentNode && el.parentNode.tagName === 'PICTURE') $$('source', el.parentNode).forEach(function (x) { x.remove(); });
      if (el.getAttribute('src') !== imgSel.src) el.src = imgSel.src; el.style.objectPosition = imgSel.px + '% ' + imgSel.py + '%'; }
    var pv = $('.vx-pv img', side); if (pv && imgSel.src) { if (pv.getAttribute('src') !== absU(imgSel)) pv.src = absU(imgSel); pv.style.objectPosition = imgSel.px + '% ' + imgSel.py + '%'; }
    var cr = $('.vx-pv .cr', side); if (cr) { cr.style.left = imgSel.px + '%'; cr.style.top = imgSel.py + '%'; }
  }
  // stav panelu → neuložená změna (hned při každé volbě fotky, výřezu, popisu)
  function imgSync() {
    if (!imgSel) return false; var s0 = imgSel, b = s0.b, k = K(s0.page, s0.kind, s0.a);
    var abs = /^https?:/.test(s0.src) ? s0.src : null;
    if (!abs && !/^img\//.test(s0.src || '')) return false;
    var posPart = (s0.px !== 50 || s0.py !== 50) ? '#p=' + s0.px + ',' + s0.py : '';
    var alt = (s0.alt || '').trim() || null, s = saved[k], o = s0.orig;
    var val = s0.src + posPart, had = !!pending[k];
    pending[k] = { page: s0.page, kind: s0.kind, anchor: s0.a, value: val, alt: alt, label: s0.kind === 'bg' ? 'Pozadí sekce' : (s0.alt || 'Obrázek') };
    if (s && s.value === val && (s.alt || null) === alt) delete pending[k];   // stejné jako uložené
    else if (!s && o && s0.kind === 'image' && s0.src === o.src && !posPart && (alt || '') === (o.alt || '')) delete pending[k];   // zpátky na původní
    if (pending[k] && s0.page === '*') eachDoc('*', function (x) { if (x !== b) E.applyOne(x.doc, pending[k]); });
    refreshBar(); renderList();
    if (pending[k] && !had && !s0.told) { s0.told = true; toast((s0.kind === 'bg' ? 'Pozadí změněno' : 'Fotka vyměněna') + ' – nahoře pak Uložit'); }
    return !!pending[k];
  }
  // zavřít panel a změnu nechat (klik jinam, Esc, Hotovo)
  function imgClose() {
    if (!imgSel) return; imgSync(); var s0 = imgSel;
    s0.el.removeAttribute('data-hpe-on'); imgSel = null; hideHl(); refresh();
  }
  function imgCommit() { imgClose(); }
  // výslovně „Zrušit výměnu“
  function imgCancel() {
    if (!imgSel) return; var s0 = imgSel, el = s0.el, f = s0.first, k = K(s0.page, s0.kind, s0.a);
    // zahodí neuloženou výměnu tohoto obrázku (i z dřívějška) → zpět uložená / původní fotka
    delete pending[k]; el.removeAttribute('data-hpe-on'); imgSel = null;
    if (s0.kind === 'bg' && !saved[k]) { if (s0.prev) { var r0 = rawOf(s0.b, s0.a); if (r0.style) el.setAttribute('style', r0.style); else el.removeAttribute('style'); } else if (f.style == null) el.removeAttribute('style'); else el.setAttribute('style', f.style); }
    else restoreEl(s0.page, s0.kind, s0.a);
    hideHl(); refresh();
  }
  var GAL = null;
  async function loadGallery(force) {
    if (GAL && !force) return paintGallery();
    var r = await Promise.all([sb.storage.from('media').list('site', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } }), sb.storage.from('media').list('blog', { limit: 60, sortBy: { column: 'created_at', order: 'desc' } })]);
    GAL = [];
    [['site', r[0]], ['blog', r[1]]].forEach(function (x) { (x[1].data || []).forEach(function (f) { if (f.id && /\.(webp|jpe?g|png|avif)$/i.test(f.name)) GAL.push(media(x[0] + '/' + f.name)); }); });
    paintGallery();
  }
  function paintGallery() {
    var g = $('.vx-gal', side); if (!g || !imgSel || !GAL) return;
    g.innerHTML = GAL.length ? GAL.map(function (u) { return '<button type="button" data-u="' + esc(u) + '" class="' + (u === imgSel.src ? 'on' : '') + '" style="background-image:url(\'' + esc(u) + '\')" title="Použít tuto fotku"></button>'; }).join('') : '<p class="mut" style="grid-column:1/-1">Zatím tu nic není – nahrajte první fotku.</p>';
    $$('button', g).forEach(function (x) { x.onclick = function () { imgSel.src = x.dataset.u; imgPreview(); paintGallery(); imgSync(); }; });
  }
  function shrink(file) {   // max 2000 px, WebP – rychlý web
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { var k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(function (b) { ok(b || file); }, 'image/webp', .85); }; im.onerror = function () { ok(file); }; im.src = URL.createObjectURL(file);
    });
  }
  async function uploadImg(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('Tohle není obrázek.', true); return; }
    if (file.size > 15e6) { toast('Obrázek je moc velký (max 15 MB).', true); return; }
    var lab = $('.vx-up b', side); if (lab) lab.textContent = 'Nahrávám…';
    var blob = await shrink(file), path = 'site/' + Date.now() + '-' + slug(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) + '.webp';
    var r = await sb.storage.from('media').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
    if (r.error) { toast('Nahrání se nepovedlo: ' + r.error.message, true); if (lab) lab.textContent = 'Nahrát z počítače'; return; }
    var u = media(path); if (GAL) GAL.unshift(u);
    if (imgSel) { imgSel.src = u; if (imgSel.kind !== 'bg' && !imgSel.alt) imgSel.alt = ''; imgPreview(); renderSide(); paintGallery(); imgSync(); }
    toast('Fotka nahrána');
  }

  // ---------- skryté texty (22. 12., Helena: „Nevím, jak měnit text v políčkách, které nevidím“) ----------
  // popisky na koni a další texty, které web ukazuje jen po najetí myší / v mobilu / v rozbalovacím menu:
  // 1) přepínač „Ukázat skryté texty“ je v editoru zobrazí natrvalo (čárkovaně orámované),
  // 2) v pravém panelu seznam „Všechny texty na stránce“ s hledáním, úpravou přímo v panelu a tlačítkem „Ukázat na stránce“.
  var SH = (function () { try { return localStorage.getItem('hpv-sh') !== '0'; } catch (x) { return true; } })();
  var TX = { open: false, q: '', f: 'page', n: 60 };
  function whyHidden(doc, win, el) {
    if (el.closest('.nm')) return 'mobilní menu';
    if (el.closest('.nbp')) return 'menu – po najetí myší';
    if (el.closest('.u-legend')) return 'jen v mobilu';
    var d = el.closest('details'); if (d && !d.open && !el.closest('summary')) return 'rozbalovací';
    for (var n = el; n && n !== doc.body; n = n.parentElement) {
      if (n.hasAttribute('hidden')) return 'skrytý';
      var cs = win.getComputedStyle(n);
      if (cs.display === 'none') return 'skrytý (třeba jen v mobilu)';
      if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < .05) { n.setAttribute('data-hpe-hider', ''); return 'po najetí myší'; }
      if (n !== el && /hidden|clip/.test(cs.overflow + cs.overflowY) && n.getBoundingClientRect().height < 2) { n.setAttribute('data-hpe-hider-h', ''); return 'rozbalovací'; }   // sbalený řádek (program semináře…)
    }
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return 'skrytý';
    var W = doc.documentElement.clientWidth;
    if (r.right < 2 || r.left > W - 2) {   // vodorovný posuvný pás (Jak ošetření probíhá…) – v editoru je vidět jen jeho konec
      for (var t = el.parentElement; t && t !== doc.body; t = t.parentElement) { var tf = win.getComputedStyle(t).transform; if (tf && tf !== 'none' && t.scrollWidth > W * 1.2) { t.setAttribute('data-hpe-hider-x', ''); for (var u = t.parentElement; u && u.tagName !== 'MAIN' && u !== doc.body; u = u.parentElement) u.setAttribute('data-hpe-hider-xa', ''); break; } }
      return 'posuvný pás – mimo obrazovku';
    }
    return '';
  }
  function scanHidden(b) {   // označí skryté texty (data-hpe-hid = důvod); měří se bez režimu „ukázat skryté“
    var doc = b.doc, win = b.win; if (!doc || !doc.body || doc.querySelector('[data-hpe-rv]')) return;
    var root = doc.documentElement, on = root.classList.contains('hpe-sh'); root.classList.remove('hpe-sh');
    $$('[data-hpe-hid]', doc).forEach(function (x) { x.removeAttribute('data-hpe-hid'); }); $$('[data-hpe-hider],[data-hpe-hider-h],[data-hpe-hider-x],[data-hpe-hider-xa]', doc).forEach(function (x) { ['', '-h', '-x', '-xa'].forEach(function (k) { x.removeAttribute('data-hpe-hider' + k); }); });
    $$('[data-e]', doc).forEach(function (el) { var a = el.getAttribute('data-e'); if (/^b:/.test(a)) return; var w = whyHidden(doc, win, el); if (w) el.setAttribute('data-hpe-hid', w); });
    if (on) root.classList.add('hpe-sh');
  }
  function applySH(b) { if (b.doc) b.doc.documentElement.classList.toggle('hpe-sh', SH); }
  function setSH(v) {
    SH = v; try { localStorage.setItem('hpv-sh', v ? '1' : '0'); } catch (x) {}
    var c = $('#shh'); if (c) c.checked = v;
    boards.forEach(function (b) { if (b.ready) applySH(b); }); placeHl();
  }
  function reveal(b, el) {   // dočasně zviditelní skrytý prvek (a jeho rodiče) → funkce, která vše vrátí
    var rec = [], win = b.win, st = function (n, p, v) { var o = n.style.getPropertyValue(p), pr = n.style.getPropertyPriority(p); n.style.setProperty(p, v, 'important'); rec.push(function () { if (o) n.style.setProperty(p, o, pr); else n.style.removeProperty(p); }); };
    for (var n = el; n && n !== b.doc.body; n = n.parentElement) {
      (function (n) {
        if (n.tagName === 'DETAILS' && !n.open) { n.open = true; rec.push(function () { n.open = false; }); }
        if (n.hasAttribute('hidden')) { n.removeAttribute('hidden'); rec.push(function () { n.setAttribute('hidden', ''); }); }
        var cs = win.getComputedStyle(n);
        if (cs.display === 'none') st(n, 'display', n.tagName === 'LI' ? 'list-item' : /^(SPAN|B|STRONG|EM|SMALL|A|I|CITE)$/.test(n.tagName) ? 'inline-block' : 'block');
        if (cs.visibility === 'hidden') st(n, 'visibility', 'visible');
        if (parseFloat(cs.opacity) < .05) st(n, 'opacity', '1');
        if (n !== el && /hidden|clip/.test(cs.overflow + cs.overflowY) && n.getBoundingClientRect().height < 2) { st(n, 'height', 'auto'); st(n, 'overflow', 'visible'); }
        if (n.hasAttribute('data-hpe-hider-x')) { st(n, 'transform', 'none'); st(n, 'flex-wrap', 'wrap'); st(n, 'width', 'auto'); st(n, 'max-width', '100%'); }
      })(n);
    }
    el.setAttribute('data-hpe-rv', ''); rec.push(function () { el.removeAttribute('data-hpe-rv'); });
    return function () { rec.reverse().forEach(function (f) { try { f(); } catch (x) {} }); };
  }
  function txItems(b) {
    if (!b || !b.doc || !b.ready) return null;
    var seen = {}, out = [];
    $$('[data-e]', b.doc).forEach(function (el) {
      var a = el.getAttribute('data-e'); if (/^(g?i|b):/.test(a) || el.closest('[data-hpdyn]')) return;
      var h = el.getAttribute('data-hpe-hid') || '';
      if (seen[a]) { seen[a].els.push(el); if (!h) seen[a].hid = ''; return; }
      out.push(seen[a] = { a: a, els: [el], g: isG(a), hid: h, p: el.getAttribute('data-em') === 'p' });
    });
    return out;
  }
  function curText(b, a) { var k = K(pk(b, a), 'text', a), p = pending[k]; if (p && !p.del) return p.value; if (p && p.del) return original(b, a) || ''; var v = baseline(b, a); if (!v) { var el = E.findAll(b.doc, a)[0]; v = el ? el.innerHTML : ''; } return v; }
  function txList(b) {
    var all = txItems(b); if (!all) return { html: '<div class="vx-empty">Načítám stránku…</div>', n: 0, h: 0 };
    var q = fold(TX.q.trim()), hid = all.filter(function (x) { return x.hid && !x.g; }).length;
    var list = all.filter(function (x) { if (q) return fold(plain(curText(b, x.a))).indexOf(q) >= 0; return TX.f === 'glob' ? x.g : TX.f === 'hid' ? (x.hid && !x.g) : !x.g; });
    var more = list.length > TX.n; list = list.slice(0, TX.n);
    var html = list.map(function (it) {
      var v = curText(b, it.a), ch = !!pending[K(pk(b, it.a), 'text', it.a)];
      return '<div class="vx-ti' + (ch ? ' ch' : '') + (it.hid ? ' hid' : '') + '" data-a="' + esc(it.a) + '"><div class="vx-ti-m">' + (it.hid ? '<span class="vx-tag">' + esc(it.hid) + '</span>' : '') + (it.g ? '<span class="vx-tag g">celý web</span>' : '') +
        '<button class="lnk" type="button" data-show>Ukázat na stránce</button></div>' +
        (it.p ? '<input class="vx-ti-e" data-plain value="' + esc(plain(v)) + '" aria-label="Text">' : '<div class="vx-ti-e" contenteditable="true" spellcheck="true" role="textbox" aria-label="Text">' + E.sanitize(v) + '</div>') + '</div>';
    }).join('') || '<div class="vx-empty">' + (q ? 'Nic nenalezeno.' : TX.f === 'hid' ? 'Na této stránce nejsou žádné skryté texty.' : 'Žádné texty.') + '</div>';
    if (more) html += '<button class="b g" type="button" id="txmore">Zobrazit další texty</button>';
    return { html: html, n: all.length, h: hid };
  }
  function txBlock(b) {
    var L = txList(b);
    return '<details class="vx-tx" id="tx"' + (TX.open ? ' open' : '') + '><summary><span><b>Všechny texty na stránce</b><small>včetně skrytých – popisky po najetí myší, mobilní verze</small></span>' + (L.h ? '<em>' + L.h + ' skrytých</em>' : '') + '</summary>' +
      '<div class="vx-tx-b"><label class="vx-q"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg><input type="search" id="txq" placeholder="Hledat text na stránce" autocomplete="off" value="' + esc(TX.q) + '"></label>' +
      '<div class="vx-seg" id="txf">' + [['page', 'Obsah stránky'], ['hid', 'Skryté' + (L.h ? ' (' + L.h + ')' : '')], ['glob', 'Menu a patička']].map(function (o) { return '<button type="button" data-f="' + o[0] + '"' + (TX.f === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>' +
      '<p class="mut vx-tip">Pište rovnou do políčka – změna se hned ukáže na stránce. Nakonec nahoře <b>Uložit</b>.</p>' +
      '<div class="vx-txl" id="txl">' + L.html + '</div></div></details>';
  }
  function txRefreshList(b) { var box = $('#txl', side); if (!box) return; box.innerHTML = txList(b).html; bindTxList(b); }
  function bindTx(b) {
    var d = $('#tx', side); if (!d) return;
    d.addEventListener('toggle', function () { TX.open = d.open; });
    $('#txq', side).oninput = debounce(function () { TX.q = $('#txq', side).value; TX.n = 60; txRefreshList(b); }, 200);
    $$('#txf button', side).forEach(function (x) { x.onclick = function () { TX.f = x.dataset.f; TX.n = 60; $$('#txf button', side).forEach(function (y) { y.classList.toggle('on', y === x); }); txRefreshList(b); }; });
    bindTxList(b);
  }
  function bindTxList(b) {
    var m = $('#txmore', side); if (m) m.onclick = function () { TX.n += 60; txRefreshList(b); };
    $$('.vx-ti', side).forEach(function (row) {
      var a = row.dataset.a, f = $('.vx-ti-e', row), t = null;
      var go = function () { clearTimeout(t); txCommit(b, a, f, row); };
      f.addEventListener('input', function () { clearTimeout(t); t = setTimeout(go, 450); });
      f.addEventListener('blur', go);
      f.addEventListener('focus', function () { var el = txEl(b, a); if (el && view.z >= EDIT_Z) showHl(b, el, 'text'); });
      f.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !(e.shiftKey && !f.hasAttribute('data-plain'))) { e.preventDefault(); go(); f.blur(); }
        else if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); }
        if (e.key === 'Escape') { f.blur(); }
      });
      f.addEventListener('paste', function (e) { if (f.hasAttribute('data-plain')) return; e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s*\n\s*/g, ' ')); });
      $('[data-show]', row).onclick = function () { txShow(b, a, row); };
    });
  }
  function txEl(b, a) {   // viditelný výskyt textu (menu je na počítači i v mobilním menu)
    var els = E.findAll(b.doc, a);
    return els.filter(function (e) { return !e.getAttribute('data-hpe-hid'); })[0] || els.filter(function (e) { return !e.closest('.nm'); })[0] || els[0] || null;
  }
  function txCommit(b, a, f, row) {
    if (!b.doc) return;
    var page = pk(b, a), k = K(page, 'text', a), isP = f.hasAttribute('data-plain');
    var val = isP ? f.value.replace(/\s+/g, ' ').trim() : E.sanitize(f.innerHTML.replace(/&nbsp;/g, ' ')).replace(/(<br>\s*)+$/, '');
    if (!plain(val)) { toast('Text nemůže zůstat prázdný – vracím ho zpět.', true); if (isP) f.value = plain(curText(b, a)); else f.innerHTML = E.sanitize(curText(b, a)); return; }
    if (editing && editing.a === a) cancelText();
    var base = baseline(b, a), same = isP ? plain(base) === val : E.sanitize(base) === val;
    var prev = pending[k] && !pending[k].del ? pending[k].value : null;
    if (same && !(pending[k] && pending[k].del)) { if (!pending[k]) return; delete pending[k]; restoreEl(page, 'text', a); }
    else {
      if (prev === val) return;
      pending[k] = { page: page, kind: 'text', anchor: a, value: val, alt: null, label: short(val) };
      eachDoc(page, function (x) { E.findAll(x.doc, a).forEach(function (el) { E.applyEl(x.doc, el, pending[k]); }); });
    }
    if (row) row.classList.toggle('ch', !!pending[k]);
    refreshBar(); renderList(); renderPending();
    if (hlCur && hlCur.b === b) placeHl();
  }
  var txUndo = null, txT = 0;
  function txShow(b, a, row) {
    var el = txEl(b, a); if (!el) return;
    if (el.closest('.nm')) { toast('Tenhle text je jen v mobilním menu – upravte ho tady v panelu.'); return; }
    if (txUndo) { txUndo(); txUndo = null; } clearTimeout(txT);
    var un = reveal(b, el); txUndo = un;
    measure(b);
    setTimeout(function () {
      var top = Math.max(0, el.getBoundingClientRect().top - 160);
      focusBoard(b, top);
      setTimeout(function () { showHl(b, el, 'text'); $('span', hl).textContent = 'Tady je – upravte ho v panelu vpravo nebo klikněte a pište'; }, 760);
    }, 60);
    txT = setTimeout(function () { if (txUndo === un && !(editing && editing.el === el)) { un(); txUndo = null; hideHl(); measure(b); } }, 6000);
    if (row) { row.classList.add('fl'); setTimeout(function () { row.classList.remove('fl'); }, 1200); }
  }

  // ---------- pravý panel ----------
  function refresh() { renderSide(); renderList(); var n = Object.keys(pending).length; $('#save').disabled = !n; $('#discard').disabled = !n;
    $('#save span').innerHTML = 'Uložit' + (n ? ' <span class="cnt">' + n + '</span>' : ''); $('#st').textContent = n ? 'Neuložené změny' : ''; }
  function orphanList() {
    var out = (STATE.orphans || []).filter(function (o) { return saved[K(o.page, o.kind, o.anchor)]; });
    boards.forEach(function (b) { if (!b.ready || !b.doc || b.noAnchors) return;
      Object.keys(saved).forEach(function (k) { var s = saved[k]; if (s.page !== b.page || s.kind === 'meta') return;
        if (!b.doc.querySelector('[data-e="' + s.anchor.replace(/"/g, '') + '"]') && !out.some(function (o) { return o.anchor === s.anchor && o.page === s.page; })) out.push(s); }); });
    return out;
  }
  var KIND_L = { image: 'Nový obrázek', bg: 'Nové pozadí sekce', meta: 'Vyhledávače' };
  function changeRow(k, p, isPending) {
    var img = p.kind === 'image' || p.kind === 'bg', u = img ? E.imgUrl(p.value).src : '';
    var t = p.del ? 'Vrátit původní' : p.kind === 'meta' ? (p.anchor === 'title' ? 'Titulek: ' : 'Popis: ') + short(p.value, 60) : KIND_L[p.kind] || short(p.value, 70);
    return '<div class="vx-c' + (p.del ? ' del' : '') + '" data-k="' + esc(k) + '"><span class="k' + (img && u ? ' im' : '') + '"' + (img && u ? ' style="background-image:url(\'' + esc(u) + '\')"' : '') + '>' + (img && u ? '' : p.page === '*' ? IC.globe : IC[p.kind] || IC.text) + '</span>' +
      '<span class="t"><b>' + esc(t) + '</b><small>' + esc(pname(p.page)) + (p.del ? ' · ' + esc(p.label || '') : '') + '</small></span>' +
      (isPending ? '<button class="ic-b x" type="button" data-drop title="Zrušit tuto změnu">' + IC.x + '</button>' : '') + '</div>';
  }
  function adminLink(b) {   // tlačítko do příslušné sekce administrace (článek, produkt, seminář)
    var i = INFO[b.page] || {};
    if (i.k === 'post' && i.s) return '<a class="b g vx-ext" href="index.html#blog?open=' + encodeURIComponent(i.s) + '" target="_blank" rel="noopener">' + IC.ext + 'Upravit článek v Blogu</a>';
    if (i.k === 'product' && i.s) return '<a class="b g vx-ext" href="index.html#produkty?open=' + encodeURIComponent(i.s) + '" target="_blank" rel="noopener">' + IC.ext + 'Upravit v obchodě</a>';
    if (i.k === 'event') return '<a class="b g vx-ext" href="index.html#terminy" target="_blank" rel="noopener">' + IC.ext + 'Upravit v Seminářích</a>';
    if (b.page === 'blog.html') return '<a class="b g vx-ext" href="index.html#blog" target="_blank" rel="noopener">' + IC.ext + 'Články spravujete v Blogu</a>';
    if (b.page === 'obchod.html') return '<a class="b g vx-ext" href="index.html#produkty" target="_blank" rel="noopener">' + IC.ext + 'E-knihy spravujete v Produktech</a>';
    return '';
  }
  function metaVal(b, a) { var p = pending[K(b.page, 'meta', a)]; if (p && !p.del) return p.value; var s = saved[K(b.page, 'meta', a)]; if (s && !(p && p.del)) return s.value; return b.raw ? (b.raw['meta:' + a] || {}).h || '' : ''; }
  function seoHtml(b) {
    if (!b.raw) return '<div class="vx-seo"><h4>Vyhledávače</h4><div class="vx-empty">Načítám…</div></div>';
    var t = metaVal(b, 'title'), d = metaVal(b, 'desc');
    return '<div class="vx-seo"><h4>' + IC.meta + 'Vyhledávače (Google)</h4>' +
      '<div class="vx-snip"><small>helenapokorova.cz › ' + esc(b.page.replace(/\.html$/, '')) + '</small><b id="snt">' + esc(t) + '</b><span id="snd">' + esc(d) + '</span></div>' +
      '<label class="fl"><span>Titulek stránky <small class="vx-cnt" id="ct"></small></span><input id="mt" maxlength="60" value="' + esc(t) + '"></label>' +
      '<label class="fl"><span>Popis ve výsledcích hledání <small class="vx-cnt" id="cd"></small></span><textarea id="md" maxlength="155" rows="4">' + esc(d) + '</textarea></label>' +
      '<p class="mut vx-tip">Titulek do 60 znaků, popis do 155 – delší Google stejně zkrátí. Napište, co na stránce lidé najdou.</p>' +
      (saved[K(b.page, 'meta', 'title')] || saved[K(b.page, 'meta', 'desc')] ? '<button class="lnk" type="button" id="mrev">Vrátit původní titulek a popis</button>' : '') + '</div>';
  }
  function bindSeo(b) {
    var mt = $('#mt', side), md = $('#md', side); if (!mt) return;
    var cnt = function () { $('#ct', side).textContent = mt.value.length + '/60'; $('#cd', side).textContent = md.value.length + '/155';
      $('#ct', side).classList.toggle('hi', mt.value.length > 55); $('#cd', side).classList.toggle('hi', md.value.length > 145);
      $('#snt', side).textContent = mt.value; $('#snd', side).textContent = md.value; };
    var put = function (a, v) {
      v = v.replace(/\s+/g, ' ').trim(); var k = K(b.page, 'meta', a), s = saved[k], base = s ? s.value : (b.raw['meta:' + a] || {}).h || '';
      if (!v) { toast('Titulek ani popis nemůžou zůstat prázdné.', true); return; }
      if (v === base) delete pending[k]; else pending[k] = { page: b.page, kind: 'meta', anchor: a, value: v, alt: null, label: v };
      refreshBar();
    };
    cnt();
    mt.oninput = cnt; md.oninput = cnt;
    mt.onchange = function () { put('title', mt.value); renderPending(); }; md.onchange = function () { put('desc', md.value); renderPending(); };
    if ($('#mrev', side)) $('#mrev', side).onclick = function () { ['title', 'desc'].forEach(function (a) { if (saved[K(b.page, 'meta', a)]) revert(K(b.page, 'meta', a)); }); };
  }
  function refreshBar() { var n = Object.keys(pending).length; $('#save').disabled = !n; $('#discard').disabled = !n; $('#save span').innerHTML = 'Uložit' + (n ? ' <span class="cnt">' + n + '</span>' : ''); $('#st').textContent = n ? 'Neuložené změny' : ''; }
  function renderPending() { var box = $('#pend', side); if (!box) return; var pk0 = Object.keys(pending); box.innerHTML = pk0.length ? pk0.map(function (k) { return changeRow(k, pending[k], true); }).join('') : '<div class="vx-empty">Zatím žádné. Klikněte na text nebo obrázek na stránce.</div>'; bindRows(); }
  function bindRows() {
    $$('[data-drop]', side).forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); dropPending(x.closest('[data-k]').dataset.k); }; });
    $$('.vx-c', side).forEach(function (x) { x.onclick = function () { jump(x.dataset.k); }; });
  }
  function sitePanel(t) {   // kontakt / lišta s oznámením – ukládá se rovnou do Nastavení (settings)
    if (t === 'kontakt') { var c = SET.contact;
      return '<div class="vx-pp"><div><h3>Kontakt</h3><p class="mut">Telefon a e-mail v menu, v patičce, na stránce Kontakt i v e-mailech. Platí pro celý web.</p></div>' +
        '<label class="fl"><span>Telefon</span><input id="sp" type="tel" value="' + esc(c.phone || '') + '" placeholder="606 309 281"></label>' +
        '<label class="fl"><span>E-mail</span><input id="se" type="email" value="' + esc(c.email || '') + '" placeholder="helenapokorova@gmail.com"></label>' +
        '<div class="vx-row"><button class="b g" type="button" data-close>Zavřít</button><button class="b" type="button" id="ssave">Uložit kontakt</button></div>' +
        '<p class="mut vx-tip">Další údaje (adresa, sítě) najdete v <a href="index.html#nastaveni" target="_blank">Nastavení</a>.</p></div>'; }
    var a = SET.announce;
    return '<div class="vx-pp"><div><h3>Lišta s oznámením</h3><p class="mut">Krátká zpráva, která návštěvníkům vyjede dole na každé stránce – nový termín, dovolená…</p></div>' +
      '<label class="sw full"><input type="checkbox" id="aon"' + (a.enabled ? ' checked' : '') + '><i></i><span><b>Zobrazit oznámení</b><small>Návštěvník ho může zavřít.</small></span></label>' +
      '<label class="fl"><span>Text oznámení</span><textarea id="atx" rows="3" maxlength="140" placeholder="Např. Nový termín semináře Komunikace s koňmi – 14. března">' + esc(a.text || '') + '</textarea></label>' +
      '<label class="fl"><span>Odkaz <small>(kam vede „Více“)</small></span><select id="aln">' + linkOptions(a.link || '', true) + '</select></label>' +
      '<label class="fl"><span>Text odkazu</span><input id="alt" value="' + esc(a.link_text || '') + '" placeholder="Více"></label>' +
      '<div class="vx-annp" style="--ann:' + esc(/^#[0-9a-f]{3,8}$/i.test(a.color || '') ? a.color : '#2D3829') + '"><span class="ann-dot"></span><span id="apv">' + esc(a.text || 'Text oznámení') + '</span><u>' + esc(a.link_text || 'Více') + ' →</u></div>' +
      '<div class="vx-row"><button class="b g" type="button" data-close>Zavřít</button><button class="b" type="button" id="ssave">Uložit oznámení</button></div></div>';
  }
  function bindSitePanel(t) {
    $$('[data-close]', side).forEach(function (x) { x.onclick = function () { panel = null; renderSide(); }; });
    if (t === 'oznameni') { $('#atx', side).oninput = function () { $('#apv', side).textContent = this.value || 'Text oznámení'; }; $('#alt', side).oninput = function () { $('.vx-annp u', side).textContent = (this.value || 'Více') + ' →'; };
      $('#aln', side).onchange = function () { if (this.value === '__x') { var v = prompt('Adresa odkazu (https://… nebo stránka webu, např. seminare.html):', '') || ''; var h = E.safeHref(v); if (h) { var o = document.createElement('option'); o.value = h; o.textContent = h; this.insertBefore(o, this.firstChild); this.value = h; } else this.value = ''; } }; }
    $('#ssave', side).onclick = async function () {
      var key = t === 'kontakt' ? 'contact' : 'announce', v = Object.assign({}, SET[key]);
      if (t === 'kontakt') { v.phone = $('#sp', side).value.trim(); v.email = $('#se', side).value.trim();
        if (v.email && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.email)) { toast('E-mail nevypadá správně.', true); return; }
        if (v.phone && !/^[+\d\s]{9,17}$/.test(v.phone)) { toast('Telefon může obsahovat jen číslice a mezery.', true); return; } }
      else { v.enabled = $('#aon', side).checked; v.text = $('#atx', side).value.trim(); v.link = $('#aln', side).value; v.link_text = $('#alt', side).value.trim(); if (v.enabled && !v.text) { toast('Napište text oznámení.', true); return; } }
      this.disabled = true; var r = await sb.from('settings').upsert({ key: key, value: v }); this.disabled = false;
      if (r.error) { toast('Uložení se nepovedlo: ' + r.error.message, true); return; }
      SET[key] = v; toast(t === 'kontakt' ? 'Kontakt uložen – na webu hned' : 'Oznámení uloženo – na webu hned');
    };
  }
  var sideLater = false;
  function renderSide() {
    if (!side) return;
    // Helena píše do políčka v seznamu textů → panel nepřekreslovat (ztratila by kurzor); dokreslit po opuštění políčka
    var ae = document.activeElement;
    if (!imgSel && !editing && ae && side.contains(ae) && ae.closest('.vx-ti, .vx-tx-b')) { if (!sideLater) { sideLater = true; ae.addEventListener('blur', function () { setTimeout(function () { sideLater = false; if (!side.contains(document.activeElement) || !document.activeElement.closest('.vx-ti, .vx-tx-b')) renderSide(); }, 50); }, { once: true }); } return; }
    var sy = side.scrollTop, keepScroll = !imgSel && !editing && !!$('#tx', side);
    var html = '';
    if (imgSel) {
      var s = imgSel, bg = s.kind === 'bg';
      html += '<div class="vx-pp"><div><h3>' + (bg ? 'Pozadí sekce' : 'Obrázek') + '</h3><p class="mut">' + esc(pname(s.page)) + (s.page === '*' ? ' – změna se projeví na všech stránkách' : '') + '</p></div>' +
        '<div class="vx-pv">' + (s.src ? '<img src="' + esc(absU(s)) + '" alt="" style="object-position:' + s.px + '% ' + s.py + '%">' : '<p class="vx-pv-e">Sekce zatím nemá obrázek v pozadí.<br>Vyberte fotku níže.</p>') + '<span class="cr" style="left:' + s.px + '%;top:' + s.py + '%"></span></div>' +
        '<div class="vx-row vx-iact"><button class="b g" type="button" id="icancel" title="Vrátit fotku, která tu byla před otevřením">Zrušit výměnu</button><button class="b" type="button" id="iok">Hotovo</button></div>' +
        '<div class="vx-info">' + IC.info + '<span>Klikněte na fotku níže – na stránce se vymění hned. Pak nahoře <b>Uložit</b>.</span></div>' +
        '<label class="dz vx-up"><input type="file" accept="image/*"><span class="dz-th">' + IC.up + '</span><span class="dz-t"><b>Nahrát z počítače</b><small>JPG, PNG nebo WebP – zmenší se samo</small></span></label>' +
        '<div><h4>Dříve nahrané fotky</h4><div class="vx-gal"><p class="mut">Načítám…</p></div></div>' +
        (bg ? '<div><h4>Čitelnost textu</h4><div class="vx-seg" id="veil">' + [['light', 'Zesvětlit'], ['dark', 'Ztmavit'], ['', 'Bez úprav']].map(function (o) { return '<button type="button" data-v="' + o[0] + '"' + ((s.alt || '') === o[0] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div><p class="mut vx-tip">Přes fotku se dá jemný závoj, aby text na ní byl dobře čitelný.</p></div>'
          : '<label class="fl"><span>Popis obrázku <small>(pro nevidomé a Google)</small></span><input id="ialt" value="' + esc(s.alt || '') + '" placeholder="např. Helena ošetřuje koně"></label>') +
        '<div><h4>Výřez fotky</h4><div class="vx-rng"><span>Do stran</span><input type="range" id="ipx" min="0" max="100" value="' + s.px + '"><span>Nahoru/dolů</span><input type="range" id="ipy" min="0" max="100" value="' + s.py + '"></div></div>' +
        '<div class="vx-row"><button class="b" type="button" id="iok2">Hotovo</button></div>' +
        (saved[K(s.page, s.kind, s.a)] ? '<button class="lnk" type="button" id="irev">' + (bg ? 'Odebrat pozadí (vrátit původní)' : 'Vrátit původní obrázek') + '</button>' : '') + '</div>';
      side.innerHTML = html;
      $('.vx-up input', side).onchange = function () { uploadImg(this.files[0]); };
      var dz = $('.vx-up', side);
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('over'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('over'); });
      dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('over'); uploadImg(e.dataTransfer.files[0]); });
      if ($('#ialt', side)) { $('#ialt', side).oninput = function () { imgSel.alt = this.value; }; $('#ialt', side).onchange = imgSync; }
      $$('#veil button', side).forEach(function (x) { x.onclick = function () { imgSel.alt = x.dataset.v; $$('#veil button', side).forEach(function (y) { y.classList.toggle('on', y === x); }); imgPreview(); imgSync(); }; });
      $('#ipx', side).oninput = function () { imgSel.px = +this.value; imgPreview(); };
      $('#ipy', side).oninput = function () { imgSel.py = +this.value; imgPreview(); };
      $('#ipx', side).onchange = $('#ipy', side).onchange = imgSync;
      $('#iok', side).onclick = imgCommit; $('#iok2', side).onclick = imgCommit; $('#icancel', side).onclick = imgCancel;
      if ($('#irev', side)) $('#irev', side).onclick = function () { var x = imgSel; revert(K(x.page, x.kind, x.a)); };
      paintGallery(); return;
    }
    if (panel === 'kontakt' || panel === 'oznameni') { side.innerHTML = sitePanel(panel) + pendingHtml(); bindSitePanel(panel); bindRows(); return; }
    if (panel && panel.t === 'dyn') {
      var d = DYN[panel.k] || [panel.k, 'index.html', ''], al = panel.b && adminLink(panel.b);
      html += '<div class="vx-pp"><div><h3>Tohle se upravuje jinde</h3><p class="mut">' + esc(pname(panel.b.page)) + '</p></div><div class="vx-dyn"><b>' + esc(d[2]) + '</b><span>Tuhle část stránky skládá web sám z dat v administraci (sekce <b>' + esc(d[0]) + '</b>), proto ji tady přepsat nejde – změna by se při další aktualizaci přepsala.</span></div>' +
        (al || '<a class="b vx-ext" href="' + esc(d[1]) + '" target="_blank" rel="noopener">' + IC.ext + 'Otevřít sekci ' + esc(d[0]) + '</a>') + '<button class="lnk" type="button" data-close>Zpět</button></div>';
      side.innerHTML = html + pendingHtml(); $('[data-close]', side).onclick = function () { panel = null; renderSide(); }; bindRows(); return;
    }
    if (panel && panel.t === 'sec') {
      var sk = K(panel.b.page, 'bg', panel.el.getAttribute('data-e'));
      html += '<div class="vx-pp"><div><h3>Sekce stránky</h3><p class="mut">' + esc(pname(panel.b.page)) + '</p></div>' +
        '<div class="vx-info">' + IC.info + '<span>Klikli jste mimo text. Texty a fotky upravíte kliknutím přímo na ně. Sekci můžete dát fotku do pozadí.</span></div>' +
        '<button class="b" type="button" id="bgo">' + IC.bg + (saved[sk] || pending[sk] ? 'Změnit pozadí' : 'Změnit pozadí (přidat fotku)') + '</button><button class="lnk" type="button" data-close>Zpět</button></div>';
      side.innerHTML = html + pendingHtml(); $('#bgo', side).onclick = function () { var p = panel; panel = null; openImage(p.b, p.el, true); }; $('[data-close]', side).onclick = function () { panel = null; renderSide(); }; bindRows(); return;
    }
    if (editing) {
      var lk = editing.el.tagName === 'A' ? editing.el : null;
      html += '<div class="vx-pp vx-sel"><div><h3>Úprava textu</h3><p class="mut">' + esc(pname(editing.page)) + '</p></div>' +
        (editing.page === '*' ? '<div class="vx-warn"><b>Platí pro celý web</b><span>Tohle je součást menu nebo patičky – změna se projeví na všech stránkách.</span></div>' : '') +
        '<div class="vx-info">' + IC.info + '<span>Pište přímo do stránky. <b>Enter</b> = hotovo, <b>Shift+Enter</b> = nový řádek, <b>Esc</b> = zrušit.' + (editing.plain ? '' : ' Tučné písmo a kurzívu najdete v černé liště nad textem.') + '</span></div>' +
        (lk ? '<label class="fl"><span>Kam tlačítko vede</span><select id="lhref">' + linkOptions(currentHref(editing.b, editing.a, lk)) + '</select></label>' : '') +
        (saved[K(editing.page, 'text', editing.a)] ? '<div><h4>Původní text</h4><div class="vx-el">' + esc(plain(original(editing.b, editing.a) || '')) + '</div></div><button class="lnk" type="button" id="trev">Vrátit původní text</button>' : '') + '</div>';
    } else if (cur) {
      var al2 = adminLink(cur);
      html += '<div class="vx-pg"><div><h3>' + esc(pname(cur.page)) + '</h3><p class="mut">' + esc(cur.page) + ' · <a href="' + esc(BASE + cur.page) + '" target="_blank" rel="noopener">otevřít na webu</a></p></div>' + al2 + '</div>';
      html += txBlock(cur);
      html += seoHtml(cur);
    }
    html += pendingHtml();
    html += '<div class="vx-info">' + IC.info + '<span>Po uložení se změny na webu ukážou hned a natrvalo se propíšou <b>do 30 minut</b>.</span></div>';
    var na = boards.filter(function (x) { return x.ready && x.noAnchors; });
    if (na.length) html += '<div class="vx-warn"><b>Web se právě přestavuje</b><span>' + esc(na.map(function (x) { return pname(x.page); }).join(', ')) + ' teď nejdou upravovat. Zkuste to prosím za pár minut znovu (obnovte stránku).</span></div>';
    var orph = orphanList();
    if (orph.length) html += '<div class="vx-warn"><b>' + orph.length + (orph.length === 1 ? ' úprava už nemá' : ' úpravy už nemají') + ' své místo</b><span>Text na webu se mezitím změnil, takže se tyto úpravy nezobrazují:</span>' +
      orph.map(function (o) { return '<div class="vx-h"><b>' + esc(short(o.value, 50) || 'obrázek') + '</b><small>' + esc(pname(o.page)) + '</small><button class="lnk" type="button" data-orph="' + esc(K(o.page, o.kind, o.anchor)) + '">Smazat</button></div>'; }).join('') + '</div>';
    var b = cur, hk = Object.keys(saved).filter(function (k) { return !b || saved[k].page === b.page || saved[k].page === '*'; }).sort(function (x, y) { return (saved[y].updated_at || '').localeCompare(saved[x].updated_at || ''); });
    html += '<div><h4>Historie úprav' + (b ? ' – ' + esc(pname(b.page)) + ' a celý web' : ' – celý web') + '</h4><div class="vx-hi">' + (hk.length ? hk.map(function (k) { var s = saved[k];
      var lab = s.kind === 'image' ? 'Obrázek: ' + (s.alt || 'vyměněný') : s.kind === 'bg' ? 'Pozadí sekce' : s.kind === 'link' ? 'Odkaz → ' + s.value : s.kind === 'meta' ? (s.anchor === 'title' ? 'Titulek: ' : 'Popis: ') + short(s.value, 50) : short(s.value, 60);
      return '<div class="vx-h"><b>' + esc(lab) + '</b><small>' + esc((s.page === '*' ? 'Celý web · ' : b ? '' : pname(s.page) + ' · ') + when(s.updated_at)) + '</small>' +
        (pending[k] && pending[k].del ? '<span class="chip wait">vrátí se</span>' : '<button class="lnk" type="button" data-rev="' + esc(k) + '">Vrátit původní</button>') + '</div>'; }).join('') : '<div class="vx-empty">Na této stránce zatím nic upraveno není.</div>') + '</div></div>';
    side.innerHTML = html;
    bindRows();
    if (cur && !editing) { bindSeo(cur); bindTx(cur); }
    $$('[data-rev]', side).forEach(function (x) { x.onclick = function () { revert(x.dataset.rev); }; });
    if (keepScroll && $('#tx', side)) side.scrollTop = sy;
    $$('[data-orph]', side).forEach(function (x) { x.onclick = async function () { if (!confirm('Smazat tuto úpravu? Na webu se stejně nezobrazuje.')) return; await removeSaved(saved[x.dataset.orph] || {}); await loadSaved(); STATE.orphans = (STATE.orphans || []).filter(function (o) { return K(o.page, o.kind, o.anchor) !== x.dataset.orph; }); refresh(); toast('Smazáno'); }; });
    if ($('#trev', side)) $('#trev', side).onclick = function () { var ed = editing; cancelText(); revert(K(ed.page, 'text', ed.a)); };
    if ($('#lhref', side)) $('#lhref', side).onchange = function () {
      var ed = editing, v = this.value;
      if (v === '__x') { v = prompt('Adresa odkazu (https://… nebo stránka webu, např. kontakt.html):', currentHref(ed.b, ed.a, ed.el)) || ''; }
      var h = E.safeHref(v); if (!h) { if (v) toast('Tuhle adresu nejde použít.', true); return; }
      var k = K(ed.page, 'link', ed.a), base = (saved[k] && saved[k].value) || rawOf(ed.b, ed.a).href;
      if (h === base) delete pending[k]; else pending[k] = { page: ed.page, kind: 'link', anchor: ed.a, value: h, alt: null, label: 'Odkaz → ' + h };
      if (ed.page === '*') eachDoc('*', function (x) { E.findAll(x.doc, ed.a).forEach(function (el) { if (el.tagName === 'A') el.setAttribute('href', h); }); }); else ed.el.setAttribute('href', h);
      refresh();
    };
  }
  function pendingHtml() {
    var pk0 = Object.keys(pending);
    return '<div><h4>Neuložené změny</h4><div class="vx-ch" id="pend">' + (pk0.length ? pk0.map(function (k) { return changeRow(k, pending[k], true); }).join('') : '<div class="vx-empty">Zatím žádné. Klikněte na text nebo obrázek na stránce.</div>') + '</div></div>';
  }
  function currentHref(b, a, el) { var p = pending[K(pk(b, a), 'link', a)]; return p ? p.value : el.getAttribute('href'); }
  function linkOptions(curH, allowEmpty) {
    var opts = boards.map(function (b) { return [b.page, pname(b.page)]; }).concat([['https://wa.me/420606309281', 'Napsat na WhatsApp'], ['mailto:helenapokorova@gmail.com', 'Napsat e-mail']]);
    var has = !curH || opts.some(function (o) { return o[0] === curH; });
    return (allowEmpty ? '<option value=""' + (!curH ? ' selected' : '') + '>– bez odkazu –</option>' : '') + (has ? '' : '<option value="' + esc(curH) + '" selected>' + esc(curH) + '</option>') + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === curH ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '<option value="__x">Jiná adresa…</option>';
  }
  function jump(k) {
    var p = pending[k] || saved[k]; if (!p) return;
    var b = p.page === '*' ? (cur || byPage['index.html']) : byPage[p.page]; if (!b) return;
    if (p.kind === 'meta') { focusBoard(b); return; }
    var go = function () {
      var el = b.doc && b.doc.querySelector('[data-e="' + p.anchor + '"]'); var top = el ? Math.max(0, el.getBoundingClientRect().top - 140) : 0;
      focusBoard(b, top);
      if (el) setTimeout(function () { showHl(b, el, /^g?i:/.test(p.anchor) ? 'image' : 'text'); setTimeout(hideHl, 1600); }, 750);
    };
    if (b.ready) go(); else { focusBoard(b); var w = setInterval(function () { if (b.ready) { clearInterval(w); go(); } }, 200); setTimeout(function () { clearInterval(w); }, 15000); }
  }
  function restoreEl(page, kind, a) {   // ukáže v iframech stav bez neuložené změny
    eachDoc(page, function (b) {
      E.findAll(b.doc, a).forEach(function (el) {
        var s = saved[K(page, kind, a)], r = rawOf(b, a);
        if (kind === 'text') { if (s) E.applyEl(b.doc, el, s); else if (el.getAttribute('data-em') === 'p') E.setPlain(el, plain(r.h)); else el.innerHTML = r.h || el.innerHTML; }
        if (kind === 'image') { if (s) E.applyEl(b.doc, el, s); else { el.src = r.src; el.alt = r.alt; el.style.objectPosition = ''; } }
        if (kind === 'bg') { if (s) E.applyEl(b.doc, el, s); else if (r.style) el.setAttribute('style', r.style); else el.removeAttribute('style'); }
        if (kind === 'link') { if (s) E.applyEl(b.doc, el, s); else if (r.href) el.setAttribute('href', r.href); }
      });
    });
  }
  function showOriginal(page, kind, a) {   // ukáže původní obsah z buildu (pro „vrátit původní“)
    var o = STATE.orig && STATE.orig[page] && STATE.orig[page][kind === 'link' ? a + '#href' : a];
    var baked = !!o;   // bez záznamu v edits-orig.json úprava ještě nebyla zapečená → HTML ze serveru je původní
    eachDoc(page, function (b) {
      var r = rawOf(b, a);
      E.findAll(b.doc, a).forEach(function (el) {
        if (kind === 'text') { var h = baked ? o.h : r.h; if (el.getAttribute('data-em') === 'p') E.setPlain(el, plain(h)); else el.innerHTML = h; }
        if (kind === 'image') { el.src = baked ? o.src : r.src; el.alt = baked ? o.alt : r.alt; el.style.objectPosition = ''; }
        if (kind === 'bg') { var st = baked ? o.style : r.style; if (st) el.setAttribute('style', st); else el.removeAttribute('style'); }
        if (kind === 'link') el.setAttribute('href', baked ? o.href : r.href);
      });
    });
  }
  function dropPending(k) {
    var p = pending[k]; if (!p) return; delete pending[k];
    if (p.kind !== 'meta') restoreEl(p.page, p.kind, p.anchor); refresh();
  }
  function revert(k) {
    var s = saved[k]; if (!s) { dropPending(k); return; }
    pending[k] = { page: s.page, kind: s.kind, anchor: s.anchor, del: true, label: s.kind === 'image' ? 'obrázek' : s.kind === 'bg' ? 'pozadí' : short(s.value, 40) };
    if (imgSel && imgSel.a === s.anchor) { imgSel.el.removeAttribute('data-hpe-on'); imgSel = null; hideHl(); }
    if (s.kind !== 'meta') showOriginal(s.page, s.kind, s.anchor);
    refresh(); toast('Vráceno – potvrďte tlačítkem Uložit');
  }
  function discard() {
    if (!confirm('Zahodit všechny neuložené změny?')) return;
    finishText(); Object.keys(pending).forEach(dropPending); toast('Změny zahozeny');
  }

  // ---------- uložení ----------
  async function removeSaved(s) {
    if (STORE === 't') return sb.from('page_edits').delete().match({ page: s.page, kind: s.kind, anchor: s.anchor });
    return sb.from('settings').delete().eq('key', 'pe|' + s.page + '|' + s.kind + '|' + s.anchor);
  }
  async function save() {
    finishText(); if (imgSel) imgCommit();
    var mt = $('#mt', side), md = $('#md', side); if (mt && document.activeElement === mt) mt.dispatchEvent(new Event('change')); if (md && document.activeElement === md) md.dispatchEvent(new Event('change'));
    var ks = Object.keys(pending); if (!ks.length) return;
    $('#save').disabled = true; $('#st').textContent = 'Ukládám…';
    var ups = [], dels = [], now = new Date().toISOString();
    ks.forEach(function (k) { var p = pending[k]; if (p.del) dels.push(p); else ups.push({ page: p.page, kind: p.kind, anchor: p.anchor, value: p.value, alt: p.alt || null }); });
    var err = null;
    if (ups.length) {
      var r = STORE === 't' ? await sb.from('page_edits').upsert(ups, { onConflict: 'page,kind,anchor' })
        : await sb.from('settings').upsert(ups.map(function (u) { return { key: 'pe|' + u.page + '|' + u.kind + '|' + u.anchor, value: Object.assign({}, u, { updated_at: now, updated_by: UID }) }; }));
      if (r.error) err = r.error;
    }
    for (var i = 0; i < dels.length && !err; i++) { var d = await removeSaved(dels[i]); if (d.error) err = d.error; }
    if (err) { $('#st').textContent = 'Neuloženo'; $('#save').disabled = false; toast('Uložení se nepovedlo: ' + err.message, true); return; }
    pending = {}; await loadSaved();
    try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('hpe:') === 0) sessionStorage.removeItem(k); }); } catch (x) {}
    refresh(); $('#st').textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
    toast('Uloženo. Na webu natrvalo do 30 minut.');
  }

  window.HPV = { boards: boards, pending: function () { return pending; }, saved: function () { return saved; }, view: view, focus: function (p, top) { focusBoard(byPage[p], top); }, store: function () { return STORE; }, base: function () { return BASE; },
    cur: function () { return cur; }, img: function () { return imgSel && { a: imgSel.a, page: imgSel.page, src: imgSel.src }; }, tx: TX, live: function () { return boards.filter(function (b) { return b.iframe; }).map(function (b) { return b.page; }); }, apply: apply, toEdge: toEdge };
  boot();
})();
