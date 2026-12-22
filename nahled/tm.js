/* Zpětné vazby (22. 12. 2026): Helena je spravuje v administraci (Zpětné vazby → Supabase settings „testimonials“).
   Build (build5.py) je zapéká do HTML; tenhle skript ukáže novější verzi hned (bez čekání na přestavbu) a ovládá posuvník na úvodu.
   Stejné značky jako tm_card() v build5.py. */
(function () {
  'use strict';
  var boxes = [].slice.call(document.querySelectorAll('[data-tm]'));
  if (!boxes.length) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NB = /(^|[\s(„])([vkszaiouVKSZAIOU])\s+(?=\S)/g;   // jednopísmenné předložky nezůstanou na konci řádku
  var cz = function (s) { return esc(s).replace(NB, function (m, a, b) { return a + b + ' '; }); };
  var IMG = /^(img\/[\w.\/-]+\.(webp|jpe?g|png)|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/media\/[\w.\/%-]+)$/;
  function card(t) {
    var paras = String(t.text || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    var im = String(t.img || '').trim(); if (!IMG.test(im)) im = '';
    var who = '<b>' + cz(t.name || '') + '</b>' + (String(t.about || '').trim() ? '<span>' + cz(t.about) + '</span>' : '');
    if (t.chat) {
      return '<figure class="tm-c tm-chat"><div class="tm-ph"><p class="tm-ph-top">' + cz(t.chat_title || 'Zpráva') + '</p>' + paras.map(function (p, i) {
        return '<p class="tm-bub">' + cz(p) + '</p>' + (i === 0 && im ? '<p class="tm-bub tm-bimg"><img src="' + esc(im) + '" alt="" loading="lazy" decoding="async"></p>' : ''); }).join('') +
        '</div><figcaption class="tm-who">' + who + '</figcaption></figure>';
    }
    return '<figure class="tm-c' + (im ? ' tm-wimg' : '') + '">' + (im ? '<div class="tm-f"><img src="' + esc(im) + '" alt="" loading="lazy" decoding="async"></div>' : '') +
      '<blockquote class="tm-q">' + paras.map(function (p) { return '<p>' + cz(p) + '</p>'; }).join('') + '</blockquote><figcaption class="tm-who">' + who + '</figcaption></figure>';
  }
  // posuvník na úvodu: šipky jen když se karty nevejdou
  function nav() {
    var tr = document.querySelector('.tm-track'), n = document.querySelector('.hp-tm .tm-nav'); if (!tr || !n) return;
    var bs = [].slice.call(n.querySelectorAll('[data-d]'));
    var upd = function () { var over = tr.scrollWidth > tr.clientWidth + 4; n.hidden = !over; if (!over) return;
      bs[0].disabled = tr.scrollLeft < 8; bs[1].disabled = tr.scrollLeft > tr.scrollWidth - tr.clientWidth - 8; };
    bs.forEach(function (b) { b.onclick = function () { var c = tr.querySelector('.tm-c'); var w = c ? c.getBoundingClientRect().width + 24 : tr.clientWidth * .8;
      tr.scrollBy({ left: +b.dataset.d * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; });
    tr.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd(); setTimeout(upd, 800);
  }
  nav();
  if (/[?&]hpedit=/.test(location.search) || !window.HP) return;   // ve vizuálním editoru stačí verze z buildu
  var ver = boxes[0].getAttribute('data-tm-v') || '';
  fetch(HP.url + '/rest/v1/settings?select=value&key=eq.testimonials', { headers: { apikey: HP.key, Authorization: 'Bearer ' + HP.key } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      var v = rows && rows[0] && rows[0].value; if (!v || !Array.isArray(v.items) || String(v.v || '') === ver) return;
      var pub = v.items.filter(function (t) { return t && String(t.text || '').trim() && t.show !== false; });
      var home = pub.filter(function (t) { return t.home !== false; }); if (!home.length) home = pub.slice(0, 3);
      boxes.forEach(function (b) { b.innerHTML = (b.getAttribute('data-tm') === 'home' ? home : pub).map(card).join(''); b.setAttribute('data-tm-v', v.v || ''); });
      nav();
    }).catch(function () {});
})();
