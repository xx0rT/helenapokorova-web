/* Bloky článku – společné pro web i editor v administraci. */
(function () {
  var MEDIA = function (p) { return window.HP.url + '/storage/v1/object/public/media/' + p; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var OK = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', A: 'a', BR: 'br', MARK: 'mark', S: 's' };
  // povolené jen základní formátování textu; odkazy jen http(s)/mailto/tel/relativní
  function clean(html) {
    var d = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html').body.firstChild, out = document.createElement('div');
    (function walk(src, dst) {
      [].forEach.call(src.childNodes, function (n) {
        if (n.nodeType === 3) return dst.appendChild(document.createTextNode(n.nodeValue));
        if (n.nodeType !== 1) return;
        var t = OK[n.tagName];
        if (n.tagName === 'DIV' || n.tagName === 'P') { if (dst.childNodes.length) dst.appendChild(document.createElement('br')); return walk(n, dst); }
        if (!t) return walk(n, dst);
        var e = document.createElement(t);
        if (t === 'a') { var h = n.getAttribute('href') || ''; if (!/^(https?:|mailto:|tel:|\/|[\w-]+\.html)/i.test(h)) return walk(n, dst); e.setAttribute('href', h); if (/^https?:/.test(h)) { e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener'); } }
        dst.appendChild(e); walk(n, e);
      });
    })(d, out);
    return out.innerHTML.replace(/(<br>)+$/, '');
  }
  var col = function (c) { return /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : ''; };
  function st(b) {
    var s = [];
    if (b.align) s.push('text-align:' + b.align);
    if (col(b.color)) s.push('color:' + b.color);
    if (col(b.bg)) s.push('background:' + b.bg);
    return s.length ? ' style="' + s.join(';') + '"' : '';
  }
  var cls = function (b, base) { return base + (b.size ? ' bk-s-' + b.size : '') + (b.width ? ' bk-w-' + b.width : '') + (b.variant ? ' bk-v-' + b.variant : ''); };
  var safe = function (u) { return /^(https?:|mailto:|tel:|\/|[\w-]+\.html)/.test(u || '') ? u : '#'; };
  // obal bloku: šířka v mřížce (12 sloupců) a styl komponenty
  var PAD = { s: 16, m: 28, l: 44 }, RAD = { s: 12, l: 28 }, MB = { 0: '0', s: '.6em', l: '2.6em' };
  function wrap(b, html) {
    var L = b.lay || {}, sp = Math.min(12, Math.max(2, +L.span || 12)), s2 = ['grid-column:span ' + sp];
    if (L.va) s2.push('align-self:' + ({ t: 'start', c: 'center', b: 'end' }[L.va] || 'start'));
    if (PAD[L.pad]) s2.push('padding:' + PAD[L.pad] + 'px');
    if (col(L.bg)) s2.push('background:' + L.bg);
    if (RAD[L.rad]) s2.push('border-radius:' + RAD[L.rad] + 'px');
    if (L.bd) s2.push('border:1px solid rgba(34,38,28,.14)');
    if (L.sh) s2.push('box-shadow:0 24px 50px -30px rgba(34,38,28,.45)');
    if (MB[L.mb] !== undefined) s2.push('--mb:' + MB[L.mb]);
    if (col(L.color)) s2.push('color:' + L.color);
    return '<div class="bkw' + (sp < 12 ? ' bkw-part' : '') + '" style="' + s2.join(';') + '">' + html + '</div>';
  }
  function yt(u) { var m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m && m[1]; }

  var R = {
    paragraph: function (b) { return '<p class="' + cls(b, 'bk bk-p') + '"' + st(b) + '>' + clean(b.html) + '</p>'; },
    heading: function (b) { var l = b.level === 3 ? 3 : 2, id = CUR.ids && CUR.ids.get(b); return '<h' + l + (id ? ' id="' + id + '"' : '') + ' class="' + cls(b, 'bk bk-h bk-h' + l) + '"' + st(b) + '>' + clean(b.html) + '</h' + l + '>'; },
    image: function (b) { return b.path ? '<figure class="' + cls(b, 'bk bk-img') + '"><img src="' + MEDIA(b.path) + '" alt="' + esc(b.alt || '') + '" loading="lazy">' + (b.caption ? '<figcaption>' + clean(b.caption) + '</figcaption>' : '') + '</figure>' : ''; },
    gallery: function (b) { return (b.paths || []).length ? '<div class="' + cls(b, 'bk bk-gal') + '" style="--c:' + (b.cols || 3) + '">' + b.paths.map(function (p) { return '<figure><img src="' + MEDIA(p) + '" alt="" loading="lazy"></figure>'; }).join('') + '</div>' : ''; },
    mediatext: function (b) { return '<div class="' + cls(b, 'bk bk-mt') + (b.side === 'right' ? ' bk-mt-r' : '') + '"' + st(b) + '>' + (b.path ? '<figure><img src="' + MEDIA(b.path) + '" alt="" loading="lazy"></figure>' : '<figure></figure>') + '<div class="bk-mt-t">' + (b.title ? '<h3>' + clean(b.title) + '</h3>' : '') + '<p>' + clean(b.html) + '</p></div></div>'; },
    quote: function (b) { return '<blockquote class="' + cls(b, 'bk bk-q') + '"' + st(b) + '><p>' + clean(b.html) + '</p>' + (b.cite ? '<cite>' + clean(b.cite) + '</cite>' : '') + '</blockquote>'; },
    list: function (b) { var t = b.ordered ? 'ol' : 'ul'; return '<' + t + ' class="' + cls(b, 'bk bk-l') + '"' + st(b) + '>' + (b.items || []).filter(Boolean).map(function (i) { return '<li>' + clean(i) + '</li>'; }).join('') + '</' + t + '>'; },
    callout: function (b) { return '<div class="' + cls(b, 'bk bk-co') + '"' + st(b) + '>' + (b.icon ? '<span class="bk-co-i">' + esc(b.icon) + '</span>' : '') + '<p>' + clean(b.html) + '</p></div>'; },
    button: function (b) { return '<p class="bk bk-btn"' + (b.align ? ' style="text-align:' + b.align + '"' : '') + '><a class="bk-b' + (b.variant === 'outline' ? ' bk-b-o' : '') + '" href="' + esc(/^(https?:|mailto:|tel:|\/|[\w-]+\.html)/.test(b.url || '') ? b.url : '#') + '"' + (col(b.bg) ? ' style="background:' + b.bg + ';border-color:' + b.bg + '"' : '') + '>' + esc(b.text || 'Tlačítko') + '</a></p>'; },
    divider: function (b) { return '<hr class="' + cls(b, 'bk bk-hr') + '"' + (col(b.color) ? ' style="color:' + b.color + '"' : '') + '>'; },
    spacer: function (b) { return '<div class="bk bk-sp" style="height:' + Math.min(240, Math.max(8, +b.h || 48)) + 'px" aria-hidden="true"></div>'; },
    accordion: function (b) { return '<div class="' + cls(b, 'bk bk-acc') + '"' + st(b) + '>' + (b.items || []).filter(function (i) { return i.q; }).map(function (i) { return '<details><summary>' + clean(i.q) + '</summary><div>' + clean(i.a) + '</div></details>'; }).join('') + '</div>'; },
    cards: function (b) { return '<div class="' + cls(b, 'bk bk-cards') + '" style="--c:' + (b.cols || 3) + '">' + (b.items || []).map(function (i) {
      var inner = (i.path ? '<figure><img src="' + MEDIA(i.path) + '" alt="" loading="lazy"></figure>' : '') + '<div class="bk-cd-t">' + (i.title ? '<h3>' + clean(i.title) + '</h3>' : '') + (i.text ? '<p>' + clean(i.text) + '</p>' : '') + (i.url ? '<span class="bk-cd-l">' + esc(i.btn || 'Více') + ' →</span>' : '') + '</div>';
      return i.url ? '<a class="bk-cd" href="' + esc(safe(i.url)) + '">' + inner + '</a>' : '<div class="bk-cd">' + inner + '</div>'; }).join('') + '</div>'; },
    steps: function (b) { return '<ol class="' + cls(b, 'bk bk-steps') + '"' + st(b) + '>' + (b.items || []).map(function (i, k) { return '<li><span class="bk-sn">' + (k + 1) + '</span><div>' + (i.title ? '<b>' + clean(i.title) + '</b>' : '') + (i.text ? '<p>' + clean(i.text) + '</p>' : '') + '</div></li>'; }).join('') + '</ol>'; },
    testimonial: function (b) { return '<figure class="' + cls(b, 'bk bk-tm') + '"' + st(b) + '><blockquote>' + clean(b.html) + '</blockquote><figcaption>' + (b.path ? '<img src="' + MEDIA(b.path) + '" alt="">' : '<span class="bk-tm-a">' + esc((b.name || '?').replace(/<[^>]+>/g, '').charAt(0)) + '</span>') + '<span><b>' + clean(b.name) + '</b>' + (b.role ? clean(b.role) : '') + '</span></figcaption></figure>'; },
    stats: function (b) { return '<div class="' + cls(b, 'bk bk-stats') + '"' + st(b) + '>' + (b.items || []).map(function (i) { return '<div><b>' + clean(i.num) + '</b><span>' + clean(i.label) + '</span></div>'; }).join('') + '</div>'; },
    table: function (b) { var r = b.rows || []; return r.length ? '<div class="' + cls(b, 'bk bk-tbl') + '"><table>' + r.map(function (row, k) { var t = k === 0 && b.head !== false ? 'th' : 'td'; return '<tr>' + row.map(function (c) { return '<' + t + '>' + clean(c) + '</' + t + '>'; }).join('') + '</tr>'; }).join('') + '</table></div>' : ''; },
    banner: function (b) { return '<div class="' + cls(b, 'bk bk-ban') + '" style="' + (col(b.bg) ? '--bb:' + b.bg + ';' : '') + (b.path ? 'background-image:linear-gradient(rgba(20,24,18,.55),rgba(20,24,18,.55)),url(' + MEDIA(b.path) + ')' : '') + '">' +
      (b.title ? '<h2>' + clean(b.title) + '</h2>' : '') + (b.html ? '<p>' + clean(b.html) + '</p>' : '') + (b.btn ? '<a class="bk-b" href="' + esc(safe(b.url)) + '">' + esc(b.btn) + '</a>' : '') + '</div>'; },
    map: function (b) { return b.q ? '<figure class="' + cls(b, 'bk bk-map') + '"><div class="bk-map-f"><iframe src="https://www.google.com/maps?q=' + encodeURIComponent(b.q) + '&output=embed" loading="lazy" title="Mapa" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' + (b.caption ? '<figcaption>' + clean(b.caption) + '</figcaption>' : '') + '</figure>' : ''; },
    video: function (b) { var id = yt(b.url); return id ? '<figure class="' + cls(b, 'bk bk-vid') + '"><div class="bk-vid-f"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>' + (b.caption ? '<figcaption>' + clean(b.caption) + '</figcaption>' : '') + '</figure>' : ''; }
  };
  // ---------- další bloky: obsah článku, shrnutí, checklist, výhody/nevýhody, srovnání, časová osa, ceník, sloupce, perex,
  //            před/po, audio, vložený obsah, soubor, odběr novinek, e-kniha, semináře, online test, autor, související články ----------
  var CUR = {}, NLHIDE = ['subscribe', 'embed', 'beforeafter', 'audio', 'toc'];
  var txt = function (s) { return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); };
  var slug = function (s) { return txt(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&#?[a-z0-9]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'cast'; };
  function heads(blocks) {   // nadpisy H2/H3 s kotvami (stejný algoritmus jako blocks_extra.py)
    var seen = {}; return (blocks || []).filter(function (b) { return b.type === 'heading' && txt(b.html); }).map(function (b) {
      var s = slug(b.html), k = s, n = 2; while (seen[k]) k = s + '-' + n++; seen[k] = 1; return { b: b, id: k, l: b.level === 3 ? 3 : 2, t: txt(b.html) }; });
  }
  function headIds(blocks) { var m = new Map(); heads(blocks).forEach(function (h) { m.set(h.b, h.id); }); return m; }
  var PGS = function (k, s, fb) { return (((window.HP || {}).pages || {})[k] || {})[s] || fb; };
  var U = {
    post: function (s) { return PGS('post', s, 'clanek.html?s=' + encodeURIComponent(s)); },
    product: function (s) { return PGS('product', s, 'produkt.html?p=' + encodeURIComponent(s)); },
    event: function (s) { return PGS('event', s, 'seminar.html?s=' + encodeURIComponent(s)); },
    quiz: function (s) { return PGS('quiz', s, s === 'ajurveda-typ-kone' ? 'ajurveda-test.html' : 'test.html?t=' + encodeURIComponent(s)); }
  };
  var kc = function (n) { return (+n || 0).toLocaleString('cs-CZ') + ' Kč'; };
  var MES = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'], MZ = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
  var day = function (iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getDate() + '. ' + MES[d.getMonth()] + ' ' + d.getFullYear(); };
  var lis = function (a) { return (a || []).filter(function (x) { return txt(x); }).map(function (x) { return '<li>' + clean(x) + '</li>'; }).join(''); };
  // vložený obsah jen z povolených služeb → adresa pro iframe
  function emb(u) {
    u = String(u || '').trim(); var m;
    if (!/^https:\/\//.test(u)) return null;
    if ((m = u.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(episode|show|track|playlist|album)\/([A-Za-z0-9]+)/))) return { k: 'spotify', n: 'Spotify', src: 'https://open.spotify.com/embed/' + m[1] + '/' + m[2], h: m[1] === 'track' ? 152 : 232 };
    if (/^https:\/\/(www\.|m\.)?soundcloud\.com\//.test(u)) return { k: 'soundcloud', n: 'SoundCloud', src: 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(u) + '&color=%23a3492a&visual=false', h: 166 };
    if ((m = u.match(/^https:\/\/podcasts\.apple\.com\/(.+)/))) return { k: 'apple', n: 'Apple Podcasts', src: 'https://embed.podcasts.apple.com/' + m[1], h: 175 };
    if ((m = u.match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/))) return { k: 'instagram', n: 'Instagram', src: 'https://www.instagram.com/' + m[1] + '/' + m[2] + '/embed', h: 620 };
    if (/^https:\/\/(www\.|m\.)?facebook\.com\//.test(u)) { var v = /\/videos?\/|\/watch|\/reel\//.test(u); return { k: 'facebook', n: 'Facebook', src: 'https://www.facebook.com/plugins/' + (v ? 'video' : 'post') + '.php?href=' + encodeURIComponent(u) + '&show_text=true&width=500', h: v ? 0 : 640 }; }
    if ((m = u.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/))) return { k: 'vimeo', n: 'Vimeo', src: 'https://player.vimeo.com/video/' + m[1] + '?dnt=1', h: 0 };
    if ((m = yt(u))) return { k: 'youtube', n: 'YouTube', src: 'https://www.youtube-nocookie.com/embed/' + m, h: 0 };
    if ((m = u.match(/^https:\/\/docs\.google\.com\/forms\/d\/e\/([\w-]+)/))) return { k: 'gform', n: 'Formulář Google', src: 'https://docs.google.com/forms/d/e/' + m[1] + '/viewform?embedded=true', h: 760 };
    if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed\?/.test(u)) return { k: 'gmap', n: 'Mapa', src: u, h: 0 };
    return null;
  }
  function frame(e, title) { return '<div class="bk-emb-f' + (e.h ? '' : ' bk-emb-r') + '"' + (e.h ? ' style="height:' + e.h + 'px"' : '') + '><iframe src="' + esc(e.src) + '" title="' + esc(title || e.n) + '" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'; }
  var cap = function (b) { return b.caption ? '<figcaption>' + clean(b.caption) + '</figcaption>' : ''; };
  var ARR = ' <span aria-hidden="true">→</span>';
  var hyd = function (k, b, extra) { return ' data-hyd="' + k + '"' + (b.slug ? ' data-slug="' + esc(b.slug) + '"' : '') + (b.n ? ' data-n="' + (+b.n) + '"' : '') + (extra || ''); };
  var EVs = function (list, b) {
    return list.length ? '<ul>' + list.map(function (e) { var d = new Date(e.starts_at);
      return '<li><a href="' + esc(U.event(e.slug || e.id)) + '"><time class="bk-ev-d" datetime="' + esc(String(e.starts_at || '').slice(0, 10)) + '"><b>' + d.getDate() + '</b><span>' + MZ[d.getMonth()] + '</span></time><span class="bk-ev-t"><b>' + esc(e.title) + '</b><span>' + esc([day(e.starts_at), e.place, e.price_czk ? kc(e.price_czk) : ''].filter(Boolean).join(' · ')) + '</span></span><span class="bk-ev-go">' + esc(b.btn || 'Přihlásit se') + ARR + '</span></a></li>'; }).join('') + '</ul>'
      : '<p class="bk-ev-0">Nové termíny právě připravuji. <a href="seminare.html">Všechny semináře' + ARR + '</a></p>';
  };
  var RELs = function (list) {
    return '<div class="bk-rel-g">' + list.map(function (p) { return '<a class="bk-rel-c" href="' + esc(U.post(p.slug)) + '"><figure>' + (p.cover ? '<img src="' + MEDIA(p.cover) + '" alt="" loading="lazy">' : '<span>' + esc((p.title || '?').charAt(0)) + '</span>') + '</figure><b>' + esc(p.title) + '</b>' + (p.excerpt ? '<span>' + esc(p.excerpt) + '</span>' : '') + '</a>'; }).join('') + '</div>';
  };
  var X = {
    lead: function (b) { return '<p class="' + cls(b, 'bk bk-lead') + '"' + st(b) + '>' + clean(b.html) + '</p>'; },
    tldr: function (b) { var it = lis(b.items); return it ? '<aside class="' + cls(b, 'bk bk-tldr') + '" aria-label="' + esc(b.title || 'Ve zkratce') + '"><p class="bk-tldr-h">' + esc(b.title || 'Ve zkratce') + '</p><ul>' + it + '</ul></aside>' : ''; },
    checklist: function (b) { var it = (b.items || []).filter(function (x) { return txt(x); }); return it.length ? '<div class="' + cls(b, 'bk bk-chk') + '">' + (b.title ? '<p class="bk-chk-h">' + esc(b.title) + '</p>' : '') + '<ul>' + it.map(function (x) { return '<li><label><input type="checkbox"><span>' + clean(x) + '</span></label></li>'; }).join('') + '</ul></div>' : ''; },
    columns: function (b) { var c = function (t, h) { return '<div>' + (t ? '<h3>' + clean(t) + '</h3>' : '') + (h ? '<p>' + clean(h) + '</p>' : '') + '</div>'; }; return '<div class="' + cls(b, 'bk bk-cols') + '"' + st(b) + '>' + c(b.title, b.html) + c(b.title2, b.html2) + '</div>'; },
    proscons: function (b) { var col2 = function (k, t, a) { return '<div class="bk-pc-' + k + '"><p class="bk-pc-h"><span aria-hidden="true">' + (k === 'p' ? '+' : '−') + '</span>' + esc(t) + '</p><ul>' + lis(a) + '</ul></div>'; };
      return '<div class="' + cls(b, 'bk bk-pc') + '">' + col2('p', b.pt || 'Výhody', b.pros) + col2('c', b.ct || 'Nevýhody', b.cons) + '</div>'; },
    compare: function (b) { var r = (b.items || []).filter(function (i) { return txt(i.k) || txt(i.a) || txt(i.b); }); return r.length ? '<div class="' + cls(b, 'bk bk-cmp') + '"><table><thead><tr><td></td><th scope="col">' + clean(b.a || 'A') + '</th><th scope="col">' + clean(b.b || 'B') + '</th></tr></thead><tbody>' +
      r.map(function (i) { return '<tr><th scope="row">' + clean(i.k) + '</th><td>' + clean(i.a) + '</td><td>' + clean(i.b) + '</td></tr>'; }).join('') + '</tbody></table></div>' : ''; },
    timeline: function (b) { return '<ol class="' + cls(b, 'bk bk-tl') + '">' + (b.items || []).map(function (i) { return '<li>' + (i.date ? '<span class="bk-tl-d">' + clean(i.date) + '</span>' : '') + (i.title ? '<b>' + clean(i.title) + '</b>' : '') + (i.text ? '<p>' + clean(i.text) + '</p>' : '') + '</li>'; }).join('') + '</ol>'; },
    pricing: function (b) { return '<div class="' + cls(b, 'bk bk-price') + '"><ul>' + (b.items || []).filter(function (i) { return txt(i.name); }).map(function (i) { return '<li><span class="bk-price-t"><b>' + clean(i.name) + '</b>' + (i.text ? '<span>' + clean(i.text) + '</span>' : '') + '</span><i aria-hidden="true"></i><strong>' + clean(i.price) + '</strong></li>'; }).join('') + '</ul>' + (b.note ? '<p class="bk-price-n">' + clean(b.note) + '</p>' : '') + '</div>'; },
    beforeafter: function (b) { if (!b.a || !b.b) return ''; var la = esc(b.la || 'Před'), lb = esc(b.lb || 'Po');
      return '<figure class="' + cls(b, 'bk bk-ba') + '"><div class="bk-ba-f" style="--p:50%"><img src="' + MEDIA(b.b) + '" alt="' + lb + (b.alt ? ': ' + esc(b.alt) : '') + '" loading="lazy"><div class="bk-ba-a"><img src="' + MEDIA(b.a) + '" alt="' + la + (b.alt ? ': ' + esc(b.alt) : '') + '" loading="lazy"></div>' +
        '<span class="bk-ba-l bk-ba-l1">' + la + '</span><span class="bk-ba-l bk-ba-l2">' + lb + '</span><span class="bk-ba-h" aria-hidden="true"></span><input type="range" min="0" max="100" value="50" aria-label="Posuvník porovnání: ' + la + ' a ' + lb + '"></div>' + cap(b) + '</figure>'; },
    audio: function (b) { var e = !b.path && emb(b.url);
      if (!b.path && !e) return ''; return '<figure class="' + cls(b, 'bk bk-aud') + '">' + (b.title ? '<p class="bk-aud-h">' + esc(b.title) + '</p>' : '') + (b.path ? '<audio controls preload="metadata" src="' + MEDIA(b.path) + '"></audio>' : frame(e, b.title)) + cap(b) + '</figure>'; },
    embed: function (b) { var e = emb(b.url); return e ? '<figure class="' + cls(b, 'bk bk-emb bk-emb-' + e.k) + '">' + frame(e) + cap(b) + '</figure>' : ''; },
    file: function (b) { if (!b.path) return ''; var ext = (String(b.name || b.path).match(/\.([a-z0-9]+)$/i) || [, 'soubor'])[1].toUpperCase();
      return '<div class="' + cls(b, 'bk bk-file') + '"><span class="bk-file-i" aria-hidden="true">' + esc(ext.slice(0, 4)) + '</span><span class="bk-file-t"><b>' + esc(b.title || b.name || 'Soubor ke stažení') + '</b><span>' + esc([b.text, ext + (b.size ? ', ' + b.size : '')].filter(Boolean).join(' · ')) + '</span></span><a class="bk-b" href="' + MEDIA(b.path) + '" download>' + esc(b.btn || 'Stáhnout') + '</a></div>'; },
    subscribe: function (b) {
      return '<form class="' + cls(b, 'bk bk-sub') + '" data-bk-sub novalidate' + (b.magnet ? ' data-magnet="' + esc(MEDIA(b.magnet)) + '" data-mname="' + esc(b.magnetName || 'dárek') + '"' : '') + '><div class="bk-sub-t"><p class="bk-sub-h">' + esc(b.title || 'Novinky e-mailem') + '</p><p>' + esc(b.text || 'Nové články, termíny seminářů a tipy pro zdraví koní – zhruba jednou měsíčně.') + '</p></div>' +
        '<div class="bk-sub-r"><input type="email" name="email" required placeholder="Váš e-mail" aria-label="E-mail" autocomplete="email"><button class="bk-b" type="submit">' + esc(b.btn || 'Odebírat') + '</button></div><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<label class="bk-sub-c"><input type="checkbox" name="consent"><span>Souhlasím se zasíláním novinek e-mailem. Odhlásit se můžu kdykoli odkazem v každém e-mailu.</span></label><p class="bk-sub-m" aria-live="polite"></p></form>'; },
    product: function (b) { var s = b.snap; if (!b.slug || !s) return ''; s = Object.assign({}, s, { title: String(s.title || '').replace(/^E-kniha\s+/i, '') });
      return '<a class="' + cls(b, 'bk bk-prod') + '" href="' + esc(U.product(b.slug)) + '"' + hyd('product', b) + '><figure>' + (s.cover ? '<img src="' + MEDIA(s.cover) + '" alt="' + esc(s.title) + '" loading="lazy">' : '') + '</figure><span class="bk-prod-t"><span class="bk-prod-k">' + (s.kind === 'ebook' ? 'E-kniha' : 'Z obchodu') + '</span><b>' + esc(s.title) + '</b>' + (s.sub ? '<span>' + esc(s.sub) + '</span>' : '') +
        '<span class="bk-prod-p">' + kc(s.price) + '</span><span class="bk-b">' + esc(b.btn || (s.kind === 'ebook' ? 'Zobrazit e-knihu' : 'Zobrazit')) + '</span></span></a>'; },
    event: function (b) { return '<div class="' + cls(b, 'bk bk-ev') + '"' + hyd('events', b, b.mode === 'pick' ? '' : ' data-auto="1"') + '><p class="bk-ev-h">' + esc(b.title || (b.mode === 'pick' ? 'Seminář' : 'Nejbližší semináře')) + '</p>' + EVs(b.snap || [], b) + '</div>'; },
    testlink: function (b) { var q = b.slug || 'ajurveda-typ-kone';
      return '<a class="' + cls(b, 'bk bk-test') + '" href="' + esc(U.quiz(q)) + '"><span class="bk-test-i" aria-hidden="true">?</span><span class="bk-test-t"><span class="bk-test-k">Online test zdarma</span><b>' + esc(b.title || 'Jaký typ je Váš kůň podle ájurvédy?') + '</b><span>' + esc(b.text || 'Vata, pitta, nebo kapha? Pár otázek a výsledek s doporučeními pro pohyb, krmení i výcvik přijde e-mailem.') + '</span></span><span class="bk-b">' + esc(b.btn || 'Spustit test') + '</span></a>'; },
    author: function (b) {
      return '<aside class="' + cls(b, 'bk bk-au') + '" aria-label="O autorce"><img src="' + (b.path ? MEDIA(b.path) : '/img/c13_25.webp') + '" alt="MVDr. Helena Pokorová" loading="lazy"><div><span class="bk-au-k">O autorce</span><b>MVDr. Helena Pokorová</b><p>' + esc(b.text || 'Veterinářka a chiropraktička koní, Eponaquest instruktorka a koučka. Přes 25 let pomáhám koním i lidem najít lehkost v pohybu a porozumění ve vzájemném vztahu.') + '</p><a href="o-mne.html">Více o mně' + ARR + '</a></div></aside>'; },
    toc: function (b, all) { var g = []; heads(all).forEach(function (h) { if (h.l === 3 && b.lvl === '2') return; if (h.l === 2 || !g.length) g.push({ h: h, k: [] }); else g[g.length - 1].k.push(h); }); if (!g.length) return '';
      var a = function (h) { return '<a href="#' + h.id + '">' + esc(h.t) + '</a>'; };
      return '<nav class="' + cls(b, 'bk bk-toc') + '" aria-label="' + esc(b.title || 'Obsah článku') + '"><p class="bk-toc-h">' + esc(b.title || 'Obsah článku') + '</p><ol>' + g.map(function (x) { return '<li>' + a(x.h) + (x.k.length ? '<ol>' + x.k.map(function (h) { return '<li>' + a(h) + '</li>'; }).join('') + '</ol>' : '') + '</li>'; }).join('') + '</ol></nav>'; },
    related: function (b) { var l = b.snap || []; return l.length ? '<section class="' + cls(b, 'bk bk-rel') + '" aria-label="' + esc(b.title || 'Mohlo by Vás zajímat') + '"' + hyd('related', b, b.mode === 'pick' ? ' data-slugs="' + esc((b.slugs || []).join(',')) + '"' : '') + '><p class="bk-rel-h">' + esc(b.title || 'Mohlo by Vás zajímat') + '</p>' + RELs(l) + '</section>' : ''; }
  };
  Object.keys(X).forEach(function (k) { R[k] = X[k]; });
  // ---------- živá data na webu (cena knihy, nejbližší termíny, nejnovější články) a interakce ----------
  var api = function (q) { return fetch(window.HP.url + '/rest/v1/' + q, { headers: { apikey: window.HP.key } }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); };
  var restore = function () {};
  function hydrate(root) {
    restore(); if (!window.HP || !window.fetch) return;
    [].forEach.call((root || document).querySelectorAll('[data-hyd]:not([data-hyd-ok])'), function (n) {
      if (n.closest('.ed')) return; n.setAttribute('data-hyd-ok', '');
      var d = n.dataset, now = new Date().toISOString().slice(0, 19), swap = function (h) { if (!h) return; var t = document.createElement('div'); t.innerHTML = h; var x = t.firstChild; x.setAttribute('data-hyd-ok', ''); n.replaceWith(x); };
      var b = { slug: d.slug, n: +d.n || 0, btn: (n.querySelector('.bk-ev-go') || {}).textContent };
      if (d.hyd === 'product') api('products?select=slug,kind,title_cs,subtitle,price_czk,cover_path&active=eq.true&slug=eq.' + encodeURIComponent(d.slug)).then(function (r) { var p = r[0]; if (!p) return;
        var s = { title: p.title_cs, sub: p.subtitle, price: p.price_czk, cover: p.cover_path, kind: p.kind }, btn = n.querySelector('.bk-b'); swap(R.product({ slug: p.slug, snap: s, btn: btn && btn.textContent })); });
      if (d.hyd === 'events') api('events?select=id,slug,title,starts_at,place,price_czk&published=eq.true&starts_at=gte.' + now + (d.auto ? '' : '&slug=eq.' + encodeURIComponent(d.slug || '')) + '&order=starts_at&limit=' + (d.auto ? Math.min(3, b.n || 2) : 1)).then(function (r) {
        var ul = n.querySelector('ul, .bk-ev-0'), t = document.createElement('div'); t.innerHTML = EVs(r, b.btn ? { btn: b.btn.replace(/\s*→\s*$/, '') } : {}); if (ul) ul.replaceWith(t.firstChild); });
      if (d.hyd === 'related' && !d.slugs) { var me = new URLSearchParams(location.search).get('s') || document.body.dataset.slug || '';
        api('posts?select=slug,title,excerpt,cover_path&lang=eq.cs&published_at=lte.' + now + '&order=published_at.desc&limit=' + ((b.n || 3) + 1)).then(function (r) {
          var l = r.filter(function (p) { return p.slug !== me; }).slice(0, b.n || 3).map(function (p) { return { slug: p.slug, title: p.title, excerpt: p.excerpt, cover: p.cover_path }; });
          var g = n.querySelector('.bk-rel-g'); if (g && l.length) { var t = document.createElement('div'); t.innerHTML = RELs(l); g.replaceWith(t.firstChild); } }); }
    });
  }
  if (typeof document !== 'undefined' && !window.__bkx) {
    window.__bkx = 1;
    document.addEventListener('input', function (e) { var r = e.target.closest && e.target.closest('.bk-ba-f'); if (r && e.target.type === 'range') r.style.setProperty('--p', e.target.value + '%'); });
    document.addEventListener('change', function (e) {   // odškrtnuté body checklistu si stránka pamatuje
      var li = e.target.closest && e.target.closest('.bk-chk li'); if (!li || li.closest('.ed')) return;
      var all = [].slice.call(document.querySelectorAll('.bk-chk input')), key = 'hp-chk-' + location.pathname + location.search;
      try { localStorage.setItem(key, JSON.stringify(all.map(function (x) { return x.checked ? 1 : 0; }))); } catch (er) {}
    });
    document.addEventListener('submit', function (e) {
      var f = e.target.closest && e.target.closest('form[data-bk-sub]'); if (!f) return; e.preventDefault(); if (f.closest('.ed')) return;
      var m = f.querySelector('.bk-sub-m'), bt = f.querySelector('button');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) { m.textContent = 'Zkontrolujte prosím e-mail.'; f.email.focus(); return; }
      if (!f.consent.checked) { m.textContent = 'Zaškrtněte prosím souhlas se zasíláním.'; return; }
      bt.disabled = true; m.textContent = 'Odesílám…';
      fetch(window.HP.url + '/functions/v1/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email.value.trim(), consent: true, website: f.website.value, consent_text: f.querySelector('.bk-sub-c span').textContent, source: 'web' }) })
        .then(function (r) { if (!r.ok) throw r; f.classList.add('done'); m.innerHTML = 'Děkuji, jste přihlášeni.' + (f.dataset.magnet ? ' <a class="bk-b" href="' + esc(f.dataset.magnet) + '" download>Stáhnout: ' + esc(f.dataset.mname) + '</a>' : ''); })
        .catch(function () { bt.disabled = false; m.textContent = 'Nepodařilo se – zkontrolujte prosím e-mail a zkuste to znovu.'; });
    });
    restore = function () { var all = document.querySelectorAll('.bk-chk input'); if (!all.length) return; try { var v = JSON.parse(localStorage.getItem('hp-chk-' + location.pathname + location.search) || '[]'); [].forEach.call(all, function (x, i) { if (v[i]) x.checked = true; }); } catch (er) {} };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { hydrate(document); }); else setTimeout(function () { hydrate(document); }, 0);
  }
  function render(blocks, style) {
    style = style || {}; CUR = { ids: headIds(blocks || []) };
    var html = (blocks || []).map(function (b) { var h = (R[b.type] || function () { return ''; })(b, blocks); return h ? wrap(b, h) : ''; }).join('');
    CUR = {}; setTimeout(function () { hydrate(document); }, 0);
    return '<div class="bks bks-t-' + (style.theme || 'paper') + ' bks-f-' + (style.font || 'serif') + '"' + (col(style.accent) ? ' style="--bk-acc:' + style.accent + '"' : '') + '>' + html + '</div>';
  }
  window.HPblocks = { render: render, clean: clean, R: R, yt: yt, emb: emb, heads: heads, media: MEDIA, hydrate: hydrate, NLHIDE: NLHIDE, wrapStyle: function (b) { var m = wrap(b, '').match(/style="([^"]*)"/); return m ? m[1] : ''; } };
})();
