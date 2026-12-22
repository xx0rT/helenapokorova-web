/* Úpravy z vizuálního editoru (administrace → Upravit web).
   Build (web/edits.py) je zapéká do HTML natrvalo; tento skript jen ukáže ty novější (uložené po poslední přestavbě) hned.
   1 malý dotaz na stránku, výsledek v sessionStorage na 2 minuty. Stejná pravidla sanitizace jako edits.py. */
(function () {
  'use strict';
  var SAFE = /^(https?:\/\/|mailto:|tel:|#|\/|[a-z0-9][a-z0-9._\/-]*\.html(#[\w-]*)?$|[a-z0-9][a-z0-9._\/-]*\.html\?)/i;
  function safeHref(h) { h = (h || '').trim(); return h && SAFE.test(h) && !/^\s*(javascript|data|vbscript):/i.test(h) ? h : ''; }
  var MAP = { B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', BR: 'br', A: 'a', SMALL: 'small', SUP: 'sup', SUB: 'sub' };

  function sanitize(v, doc) {
    doc = doc || document;
    var t = doc.createElement('template'); t.innerHTML = String(v || '');
    function inside(dst, tag) { for (var x = dst; x; x = x.parentNode) if (x.nodeType === 1 && x.tagName.toLowerCase() === tag) return true; return false; }
    function walk(src, dst) {
      [].forEach.call(src.childNodes, function (n) {
        if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1) return;
        var tag = MAP[n.tagName];
        if (!tag) { if (!/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT)$/.test(n.tagName)) walk(n, dst); return; }   // nepovolená značka → jen její text
        if (tag === 'br') { dst.appendChild(doc.createElement('br')); return; }
        if (inside(dst, tag)) { walk(n, dst); return; }   // <strong><strong>… (dvakrát Ctrl+B), odkaz v odkazu → jedna značka
        if (tag === 'a') {
          var h = safeHref(n.getAttribute('href')); if (!h) { walk(n, dst); return; }
          var a = doc.createElement('a'); a.setAttribute('href', h);
          var c = (n.getAttribute('class') || '').toLowerCase().replace(/[^a-z0-9 _-]/g, '').trim(); if (c) a.setAttribute('class', c);
          if (/^https?:\/\//.test(h) || n.getAttribute('target') === '_blank') { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
          walk(n, a); dst.appendChild(a); return;
        }
        var e = doc.createElement(tag); walk(n, e); dst.appendChild(e);
      });
    }
    var out = doc.createElement('div'); walk(t.content, out);
    [].slice.call(out.querySelectorAll('strong,em,small,sup,sub')).forEach(function (e) { if (!e.textContent.trim() && !e.querySelector('br')) e.parentNode.removeChild(e); });   // prázdné formátování
    return out.innerHTML.trim();
  }
  function imgUrl(v) {
    var p = String(v || '').split('#'), base = p[0], m = /^p=(\d{1,3}),(\d{1,3})$/.exec(p[1] || '');
    var ok = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/[\w.\/%-]+$/.test(base) || /^img\/[\w.\/-]+$/.test(base);
    return { src: ok ? base : '', pos: m ? Math.min(100, +m[1]) + '% ' + Math.min(100, +m[2]) + '%' : '' };
  }
  function setPlain(el, text) {   // text vedle ikon (svg) – ikony zůstanou
    var w = el.ownerDocument.createTreeWalker(el, 4), ns = [], n;
    while ((n = w.nextNode())) { if (n.nodeValue.trim() && !(n.parentNode.closest && n.parentNode.closest('svg'))) ns.push(n); }
    if (!ns.length) return false;
    ns.forEach(function (x, i) { if (i) x.nodeValue = ''; else { var m = /^(\s*)[\s\S]*?(\s*)$/.exec(x.nodeValue); x.nodeValue = m[1] + text + m[2]; } });
    return true;
  }
  function sel(anchor) { return '[data-e="' + String(anchor).replace(/["\\]/g, '') + '"]'; }
  function find(doc, anchor) { return doc.querySelector(sel(anchor)); }
  function findAll(doc, anchor) { return [].slice.call(doc.querySelectorAll(sel(anchor))); }   // globální kotvy (menu na počítači i v mobilu)
  var VEIL = { light: 'rgba(251,248,242,.84)', dark: 'rgba(34,38,28,.62)' };
  function bgCss(v, veil) { var u = imgUrl(v); if (!u.src) return null; var g = VEIL[veil || ''];
    return { image: (g ? 'linear-gradient(' + g + ',' + g + '),' : '') + 'url("' + u.src + '")', pos: u.pos || '50% 50%' }; }
  // použije jednu úpravu na dokument; vrátí true, když našla kotvu
  function applyOne(doc, e) {
    if (e.kind === 'meta') {   // SEO – title / description (+ og:)
      var v0 = String(e.value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); if (!v0) return false;
      var q = function (s, v) { var m = doc.querySelector(s); if (m) m.setAttribute('content', v); };
      if (e.anchor === 'title') { doc.title = v0.slice(0, 60); q('meta[property="og:title"]', doc.title); q('meta[name="twitter:title"]', doc.title); return true; }
      if (e.anchor === 'desc') { v0 = v0.slice(0, 155); q('meta[name="description"]', v0); q('meta[property="og:description"]', v0); q('meta[name="twitter:description"]', v0); return true; }
      return false;
    }
    var els = findAll(doc, e.anchor); if (!els.length) return false;
    if (els.length > 1) { var okAny = false; els.forEach(function (x) { okAny = applyEl(doc, x, e) || okAny; }); return okAny; }
    return applyEl(doc, els[0], e);
  }
  function applyEl(doc, el, e) {
    if (e.kind === 'text') {
      if (el.getAttribute('data-em') === 'p') { var tx = doc.createElement('div'); tx.innerHTML = sanitize(e.value, doc); return setPlain(el, tx.textContent.replace(/\s+/g, ' ').trim()); }
      var v = sanitize(e.value, doc); if (!v) return false; el.innerHTML = v; return true;
    }
    if (e.kind === 'image' && el.tagName === 'IMG') {
      var u = imgUrl(e.value); if (!u.src) return false;
      el.removeAttribute('srcset'); el.removeAttribute('sizes');
      if (el.getAttribute('loading') === 'lazy' && el.getBoundingClientRect().top < (el.ownerDocument.defaultView.innerHeight || 900) * 2) el.removeAttribute('loading');   // líný obrázek u okna by novou fotku ukazoval pozdě
      if (el.getAttribute('src') !== u.src) el.src = u.src;
      if (e.alt) el.alt = e.alt;
      el.style.objectPosition = u.pos || '';
      if (el.parentNode && el.parentNode.tagName === 'PICTURE') [].slice.call(el.parentNode.querySelectorAll('source')).forEach(function (s) { s.remove(); });
      return true;
    }
    if (e.kind === 'bg') { var c = bgCss(e.value, e.alt); if (!c) return false; el.style.backgroundImage = c.image; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = c.pos; el.style.backgroundRepeat = 'no-repeat'; return true; }
    if (e.kind === 'link' && el.tagName === 'A') { var h = safeHref(e.value); if (h) { el.setAttribute('href', h); return true; } }
    return false;
  }
  function page(loc) { var p = (loc || location).pathname.split('/').pop() || 'index.html'; return /\.html$/.test(p) ? p : p + '.html'; }

  window.HPEdits = { sanitize: sanitize, applyOne: applyOne, applyEl: applyEl, imgUrl: imgUrl, safeHref: safeHref, page: page, setPlain: setPlain, findAll: findAll, bgCss: bgCss };

  // ---- okamžitý náhled pro návštěvníky (ne v editoru – ten si úpravy řídí sám)
  if (/[?&]hpedit=/.test(location.search) || window.HPEditsNoAuto) return;
  var meta = document.querySelector('meta[name="hp-edits"]'); if (!meta || !window.HP || !document.querySelector('[data-e]')) return;
  var c = meta.content.split('|'), since = c[0] === '0' ? '' : c[0], store = c[1] === 's' ? 's' : 't', pg = page();
  var K = 'hpe:' + pg + ':' + since, cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(K) || 'null'); } catch (x) {}
  // novější než poslední zapečení → použít; starší jen tehdy, když stránka ukazuje něco jiného (např. špatně nastavené hodiny v počítači, ze kterého se ukládalo)
  function differs(e) {
    var els = e.kind === 'meta' ? [] : findAll(document, e.anchor); if (!els.length) return false; var el = els[0];
    if (e.kind === 'image') { var u = imgUrl(e.value); return !!u.src && el.getAttribute('src') !== u.src; }
    if (e.kind === 'text') { var d = document.createElement('div'); d.innerHTML = sanitize(e.value); var a = d.textContent.replace(/\s+/g, ' ').trim(), b = el.textContent.replace(/\s+/g, ' ').trim(); return !!a && a !== b; }
    if (e.kind === 'link') { var h = safeHref(e.value); return !!h && el.getAttribute('href') !== h; }
    return false;
  }
  function run(rows) { rows.forEach(function (e) { if (!since || (e.updated_at || '') > since || differs(e)) applyOne(document, e); }); }
  if (cached && Date.now() - cached.t < 12e4) { run(cached.r); return; }
  // úpravy této stránky + úpravy kostry webu (menu, patička) uložené pod page='*'
  var H = { headers: { apikey: HP.key, Authorization: 'Bearer ' + HP.key } }, gt = '';   // všechny úpravy stránky (kvůli differs) – je jich málo
  var qs = store === 't'
    ? ['page_edits?select=kind,anchor,value,alt,updated_at&page=in.(' + encodeURIComponent('"' + pg + '","*"') + ')' + gt]
    : ['settings?select=value&key=like.' + encodeURIComponent('pe|' + pg + '|*'), 'settings?select=value&key=like.' + encodeURIComponent('pe|_|*')];
  Promise.all(qs.map(function (q) { return fetch(HP.url + '/rest/v1/' + q, H).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }))
    .then(function (rs) {
      var r = [].concat.apply([], rs); r = store === 't' ? r : r.map(function (x) { return x.value; }).filter(function (v) { return v && (v.page === pg || v.page === '*'); });
      try { sessionStorage.setItem(K, JSON.stringify({ t: Date.now(), r: r })); } catch (x) {}
      run(r);
    }).catch(function () {});
})();
