/* Čtečka e-knih v účtu: stránky chodí po jedné, už označené držitelem licence, a kreslí se na plátno (žádný soubor ke stažení). */
window.HPreader = (function () {
  var C = window.HP, G = window.gsap, lib, S, box;
  var ZO = [1, 1.35, 1.8, 2.5];
  function load() { return lib = lib || import(new URL('js/pdf.min.mjs', document.baseURI).href).then(function (m) { m.GlobalWorkerOptions.workerSrc = new URL('js/pdf.worker.min.mjs', document.baseURI).href; return m; }); }
  function ask(b) {
    return HPacc.token().then(function (t) { if (!t) throw { error: 'auth' };
      return fetch(C.url + '/functions/v1/reader', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(b) }); })
      .then(function (r) { if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw j; }); return /json/.test(r.headers.get('content-type')) ? r.json() : r.arrayBuffer(); });
  }
  function page(n) {   // stránka z paměti, nebo ze serveru
    if (n < 1 || n > S.total) return Promise.resolve(null);
    var id = S.id; if (S.mem[n]) return S.mem[n];
    var p = S.mem[n] = Promise.all([load(), ask({ action: 'page', id: id, n: n })]).then(function (a) { return a[0].getDocument({ data: new Uint8Array(a[1]), isEvalSupported: false }).promise; }).then(function (d) { return d.getPage(1); });
    p.catch(function () { if (S && S.mem[n] === p) delete S.mem[n]; });
    var k = Object.keys(S.mem).map(Number).sort(function (a, b) { return Math.abs(b - n) - Math.abs(a - n); }); while (k.length > 10) delete S.mem[k.shift()];
    return p;
  }
  var $ = function (q) { return box.querySelector(q); };
  var two = function () { var st = $('.rd-st'); return S.z === 0 && st.clientWidth > 900 && st.clientWidth / st.clientHeight > 1.25; };
  var set = function (n) { return !two() || n === 1 ? [n] : (n % 2 ? [n - 1, n] : [n, n + 1]).filter(function (x) { return x <= S.total; }); };   // obálka sama, pak dvojstrany
  function draw(dir) {
    var ns = set(S.n), k = ++S.k, st = $('.rd-st'), pg = $('.rd-pg'); S.n = ns[0];
    $('.rd-no').textContent = (ns.length > 1 ? ns.join('–') : ns[0]) + ' / ' + S.total; $('.rd-r').value = ns[0]; $('.rd-r').style.setProperty('--p', (S.total > 1 ? (ns[ns.length - 1] - 1) / (S.total - 1) * 100 : 100) + '%');
    $('.rd-p').disabled = ns[0] <= 1; $('.rd-n').disabled = ns[ns.length - 1] >= S.total; var w = setTimeout(function () { if (k === S.k) box.classList.add('rd-w'); }, 180);
    return Promise.all(ns.map(page)).then(function (ps) {
      if (!S || k !== S.k) return;
      var gap = ns.length > 1 ? 2 : 0, v = ps[0].getViewport({ scale: 1 }), pad = st.clientWidth < 700 ? 16 : 40, sc = Math.min((st.clientWidth - pad - gap) / (v.width * ns.length), (st.clientHeight - pad) / v.height);
      if (st.clientWidth < 700) sc = (st.clientWidth - pad) / v.width;   // telefon: na šířku displeje
      sc *= ZO[S.z]; var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      return Promise.all(ps.map(function (p, i) { var vp = p.getViewport({ scale: sc * dpr }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = vp.width / dpr + 'px'; c.style.height = vp.height / dpr + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Strana ' + ns[i]);
        return p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { return c; }); })).then(function (cs) {
        if (!S || k !== S.k) return; clearTimeout(w); box.classList.remove('rd-w'); $('.rd-e').hidden = true; pg.classList.toggle('rd-2', cs.length > 1); pg.replaceChildren.apply(pg, cs); st.scrollTop = 0; st.scrollLeft = (st.scrollWidth - st.clientWidth) / 2;
        if (G && dir) G.fromTo(pg, { x: 46 * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .5, ease: 'expo.out', overwrite: true });
        var nx = ns[ns.length - 1] + 1; [nx, nx + 1, ns[0] - 1].forEach(function (x) { if (x <= S.total && x > 0) page(x).catch(function () {}); });
        clearTimeout(S.t); S.t = setTimeout(function () { if (S && S.n !== S.saved) { S.saved = S.n; ask({ action: 'pos', id: S.id, n: S.n }).catch(function () {}); } }, 900); }); })
      .catch(function (e) { clearTimeout(w); if (!S || k !== S.k) return; box.classList.remove('rd-w'); var p = $('.rd-e'); p.hidden = false; p.textContent = e && e.error === 'auth' ? 'Přihlášení vypršelo. Zavřete prosím knihu a přihlaste se znovu.' : e && e.error === 'many' ? 'Dnes už jste načetli opravdu hodně stránek. Pokračujte prosím zítra.' : 'Stránku se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.'; });
  }
  function go(d) { var ns = set(S.n), n = d > 0 ? ns[ns.length - 1] + 1 : ns[0] - 1; if (n < 1 || n > S.total) return; S.n = n; draw(d); }
  function zoom(d) { var z = Math.max(0, Math.min(ZO.length - 1, S.z + d)); if (z === S.z) return; S.z = z; box.classList.toggle('rd-z', z > 0); draw(0); }
  function key(e) {
    if (!S) return; if ((e.ctrlKey || e.metaKey) && /^[ps]$/i.test(e.key)) { e.preventDefault(); return; }
    if (e.target.matches && e.target.matches('.rd-r') && /^Arrow/.test(e.key)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape' && !document.fullscreenElement) close(); else if (e.key === '+') zoom(1); else if (e.key === '-') zoom(-1);
  }
  var rs, size = function () { clearTimeout(rs); rs = setTimeout(function () { if (S) draw(0); }, 200); };
  function close() {
    if (!S) return; var cb = S.done, b = box; if (S.n !== S.saved) ask({ action: 'pos', id: S.id, n: S.n }).catch(function () {}); var n = S.n, id = S.id; S = null;
    document.removeEventListener('keydown', key); removeEventListener('resize', size); document.documentElement.classList.remove('rd-on'); if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    if (G) G.to(b, { autoAlpha: 0, y: 24, duration: .3, onComplete: function () { b.remove(); } }); else b.remove(); if (cb) cb(id, n);
  }
  function open(id, title, done, at) {
    if (S) return; S = { id: id, n: 1, z: 0, k: 0, mem: {}, total: 1e4, saved: 0, done: done };
    var I = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    box = document.createElement('div'); box.className = 'rd rd-w'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
    box.innerHTML = '<div class="rd-h"><button type="button" class="rd-x">' + I('M20 12H5M11 6l-6 6 6 6') + '<span>Moje knihy</span></button><b class="rd-ti"></b><span class="rd-tl"><button type="button" class="rd-zo" aria-label="Zmenšit">' + I('M5 12h14') + '</button><button type="button" class="rd-zi" aria-label="Zvětšit">' + I('M5 12h14M12 5v14') + '</button><button type="button" class="rd-f" aria-label="Celá obrazovka">' + I('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5') + '</button></span></div>' +
      '<div class="rd-st" tabindex="0"><div class="rd-pg"></div></div><div class="rd-load" aria-hidden="true"><i></i><i></i><i></i></div><p class="rd-e" role="alert" hidden></p>' +
      '<div class="rd-b"><button type="button" class="rd-p" aria-label="Předchozí strana">' + I('M15 5l-7 7 7 7') + '</button><input class="rd-r" type="range" min="1" max="1" value="1" aria-label="Strana"><span class="rd-no"></span><button type="button" class="rd-n" aria-label="Další strana">' + I('M9 5l7 7-7 7') + '</button></div>';
    $('.rd-ti').textContent = title; document.body.appendChild(box); document.documentElement.classList.add('rd-on'); if (G) G.fromTo(box, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'expo.out', clearProps: 'transform' });
    $('.rd-x').onclick = close; $('.rd-n').onclick = function () { go(1); }; $('.rd-p').onclick = function () { go(-1); }; $('.rd-zi').onclick = function () { zoom(1); }; $('.rd-zo').onclick = function () { zoom(-1); };
    var fb = $('.rd-f'); if (!box.requestFullscreen) fb.hidden = true; else fb.onclick = function () { document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen().catch(function () {}); };
    var r = $('.rd-r'); r.oninput = function () { if (S.total < 1e4) $('.rd-no').textContent = r.value + ' / ' + S.total; }; r.onchange = function () { S.n = +r.value; draw(0); };
    ['contextmenu', 'dragstart', 'copy', 'selectstart'].forEach(function (x) { box.addEventListener(x, function (e) { e.preventDefault(); }); });
    var st = $('.rd-st'), x0, y0; st.addEventListener('click', function (e) { if (S.z) return; var q = st.getBoundingClientRect(), f = (e.clientX - q.left) / q.width; if (f > .66) go(1); else if (f < .34) go(-1); });
    st.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    st.addEventListener('touchend', function (e) { if (x0 == null || S.z) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', key); addEventListener('resize', size); st.focus({ preventScroll: true });
    load().catch(function () {}); page(at || 1).catch(function () {});   // rozečtená strana se načítá hned, nečeká na údaje o knize
    ask({ action: 'open', id: id }).then(function (d) { if (!S) return; S.total = d.total; S.n = S.saved = d.page; r.max = d.total; draw(0); })
      .catch(function (e) { if (!S) return; box.classList.remove('rd-w'); var p = $('.rd-e'); p.hidden = false; p.textContent = e && e.error === 'auth' ? 'Přihlášení vypršelo. Zavřete prosím knihu a přihlaste se znovu.' : 'Knihu se nepodařilo otevřít. Zkuste to prosím za chvíli.'; });
  }
  return { open: open, close: close, warm: function () { load().catch(function () {}); fetch(C.url + '/functions/v1/reader', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"warm"}' }).catch(function () {}); } };
})();
