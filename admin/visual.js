/* Vizuální editor webu Heleny Pokorové – „klikni a uprav“.
   Plátno se všemi hlavními stránkami (iframy ze stejné domény), zoom/posun jako ve Figmě, úprava textů a obrázků přímo na stránce.
   Úpravy: Supabase page_edits (zápis jen admin přes RLS); dokud migrace není aplikovaná, záložně settings „pe|stránka|druh|kotva“.
   Kotvy data-e="t:…/i:…" přidává po buildu web/edits.py, ten úpravy taky natrvalo zapéká. */
(function () {
  'use strict';
  var sb = supabase.createClient(HP.url, HP.key);
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var E = window.HPEdits;
  var W = 1440, H0 = 900, GAP = 220, COLS = 4, EDIT_Z = 0.28, MAXH = 24000;
  var media = function (p) { return HP.url + '/storage/v1/object/public/media/' + p; };
  var NAMES = { 'index.html': 'Úvod', 'leceni-koni.html': 'Léčení koní', 'chiropraxe.html': 'Chiropraxe', 'seminare.html': 'Semináře', 'online-knihy.html': 'Online & Knihy',
    'o-mne.html': 'O mně', 'lektorky.html': 'Lektorky', 'zpetne-vazby.html': 'Zpětné vazby', 'kontakt.html': 'Kontakt', 'obchod.html': 'Obchod', 'publikace.html': 'Publikace', 'testy.html': 'Testy' };
  var IC = {
    text: '<svg viewBox="0 0 24 24"><path d="M5 6h14M12 6v13M9 19h6"/></svg>', image: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>', info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.2"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 16V5M7 10l5-5 5 5M5 19h14"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2"/></svg>'
  };

  var BASE = '../', STORE = 't', UID = null, STATE = { pages: [], orig: {}, orphans: [] };
  var boards = [], byPage = {}, saved = {}, pending = {}, view = { x: 40, y: 80, z: .1 }, cur = null;
  var vp, world, hl, tb, side, editing = null, imgSel = null, spaceDown = false;
  var K = function (page, kind, anchor) { return page + '|' + kind + '|' + anchor; };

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
  var pname = function (p) { var b = byPage[p]; return NAMES[p] || (b && b.title) || p.replace(/\.html$/, ''); };

  // ---------- start ----------
  if (innerWidth < 1000) { $('#small').hidden = false; return; }
  async function boot() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) return showLogin();
    var adm = await sb.rpc('is_admin');
    if (!adm.data) { await sb.auth.signOut(); return showLogin('Tento účet nemá přístup do administrace.'); }
    UID = s.user.id; $('#login').hidden = true; $('#app').hidden = false;
    vp = $('#vp'); world = $('#world'); hl = $('#hl'); tb = $('#tb'); side = $('#side');
    var r = await Promise.all([detectBase(), detectStore(), fetch('edits-orig.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })]);
    if (r[2]) STATE = r[2];
    var pages = (STATE.pages && STATE.pages.length) ? STATE.pages : Object.keys(NAMES);
    await loadSaved();
    pages.forEach(addBoard); layout(); fit(true); bindCanvas(); renderSide(); renderList();
    loadQueue();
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

  // ---------- plátno ----------
  function addBoard(page, i) {
    var el = document.createElement('div'); el.className = 'ab'; el.dataset.page = page;
    el.innerHTML = '<div class="ab-h"><b>' + esc(pname(page)) + '</b><small>' + esc(page) + '</small></div><div class="ab-f"><div class="ab-w">Načítám…</div><div class="ab-sh" title="Dvojklikem přiblížíte"></div></div>';
    world.appendChild(el);
    var b = { page: page, i: i, el: el, frame: $('.ab-f', el), h: H0, x: 0, y: 0, doc: null, win: null, raw: {}, ready: false };
    boards.push(b); byPage[page] = b;
    $('.ab-sh', el).addEventListener('dblclick', function (e) { e.stopPropagation(); focusBoard(b); });
    $('.ab-sh', el).addEventListener('click', function () { select(b); });
  }
  function layout() {
    var y = 0;
    for (var r = 0; r * COLS < boards.length; r++) {
      var row = boards.slice(r * COLS, r * COLS + COLS), mh = 0;
      row.forEach(function (b, c) { b.x = c * (W + GAP); b.y = y; b.el.style.left = b.x + 'px'; b.el.style.top = b.y + 'px'; b.frame.style.height = b.h + 'px'; mh = Math.max(mh, b.h); });
      y += mh + GAP * 1.6;
    }
  }
  function apply() {
    world.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')';
    world.style.setProperty('--z', view.z);
    $('#zval').textContent = Math.round(view.z * 100) + ' %';
    var ed = view.z >= EDIT_Z; vp.classList.toggle('edit', ed); world.classList.toggle('far', view.z < .15);
    $('#hint').textContent = ed ? 'Klikněte na text nebo obrázek, který chcete změnit' : 'Dvojklikem na stránku ji přiblížíte';
    if (!ed) hideHl();
    placeTb(); placeHl();
  }
  function bounds() {
    var w = 0, h = 0; boards.forEach(function (b) { w = Math.max(w, b.x + W); h = Math.max(h, b.y + b.h); }); return { w: w, h: h };
  }
  function animTo(x, y, z, instant) {
    if (instant) { view.x = x; view.y = y; view.z = z; apply(); return; }
    gsap.to(view, { x: x, y: y, z: z, duration: .7, ease: 'expo.out', onUpdate: apply });
  }
  function fit(instant) {
    var r = vp.getBoundingClientRect(), bb = bounds(), z = Math.min((r.width - 80) / bb.w, (r.height - 120) / Math.min(bb.h, 9000), .3);
    z = Math.max(.03, z); animTo((r.width - bb.w * z) / 2, 70, z, instant);
  }
  function focusBoard(b, top) {
    var r = vp.getBoundingClientRect(), z = Math.min(1, (r.width - 64) / W);
    select(b); animTo((r.width - W * z) / 2 - b.x * z, 40 - (b.y + (top || 0)) * z, z);
  }
  function zoomAt(f, cx, cy) {
    var z = Math.min(2, Math.max(.03, view.z * f)); f = z / view.z;
    view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.z = z; apply();
  }
  function select(b) {
    cur = b; boards.forEach(function (x) { x.el.classList.toggle('on', x === b); });
    $$('#plist button').forEach(function (x) { x.classList.toggle('on', x.dataset.page === (b && b.page)); });
    renderSide();
  }
  function onWheel(e, ox, oy) {   // ox/oy = poloha kurzoru v plátně
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0025) * (e.ctrlKey && Math.abs(e.deltaY) < 50 ? 4 : 1)), ox, oy);
    else { view.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; view.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; apply(); }
  }
  function bindCanvas() {
    vp.addEventListener('wheel', function (e) { var r = vp.getBoundingClientRect(); onWheel(e, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    var drag = null;
    vp.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.vx-tb')) return;
      var onBoard = e.target.closest('.ab-sh');
      if (e.button === 1 || spaceDown || (!onBoard && e.button === 0) || (onBoard && view.z < EDIT_Z && e.button === 0)) {
        drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; vp.setPointerCapture(e.pointerId); vp.classList.add('panning');
        if (!onBoard && !spaceDown) { finishText(); }
      }
    });
    vp.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.x = drag.vx + dx; view.y = drag.vy + dy; apply();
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
    bindToolbar();
  }
  function keys(e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === ' ' && !typing && !editing) { if (!spaceDown) { spaceDown = true; vp.classList.add('pan'); } e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && !typing) {
      var r = vp.getBoundingClientRect();
      if (e.key === '0') { e.preventDefault(); fit(); } else if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomAt(1.25, r.width / 2, r.height / 2); } else if (e.key === '-') { e.preventDefault(); zoomAt(.8, r.width / 2, r.height / 2); }
      else if (e.key === 's') { e.preventDefault(); save(); }
    }
    if (e.key === 'Escape' && !editing && imgSel) { imgSel = null; hideHl(); renderSide(); }
  }
  function keyup(e) { if (e.key === ' ') { spaceDown = false; vp.classList.remove('pan'); } }

  function renderList() {
    $('#plist').innerHTML = boards.map(function (b) {
      var n = Object.keys(saved).filter(function (k) { return k.indexOf(b.page + '|') === 0; }).length + Object.keys(pending).filter(function (k) { return k.indexOf(b.page + '|') === 0; }).length;
      return '<button type="button" data-page="' + esc(b.page) + '" class="' + (b.ready ? 'ld' : '') + (cur === b ? ' on' : '') + '"><i></i><span>' + esc(pname(b.page)) + '</span>' + (n ? '<em>' + n + '</em>' : '') + '</button>';
    }).join('');
    $$('#plist button').forEach(function (x) { x.onclick = function () { finishText(); focusBoard(byPage[x.dataset.page]); }; });
  }

  // ---------- načítání stránek (postupně, šetří paměť) ----------
  function loadQueue() {
    var q = boards.slice(), active = 0, done = 0;
    var next = function () {
      while (active < 2 && q.length) {
        var b = q.shift(); active++;
        loadBoard(b).catch(function (e) { console.error('Stránka ' + b.page + ': ' + e); b.failed = true; var w = $('.ab-w', b.el); if (w) w.textContent = 'Stránku se nepodařilo načíst – obnovte prosím editor'; })
          .then(function () { active--; done++; $('#load').lastChild.textContent = done < boards.length ? 'Načítám stránky… ' + done + '/' + boards.length : ''; if (done >= boards.length) gsap.to('#load', { autoAlpha: 0, duration: .4 }); next(); });
      }
    };
    next();
  }
  function loadBoard(b) {
    return new Promise(function (ok, bad) {
      var f = document.createElement('iframe'); f.title = pname(b.page); f.setAttribute('loading', 'eager'); f.style.height = H0 + 'px';
      var raw = fetch(BASE + b.page, { cache: 'no-cache' }).then(function (r) { return r.text(); });
      var to = setTimeout(function () { bad(new Error('timeout')); }, 30000);
      f.onload = function () {
        clearTimeout(to);
        raw.then(function (txt) { b.raw = parseRaw(txt); return setup(b, f); }).then(ok, bad);
      };
      f.src = BASE + b.page + '?hpedit=1'; b.frame.insertBefore(f, b.frame.firstChild); b.iframe = f;
    });
  }
  function parseRaw(txt) {   // čistý (neanimovaný) obsah prvků přesně tak, jak je v HTML na webu
    var d = new DOMParser().parseFromString(txt, 'text/html'), m = {};
    $$('[data-e]', d).forEach(function (el) { m[el.getAttribute('data-e')] = el.tagName === 'IMG' ? { src: el.getAttribute('src'), alt: el.getAttribute('alt') || '' } : { h: el.innerHTML, href: el.getAttribute('href') }; });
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
  function setup(b, f) {
    var doc = f.contentDocument, win = f.contentWindow; b.doc = doc; b.win = win;
    var st = doc.createElement('style');
    st.textContent = 'html,body{overflow:hidden!important;scroll-behavior:auto!important}.ck,.ann,.by-ov{display:none!important}' +
      '[data-e]{cursor:pointer}[contenteditable=true],[data-hpe-w]{outline:2px solid #A3492A!important;outline-offset:5px;border-radius:2px;cursor:text!important;caret-color:#A3492A}' +
      '[data-hpe-on]{outline:2px dashed #2D3829!important;outline-offset:3px}';
    doc.head.appendChild(st);
    freeze(win); freezeVh(doc, win);
    // úpravy uložené po poslední přestavbě (zapečené už v HTML jsou) + neuložené
    Object.keys(saved).forEach(function (k) { var s = saved[k]; if (s.page === b.page) E.applyOne(doc, s); });
    Object.keys(pending).forEach(function (k) { var p = pending[k]; if (p.page === b.page && !p.del) E.applyOne(doc, p); });
    b.noAnchors = !doc.querySelector('[data-e]');
    bindDoc(b);
    return new Promise(function (ok) {
      setTimeout(function () {
        freeze(win);
        var h = Math.min(MAXH, Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0, H0));
        b.h = h; f.style.height = h + 'px'; b.ready = true; b.title = (doc.title || '').split(/\s[–|-]\s/)[0];
        var w = $('.ab-w', b.el); if (w) gsap.to(w, { autoAlpha: 0, duration: .4, onComplete: function () { w.remove(); } });
        layout(); apply(); renderList(); renderSide();
        setTimeout(function () { freeze(win); }, 1500);
        ok();
      }, 350);
    });
  }

  // ---------- události uvnitř stránky ----------
  function hit(doc, e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-e]') : null;
    if (!el && doc.elementsFromPoint) el = doc.elementsFromPoint(e.clientX, e.clientY).find(function (x) { return x.hasAttribute && x.hasAttribute('data-e'); }) || null;
    return el;
  }
  function bindDoc(b) {
    var doc = b.doc;
    doc.addEventListener('wheel', function (e) { var r = b.iframe.getBoundingClientRect(), v = vp.getBoundingClientRect(); onWheel(e, r.left - v.left + e.clientX * view.z, r.top - v.top + e.clientY * view.z); }, { passive: false });
    doc.addEventListener('keydown', function (e) {
      if (e.key === ' ' && !editing) { spaceDown = true; vp.classList.add('pan'); e.preventDefault(); }
      if (editing && editing.b === b) textKeys(e);
      else keys(e);
    });
    doc.addEventListener('keyup', keyup);
    doc.addEventListener('mousemove', function (e) {
      if (view.z < EDIT_Z || spaceDown) return hideHl();
      var el = hit(doc, e);
      if (editing && editing.el === el) return hideHl();
      if (el) showHl(b, el); else hideHl();
    });
    doc.addEventListener('mouseleave', hideHl);
    ['click', 'dblclick', 'submit', 'auxclick'].forEach(function (ev) {
      doc.addEventListener(ev, function (e) {
        if (editing && editing.b === b && editing.root.contains(e.target)) return;   // klik do upravovaného textu = kurzor
        e.preventDefault(); e.stopPropagation();
        if (ev !== 'click') return;
        var el = hit(doc, e);
        if (!el) { finishText(); return; }
        select(b);
        var a = el.getAttribute('data-e');
        if (a.indexOf('i:') === 0) { finishText(); openImage(b, el); }
        else startText(b, el, e);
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
  function showHl(b, el) {
    hlCur = { b: b, el: el }; var img = el.tagName === 'IMG';
    hl.className = 'vx-hl' + (img ? ' img' : '');
    $('span', hl).textContent = img ? 'Obrázek – klikněte pro výměnu' : (el.tagName === 'A' || el.tagName === 'BUTTON' || /\bbtn\b/.test(el.className) ? 'Tlačítko' : 'Text') + ' – klikněte a pište';
    placeHl();
  }
  function placeHl() {
    if (!hlCur || !hlCur.b.iframe) return;
    var r = rectOf(hlCur.b, hlCur.el); hl.style.display = 'block';
    hl.style.left = (r.l - 4) + 'px'; hl.style.top = (r.t - 4) + 'px'; hl.style.width = (r.w + 8) + 'px'; hl.style.height = (r.h + 8) + 'px';
  }
  function hideHl() { hlCur = null; if (hl) hl.style.display = 'none'; }

  // ---------- úprava textu ----------
  function baseline(b, a, kind) {   // co je teď uloženo (bez neuložených změn)
    var s = saved[K(b.page, kind || 'text', a)];
    if (s) return s.value;
    var r = b.raw[a]; return r ? r.h : '';
  }
  function original(b, a) {   // původní text z buildu (před jakoukoli úpravou)
    var o = STATE.orig && STATE.orig[b.page] && STATE.orig[b.page][a];
    if (o && o.h != null) return o.h;
    var s = saved[K(b.page, 'text', a)]; if (s && b.baked && b.baked[a]) return null;
    return b.raw[a] ? b.raw[a].h : null;
  }
  function startText(b, el, ev) {
    if (editing && editing.el === el) return;
    finishText(); imgSel = null; hideHl();
    var a = el.getAttribute('data-e'), k = K(b.page, 'text', a), p = pending[k];
    var curv = p && !p.del ? p.value : (p && p.del ? (original(b, a) || baseline(b, a)) : baseline(b, a));
    var isPlain = el.getAttribute('data-em') === 'p', root = el, before;
    if (isPlain) {
      E.setPlain(el, plain(curv) || plain(el.innerHTML));
      var w = b.doc.createTreeWalker(el, 4), n; while ((n = w.nextNode())) { if (n.nodeValue.trim()) break; }
      if (!n) return;
      var sp = b.doc.createElement('span'); sp.setAttribute('data-hpe-w', ''); n.parentNode.insertBefore(sp, n); sp.appendChild(n);
      root = sp; before = el.innerHTML;
    } else {
      el.innerHTML = E.sanitize(curv, b.doc) || el.innerHTML; before = el.innerHTML;
    }
    root.contentEditable = 'true'; root.spellcheck = true;
    editing = { b: b, el: el, root: root, a: a, plain: isPlain, before: before, startHtml: before };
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
    if (!editing || !tb || tb.hidden) return;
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
    else { val = E.sanitize(ed.el.innerHTML.replace(/&nbsp;/g, ' '), b.doc).replace(/(<br>\s*)+$/, ''); }
    if (!plain(val)) { toast('Text nemůže zůstat prázdný – vracím ho zpět.', true); ed.el.innerHTML = ed.startHtml; if (ed.plain) unwrap(ed.el); renderSide(); return; }
    if (!ed.plain) ed.el.innerHTML = val;
    var k = K(b.page, 'text', ed.a), base = baseline(b, ed.a);
    var same = ed.plain ? plain(base) === val : E.sanitize(base, b.doc) === val;
    if (same && !(pending[k] && pending[k].del)) delete pending[k];
    else if (!same || pending[k]) pending[k] = { page: b.page, kind: 'text', anchor: ed.a, value: val, alt: null, label: short(val) };
    if (same && pending[k] && pending[k].del) { /* ponechat vrácení */ }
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

  // ---------- obrázek ----------
  function openImage(b, el) {
    var a = el.getAttribute('data-e'), k = K(b.page, 'image', a), p = pending[k], s = saved[k];
    var v = p && !p.del ? p : (s && !(p && p.del) ? s : null), u = v ? E.imgUrl(v.value) : null;
    var raw = b.raw[a] || {}, orig = (STATE.orig[b.page] && STATE.orig[b.page][a]) || null;
    var pos = (u && u.pos ? u.pos : '50% 50%').split(' ').map(function (x) { return parseInt(x, 10); });
    imgSel = { b: b, el: el, a: a, src: u ? u.src : el.getAttribute('src'), alt: v ? (v.alt || el.alt) : el.alt, px: pos[0], py: pos[1],
      first: { src: el.getAttribute('src'), alt: el.alt, pos: el.style.objectPosition }, orig: orig || (s ? null : raw) };
    el.setAttribute('data-hpe-on', ''); showHl(b, el);
    renderSide(); loadGallery();
  }
  function absU(s) { try { return new URL(s.src, s.b.iframe.contentWindow.location.href).href; } catch (x) { return s.src; } }   // relativní img/… vůči stránce, ne vůči /admin/
  function imgPreview() {
    if (!imgSel) return; var el = imgSel.el;
    el.removeAttribute('srcset'); el.removeAttribute('sizes'); if (el.getAttribute('src') !== imgSel.src) el.src = imgSel.src;
    el.style.objectPosition = imgSel.px + '% ' + imgSel.py + '%';
    var pv = $('.vx-pv img', side); if (pv) { if (pv.getAttribute('src') !== absU(imgSel)) pv.src = absU(imgSel); pv.style.objectPosition = imgSel.px + '% ' + imgSel.py + '%'; }
    var cr = $('.vx-pv .cr', side); if (cr) { cr.style.left = imgSel.px + '%'; cr.style.top = imgSel.py + '%'; }
  }
  function imgCommit() {
    if (!imgSel) return; var b = imgSel.b, k = K(b.page, 'image', imgSel.a);
    var abs = /^https?:/.test(imgSel.src) ? imgSel.src : null;
    var isOrigSrc = !abs && imgSel.orig && imgSel.src === imgSel.orig.src;
    if (!abs && !isOrigSrc && !/^img\//.test(imgSel.src)) { toast('Vyberte nebo nahrajte obrázek.', true); return; }
    var posPart = (imgSel.px !== 50 || imgSel.py !== 50) ? '#p=' + imgSel.px + ',' + imgSel.py : '';
    pending[k] = { page: b.page, kind: 'image', anchor: imgSel.a, value: imgSel.src + posPart, alt: (imgSel.alt || '').trim() || null, label: imgSel.alt || 'Obrázek' };
    var s = saved[k]; if (s && s.value === pending[k].value && (s.alt || null) === pending[k].alt) delete pending[k];
    imgSel.el.removeAttribute('data-hpe-on'); imgSel = null; hideHl(); refresh(); toast('Obrázek vyměněn – nezapomeňte Uložit');
  }
  function imgCancel() {
    if (!imgSel) return; var el = imgSel.el, f = imgSel.first;
    el.src = f.src; el.alt = f.alt; el.style.objectPosition = f.pos || ''; el.removeAttribute('data-hpe-on'); imgSel = null; hideHl(); renderSide();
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
    $$('button', g).forEach(function (x) { x.onclick = function () { imgSel.src = x.dataset.u; imgPreview(); paintGallery(); }; });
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
    if (imgSel) { imgSel.src = u; if (!imgSel.alt) imgSel.alt = ''; imgPreview(); renderSide(); paintGallery(); }
    toast('Fotka nahrána');
  }

  // ---------- pravý panel ----------
  function refresh() { renderSide(); renderList(); var n = Object.keys(pending).length; $('#save').disabled = !n; $('#discard').disabled = !n;
    $('#save span').innerHTML = 'Uložit' + (n ? ' <span class="cnt">' + n + '</span>' : ''); $('#st').textContent = n ? 'Neuložené změny' : ''; }
  function orphanList() {
    var out = (STATE.orphans || []).filter(function (o) { var b = byPage[o.page]; return saved[K(o.page, o.kind, o.anchor)] && !(b && b.ready && (b.noAnchors || b.doc.querySelector('[data-e="' + o.anchor.replace(/"/g, '') + '"]'))); });
    boards.forEach(function (b) { if (!b.ready || b.noAnchors) return;
      Object.keys(saved).forEach(function (k) { var s = saved[k]; if (s.page !== b.page) return;
        if (!b.doc.querySelector('[data-e="' + s.anchor.replace(/"/g, '') + '"]') && !out.some(function (o) { return o.anchor === s.anchor && o.page === s.page; })) out.push(s); }); });
    return out;
  }
  function changeRow(k, p, isPending) {
    var img = p.kind === 'image', u = img ? E.imgUrl(p.value).src : '';
    return '<div class="vx-c' + (p.del ? ' del' : '') + '" data-k="' + esc(k) + '"><span class="k' + (img && u ? ' im' : '') + '"' + (img && u ? ' style="background-image:url(\'' + esc(u) + '\')"' : '') + '>' + (img && u ? '' : IC[p.kind] || IC.text) + '</span>' +
      '<span class="t"><b>' + esc(p.del ? 'Vrátit původní' : (p.kind === 'image' ? 'Nový obrázek' : short(p.value, 70))) + '</b><small>' + esc(pname(p.page)) + (p.del ? ' · ' + esc(p.label || '') : '') + '</small></span>' +
      (isPending ? '<button class="ic-b x" type="button" data-drop title="Zrušit tuto změnu">' + IC.x + '</button>' : '') + '</div>';
  }
  function renderSide() {
    if (!side) return;
    var html = '';
    if (imgSel) {
      var s = imgSel;
      html += '<div class="vx-pp"><div><h3>Obrázek</h3><p class="mut">' + esc(pname(s.b.page)) + '</p></div>' +
        '<div class="vx-pv"><img src="' + esc(absU(s)) + '" alt="" style="object-position:' + s.px + '% ' + s.py + '%"><span class="cr" style="left:' + s.px + '%;top:' + s.py + '%"></span></div>' +
        '<label class="dz vx-up"><input type="file" accept="image/*"><span class="dz-th">' + IC.up + '</span><span class="dz-t"><b>Nahrát z počítače</b><small>JPG, PNG nebo WebP – zmenší se samo</small></span></label>' +
        '<div><h4>Dříve nahrané fotky</h4><div class="vx-gal"><p class="mut">Načítám…</p></div></div>' +
        '<label class="fl"><span>Popis obrázku <small>(pro nevidomé a Google)</small></span><input id="ialt" value="' + esc(s.alt || '') + '" placeholder="např. Helena ošetřuje koně"></label>' +
        '<div><h4>Výřez fotky</h4><div class="vx-rng"><span>Do stran</span><input type="range" id="ipx" min="0" max="100" value="' + s.px + '"><span>Nahoru/dolů</span><input type="range" id="ipy" min="0" max="100" value="' + s.py + '"></div></div>' +
        '<div class="vx-row"><button class="b g" type="button" id="icancel">Zrušit</button><button class="b" type="button" id="iok">Použít</button></div>' +
        (saved[K(s.b.page, 'image', s.a)] ? '<button class="lnk" type="button" id="irev">Vrátit původní obrázek</button>' : '') + '</div>';
      side.innerHTML = html;
      $('.vx-up input', side).onchange = function () { uploadImg(this.files[0]); };
      var dz = $('.vx-up', side);
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('over'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('over'); });
      dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('over'); uploadImg(e.dataTransfer.files[0]); });
      $('#ialt').oninput = function () { imgSel.alt = this.value; };
      $('#ipx').oninput = function () { imgSel.px = +this.value; imgPreview(); };
      $('#ipy').oninput = function () { imgSel.py = +this.value; imgPreview(); };
      $('#iok').onclick = imgCommit; $('#icancel').onclick = imgCancel;
      if ($('#irev')) $('#irev').onclick = function () { var x = imgSel; revert(K(x.b.page, 'image', x.a)); };
      paintGallery(); return;
    }
    if (editing) {
      var lk = editing.el.tagName === 'A' ? editing.el : null;
      html += '<div class="vx-pp vx-sel"><div><h3>Úprava textu</h3><p class="mut">' + esc(pname(editing.b.page)) + '</p></div>' +
        '<div class="vx-info">' + IC.info + '<span>Pište přímo do stránky. <b>Enter</b> = hotovo, <b>Shift+Enter</b> = nový řádek, <b>Esc</b> = zrušit.' + (editing.plain ? '' : ' Tučné písmo a kurzívu najdete v černé liště nad textem.') + '</span></div>' +
        (lk ? '<label class="fl"><span>Kam tlačítko vede</span><select id="lhref">' + linkOptions(currentHref(editing.b, editing.a, lk)) + '</select></label>' : '') +
        (saved[K(editing.b.page, 'text', editing.a)] ? '<div><h4>Původní text</h4><div class="vx-el">' + esc(plain(original(editing.b, editing.a) || '')) + '</div></div><button class="lnk" type="button" id="trev">Vrátit původní text</button>' : '') + '</div>';
    }
    var pk = Object.keys(pending);
    html += '<div><h4>Neuložené změny</h4><div class="vx-ch">' + (pk.length ? pk.map(function (k) { return changeRow(k, pending[k], true); }).join('') : '<div class="vx-empty">Zatím žádné. Klikněte na text nebo obrázek na stránce.</div>') + '</div></div>';
    html += '<div class="vx-info">' + IC.info + '<span>Po uložení se změny na webu ukážou hned a natrvalo se propíšou <b>do 30 minut</b>.</span></div>';
    var na = boards.filter(function (x) { return x.ready && x.noAnchors; });
    if (na.length) html += '<div class="vx-warn"><b>Web se právě přestavuje</b><span>' + (na.length === boards.length ? 'Stránky' : esc(na.map(function (x) { return pname(x.page); }).join(', '))) + ' teď nejdou upravovat. Zkuste to prosím za pár minut znovu (obnovte stránku).</span></div>';
    var orph = orphanList();
    if (orph.length) html += '<div class="vx-warn"><b>' + orph.length + (orph.length === 1 ? ' úprava už nemá' : ' úpravy už nemají') + ' své místo</b><span>Text na webu se mezitím změnil, takže se tyto úpravy nezobrazují:</span>' +
      orph.map(function (o) { return '<div class="vx-h"><b>' + esc(short(o.value, 50) || 'obrázek') + '</b><small>' + esc(pname(o.page)) + '</small><button class="lnk" type="button" data-orph="' + esc(K(o.page, o.kind, o.anchor)) + '">Smazat</button></div>'; }).join('') + '</div>';
    var b = cur, hk = Object.keys(saved).filter(function (k) { return !b || saved[k].page === b.page; }).sort(function (x, y) { return (saved[y].updated_at || '').localeCompare(saved[x].updated_at || ''); });
    html += '<div><h4>Historie úprav' + (b ? ' – ' + esc(pname(b.page)) : ' – celý web') + '</h4><div class="vx-hi">' + (hk.length ? hk.map(function (k) { var s = saved[k];
      return '<div class="vx-h"><b>' + esc(s.kind === 'image' ? 'Obrázek: ' + (s.alt || 'vyměněný') : s.kind === 'link' ? 'Odkaz → ' + s.value : short(s.value, 60)) + '</b><small>' + esc((b ? '' : pname(s.page) + ' · ') + when(s.updated_at)) + '</small>' +
        (pending[k] && pending[k].del ? '<span class="chip wait">vrátí se</span>' : '<button class="lnk" type="button" data-rev="' + esc(k) + '">Vrátit původní</button>') + '</div>'; }).join('') : '<div class="vx-empty">Na této stránce zatím nic upraveno není.</div>') + '</div></div>';
    side.innerHTML = html;
    $$('[data-drop]', side).forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); dropPending(x.closest('[data-k]').dataset.k); }; });
    $$('.vx-c', side).forEach(function (x) { x.onclick = function () { jump(x.dataset.k); }; });
    $$('[data-rev]', side).forEach(function (x) { x.onclick = function () { revert(x.dataset.rev); }; });
    $$('[data-orph]', side).forEach(function (x) { x.onclick = async function () { if (!confirm('Smazat tuto úpravu? Na webu se stejně nezobrazuje.')) return; await removeSaved(saved[x.dataset.orph] || {}); await loadSaved(); STATE.orphans = (STATE.orphans || []).filter(function (o) { return K(o.page, o.kind, o.anchor) !== x.dataset.orph; }); refresh(); toast('Smazáno'); }; });
    if ($('#trev')) $('#trev').onclick = function () { var ed = editing; cancelText(); revert(K(ed.b.page, 'text', ed.a)); };
    if ($('#lhref')) $('#lhref').onchange = function () {
      var ed = editing, v = this.value;
      if (v === '__x') { v = prompt('Adresa odkazu (https://… nebo stránka webu, např. kontakt.html):', currentHref(ed.b, ed.a, ed.el)) || ''; }
      var h = E.safeHref(v); if (!h) { if (v) toast('Tuhle adresu nejde použít.', true); return; }
      var k = K(ed.b.page, 'link', ed.a), base = (saved[k] && saved[k].value) || (ed.b.raw[ed.a] && ed.b.raw[ed.a].href);
      if (h === base) delete pending[k]; else pending[k] = { page: ed.b.page, kind: 'link', anchor: ed.a, value: h, alt: null, label: 'Odkaz → ' + h };
      ed.el.setAttribute('href', h); refresh();
    };
  }
  function currentHref(b, a, el) { var p = pending[K(b.page, 'link', a)]; return p ? p.value : el.getAttribute('href'); }
  function linkOptions(curH) {
    var opts = boards.map(function (b) { return [b.page, pname(b.page)]; }).concat([['blog.html', 'Blog'], ['tel:+420606309281', 'Zavolat 606 309 281'], ['mailto:helenapokorova@gmail.com', 'Napsat e-mail']]);
    var has = opts.some(function (o) { return o[0] === curH; });
    return (has ? '' : '<option value="' + esc(curH) + '" selected>' + esc(curH) + '</option>') + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === curH ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '<option value="__x">Jiná adresa…</option>';
  }
  function jump(k) {
    var p = pending[k] || saved[k]; if (!p) return; var b = byPage[p.page]; if (!b || !b.doc) return;
    var el = b.doc.querySelector('[data-e="' + p.anchor + '"]'); var top = el ? Math.max(0, el.getBoundingClientRect().top - 140) : 0;
    focusBoard(b, top);
    if (el) setTimeout(function () { showHl(b, el); setTimeout(hideHl, 1600); }, 750);
  }
  function restoreEl(b, kind, a) {   // ukáže v iframu stav bez neuložené změny
    var el = b.doc && b.doc.querySelector('[data-e="' + a + '"]'); if (!el) return;
    var s = saved[K(b.page, kind, a)], r = b.raw[a] || {};
    if (kind === 'text') { if (s) E.applyOne(b.doc, s); else if (el.getAttribute('data-em') === 'p') E.setPlain(el, plain(r.h)); else el.innerHTML = r.h || el.innerHTML; }
    if (kind === 'image') { if (s) E.applyOne(b.doc, s); else { el.src = r.src; el.alt = r.alt; el.style.objectPosition = ''; } }
    if (kind === 'link') { if (s) E.applyOne(b.doc, s); else if (r.href) el.setAttribute('href', r.href); }
  }
  function showOriginal(b, kind, a) {   // ukáže původní obsah z buildu (pro „vrátit původní“)
    var el = b.doc && b.doc.querySelector('[data-e="' + a + '"]'); if (!el) return;
    var o = STATE.orig && STATE.orig[b.page] && STATE.orig[b.page][kind === 'link' ? a + '#href' : a];
    var baked = !!o;   // bez záznamu v edits-orig.json úprava ještě nebyla zapečená → HTML ze serveru je původní
    var r = b.raw[a] || {};
    if (kind === 'text') { var h = baked ? o.h : r.h; if (el.getAttribute('data-em') === 'p') E.setPlain(el, plain(h)); else el.innerHTML = h; }
    if (kind === 'image') { el.src = baked ? o.src : r.src; el.alt = baked ? o.alt : r.alt; el.style.objectPosition = ''; }
    if (kind === 'link') el.setAttribute('href', baked ? o.href : r.href);
  }
  function dropPending(k) {
    var p = pending[k]; if (!p) return; delete pending[k];
    var b = byPage[p.page]; if (b) restoreEl(b, p.kind, p.anchor); refresh();
  }
  function revert(k) {
    var s = saved[k]; if (!s) { dropPending(k); return; }
    var b = byPage[s.page];
    pending[k] = { page: s.page, kind: s.kind, anchor: s.anchor, del: true, label: s.kind === 'image' ? 'obrázek' : short(s.value, 40) };
    if (imgSel && imgSel.a === s.anchor) { imgSel.el.removeAttribute('data-hpe-on'); imgSel = null; hideHl(); }
    if (b) showOriginal(b, s.kind, s.anchor);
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

  window.HPV = { boards: boards, pending: function () { return pending; }, saved: function () { return saved; }, view: view, focus: function (p, top) { focusBoard(byPage[p], top); }, store: function () { return STORE; }, base: function () { return BASE; } };
  boot();
})();
