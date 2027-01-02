/* Blokový editor článků (styl WordPress/Gutenberg): bloky, přetahování, formátování, styly bloků i článku. GSAP + Flip. */
window.HPeditor = (function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var B = window.HPblocks, sb, toast, slugify, ic, after;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = function () { return Math.random().toString(36).slice(2, 10); };
  gsap.registerPlugin(Flip);

  var TYPES = [
    ['paragraph', 'Odstavec', '<path d="M5 7h14M5 12h14M5 17h9"/>'], ['heading', 'Nadpis', '<path d="M6 5v14M18 5v14M6 12h12"/>'],
    ['image', 'Obrázek', '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20 16l-5-5-8 8"/>'],
    ['gallery', 'Galerie', '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'],
    ['mediatext', 'Obrázek s textem', '<rect x="3.5" y="6" width="8" height="12" rx="1.5"/><path d="M14 8h6.5M14 12h6.5M14 16h4"/>'],
    ['quote', 'Citát', '<path d="M7 7c-2 1-3 3-3 6v4h5v-5H6M17 7c-2 1-3 3-3 6v4h5v-5h-3"/>'], ['list', 'Seznam', '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/>'],
    ['callout', 'Zvýraznění', '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 10h8M8 14h5"/>'], ['button', 'Tlačítko', '<rect x="3.5" y="8" width="17" height="8" rx="4"/><path d="M9 12h6"/>'],
    ['video', 'Video YouTube', '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>'], ['divider', 'Oddělovač', '<path d="M4 12h16"/>'], ['spacer', 'Mezera', '<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>'],
    ['cards', 'Karty', '<rect x="3" y="5" width="8" height="14" rx="2"/><rect x="13" y="5" width="8" height="14" rx="2"/><path d="M3 11h8M13 11h8"/>'],
    ['accordion', 'Otázky a odpovědi', '<path d="M4 7h16M4 12h16M4 17h10"/><path d="M18 15l2 2 2-2"/>'],
    ['steps', 'Postup v krocích', '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M11 6h9M11 18h9"/>'],
    ['testimonial', 'Reference', '<circle cx="8" cy="16" r="3"/><path d="M4 8h16M4 4h11M13 16h7"/>'],
    ['stats', 'Čísla', '<path d="M5 19V11M12 19V5M19 19v-6"/>'],
    ['table', 'Tabulka', '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M10 5v14"/>'],
    ['banner', 'Výzva (banner)', '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 11h8M10 14h4"/>'],
    ['map', 'Mapa', '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'],
    ['lead', 'Perex (úvod)', '<path d="M4 6.5h16M4 11.5h16M4 16.5h10"/><path d="M4 20h6" opacity=".4"/>'],
    ['tldr', 'Shrnutí – klíčové body', '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M7.5 9l1.5 1.5 3-3M14 9h3M7.5 15l1.5 1.5 3-3M14 15h3"/>'],
    ['checklist', 'Checklist', '<rect x="4" y="4" width="6" height="6" rx="1.5"/><path d="M5.5 7l1 1 2-2M13 7h7"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><path d="M13 17h7"/>'],
    ['columns', 'Dva sloupce textu', '<path d="M4 6h7M4 10h7M4 14h7M4 18h5M13 6h7M13 10h7M13 14h7M13 18h5"/>'],
    ['proscons', 'Výhody a nevýhody', '<rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/><path d="M7 9.5v4M5 11.5h4M15 11.5h4"/>'],
    ['compare', 'Srovnání A vs B', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M9 5v14M15 5v14"/>'],
    ['timeline', 'Časová osa', '<path d="M6 4v16"/><circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><path d="M11 7h9M11 17h9M11 12h6"/>'],
    ['pricing', 'Ceník', '<path d="M4 7h7M4 12h7M4 17h7M13 7h1M16 7h1M13 12h1M16 12h1M13 17h1M16 17h1M19 7h1M19 12h1M19 17h1"/>'],
    ['beforeafter', 'Před / po (posuvník)', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18M9 12H6M15 12h3"/>'],
    ['audio', 'Audio / podcast', '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'],
    ['embed', 'Vložit příspěvek', '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>'],
    ['file', 'Soubor ke stažení', '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14l3 3 3-3"/>'],
    ['subscribe', 'Odběr novinek', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'],
    ['product', 'E-kniha z obchodu', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'],
    ['event', 'Nejbližší semináře', '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
    ['testlink', 'Online test', '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>'],
    ['author', 'Autor (o mně)', '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-3.5 4-5 7-5s6 1.5 7 5"/>'],
    ['toc', 'Obsah článku', '<path d="M9 6h11M9 12h11M12 18h8M4 6h1M4 12h1M7 18h1"/>'],
    ['related', 'Související články', '<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><path d="M3 15h8M3 19h6M13 15h8M13 19h6"/>']];
  var TN = {}; TYPES.forEach(function (t) { TN[t[0]] = t; });
  // nabídka „+“: skupiny, předvolby (varianty zvýraznění) a slova pro hledání
  var PRE = { 'callout:tip': ['Tip', { variant: 'tip', icon: '💡' }], 'callout:warn': ['Upozornění', { variant: 'warn', icon: '⚠️' }], 'callout:danger': ['Varování', { variant: 'danger', icon: '⛔' }] };
  var GROUPS = [['Text', ['paragraph', 'lead', 'heading', 'list', 'quote', 'callout', 'callout:tip', 'callout:warn', 'callout:danger', 'columns']],
    ['Média', ['image', 'gallery', 'mediatext', 'video', 'beforeafter', 'audio', 'embed', 'file', 'map']],
    ['Rozvržení', ['cards', 'table', 'stats', 'timeline', 'compare', 'proscons', 'divider', 'spacer']],
    ['Prodej a kontakt', ['button', 'banner', 'product', 'event', 'subscribe', 'testlink', 'pricing', 'testimonial', 'author']],
    ['Pro SEO', ['toc', 'tldr', 'checklist', 'accordion', 'steps', 'related']]];
  var KW = { paragraph: 'text', lead: 'uvod uvodni odstavec', heading: 'h2 h3 mezititulek', callout: 'box info poznamka', 'callout:tip': 'rada doporuceni', 'callout:warn': 'pozor upozorneni', 'callout:danger': 'nebezpeci pozor varovani',
    columns: 'sloupce rozlozeni', image: 'foto fotka', gallery: 'fotky', mediatext: 'foto text', video: 'youtube', beforeafter: 'porovnani fotek pred po', audio: 'podcast mp3 spotify zvuk nahravka', embed: 'instagram facebook iframe vimeo spotify soundcloud formular google prispevek',
    file: 'pdf stazeni dokument priloha', map: 'adresa misto', cards: 'dlazdice', table: 'tabulka', stats: 'cisla statistiky', timeline: 'historie prubeh', compare: 'tabulka porovnani versus vs', proscons: 'plusy minusy klady zapory',
    button: 'odkaz cta', banner: 'vyzva cta', product: 'kniha ebook e-kniha produkt obchod prodej', event: 'seminar termin akce kurz', subscribe: 'newsletter formular e-mail email lead magnet darek', testlink: 'kviz ajurveda test',
    pricing: 'cena ceny', testimonial: 'recenze zpetna vazba', author: 'helena bio o mne autorka', toc: 'obsah kotvy navigace', tldr: 'tl;dr tldr shrnuti klicove body souhrn', checklist: 'zaskrtavaci seznam ukoly', accordion: 'faq caste dotazy otazky odpovedi', steps: 'navod postup howto kroky', related: 'odkazy dalsi clanky' };
  var NLHIDE = (window.HPblocks && HPblocks.NLHIDE) || [], DATA = { product: 1, event: 1, related: 1 }, LIVE = /^(beforeafter|audio|embed|file|subscribe|product|event|testlink|author|toc|related)$/;
  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var svg = function (p) { return '<svg viewBox="0 0 24 24">' + p + '</svg>'; };
  var IC = { drag: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 6l-6 6 6 6"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    clear: '<path d="M6 18L18 6M8 6h10M10 18H6"/>', al: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', ac: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', ar: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>' };
  var PAL = ['#22261C', '#A3492A', '#2D3829', '#7D8B67', '#C4892F', '#6A6553'], BGS = ['#E9EDDF', '#F6E7DF', '#F7EDDA', '#ECE4D3', '#2D3829'];

  var post, doc, blocks, style, sel = -1, dirty = false, el, saveT, EV = false, NL = false, PR = false, extra = {};

  function open(p, opts) {
    sb = opts.sb; toast = opts.toast; slugify = opts.slugify; after = opts.after; EV = opts.kind === 'event'; NL = opts.kind === 'newsletter'; PR = opts.kind === 'product'; extra = opts;
    post = p || {}; if (PR) { post.title = post.title_cs; post.published_at = null; } if (NL) { post.title = post.subject; post.published_at = null; } style = Object.assign({ font: 'serif', theme: 'paper' }, post.style || {});
    blocks = (post.blocks && post.blocks.length ? post.blocks : fromBody(EV || PR ? '' : post.body)).map(function (b) { return Object.assign({ id: uid() }, b); });
    if (!blocks.length) blocks.push({ id: uid(), type: 'paragraph', html: '' });
    sel = -1; dirty = false; LST = {};
    el = document.createElement('div'); el.className = 'ed'; el.innerHTML =
      '<header class="ed-top"><button class="ic-b" data-a="close" title="Zpět">' + svg(IC.back) + '</button><div class="ed-st"><span class="chip" id="edst"></span><span>Blokový editor</span></div>' +
      '<span class="ed-sv" id="edsv"></span><button class="b g" data-a="prev">' + svg(IC.eye) + '<span>Náhled</span></button><button class="b g" data-a="draft">' + (EV || NL || PR ? 'Uložit' : 'Uložit koncept') + '</button><button class="b" data-a="pub">Zveřejnit</button></header>' +
      '<div class="ed-main"><div class="ed-cv" id="edcv"><div class="ed-doc"><textarea class="ed-title" rows="1" placeholder="' + (PR ? 'Název produktu' : NL ? 'Předmět e-mailu' : EV ? 'Název semináře' : 'Nadpis článku') + '">' + esc(post.title || '') + '</textarea><div id="edb"></div>' +
      '<button class="ed-end" data-a="addend">' + svg(IC.plus) + 'Přidat blok</button><div class="drop-ind" id="drop"></div></div></div>' +
      '<aside class="ed-side"><div class="ed-tabs"><button data-tab="doc" class="on">' + (PR ? 'Produkt' : NL ? 'E-mail' : EV ? 'Seminář' : 'Článek') + '</button><button data-tab="blk">Blok</button><i></i></div><div class="ed-pn" id="edpn"></div></aside></div>';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    doc = $('#edb', el); status(); renderAll(); panel('doc'); autosize($('.ed-title', el)); setTimeout(function () { autosize($('.ed-title', el)); }, 400); if (document.fonts) document.fonts.ready.then(function () { autosize($('.ed-title', el)); });
    gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: .35 }); gsap.from('.ed-doc > *', { y: 24, opacity: 0, stagger: .05, duration: .8, delay: .1, ease: 'expo.out', clearProps: 'all' });
    gsap.from('.ed-side', { x: 40, autoAlpha: 0, duration: .8, delay: .15, ease: 'expo.out', clearProps: 'all' });
    bind();
    blocks.forEach(function (b) { if (DATA[b.type]) snap(b).then(function () { reb(b, true); }); });   // aktuální ceny, termíny, články
  }
  function fromBody(t) { return String(t || '').split(/\n\s*\n/).filter(function (x) { return x.trim(); }).map(function (x) { return { type: 'paragraph', html: esc(x.trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') }; }); }
  function status() {
    if (PR) { var s2 = $('#edst', el); s2.className = 'chip ' + (post.active ? 'ok' : 'wait'); s2.textContent = post.active ? 'V obchodě' : 'Skrytý'; var pb2 = $('[data-a=pub]', el); pb2.textContent = 'Uložit stránku'; $('[data-a=prev] span', el).textContent = 'Náhled'; return; }
    if (NL) { var s1 = $('#edst', el), sent = post.status !== 'draft' && post.status; s1.className = 'chip ' + (sent ? 'ok' : 'off'); s1.textContent = sent ? (post.status === 'sending' ? 'Odesílá se' : 'Odesláno') : 'Koncept';
      var pb = $('[data-a=pub]', el); pb.textContent = sent ? 'Odesláno' : 'Odeslat…'; pb.disabled = !!sent; $('[data-a=prev] span', el).textContent = 'Náhled e-mailu'; return; }
    if (EV) { var s0 = $('#edst', el); s0.className = 'chip ' + (post.published ? 'ok' : 'wait'); s0.textContent = post.published ? 'Na webu' : 'Skryté'; $('[data-a=pub]', el).textContent = post.published ? 'Aktualizovat' : 'Zveřejnit'; return; }
    var pub = post.published_at && new Date(post.published_at) <= new Date();
    var s = $('#edst', el); s.className = 'chip ' + (pub ? 'ok' : post.published_at ? 'wait' : 'off'); s.textContent = pub ? 'Zveřejněno' : post.published_at ? 'Naplánováno' : 'Koncept';
    $('[data-a=pub]', el).textContent = pub ? 'Aktualizovat' : 'Zveřejnit';
  }
  function touch() { dirty = true; clearTimeout(el._sc); el._sc = setTimeout(function () { if (!NL) seoCheck(); blocks.forEach(function (x, k) { if (x.type === 'toc') { rerender(k); if (k === sel) $$('.eb', doc)[k].classList.add('sel'); } }); }, 500); $('#edsv', el).textContent = 'Neuložené změny'; clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem('hp-draft-' + (post.id || 'new'), JSON.stringify({ t: Date.now(), title: $('.ed-title', el).value, blocks: blocks, style: style })); } catch (e) {} }, 600); }
  function autosize(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }

  // ---------- vykreslení bloků v editoru ----------
  var ce = function (f, ph, html, tag, cls) { return '<' + (tag || 'div') + ' contenteditable="true" data-f="' + f + '" data-ph="' + esc(ph) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + (html || '') + '</' + (tag || 'div') + '>'; };
  var stl = function (b) { var s = []; if (b.align) s.push('text-align:' + b.align); if (b.color) s.push('color:' + b.color); if (b.bg) s.push('background:' + b.bg); return s.length ? ' style="' + s.join(';') + '"' : ''; };
  var cl = function (b, base) { return base + (b.size ? ' bk-s-' + b.size : '') + (b.width ? ' bk-w-' + b.width : '') + (b.variant ? ' bk-v-' + b.variant : ''); };
  var upl = function (txt, multi) { return '<label class="ed-up">' + svg(TN.image[2]) + '<span>' + txt + '</span><small>nebo sem přetáhněte soubor</small><input type="file" accept="image/*"' + (multi ? ' multiple' : '') + ' data-up></label>'; };
  var E = {
    paragraph: function (b) { return ce('html', 'Pište, nebo stiskněte + pro další blok…', b.html, 'p', cl(b, 'bk bk-p')).replace('<p', '<p' + stl(b)); },
    heading: function (b) { var l = b.level === 3 ? 3 : 2; return ce('html', 'Nadpis', b.html, 'h' + l, cl(b, 'bk bk-h bk-h' + l)).replace('<h' + l, '<h' + l + stl(b)); },
    image: function (b) { return b.path ? '<figure class="' + cl(b, 'bk bk-img') + '"><img src="' + B.media(b.path) + '" alt="">' + ce('caption', 'Popisek obrázku (nepovinné)', b.caption, 'figcaption') + '</figure>' : upl('Nahrát obrázek'); },
    gallery: function (b) { return '<div class="' + cl(b, 'bk bk-gal') + '" style="--c:' + (b.cols || 3) + '">' + (b.paths || []).map(function (p, i) { return '<figure><img src="' + B.media(p) + '" alt=""><button class="gal-x" data-gx="' + i + '" type="button">×</button></figure>'; }).join('') + '<label class="gal-add">' + svg(IC.plus) + '<input type="file" accept="image/*" multiple data-up></label></div>'; },
    mediatext: function (b) { return '<div class="' + cl(b, 'bk bk-mt') + (b.side === 'right' ? ' bk-mt-r' : '') + '"' + stl(b) + '><figure>' + (b.path ? '<img src="' + B.media(b.path) + '" alt="">' : '<span class="mt-ph">Klikněte a nahrajte obrázek</span>') + '<input type="file" accept="image/*" data-up></figure><div class="bk-mt-t">' + ce('title', 'Nadpis (nepovinné)', b.title, 'h3') + ce('html', 'Text vedle obrázku…', b.html, 'p') + '</div></div>'; },
    quote: function (b) { return '<blockquote class="' + cl(b, 'bk bk-q') + '"' + stl(b) + '>' + ce('html', 'Citát…', b.html, 'p') + ce('cite', 'Autor (nepovinné)', b.cite, 'cite') + '</blockquote>'; },
    list: function (b) { var t = b.ordered ? 'ol' : 'ul'; return '<' + t + ' class="' + cl(b, 'bk bk-l') + '"' + stl(b) + ' contenteditable="true" data-f="items">' + ((b.items && b.items.length ? b.items : ['']).map(function (i) { return '<li>' + i + '</li>'; }).join('')) + '</' + t + '>'; },
    callout: function (b) { return '<div class="' + cl(b, 'bk bk-co') + '"' + stl(b) + '>' + (b.icon ? '<span class="bk-co-i">' + esc(b.icon) + '</span>' : '') + ce('html', 'Důležitá informace…', b.html, 'p') + '</div>'; },
    button: function (b) { return '<p class="bk bk-btn"' + (b.align ? ' style="text-align:' + b.align + '"' : '') + '><span class="bk-b' + (b.variant === 'outline' ? ' bk-b-o' : '') + '"' + (b.bg ? ' style="background:' + b.bg + ';border-color:' + b.bg + '"' : '') + ' contenteditable="true" data-f="text" data-plain data-ph="Text tlačítka">' + esc(b.text || '') + '</span></p>'; },
    video: function (b) { var id = B.yt(b.url); return id ? '<figure class="' + cl(b, 'bk bk-vid') + '"><div class="bk-vid-f"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="Video"></iframe></div>' + ce('caption', 'Popisek videa (nepovinné)', b.caption, 'figcaption') + '</figure>' : '<div class="ed-up" style="cursor:default">' + svg(TN.video[2]) + '<span>Vložte odkaz na video z YouTube</span><div class="ed-in" style="width:100%;max-width:420px"><input data-vurl placeholder="https://www.youtube.com/watch?v=…"><button class="b" type="button" data-vok>Vložit</button></div></div>'; },
    divider: function (b) { return '<hr class="' + cl(b, 'bk bk-hr') + '"' + (b.color ? ' style="color:' + b.color + '"' : '') + '>'; },
    cards: function (b) { return '<div class="bk bk-cards" style="--c:' + (b.cols || 3) + '">' + (b.items || []).map(function (c, k) {
      return '<div class="bk-cd"><figure class="eb-up">' + (c.path ? '<img src="' + B.media(c.path) + '" alt="">' : '<span class="mt-ph">+ obrázek</span>') + '<input type="file" accept="image/*" data-up data-path="items.' + k + '.path"></figure><div class="bk-cd-t">' +
        ce('items.' + k + '.title', 'Nadpis karty', c.title, 'h3') + ce('items.' + k + '.text', 'Krátký text…', c.text, 'p') + '<input class="eb-in" data-p="items.' + k + '.url" value="' + esc(c.url || '') + '" placeholder="Odkaz (nepovinné)"></div>' + del('items', k) + '</div>'; }).join('') + add('items', '+ Karta') + '</div>'; },
    accordion: function (b) { return '<div class="bk bk-acc">' + (b.items || []).map(function (c, k) { return '<details open><summary>' + ce('items.' + k + '.q', 'Otázka', c.q, 'span') + '</summary><div>' + ce('items.' + k + '.a', 'Odpověď…', c.a, 'div') + '</div>' + del('items', k) + '</details>'; }).join('') + add('items', '+ Otázka') + '</div>'; },
    steps: function (b) { return '<ol class="bk bk-steps">' + (b.items || []).map(function (c, k) { return '<li><span class="bk-sn">' + (k + 1) + '</span><div>' + ce('items.' + k + '.title', 'Název kroku', c.title, 'b') + ce('items.' + k + '.text', 'Popis…', c.text, 'p') + '</div>' + del('items', k) + '</li>'; }).join('') + '</ol>' + add('items', '+ Krok'); },
    testimonial: function (b) { return '<figure class="bk bk-tm"><blockquote>' + ce('html', 'Co o Vás říkají…', b.html, 'div') + '</blockquote><figcaption><span class="eb-up eb-av">' + (b.path ? '<img src="' + B.media(b.path) + '" alt="">' : '<span class="bk-tm-a">+</span>') + '<input type="file" accept="image/*" data-up data-path="path"></span><span>' + ce('name', 'Jméno', b.name, 'b') + ce('role', 'Kdo to je (nepovinné)', b.role, 'span') + '</span></figcaption></figure>'; },
    stats: function (b) { return '<div class="bk bk-stats">' + (b.items || []).map(function (c, k) { return '<div>' + ce('items.' + k + '.num', '25', c.num, 'b') + ce('items.' + k + '.label', 'let praxe', c.label, 'span') + del('items', k) + '</div>'; }).join('') + '</div>' + add('items', '+ Číslo'); },
    table: function (b) { var r = b.rows || [[]]; return '<div class="bk bk-tbl"><table>' + r.map(function (row, i) { var t = i === 0 && b.head !== false ? 'th' : 'td'; return '<tr>' + row.map(function (c, j) { return '<' + t + ' contenteditable="true" data-f="rows.' + i + '.' + j + '" data-ph="…">' + (c || '') + '</' + t + '>'; }).join('') + '<td class="eb-tx"><button type="button" class="eb-x" data-delr="' + i + '" title="Smazat řádek">×</button></td></tr>'; }).join('') +
      '<tr class="eb-tx">' + (r[0] || []).map(function (c, j) { return '<td><button type="button" class="eb-x" data-delc="' + j + '" title="Smazat sloupec">×</button></td>'; }).join('') + '<td></td></tr></table></div><div class="eb-ia"><button type="button" class="eb-ab" data-addr>+ Řádek</button><button type="button" class="eb-ab" data-addc>+ Sloupec</button></div>'; },
    banner: function (b) { return '<div class="bk bk-ban" style="' + (b.bg ? '--bb:' + b.bg + ';' : '') + (b.path ? 'background-image:linear-gradient(rgba(20,24,18,.55),rgba(20,24,18,.55)),url(' + B.media(b.path) + ')' : '') + '">' + ce('title', 'Nadpis výzvy', b.title, 'h2') + ce('html', 'Krátký text…', b.html, 'p') +
      '<span class="bk-b" contenteditable="true" data-f="btn" data-plain data-ph="Text tlačítka">' + esc(b.btn || '') + '</span></div>'; },
    map: function (b) { return '<figure class="bk bk-map"><input class="eb-in" data-p="q" value="' + esc(b.q || '') + '" placeholder="Adresa nebo místo, např. Líšnice 33"><div class="bk-map-f"><iframe src="https://www.google.com/maps?q=' + encodeURIComponent(b.q || 'Líšnice') + '&output=embed" title="Mapa" style="pointer-events:none"></iframe></div>' + ce('caption', 'Popisek (nepovinné)', b.caption, 'figcaption') + '</figure>'; },
    spacer: function (b) { return '<div class="bk bk-sp" style="height:' + (b.h || 48) + 'px;background:repeating-linear-gradient(45deg,transparent 0 8px,rgba(163,73,42,.06) 8px 16px);border-radius:8px"></div>'; },
    lead: function (b) { return ce('html', 'Perex – 2–3 věty, o čem článek je a co se čtenář dozví…', b.html, 'p', cl(b, 'bk bk-lead')).replace('<p', '<p' + stl(b)); },
    tldr: function (b) { return '<aside class="' + cl(b, 'bk bk-tldr') + '">' + pl('title', 'Ve zkratce', b.title, 'p', 'bk-tldr-h') + lis2('items', b.items) + '</aside>'; },
    checklist: function (b) { return '<div class="' + cl(b, 'bk bk-chk') + '">' + pl('title', 'Nadpis, např. Na co se zaměřit', b.title, 'p', 'bk-chk-h') + lis2('items', b.items) + '</div>'; },
    columns: function (b) { return '<div class="' + cl(b, 'bk bk-cols') + '"' + stl(b) + '><div>' + ce('title', 'Nadpis (nepovinné)', b.title, 'h3') + ce('html', 'Text levého sloupce…', b.html, 'p') + '</div><div>' + ce('title2', 'Nadpis (nepovinné)', b.title2, 'h3') + ce('html2', 'Text pravého sloupce…', b.html2, 'p') + '</div></div>'; },
    proscons: function (b) { return '<div class="bk bk-pc"><div class="bk-pc-p"><p class="bk-pc-h"><span>+</span>' + pl('pt', 'Výhody', b.pt, 'b') + '</p>' + lis2('pros', b.pros) + '</div><div class="bk-pc-c"><p class="bk-pc-h"><span>−</span>' + pl('ct', 'Nevýhody', b.ct, 'b') + '</p>' + lis2('cons', b.cons) + '</div></div>'; },
    compare: function (b) { return '<div class="bk bk-cmp"><table><thead><tr><td></td>' + ce('a', 'Varianta A', b.a, 'th') + ce('b', 'Varianta B', b.b, 'th') + '<td class="eb-tx"></td></tr></thead><tbody>' + (b.items || []).map(function (c, k) {
      return '<tr>' + ce('items.' + k + '.k', 'Parametr', c.k, 'th') + ce('items.' + k + '.a', '…', c.a, 'td') + ce('items.' + k + '.b', '…', c.b, 'td') + '<td class="eb-tx">' + del('items', k) + '</td></tr>'; }).join('') + '</tbody></table></div>' + add('items', '+ Řádek'); },
    timeline: function (b) { return '<ol class="bk bk-tl">' + (b.items || []).map(function (c, k) { return '<li>' + ce('items.' + k + '.date', 'Datum nebo období', c.date, 'span', 'bk-tl-d') + ce('items.' + k + '.title', 'Co se stalo', c.title, 'b') + ce('items.' + k + '.text', 'Popis (nepovinné)…', c.text, 'p') + del('items', k) + '</li>'; }).join('') + '</ol>' + add('items', '+ Událost'); },
    pricing: function (b) { return '<div class="bk bk-price"><ul>' + (b.items || []).map(function (c, k) { return '<li><span class="bk-price-t">' + ce('items.' + k + '.name', 'Služba', c.name, 'b') + ce('items.' + k + '.text', 'Popis (nepovinné)', c.text, 'span') + '</span><i></i>' + ce('items.' + k + '.price', '1 200 Kč', c.price, 'strong') + del('items', k) + '</li>'; }).join('') + '</ul>' +
      ce('note', 'Poznámka (nepovinné), např. doprava se účtuje zvlášť', b.note, 'p', 'bk-price-n') + '</div>' + add('items', '+ Položka'); },
    beforeafter: function (b) { var slot = function (k, l) { return '<figure class="eb-up ba-slot">' + (b[k] ? '<img src="' + B.media(b[k]) + '" alt="">' : '<span class="mt-ph">+ fotka „' + esc(l) + '“</span>') + '<input type="file" accept="image/*" data-up data-path="' + k + '"><span class="ba-tag">' + esc(l) + '</span></figure>'; };
      return (b.a && b.b ? live(b) : '') + '<div class="ba-slots">' + slot('a', b.la || 'Před') + slot('b', b.lb || 'Po') + '</div>'; },
    audio: function (b) { return live(b) || '<label class="ed-up">' + svg(TN.audio[2]) + '<span>Nahrát zvuk (MP3)</span><small>nebo níže vložte odkaz na Spotify, Apple Podcasts či SoundCloud</small><input type="file" accept="audio/*" data-upf="audio"></label>' + urlRow('https://open.spotify.com/episode/…'); },
    embed: function (b) { return live(b) || '<div class="ed-up" style="cursor:default">' + svg(TN.embed[2]) + '<span>Vložte odkaz na příspěvek</span><small>Instagram, Facebook, Spotify, SoundCloud, Apple Podcasts, Vimeo, YouTube, formulář Google</small></div>' + urlRow('https://www.instagram.com/p/…'); },
    file: function (b) { return live(b) || '<label class="ed-up">' + svg(TN.file[2]) + '<span>Nahrát soubor ke stažení</span><small>PDF, Word, Excel… (max 50 MB)</small><input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.zip,.epub,.txt,application/pdf" data-upf="file"></label>'; },
    subscribe: function (b) { return live(b); }, testlink: function (b) { return live(b); }, author: function (b) { return live(b); },
    product: function (b) { return live(b) || hint('product', 'Vyberte e-knihu vpravo v panelu'); },
    event: function (b) { return live(b); },
    toc: function (b) { return live(b) || hint('toc', 'Obsah článku se vytvoří z mezititulků', 'Přidejte do článku nadpisy H2 / H3'); },
    related: function (b) { return live(b) || hint('related', b.mode === 'pick' ? 'Vyberte články vpravo v panelu' : 'Zatím nejsou další zveřejněné články'); }
  };
  var live = function (b) { return B.R[b.type](b, blocks) || ''; };
  var pl = function (f, ph, v, tag, cls) { return '<' + tag + (cls ? ' class="' + cls + '"' : '') + ' contenteditable="true" data-f="' + f + '" data-plain data-ph="' + esc(ph) + '">' + esc(v || '') + '</' + tag + '>'; };
  var lis2 = function (f, a) { return '<ul contenteditable="true" data-f="' + f + '" data-li>' + ((a && a.length ? a : ['']).map(function (i) { return '<li>' + i + '</li>'; }).join('')) + '</ul>'; };
  var hint = function (t, a, s) { return '<div class="ed-up" style="cursor:default">' + svg(TN[t][2]) + '<span>' + a + '</span>' + (s ? '<small>' + s + '</small>' : '') + '</div>'; };
  var urlRow = function (ph) { return '<div class="ed-in" style="margin-top:10px"><input data-eurl placeholder="' + ph + '"><button type="button" class="b g" data-eok>Vložit</button></div>'; };
  var add = function (k, l) { return '<div class="eb-ia"><button type="button" class="eb-ab" data-addi="' + k + '">' + l + '</button></div>'; };
  var del = function (k, n) { return '<button type="button" class="eb-x" data-deli="' + k + '.' + n + '" title="Odebrat">×</button>'; };
  var getP = function (o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); };
  var setP = function (o, p, v) { var ks = p.split('.'), last = ks.pop(), t = ks.reduce(function (a, k) { return a[k]; }, o); t[last] = v; };
  var BLANK = { cards: { title: '', text: '' }, accordion: { q: '', a: '' }, steps: { title: '', text: '' }, stats: { num: '', label: '' }, compare: { k: '', a: '', b: '' }, timeline: { date: '', title: '', text: '' }, pricing: { name: '', price: '', text: '' } };
  function blockHtml(b, i) {
    var sp = +((b.lay || {}).span) || 12;
    return '<div class="eb' + (i === sel ? ' sel' : '') + (sp < 12 ? ' eb-part' : '') + '" data-id="' + b.id + '" data-flip-id="' + b.id + '" style="' + B.wrapStyle(b) + '"><div class="eb-add"><button type="button" data-ins="' + i + '" title="Vložit blok sem">' + svg(IC.plus) + '</button></div><span class="eb-rs" title="Táhněte do strany – změna šířky"><i></i></span><span class="eb-w">' + ({ 12: '1/1', 9: '3/4', 8: '2/3', 6: '1/2', 4: '1/3', 3: '1/4' }[sp] || sp + '/12') + '</span><div class="eb-tools"><span class="eb-type">' + TN[b.type][1] + '</span>' +
      '<button type="button" class="eb-drag" draggable="true" title="Přetáhnout">' + svg(IC.drag) + '</button><button type="button" data-t="up" title="Nahoru">' + svg(IC.up) + '</button><button type="button" data-t="down" title="Dolů">' + svg(IC.down) + '</button>' +
      '<button type="button" data-t="dup" title="Duplikovat">' + svg(IC.dup) + '</button><button type="button" data-t="del" title="Smazat">' + svg(IC.del) + '</button></div>' + E[b.type](b) + '</div>';
  }
  function renderAll(flipState) {
    doc.className = 'bks bks-f-' + style.font + ' bks-t-' + (style.theme || 'paper'); doc.style.setProperty('--bk-acc', style.accent || '#A3492A');
    doc.innerHTML = blocks.map(blockHtml).join('');
    if (flipState) Flip.from(flipState, { targets: $$('.eb', doc), duration: .55, ease: 'power3.inOut', absolute: false });
  }
  function rerender(i) {   // překreslí jen jeden blok (styl), zachová ostatní
    var b = blocks[i], old = $('.eb[data-id="' + b.id + '"]', doc); if (!old) return renderAll();
    var t = document.createElement('div'); t.innerHTML = blockHtml(b, i); old.replaceWith(t.children[0]);
  }
  var idx = function (node) { var e = node.closest('.eb'); return e ? blocks.findIndex(function (b) { return b.id === e.dataset.id; }) : -1; };

  function select(i, focus) {
    if (i === sel) return; sel = i;
    $$('.eb', doc).forEach(function (e, k) { e.classList.toggle('sel', k === i); });
    var t = $('.eb.sel .eb-tools', doc); if (t) gsap.fromTo(t, { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .3, ease: 'power2.out', clearProps: 'all' });
    panel(i >= 0 ? 'blk' : 'doc');
    if (focus) { var f = $('.eb.sel [contenteditable]', doc); if (f) { f.focus(); caretEnd(f); } }
  }
  function caretEnd(n) { var r = document.createRange(); r.selectNodeContents(n); r.collapse(false); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function insert(type, at, extra) {
    var b = Object.assign({ id: uid(), type: type }, { heading: { level: 2 }, list: { items: [''] }, callout: { icon: '💡' }, button: { text: 'Přihlásit se na seminář', url: 'kontakt.html' }, gallery: { paths: [], cols: 3 }, spacer: { h: 48 },
      cards: { cols: 3, items: [{ title: '', text: '' }, { title: '', text: '' }, { title: '', text: '' }] }, accordion: { items: [{ q: '', a: '' }, { q: '', a: '' }] },
      steps: { items: [{ title: '', text: '' }, { title: '', text: '' }, { title: '', text: '' }] }, testimonial: {}, stats: { items: [{ num: '', label: '' }, { num: '', label: '' }, { num: '', label: '' }] },
      table: { head: true, rows: [['', '', ''], ['', '', ''], ['', '', '']] }, banner: { btn: 'Objednat ošetření', url: 'kontakt.html' }, map: { q: 'Líšnice 33, 252 10' },
      tldr: { title: 'Ve zkratce', items: [''] }, checklist: { title: 'Na co se zaměřit', items: [''] }, proscons: { pt: 'Výhody', ct: 'Nevýhody', pros: [''], cons: [''] },
      compare: { a: 'Varianta A', b: 'Varianta B', items: [{ k: '', a: '', b: '' }, { k: '', a: '', b: '' }, { k: '', a: '', b: '' }] }, timeline: { items: [{ date: '', title: '', text: '' }, { date: '', title: '', text: '' }, { date: '', title: '', text: '' }] },
      pricing: { items: [{ name: '', price: '', text: '' }, { name: '', price: '', text: '' }] }, beforeafter: { la: 'Před', lb: 'Po' }, event: { n: 2 }, related: { n: 3 }, testlink: { slug: 'ajurveda-typ-kone' } }[type] || {}, extra || {});
    var st = Flip.getState($$('.eb', doc));
    blocks.splice(at, 0, b); sel = at; renderAll(st); touch(); panel('blk');
    var n = $('.eb[data-id="' + b.id + '"]', doc); gsap.from(n, { y: 16, opacity: 0, duration: .5, ease: 'expo.out', clearProps: 'transform,opacity' });
    var f = $('[contenteditable]', n); if (f) { f.focus(); caretEnd(f); }
    if (DATA[type]) snap(b).then(function () { reb(b); });
    return b;
  }
  var reb = function (b, np) { var j = blocks.indexOf(b); if (j > -1) { rerender(j); if (j === sel) { var n = $$('.eb', doc)[j]; n && n.classList.add('sel'); if (!np) panel('blk'); } } };
  // ---------- data z obchodu, termínů a blogu (pro karty knih, semináře, související články) ----------
  var LST = {};
  function lst(k) {
    if (!LST[k]) LST[k] = ({
      products: function () { return sb.from('products').select('slug,kind,title_cs,subtitle,price_czk,cover_path,active').order('sort'); },
      events: function () { return sb.from('events').select('id,slug,title,starts_at,place,price_czk').eq('published', true).order('starts_at'); },
      posts: function () { return sb.from('posts').select('slug,title,excerpt,cover_path,published_at').eq('lang', 'cs').order('published_at', { ascending: false }); },
      quizzes: function () { return sb.from('quizzes').select('slug,title').eq('published', true).order('sort'); } })[k]().then(function (r) { return r.data || []; }, function () { return []; });
    return LST[k];
  }
  var upcoming = function (l) { var now = new Date(); return l.filter(function (e) { return e.starts_at && new Date(e.starts_at) >= now; }); };
  var others = function (l) { var now = new Date(); return l.filter(function (p) { return p.published_at && new Date(p.published_at) <= now && p.slug !== post.slug; }); };
  async function snap(b) {   // uloží do bloku aktuální údaje – web je stejně načte živě, e-mail a statická stránka je použijí přímo
    if (b.type === 'product') { var l = await lst('products'); if (!b.slug && l[0]) b.slug = l[0].slug; var p = l.find(function (x) { return x.slug === b.slug; });
      b.snap = p ? { title: p.title_cs, sub: p.subtitle, price: p.price_czk, cover: p.cover_path, kind: p.kind } : undefined; }
    if (b.type === 'event') { var e = upcoming(await lst('events')); b.snap = (b.mode === 'pick' ? e.filter(function (x) { return (x.slug || x.id) === b.slug; }) : e.slice(0, b.n || 2)).map(function (x) { return { id: x.id, slug: x.slug, title: x.title, starts_at: x.starts_at, place: x.place, price_czk: x.price_czk }; }); }
    if (b.type === 'related') { var o = others(await lst('posts')); b.snap = (b.mode === 'pick' ? (b.slugs || []).map(function (s) { return o.find(function (x) { return x.slug === s; }); }).filter(Boolean) : o.slice(0, b.n || 3)).map(function (x) { return { slug: x.slug, title: x.title, excerpt: x.excerpt, cover: x.cover_path }; }); }
  }
  async function uploadFile(file, kind) {
    if (!file) return null;
    if (kind === 'audio' && !/^audio\//.test(file.type)) { toast('Tohle není zvukový soubor (MP3, M4A)', true); return null; }
    if (file.size > 50e6) { toast('Soubor je moc velký (max 50 MB)', true); return null; }
    var m = file.name.match(/\.([a-z0-9]{1,5})$/i), path = 'files/' + Date.now() + '-' + (slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 50) || 'soubor') + (m ? '.' + m[1].toLowerCase() : '');
    $('#edsv', el).textContent = 'Nahrávám soubor…';
    var r = await sb.storage.from('media').upload(path, file, { contentType: file.type || 'application/octet-stream' });
    if (r.error) { $('#edsv', el).textContent = 'Neuloženo'; toast(r.error.message, true); return null; }
    $('#edsv', el).textContent = 'Neuložené změny';
    return { path: path, name: file.name, size: file.size < 1e6 ? Math.max(1, Math.round(file.size / 1e3)) + ' kB' : (file.size / 1e6).toFixed(1).replace('.', ',') + ' MB' };
  }
  function move(i, j) { if (j < 0 || j >= blocks.length || i === j) return; var st = Flip.getState($$('.eb', doc)); var b = blocks.splice(i, 1)[0]; blocks.splice(j, 0, b); sel = j; renderAll(st); touch(); }
  function remove(i) {
    var n = $$('.eb', doc)[i];
    gsap.to(n, { height: 0, autoAlpha: 0, marginBottom: 0, duration: .35, ease: 'power2.in', onComplete: function () {
      blocks.splice(i, 1); if (!blocks.length) blocks.push({ id: uid(), type: 'paragraph', html: '' }); sel = Math.max(0, i - 1); renderAll(); touch(); panel('blk');
      var f = $$('.eb', doc)[sel] && $('[contenteditable]', $$('.eb', doc)[sel]); if (f) { f.focus(); caretEnd(f); } } });
  }

  // ---------- nahrávání obrázků ----------
  async function upload(file) {
    if (!/^image\//.test(file.type)) { toast('Tohle není obrázek', true); return null; }
    if (file.size > 12e6) { toast('Obrázek je moc velký (max 12 MB)', true); return null; }
    var blob = await shrink(file), path = 'blog/' + Date.now() + '-' + slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) + '.webp';
    $('#edsv', el).textContent = 'Nahrávám obrázek…';
    var r = await sb.storage.from('media').upload(path, blob, { contentType: 'image/webp' }); if (r.error) { toast(r.error.message, true); return null; }
    $('#edsv', el).textContent = 'Neuložené změny'; return path;
  }
  function shrink(file) {   // zmenší na max 2000 px a převede na WebP – rychlý web
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { var k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(function (b) { ok(b || file); }, 'image/webp', .85); }; im.onerror = function () { ok(file); }; im.src = URL.createObjectURL(file);
    });
  }
  async function filesTo(i, files, path) {
    var b = blocks[i]; files = [].slice.call(files);
    if (path) { var pp = await upload(files[0]); if (pp) setP(b, path, pp); }
    else if (b.type === 'gallery') { for (var f of files) { var p = await upload(f); if (p) b.paths.push(p); } }
    else { var p1 = await upload(files[0]); if (p1) b.path = p1; }
    rerender(i); touch(); var n = $$('.eb', doc)[i]; gsap.from($$('img', n), { scale: .94, autoAlpha: 0, stagger: .05, duration: .7, ease: 'expo.out' });
  }

  // ---------- vkladač bloků ----------
  var ins;
  function inserter(at, anchor) {
    closeIns(); ins = document.createElement('div'); ins.className = 'ins';
    var item = function (k) { var base = k.split(':')[0], t = TN[base], lab = PRE[k] ? PRE[k][0] : t[1]; if (NL && NLHIDE.indexOf(base) > -1) return '';
      return '<button type="button" data-ty="' + k + '" data-k="' + esc(fold(lab + ' ' + (KW[k] || '') + ' ' + (KW[base] || ''))) + '"' + (PRE[k] ? ' class="ins-v-' + PRE[k][1].variant + '"' : '') + '>' + svg(t[2]) + '<span>' + lab + '</span></button>'; };
    ins.innerHTML = '<input placeholder="Hledat blok… (např. obsah, kniha, PDF)"><div class="ins-l">' + GROUPS.map(function (g) { var h = g[1].map(item).join(''); return h ? '<section class="ins-s"><p class="ins-gh">' + g[0] + '</p><div class="ins-g">' + h + '</div></section>' : ''; }).join('') + '<p class="ins-no" hidden>Nic nenalezeno – zkuste jiné slovo.</p></div>';
    document.body.appendChild(ins);
    var r = anchor.getBoundingClientRect(), H = Math.min(560, innerHeight * .8), top = r.bottom + 8; if (top + H > innerHeight) top = Math.max(10, r.top - H - 8);
    ins.style.left = Math.max(10, Math.min(innerWidth - 470, r.left + r.width / 2 - 230)) + 'px'; ins.style.top = Math.max(10, top) + 'px';
    gsap.fromTo(ins, { y: 10, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .35, ease: 'back.out(1.6)' }); gsap.from($$('.ins-g button', ins), { y: 8, opacity: 0, stagger: .015, duration: .3 });
    var q = $('input', ins); q.focus();
    q.oninput = function () { var v = fold(q.value).trim().split(/\s+/); $$('.ins-g button', ins).forEach(function (b) { b.hidden = !v.every(function (w) { return b.dataset.k.indexOf(w) > -1; }); });
      $$('.ins-s', ins).forEach(function (s) { s.hidden = !$('.ins-g button:not([hidden])', s); }); $('.ins-no', ins).hidden = !!$('.ins-g button:not([hidden])', ins); var f = $('.ins-g button:not([hidden])', ins); $$('.hl', ins).forEach(function (x) { x.classList.remove('hl'); }); f && f.classList.add('hl'); };
    q.onkeydown = function (e) { if (e.key === 'Enter') { var f = $('.ins-g button:not([hidden])', ins); f && f.click(); } if (e.key === 'Escape') closeIns(); };
    ins.onclick = function (e) { var b = e.target.closest('[data-ty]'); if (!b) return; closeIns(); var k = b.dataset.ty; insert(k.split(':')[0], at, PRE[k] ? Object.assign({}, PRE[k][1]) : null); };
  }
  function closeIns() { if (ins) { var x = ins; ins = null; gsap.to(x, { opacity: 0, y: 6, duration: .18, onComplete: function () { x.remove(); } }); } }

  // ---------- plovoucí lišta formátu ----------
  var fmt;
  function fmtBar() {
    var s = getSelection(); if (!s.rangeCount || s.isCollapsed) return hideFmt();
    var n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode); var ed = n && n.closest('[contenteditable]');
    if (!ed || !el.contains(ed) || ed.hasAttribute('data-plain')) return hideFmt();
    if (!fmt) { fmt = document.createElement('div'); fmt.className = 'fmt';
      fmt.innerHTML = '<button data-c="bold" title="Tučně (Ctrl+B)"><b>B</b></button><button data-c="italic" title="Kurzíva (Ctrl+I)"><i style="font-family:Georgia">I</i></button><button data-c="underline" title="Podtržení"><u>U</u></button>' +
        '<button data-c="link" title="Odkaz">' + svg(IC.link) + '</button><button data-c="mark" title="Zvýraznit barvou" style="color:#D08A62">A</button><button data-c="clear" title="Zrušit formátování">' + svg(IC.clear) + '</button>';
      document.body.appendChild(fmt);
      fmt.addEventListener('mousedown', function (e) { e.preventDefault(); var c = e.target.closest('[data-c]'); if (!c) return; c = c.dataset.c;
        if (c === 'link') { var u = prompt('Adresa odkazu (https://… nebo kontakt.html):', 'https://'); if (u && u !== 'https://') document.execCommand('createLink', false, u.trim()); }
        else if (c === 'mark') document.execCommand('foreColor', false, style.accent || '#A3492A');
        else if (c === 'clear') { document.execCommand('removeFormat'); document.execCommand('unlink'); }
        else document.execCommand(c); syncFrom(document.activeElement); });
      gsap.fromTo(fmt, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: .2 }); }
    var r = s.getRangeAt(0).getBoundingClientRect(); fmt.style.left = Math.max(8, r.left + r.width / 2 - fmt.offsetWidth / 2) + 'px'; fmt.style.top = Math.max(60, r.top - 46) + 'px';
  }
  function hideFmt() { if (fmt) { fmt.remove(); fmt = null; } }

  // ---------- data z editovatelných polí ----------
  function syncFrom(node) {
    var f = node && node.closest && node.closest('[data-f]'); if (!f) return; var i = idx(f); if (i < 0) return; var b = blocks[i];
    if (f.dataset.f === 'items' || f.hasAttribute('data-li')) b[f.dataset.f] = $$('li', f).map(function (li) { return B.clean(li.innerHTML); });
    else if (f.dataset.f.indexOf('.') > -1) setP(b, f.dataset.f, B.clean(f.innerHTML));
    else if (f.hasAttribute('data-plain')) b[f.dataset.f] = f.textContent.trim();
    else b[f.dataset.f] = B.clean(f.innerHTML);
    touch();
  }

  // ---------- inspektor ----------
  function chips(name, opts, val) { return '<div class="opt"><span>' + name[1] + '</span><div class="chips" data-o="' + name[0] + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '"' + ((val || '') === o[0] ? ' class="on"' : '') + ' title="' + esc(o[2] || o[1]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; }
  function swatches(name, label, list, val) { return '<div class="opt"><span>' + label + '</span><div class="sws" data-o="' + name + '"><button type="button" class="none' + (!val ? ' on' : '') + '" data-v="" title="Výchozí"></button>' + list.map(function (c) { return '<button type="button" data-v="' + c + '" style="background:' + c + '"' + (val === c ? ' class="on"' : '') + '></button>'; }).join('') + '<label title="Vlastní barva"><input type="color" data-oc="' + name + '" value="' + (val || '#A3492A') + '"></label></div></div>'; }
  var AL = [['', svg(IC.al), 'Vlevo'], ['center', svg(IC.ac), 'Na střed'], ['right', svg(IC.ar), 'Vpravo']];
  function panel(tab) {
    $$('.ed-tabs button', el).forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    gsap.to('.ed-tabs i', { xPercent: tab === 'doc' ? 0 : 100, duration: .45, ease: 'expo.out' });
    var p = $('#edpn', el), h = '';
    if (tab === 'doc' && PR) {
      h = '<h4>Stránka produktu</h4><p class="mut" style="margin:0;font-size:.88rem;line-height:1.5">Sem napište, co v knize je – obsah kapitol, pro koho je, ukázku textu, fotky, citát nebo recenzi. Zobrazí se na stránce produktu pod tlačítkem Koupit.</p>' +
        '<label class="opt"><span>Podtitul</span><input data-d="subtitle" value="' + esc(post.subtitle || '') + '"></label>' +
        '<label class="opt"><span>Krátký popis</span><textarea data-d="description_cs" style="min-height:90px">' + esc(post.description_cs || '') + '</textarea></label>' +
        '<p class="mut" style="margin:0;font-size:.82rem">Cenu, soubor ke stažení a obálku upravíte v seznamu produktů.</p>' +
        '<h4 style="margin-top:8px">Vzhled</h4>' + chips(['font', 'Písmo textu'], [['serif', 'Patkové'], ['sans', 'Bezpatkové']], style.font) + swatches('accent', 'Barva zvýraznění', PAL, style.accent) +
        seoPanel() + (post.slug ? '<a class="b g" style="justify-content:center" target="_blank" href="../produkt.html?p=' + encodeURIComponent(post.slug) + '">Otevřít na webu ↗</a>' : '');
    } else if (tab === 'doc' && NL) {
      var C = extra.counts || {}, sentInfo = post.status === 'sent';
      h = (sentInfo ? '<div class="pv"><span>✓ Odesláno ' + new Date(post.sent_at).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · <b>' + (post.recipients || 0) + '</b> příjemců' + (post.failed ? ' · ' + post.failed + ' se nepodařilo' : '') + '</span></div>' : '') +
        '<h4>E-mail</h4><label class="opt"><span>Náhledový text <small class="mut">– zobrazí se ve schránce vedle předmětu</small></span><textarea data-d="preheader" style="min-height:70px" placeholder="Např. Nové termíny seminářů a jarní tipy">' + esc(post.preheader || '') + '</textarea></label>' +
        '<div class="opt"><span>Komu poslat</span><div class="chips" data-o="audience">' + [['all', 'Všem'], ['test', 'Z online testu'], ['web', 'Z webu'], ['eshop', 'Zákazníkům'], ['klienti', 'Mým klientům']].map(function (a) { return '<button type="button" data-v="' + a[0] + '"' + ((post.audience || 'all') === a[0] ? ' class="on"' : '') + '>' + a[1] + ' · ' + (C[a[0]] || 0) + '</button>'; }).join('') + '</div></div>' +
        '<h4 style="margin-top:8px">Vzhled</h4>' + chips(['font', 'Písmo textu'], [['serif', 'Patkové'], ['sans', 'Bezpatkové']], style.font) + swatches('accent', 'Barva odkazů a citátů', PAL, style.accent) +
        '<h4 style="margin-top:8px">Zkušební e-mail</h4><div class="ed-in"><input id="nltest" type="email" value="' + esc(extra.testTo || '') + '"><button type="button" class="b g" data-a="nltest">Poslat</button></div>' +
        '<p class="mut" style="margin:0;font-size:.8rem">Než pošlete všem, pošlete si zkoušku a podívejte se, jak e-mail vypadá ve schránce.</p>' +
        (post.id ? '<div class="chips" style="margin-top:8px"><button type="button" data-a="nldup">Použít jako šablonu pro nový</button>' + (sentInfo ? '' : '<button type="button" data-a="nldel" style="color:#B33A2A">Smazat koncept</button>') + '</div>' : '');
    } else if (tab === 'doc' && EV) {
      var sw = function (k, l) { return '<label class="sw"><input type="checkbox" data-d="' + k + '" data-ty="bool"' + (post[k] ? ' checked' : '') + '><i></i>' + l + '</label>'; };
      var pr = +post.price_czk || 0, cap = +post.capacity || 0;
      h = '<h4>Termín</h4><label class="opt"><span>Začátek</span><input type="datetime-local" data-d="starts_at" data-ty="dt" value="' + iso(post.starts_at) + '"></label>' +
        '<label class="opt"><span>Konec</span><input type="datetime-local" data-d="ends_at" data-ty="dt" value="' + iso(post.ends_at) + '"></label>' +
        '<label class="opt"><span>Místo</span><input data-d="place" value="' + esc(post.place || '') + '" placeholder="Např. Beroun – Zdejčina"></label>' +
        '<h4 style="margin-top:8px">Cena a místa</h4><div class="grid2"><label class="opt"><span>Cena za místo (Kč)</span><input type="number" min="0" data-d="price_czk" data-ty="num" value="' + (post.price_czk ?? '') + '"></label>' +
        '<label class="opt"><span>Počet míst</span><input type="number" min="1" data-d="capacity" data-ty="num" value="' + (post.capacity ?? '') + '" placeholder="bez limitu"></label></div>' +
        '<div class="pv" id="edpv">' + (pr ? (cap ? 'Při plné kapacitě vyberete <b>' + (pr * cap).toLocaleString('cs-CZ') + ' Kč</b>' : 'Každé místo <b>' + pr.toLocaleString('cs-CZ') + ' Kč</b>') : '<span class="mut">Bez ceny se na webu ukáže jen tlačítko na přihlášku.</span>') + '</div>' +
        sw('booking_enabled', 'Rezervace a platba kartou na webu') +
        (post.booking_enabled ? '' : '<label class="opt"><span>Odkaz na vlastní přihlášku</span><input data-d="signup_url" value="' + esc(post.signup_url || '') + '" placeholder="jinak vede na kontakt"></label>') +
        '<h4 style="margin-top:8px">Na webu</h4><label class="opt"><span>Krátký popis do seznamu termínů</span><textarea data-d="description" style="min-height:80px">' + esc(post.description || '') + '</textarea></label>' +
        '<div class="opt"><span>Fotka</span><label class="ed-cov" id="edcov"' + (post.cover_path ? ' style="background-image:url(' + B.media(post.cover_path) + ')"' : '') + '>' + (post.cover_path ? '' : 'Klikněte nebo přetáhněte') + '<input type="file" accept="image/*" data-cov></label></div>' +
        sw('published', 'Zobrazit na stránce Semináře') +
        '<label class="opt"><span>Adresa stránky</span><input data-d="slug" value="' + esc(post.slug || '') + '" placeholder="vyplní se z názvu"></label>' +
        '<h4 style="margin-top:8px">Vzhled</h4>' + chips(['font', 'Písmo textu'], [['serif', 'Patkové'], ['sans', 'Bezpatkové']], style.font) + swatches('accent', 'Barva zvýraznění', PAL, style.accent) +
        seoPanel() + (post.id ? '<div class="chips" style="margin-top:8px"><button type="button" data-a="dupev">Duplikovat na jiné datum</button><button type="button" data-a="delev" style="color:#B33A2A">Smazat termín</button></div>' : '');
    } else if (tab === 'doc') {
      h = '<h4>Článek</h4><label class="opt"><span>Krátký popis do přehledu</span><textarea data-d="excerpt" style="min-height:80px">' + esc(post.excerpt || '') + '</textarea></label>' +
        '<div class="opt"><span>Úvodní fotka</span><label class="ed-cov" id="edcov"' + (post.cover_path ? ' style="background-image:url(' + B.media(post.cover_path) + ')"' : '') + '>' + (post.cover_path ? '' : 'Klikněte nebo přetáhněte') + '<input type="file" accept="image/*" data-cov></label></div>' +
        '<label class="opt"><span>Zveřejnit od</span><input type="datetime-local" data-d="published_at" value="' + iso(post.published_at) + '"></label>' +
        '<label class="opt"><span>Adresa článku</span><input data-d="slug" value="' + esc(post.slug || '') + '" placeholder="vyplní se z nadpisu"></label>' +
        '<h4 style="margin-top:8px">Vzhled článku</h4>' + chips(['font', 'Písmo textu'], [['serif', 'Patkové'], ['sans', 'Bezpatkové']], style.font) +
        swatches('accent', 'Barva zvýraznění (odkazy, citáty)', PAL, style.accent) + seoPanel();
    } else {
      var b = blocks[sel];
      if (!b) h = '<div class="ed-empty">Klikněte na blok v článku a tady upravíte jeho vzhled.</div>';
      else {
        h = '<h4>' + TN[b.type][1] + '</h4>';
        if (b.type === 'paragraph') h += chips(['align', 'Zarovnání'], AL, b.align) + chips(['size', 'Velikost písma'], [['sm', 'Malé'], ['', 'Běžné'], ['lg', 'Větší'], ['xl', 'Úvodní']], b.size) + swatches('color', 'Barva textu', PAL, b.color);
        if (b.type === 'heading') h += chips(['level', 'Úroveň'], [['2', 'Nadpis H2'], ['3', 'Podnadpis H3']], String(b.level || 2)) + chips(['size', 'Velikost'], [['', 'Běžná'], ['xl', 'Velká']], b.size) + chips(['align', 'Zarovnání'], AL, b.align) + swatches('color', 'Barva', PAL, b.color);
        if (b.type === 'image') h += chips(['width', 'Šířka'], [['small', 'Malý'], ['', 'Normální'], ['wide', 'Široký'], ['full', 'Přes celou šířku']], b.width) + chips(['variant', 'Tvar'], [['', 'Zaoblený'], ['square', 'Hranatý'], ['round', 'Kruh']], b.variant) +
          '<label class="opt"><span>Popis pro nevidomé a Google</span><input data-b="alt" value="' + esc(b.alt || '') + '" placeholder="Co je na obrázku"></label>' + (b.path ? '<label class="b g" style="position:relative;justify-content:center">Vyměnit obrázek<input type="file" accept="image/*" data-up style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' : '');
        if (b.type === 'gallery') h += chips(['cols', 'Sloupce'], [['2', '2'], ['3', '3'], ['4', '4']], String(b.cols || 3)) + chips(['width', 'Šířka'], [['', 'Normální'], ['wide', 'Široká']], b.width);
        if (b.type === 'mediatext') h += chips(['side', 'Obrázek'], [['', 'Vlevo'], ['right', 'Vpravo']], b.side) + swatches('bg', 'Pozadí', BGS, b.bg) + chips(['width', 'Šířka'], [['', 'Normální'], ['wide', 'Široká']], b.width);
        if (b.type === 'quote') h += chips(['variant', 'Styl'], [['', 'S čárou'], ['big', 'Velký']], b.variant) + chips(['align', 'Zarovnání'], AL, b.align) + swatches('color', 'Barva', PAL, b.color);
        if (b.type === 'list') h += chips(['ordered', 'Typ'], [['', 'Odrážky'], ['1', 'Číslovaný']], b.ordered ? '1' : '') + swatches('color', 'Barva', PAL, b.color);
        if (b.type === 'callout') h += chips(['variant', 'Typ'], [['', 'Běžné'], ['tip', 'Tip'], ['info', 'Info'], ['warn', 'Upozornění'], ['danger', 'Varování']], b.variant) + '<label class="opt"><span>Ikona (emoji, nepovinné)</span><input data-b="icon" value="' + esc(b.icon || '') + '" maxlength="4"></label>' + swatches('bg', 'Pozadí', BGS, b.bg) + swatches('color', 'Barva textu', PAL.concat(['#F6F1E6']), b.color);
        if (b.type === 'button') h += '<label class="opt"><span>Kam tlačítko vede</span><input data-b="url" value="' + esc(b.url || '') + '" placeholder="https://… nebo kontakt.html"></label>' + chips(['variant', 'Styl'], [['', 'Plné'], ['outline', 'Obrys']], b.variant) + chips(['align', 'Zarovnání'], AL, b.align) + swatches('bg', 'Barva', PAL, b.bg);
        if (b.type === 'video') h += '<label class="opt"><span>Odkaz na YouTube</span><input data-b="url" value="' + esc(b.url || '') + '"></label>' + chips(['width', 'Šířka'], [['', 'Normální'], ['wide', 'Široké']], b.width);
        if (b.type === 'divider') h += chips(['variant', 'Styl'], [['', 'Čára'], ['short', 'Krátká'], ['dots', 'Tečky']], b.variant) + swatches('color', 'Barva', PAL.concat(['#d8cdb8']), b.color);
        if (b.type === 'spacer') h += '<label class="opt"><span>Výška: <b id="sph">' + (b.h || 48) + '</b> px</span><input type="range" min="8" max="240" step="8" data-b="h" value="' + (b.h || 48) + '"></label>';
        if (b.type === 'cards') h += chips(['cols', 'Karet vedle sebe'], [['2', '2'], ['3', '3'], ['4', '4']], String(b.cols || 3));
        if (b.type === 'table') h += chips(['head', 'První řádek'], [['', 'Záhlaví'], ['0', 'Běžný']], b.head === false ? '0' : '');
        if (b.type === 'banner') h += swatches('bg', 'Barva pozadí', ['#2D3829', '#A3492A', '#22261C', '#7D8B67', '#C4892F'], b.bg) + '<label class="opt"><span>Kam tlačítko vede</span><input data-b="url" value="' + esc(b.url || '') + '" placeholder="kontakt.html"></label>' +
          '<label class="b g" style="position:relative;justify-content:center">' + (b.path ? 'Vyměnit fotku na pozadí' : 'Fotka na pozadí') + '<input type="file" accept="image/*" data-up data-path="path" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' + (b.path ? '<button type="button" class="b g" data-o2="path" style="justify-content:center">Odebrat fotku</button>' : '');
        if (b.type === 'testimonial') h += '<p class="mut" style="margin:0;font-size:.84rem">Fotku nahrajete kliknutím na kolečko u jména.</p>';
        h += more(b);
        if (b.type === 'cards') h += '<p class="mut" style="margin:0;font-size:.84rem">Obrázek karty nahrajete kliknutím na jeho místo.</p>';
        var Ly = b.lay || {}, LB = ['#FFFFFF', '#F6F1E6', '#ECE4D3', '#E9EDDF', '#F6E7DF', '#2D3829'];
        h += '<h4 style="margin-top:10px">Rozvržení</h4>' + chips(['lay.span', 'Šířka v mřížce'], [['12', 'Celá'], ['8', '2/3'], ['6', '1/2'], ['4', '1/3'], ['3', '1/4']], String(Ly.span || 12)) +
          '<p class="mut" style="margin:-4px 0 0;font-size:.8rem">Užší bloky se řadí vedle sebe. Šířku změníte i tažením za pravý okraj bloku.</p>' +
          ((+Ly.span || 12) < 12 ? chips(['lay.va', 'Svislé zarovnání'], [['', 'Nahoru'], ['c', 'Na střed'], ['b', 'Dolů']], Ly.va) : '') +
          '<h4 style="margin-top:10px">Styl bloku</h4>' + swatches('lay.bg', 'Pozadí', LB, Ly.bg) + chips(['lay.pad', 'Vnitřní odsazení'], [['', 'Žádné'], ['s', 'Malé'], ['m', 'Střední'], ['l', 'Velké']], Ly.pad) +
          chips(['lay.rad', 'Zaoblení rohů'], [['', 'Ne'], ['s', 'Jemné'], ['l', 'Výrazné']], Ly.rad) + chips(['lay.bd', 'Rámeček'], [['', 'Bez'], ['1', 'Tenký']], Ly.bd) + chips(['lay.sh', 'Stín'], [['', 'Bez'], ['1', 'Jemný']], Ly.sh) +
          swatches('lay.color', 'Barva textu', ['#22261C', '#4A4839', '#A3492A', '#F6F1E6'], Ly.color) + chips(['lay.mb', 'Mezera pod blokem'], [['0', 'Žádná'], ['s', 'Malá'], ['', 'Běžná'], ['l', 'Velká']], Ly.mb);
        h += '<div class="opt" style="margin-top:6px"><span>Změnit blok na</span><div class="chips" data-conv>' + ['paragraph', 'lead', 'heading', 'quote', 'callout', 'list'].filter(function (t) { return t !== b.type && /^(paragraph|lead|heading|quote|callout|list)$/.test(b.type); }).map(function (t) { return '<button type="button" data-v="' + t + '">' + TN[t][1] + '</button>'; }).join('') + '</div></div>';
      }
    }
    p.innerHTML = h; if (tab === 'doc' && !NL) seoCheck(); if (tab === 'blk') fillPick(p); gsap.from(p.children, { y: 10, opacity: 0, stagger: .03, duration: .4, ease: 'power2.out', clearProps: 'all' });
  }
  // nastavení nových bloků v postranním panelu
  var inp = function (k, l, v, ph) { return '<label class="opt"><span>' + l + '</span><input data-b="' + k + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '"></label>'; };
  var tar = function (k, l, v, ph) { return '<label class="opt"><span>' + l + '</span><textarea data-b="' + k + '" style="min-height:84px" placeholder="' + esc(ph || '') + '">' + esc(v || '') + '</textarea></label>'; };
  var pick = function (k, l, src) { return '<label class="opt"><span>' + l + '</span><select data-b="' + k + '" data-src="' + src + '"><option>Načítám…</option></select></label>'; };
  var note = function (t) { return '<p class="mut" style="margin:0;font-size:.84rem;line-height:1.5">' + t + '</p>'; };
  var fbtn = function (l, k, acc, kind) { return '<label class="b g" style="position:relative;justify-content:center">' + l + '<input type="file" accept="' + acc + '" ' + (kind ? 'data-upf="' + kind + '"' : 'data-up') + ' data-path="' + k + '" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>'; };
  var rmv = function (k, l) { return '<button type="button" class="b g" data-o2="' + k + '" style="justify-content:center">' + l + '</button>'; };
  function more(b) {
    var t = b.type;
    if (t === 'lead') return chips(['align', 'Zarovnání'], AL, b.align) + swatches('color', 'Barva textu', PAL, b.color) + note('Perex je úvod pod nadpisem – větším písmem shrne, o čem článek je. Google z něj často bere popis.');
    if (t === 'tldr') return chips(['variant', 'Barva'], [['', 'Zelená'], ['warm', 'Teplá'], ['line', 'Jen rámeček']], b.variant) + note('Pár krátkých bodů – co si má čtenář odnést. Každý bod na nový řádek (Enter). Vyhledávače i AI asistenti takové shrnutí rádi citují.');
    if (t === 'checklist') return note('Každý bod na nový řádek (Enter). Čtenář si body na webu může odškrtávat – stránka si je zapamatuje.');
    if (t === 'columns') return chips(['align', 'Zarovnání'], AL, b.align) + note('Na mobilu se sloupce seřadí pod sebe.');
    if (t === 'proscons') return note('Body pište pod sebe, každý na nový řádek (Enter).');
    if (t === 'compare') return note('Nahoře názvy dvou možností (např. Podkovy / Bosá kopyta), v řádcích parametry.');
    if (t === 'timeline') return note('Hodí se pro průběh léčby, rehabilitace nebo příběh koně.');
    if (t === 'pricing') return note('Ceny pište i s měnou, např. 1 200 Kč.');
    if (t === 'beforeafter') return inp('la', 'Popisek první fotky', b.la, 'Před') + inp('lb', 'Popisek druhé fotky', b.lb, 'Po') + inp('alt', 'Co je na fotkách (pro nevidomé a Google)', b.alt, 'např. postoj koně před a po ošetření') + inp('caption', 'Popisek pod fotkami', b.caption) +
      note('Nahrajte dvě fotky ze stejného úhlu. Čtenář pak posuvníkem porovná „před“ a „po“.');
    if (t === 'audio') return inp('title', 'Název (nepovinné)', b.title, 'např. Podcast: Jak poznat bolest hřbetu') + inp('caption', 'Popisek', b.caption) + (b.path ? fbtn('Vyměnit zvuk', 'path', 'audio/*', 'audio') + rmv('path', 'Odebrat zvuk') : b.url ? inp('url', 'Odkaz', b.url) : '') + note('MP3 nahrajte přímo, nebo vložte odkaz na epizodu ze Spotify, Apple Podcasts či SoundCloud.');
    if (t === 'embed') return inp('url', 'Odkaz na příspěvek', b.url, 'https://www.instagram.com/p/…') + inp('caption', 'Popisek', b.caption) + note('Povolené: Instagram, Facebook, Spotify, SoundCloud, Apple Podcasts, Vimeo, YouTube, formulář Google, mapa Google (odkaz pro vložení).');
    if (t === 'file') return inp('title', 'Název', b.title, b.name || 'Soubor ke stažení') + inp('text', 'Krátký popis', b.text, 'např. Tabulka krmení na celý týden') + inp('btn', 'Text tlačítka', b.btn, 'Stáhnout') + fbtn(b.path ? 'Vyměnit soubor' : 'Nahrát soubor', 'path', '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.zip,.epub,.txt', 'file') +
      note('Soubor bude ke stažení komukoli. Placené e-knihy sem nedávejte – ty patří do obchodu.');
    if (t === 'subscribe') return inp('title', 'Nadpis', b.title, 'Novinky e-mailem') + tar('text', 'Text', b.text, 'Nové články, termíny seminářů a tipy pro zdraví koní – zhruba jednou měsíčně.') + inp('btn', 'Text tlačítka', b.btn, 'Odebírat') +
      '<h4 style="margin-top:8px">Dárek za přihlášení</h4>' + note('Nepovinné: PDF (např. „5 cviků pro uvolnění hřbetu“), které se nabídne ke stažení hned po přihlášení.') +
      (b.magnet ? inp('magnetName', 'Název dárku', b.magnetName) + rmv('magnet', 'Odebrat dárek') : fbtn('Nahrát PDF dárek', 'magnet', '.pdf,application/pdf', 'file')) + note('Přihlášení se uloží mezi odběratele newsletteru i se souhlasem. V e-mailu se tento blok nezobrazuje.');
    if (t === 'product') return pick('slug', 'Kniha', 'products') + inp('btn', 'Text tlačítka', b.btn, 'Zobrazit e-knihu') + note('Cena a obálka se na webu načítají vždy aktuální z obchodu.');
    if (t === 'event') return chips(['mode', 'Co ukázat'], [['', 'Nejbližší termíny'], ['pick', 'Vybraný seminář']], b.mode) + (b.mode === 'pick' ? pick('slug', 'Seminář', 'events') : chips(['n', 'Kolik termínů'], [['1', '1'], ['2', '2'], ['3', '3']], String(b.n || 2))) +
      inp('title', 'Nadpis', b.title, b.mode === 'pick' ? 'Seminář' : 'Nejbližší semináře') + inp('btn', 'Text odkazu', b.btn, 'Přihlásit se') + note('Proběhlé termíny se na webu samy skryjí a doplní se další.');
    if (t === 'testlink') return pick('slug', 'Test', 'quizzes') + inp('title', 'Nadpis', b.title, 'Jaký typ je Váš kůň podle ájurvédy?') + tar('text', 'Text', b.text) + inp('btn', 'Text tlačítka', b.btn, 'Spustit test');
    if (t === 'author') return tar('text', 'Krátké představení', b.text, 'Veterinářka a chiropraktička koní…') + fbtn(b.path ? 'Vyměnit fotku' : 'Jiná fotka', 'path', 'image/*') + (b.path ? rmv('path', 'Původní fotka') : '') + note('Odkaz vede na stránku O mně. Box pod článkem posiluje důvěryhodnost (pro Google i čtenáře).');
    if (t === 'toc') return inp('title', 'Nadpis', b.title, 'Obsah článku') + chips(['lvl', 'Zahrnout'], [['', 'H2 i H3'], ['2', 'Jen H2']], b.lvl) + note('Obsah se skládá sám z mezititulků a odkazuje na ně. Dejte ho pod perex – Google pak může ukázat odkazy přímo do částí článku.');
    if (t === 'related') return inp('title', 'Nadpis', b.title, 'Mohlo by Vás zajímat') + chips(['mode', 'Které články'], [['', 'Nejnovější'], ['pick', 'Vybrané']], b.mode) +
      (b.mode === 'pick' ? '<div class="opt"><span>Články</span><div class="rel-pick" data-relbox>Načítám…</div></div>' : chips(['n', 'Kolik'], [['2', '2'], ['3', '3'], ['4', '4']], String(b.n || 3))) + note('Odkazy na další články pomáhají čtenářům i SEO.');
    return '';
  }
  function fillPick(p) {
    var b = blocks[sel]; if (!b) return;
    $$('select[data-src]', p).forEach(function (s) { lst(s.dataset.src).then(function (l) { var k = s.dataset.src, cur = b[s.dataset.b];
      if (k === 'events') l = upcoming(l);
      var o = l.map(function (x) { var v = x.slug || x.id, t = x.title_cs || x.title; if (k === 'events') t = new Date(x.starts_at).toLocaleDateString('cs-CZ') + ' – ' + t; if (x.active === false) t += ' (skrytá v obchodě)';
        return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
      s.innerHTML = o ? (cur ? '' : '<option value="">– vyberte –</option>') + o : '<option value="">Nic k výběru</option>'; }); });
    var rb = $('[data-relbox]', p); if (rb) lst('posts').then(function (l) { l = others(l);
      rb.innerHTML = l.map(function (x) { return '<label class="sw"><input type="checkbox" data-rel value="' + esc(x.slug) + '"' + ((b.slugs || []).indexOf(x.slug) > -1 ? ' checked' : '') + '><i></i>' + esc(x.title) + '</label>'; }).join('') || note('Zatím žádné jiné zveřejněné články.'); });
  }
  // ---------- SEO: klíčové slovo, titulek, popis, náhled v Googlu a kontrola obsahu ----------
  function seoPanel() {
    var S = post.seo || {};
    return '<h4 style="margin-top:12px">SEO – vyhledávače a AI</h4>' +
      '<label class="opt"><span>Hlavní klíčové slovo</span><input data-seo="keyword" value="' + esc(S.keyword || '') + '" placeholder="např. kulhání koně"></label>' +
      '<label class="opt"><span>Titulek pro Google <small class="mut" id="seot-n"></small></span><input data-seo="title" value="' + esc(S.title || '') + '" placeholder="vyplní se z nadpisu"></label>' +
      '<label class="opt"><span>Popis pro Google <small class="mut" id="seod-n"></small></span><textarea data-seo="description" style="min-height:70px" placeholder="1–2 věty, 120–160 znaků">' + esc(S.description || '') + '</textarea></label>' +
      '<div class="serp" id="serp"></div><div class="seoc" id="seoc"></div>';
  }
  function seoCheck() {
    var box = $('#seoc', el); if (!box) return;
    var S = post.seo || {}, title = $('.ed-title', el).value.trim(), kw = (S.keyword || '').trim().toLowerCase();
    var st = S.title || title, ds = S.description || post.excerpt || post.description || post.description_cs || '';
    var text = plain(), words = text.split(/\s+/).filter(Boolean).length, low = text.toLowerCase();
    var heads = blocks.filter(function (b) { return b.type === 'heading'; }).map(function (b) { return (b.html || '').replace(/<[^>]+>/g, '').toLowerCase(); });
    var first = (blocks.find(function (b) { return (b.type === 'paragraph' || b.type === 'lead') && b.html; }) || {}).html || '';
    var cnt = kw ? low.split(kw).length - 1 : 0, dens = words ? cnt * kw.split(' ').length / words * 100 : 0;
    var imgs = blocks.filter(function (b) { return b.type === 'image'; }), noalt = imgs.filter(function (b) { return !b.alt; }).length;
    var links = (text.match(/\.html/g) || []).length + blocks.filter(function (b) { return /\.html/.test(JSON.stringify(b)) || /^(product|event|related|testlink|author)$/.test(b.type); }).length;
    var min = EV || PR ? 250 : 600;
    var R = [
      [words >= min, words >= min * .6, 'Délka textu: <b>' + words + ' slov</b> (doporučeno ' + min + '+)'],
      [!!kw, false, kw ? 'Klíčové slovo: „' + esc(kw) + '“' : 'Doplňte hlavní klíčové slovo'],
      [kw && st.toLowerCase().indexOf(kw) > -1, false, 'Klíčové slovo v titulku'],
      [kw && first.toLowerCase().indexOf(kw) > -1, false, 'Klíčové slovo v prvním odstavci'],
      [kw && heads.some(function (h) { return h.indexOf(kw) > -1; }), heads.length > 0, 'Klíčové slovo v mezititulku (H2/H3)'],
      [kw && dens >= .5 && dens <= 2.5, kw && cnt > 0, 'Hustota klíčového slova: ' + cnt + '× (' + dens.toFixed(1) + ' %)'],
      [st.length >= 30 && st.length <= 60, st.length > 0 && st.length <= 70, 'Délka titulku: ' + st.length + ' znaků (30–60)'],
      [ds.length >= 120 && ds.length <= 160, ds.length >= 70, 'Délka popisu: ' + ds.length + ' znaků (120–160)'],
      [heads.length >= 2, heads.length === 1, 'Mezititulky: ' + heads.length + ' (doporučeno 2+)'],
      [imgs.length > 0 && !noalt, imgs.length > 0, imgs.length ? (noalt ? noalt + ' obrázků bez popisu (alt)' : 'Všechny obrázky mají popis') : 'Přidejte aspoň jeden obrázek'],
      [links >= 2, links >= 1, 'Odkazy na další stránky webu: ' + links + ' (doporučeno 2+)']];
    var score = Math.round(R.reduce(function (a, r) { return a + (r[0] ? 1 : r[1] ? .5 : 0); }, 0) / R.length * 100);
    box.innerHTML = '<div class="seo-s"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" style="stroke-dasharray:' + (score * .974) + ' 100;stroke:' + (score >= 75 ? '#7D8B67' : score >= 45 ? '#C4892F' : '#B33A2A') + '"/></svg><b>' + score + '</b><span>' + (score >= 75 ? 'Výborné' : score >= 45 ? 'Dá se zlepšit' : 'Slabé') + '</span></div>' +
      R.map(function (r) { return '<p class="seo-r ' + (r[0] ? 'ok' : r[1] ? 'mid' : 'bad') + '"><i></i>' + r[2] + '</p>'; }).join('');
    var u = 'helenapokorova.cz › ' + (EV ? 'seminar' : PR ? 'kniha' : 'clanek') + '-' + (post.slug || slugify(title || 'stranka'));
    $('#serp', el).innerHTML = '<span class="serp-u">' + esc(u) + '</span><b class="serp-t">' + esc((st || 'Titulek stránky').slice(0, 62)) + (st.length > 62 ? '…' : '') + '</b><span class="serp-d">' + esc((ds || 'Popis stránky ve výsledcích vyhledávání…').slice(0, 158)) + (ds.length > 158 ? '…' : '') + '</span>';
    var tn = $('#seot-n', el), dn = $('#seod-n', el); if (tn) tn.textContent = '(' + st.length + '/60)'; if (dn) dn.textContent = '(' + ds.length + '/160)';
  }
  function iso(s) { if (!s) return ''; var d = new Date(s); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
  function setOpt(o, v) {
    if (o === 'audience') { post.audience = v || 'all'; touch(); return panel('doc'); }
    if (['font', 'accent'].indexOf(o) > -1) { style[o] = v || undefined; renderAll(); touch(); return panel('doc'); }
    var b = blocks[sel]; if (!b) return;
    if (o.indexOf('lay.') === 0) { b.lay = b.lay || {}; var lk = o.slice(4); if (v === '' || v == null) delete b.lay[lk]; else b.lay[lk] = lk === 'span' ? +v : v; if (b.lay.span === 12) delete b.lay.span; if (!Object.keys(b.lay).length) delete b.lay; }
    else if (o === 'head') b.head = v !== '0';
    else if (o === 'level') b.level = +v; else if (o === 'cols') b.cols = +v; else if (o === 'n') b.n = +v; else if (o === 'ordered') b.ordered = !!v; else b[o] = v || undefined;
    if (o === 'variant' && b.type === 'callout') { var CI = { '': '💡', tip: '💡', info: 'ℹ️', warn: '⚠️', danger: '⛔' }; if (!b.icon || Object.keys(CI).some(function (k) { return CI[k] === b.icon; })) b.icon = CI[v || '']; }
    if (DATA[b.type] && (o === 'mode' || o === 'n')) { if (o === 'mode') delete b.slug; var bb0 = b; snap(b).then(function () { reb(bb0); }); }
    rerender(sel); touch(); var n = $$('.eb', doc)[sel]; n.classList.add('sel'); gsap.fromTo($('.bk', n), { autoAlpha: .4 }, { autoAlpha: 1, duration: .4 });
    panel('blk');
  }
  function convert(t) {
    var b = blocks[sel], text = b.type === 'list' ? (b.items || []).join('<br>') : b.html || '';
    var nb = { id: b.id, type: t, align: b.align, color: b.color }; if (t === 'list') nb.items = text.split(/<br\s*\/?>/).filter(Boolean); else nb.html = text; if (t === 'heading') nb.level = 2; if (t === 'callout') nb.icon = '💡';
    blocks[sel] = nb; rerender(sel); $$('.eb', doc)[sel].classList.add('sel'); touch(); panel('blk');
  }

  // ---------- události ----------
  function bind() {
    var cv = $('#edcv', el), title = $('.ed-title', el);
    title.addEventListener('input', function () { autosize(title); touch(); });
    title.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); select(0, true); } });
    el.addEventListener('submit', function (e) { e.preventDefault(); });
    el.addEventListener('click', async function (e) {
      if (e.target.closest('#edb a[href]')) e.preventDefault();
      var a = e.target.closest('[data-a]'), t = e.target.closest('[data-t]'), insb = e.target.closest('[data-ins]'), tab = e.target.closest('[data-tab]'), ch = e.target.closest('[data-o] [data-v]'), cv2 = e.target.closest('[data-conv] [data-v]');
      if (a) {
        var act = a.dataset.a;
        if (act === 'close') return close();
        if (act === 'addend') return inserter(blocks.length, a);
        if (act === 'prev' && NL) return previewMail();
        if (act === 'nltest') { if (!(await saveNL())) return; var to = $('#nltest', el).value.trim(); a.disabled = true; a.textContent = 'Posílám…';
          var r0 = await extra.call('test', { id: post.id, to: to }); a.disabled = false; a.textContent = 'Poslat'; return toast(r0.ok ? 'Zkouška odeslána na ' + to : r0.error === 'email' ? 'Zkontrolujte e-mail' : 'Nepodařilo se odeslat', !r0.ok); }
        if (act === 'nldup') { var c2 = { subject: post.subject, preheader: post.preheader, blocks: JSON.parse(JSON.stringify(blocks)), style: style, audience: post.audience }; dirty = false; var ex2 = extra; close(true); setTimeout(function () { open(c2, ex2); toast('Nový e-mail podle šablony'); }, 400); return; }
        if (act === 'nldel') { if (!confirm('Smazat koncept e-mailu?')) return; await sb.from('newsletters').delete().eq('id', post.id); dirty = false; toast('Smazáno'); return close(true); }
        if (act === 'pub' && NL) return sendNL();
        if (act === 'pub' && PR) return save(null);
        if (act === 'prev') { el.classList.toggle('prev'); var on = el.classList.contains('prev'); $$('[contenteditable]', doc).forEach(function (x) { x.contentEditable = !on; }); $('span', a).textContent = on ? 'Upravovat' : 'Náhled'; select(-1); gsap.from(doc, { autoAlpha: .3, duration: .4 }); return; }
        if (act === 'draft') return save(false);
        if (act === 'dupev') { var c = JSON.parse(JSON.stringify(post)); delete c.id; c.slug = null; c.starts_at = null; c.ends_at = null; c.published = false; dirty = false; var ex = extra; close(true); setTimeout(function () { open(c, ex); toast('Kopie – nastavte nové datum'); }, 400); return; }
        if (act === 'delev') { if (!confirm(extra.delWarn || 'Smazat termín?')) return; var dr = await sb.from('events').delete().eq('id', post.id); if (dr.error) return toast(dr.error.message, true); dirty = false; toast('Termín smazán'); return close(true); }
        if (act === 'pub') return save(true);
      }
      if (insb) return inserter(+insb.dataset.ins, insb);
      if (tab) return panel(tab.dataset.tab);
      if (ch) return setOpt(ch.parentNode.dataset.o, ch.dataset.v);
      if (cv2) return convert(cv2.dataset.v);
      var o2 = e.target.closest('[data-o2]'); if (o2 && blocks[sel]) { delete blocks[sel][o2.dataset.o2]; rerender(sel); $$('.eb', doc)[sel].classList.add('sel'); touch(); return panel('blk'); }
      if (t) { var i = idx(t); if (t.dataset.t === 'up') move(i, i - 1); if (t.dataset.t === 'down') move(i, i + 1); if (t.dataset.t === 'del') remove(i);
        if (t.dataset.t === 'dup') { var st = Flip.getState($$('.eb', doc)); blocks.splice(i + 1, 0, Object.assign(JSON.parse(JSON.stringify(blocks[i])), { id: uid() })); sel = i + 1; renderAll(st); touch(); } return; }
      var ai = e.target.closest('[data-addi]'), di = e.target.closest('[data-deli]'), tb = e.target.closest('[data-addr],[data-addc],[data-delr],[data-delc]');
      if (ai || di || tb) { var k2 = idx(e.target), bb = blocks[k2];
        if (ai) bb[ai.dataset.addi].push(JSON.parse(JSON.stringify(BLANK[bb.type] || {})));
        if (di) { var pr = di.dataset.deli.split('.'); bb[pr[0]].splice(+pr[1], 1); }
        if (tb) { var R2 = bb.rows, d2 = tb.dataset;
          if ('addr' in d2) R2.push(R2[0].map(function () { return ''; })); if ('addc' in d2) R2.forEach(function (r) { r.push(''); });
          if (d2.delr !== undefined && R2.length > 1) R2.splice(+d2.delr, 1); if (d2.delc !== undefined && R2[0].length > 1) R2.forEach(function (r) { r.splice(+d2.delc, 1); }); }
        rerender(k2); var nn = $$('.eb', doc)[k2]; nn.classList.add('sel'); touch(); if (ai) gsap.from(nn.querySelectorAll('.bk-cd, details, li, .bk-stats > div')[(bb.items || []).length - 1] || nn, { y: 12, opacity: 0, duration: .45 }); return; }
      if (e.target.closest('.bk-acc summary')) e.preventDefault();
      var gx = e.target.closest('[data-gx]'); if (gx) { var gi = idx(gx); blocks[gi].paths.splice(+gx.dataset.gx, 1); rerender(gi); $$('.eb', doc)[gi].classList.add('sel'); touch(); return; }
      if (e.target.closest('[data-eok]')) { var ei = idx(e.target), eu = $('[data-eurl]', $$('.eb', doc)[ei]).value.trim(), eb0 = blocks[ei];
        if (!B.emb(eu)) return toast(eb0.type === 'audio' ? 'Odkaz neznám – vložte odkaz na Spotify, Apple Podcasts nebo SoundCloud' : 'Tento odkaz vložit nejde – podporuji Instagram, Facebook, Spotify, SoundCloud, Vimeo, YouTube a formuláře Google', true);
        eb0.url = eu; rerender(ei); select(-1); select(ei); touch(); return; }
      if (e.target.closest('[data-vok]')) { var vi = idx(e.target), u = $('[data-vurl]', $$('.eb', doc)[vi]).value; if (!B.yt(u)) return toast('To není odkaz na YouTube', true); blocks[vi].url = u; rerender(vi); touch(); return; }
      var eb = e.target.closest('.eb'); if (eb && doc.contains(eb)) select(idx(eb)); else if (cv.contains(e.target) && !e.target.closest('.ed-end') && e.target !== title) select(-1);
    });
    el.addEventListener('input', function (e) {
      var d = e.target.dataset;
      if (d.seo) { post.seo = Object.assign({}, post.seo || {}); post.seo[d.seo] = e.target.value; touch(); return seoCheck(); }
      if (d.d) { var v = e.target.value;
        if (d.d === 'published_at' || d.ty === 'dt') v = v ? new Date(v).toISOString() : null; else if (d.ty === 'num') v = v === '' ? null : +v; else if (d.ty === 'bool') v = e.target.checked;
        post[d.d] = v; touch(); if (EV && (d.ty === 'bool' && d.d === 'booking_enabled')) panel('doc');
        if (EV && d.ty === 'num') { var pr = +post.price_czk || 0, cap = +post.capacity || 0, pv = $('#edpv', el); if (pv) pv.innerHTML = pr ? (cap ? 'Při plné kapacitě vyberete <b>' + (pr * cap).toLocaleString('cs-CZ') + ' Kč</b>' : 'Každé místo <b>' + pr.toLocaleString('cs-CZ') + ' Kč</b>') : '<span class="mut">Bez ceny se na webu ukáže jen tlačítko na přihlášku.</span>'; }
        return; }
      if (d.b && blocks[sel] && LIVE.test(blocks[sel].type)) { var lb = blocks[sel]; lb[d.b] = e.target.value || undefined; touch();
        if (e.target.tagName === 'SELECT') { snap(lb).then(function () { reb(lb, true); }); return; }
        clearTimeout(el._lv); el._lv = setTimeout(function () { reb(lb, true); }, 350); return; }
      if (d.b && blocks[sel]) { blocks[sel][d.b] = d.b === 'h' ? +e.target.value : e.target.value; if (d.b === 'h') { $('#sph', el).textContent = e.target.value; rerender(sel); $$('.eb', doc)[sel].classList.add('sel'); } if (d.b === 'icon') rerender(sel), $$('.eb', doc)[sel].classList.add('sel'); touch(); return; }
      if (e.target.dataset.oc) return setOpt(e.target.dataset.oc, e.target.value);
      if (d.p) { var bi = idx(e.target); setP(blocks[bi], d.p, e.target.value); touch();
        if (blocks[bi].type === 'map') { clearTimeout(el._m); el._m = setTimeout(function () { var fr = e.target.closest('.eb').querySelector('iframe'); fr.src = 'https://www.google.com/maps?q=' + encodeURIComponent(e.target.value || 'Líšnice') + '&output=embed'; }, 700); } return; }
      syncFrom(e.target);
    });
    el.addEventListener('change', async function (e) {
      if (e.target.matches('[data-url]')) return;
      if (e.target.matches('[data-b=url]') && blocks[sel] && blocks[sel].type === 'video') { rerender(sel); $$('.eb', doc)[sel].classList.add('sel'); }
      if (e.target.matches('[data-up]')) { var i = e.target.closest('.eb') ? idx(e.target) : sel; await filesTo(i, e.target.files, e.target.dataset.path); if (i === sel) panel('blk'); }
      if (e.target.matches('[data-rel]') && blocks[sel]) { var rb = blocks[sel]; rb.slugs = $$('[data-rel]:checked', el).map(function (x) { return x.value; }); touch(); snap(rb).then(function () { reb(rb, true); }); }
      if (e.target.matches('[data-upf]')) { var fi = e.target.closest('.eb') ? idx(e.target) : sel, fb = blocks[fi], fk = e.target.dataset.path || 'path', up = await uploadFile(e.target.files[0], e.target.dataset.upf);
        if (up && fb) { fb[fk] = up.path; if (fk === 'path') { fb.name = up.name; fb.size = up.size; delete fb.url; } else fb[fk + 'Name'] = fb[fk + 'Name'] || up.name.replace(/\.[^.]+$/, ''); rerender(fi); touch(); if (fi === sel) { $$('.eb', doc)[fi].classList.add('sel'); panel('blk'); } toast('Soubor nahrán'); } }
      if (e.target.matches('[data-cov]')) { var p = await upload(e.target.files[0]); if (p) { post.cover_path = p; touch(); panel('doc'); gsap.from('#edcov', { scale: .95, duration: .5 }); } }
    });
    el.addEventListener('focusin', function (e) { var eb = e.target.closest('.eb'); if (eb) select(idx(eb)); });
    // klávesy: Enter = nový odstavec, Backspace v prázdném = smazat blok, / na prázdném řádku = vkladač, Ctrl+S = uložit
    el.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); return save(null); }
      var f = e.target.closest && e.target.closest('[contenteditable][data-f]'); if (!f) return; var i = idx(f), b = blocks[i];
      if (e.key === 'Enter' && !e.shiftKey && f.dataset.f !== 'items' && (b.type === 'paragraph' || b.type === 'heading' || b.type === 'lead')) { e.preventDefault(); insert('paragraph', i + 1); }
      if (e.key === 'Backspace' && !f.textContent && blocks.length > 1 && f.dataset.f !== 'items' && (b.type === 'paragraph' || b.type === 'heading')) { e.preventDefault(); remove(i); }
      if (e.key === '/' && !f.textContent && b.type === 'paragraph') { e.preventDefault(); blocks.splice(i, 1); renderAll(); inserter(i, $$('.eb-add button', doc)[i] || $('.ed-end', el)); }
    });
    el.addEventListener('paste', function (e) {   // vkládání bez cizího formátování; obrázek ze schránky se nahraje
      var f = e.target.closest && e.target.closest('[contenteditable]'); if (!f) return;
      var img = [].slice.call(e.clipboardData.files || []).find(function (x) { return /^image\//.test(x.type); });
      e.preventDefault();
      if (img) { var b = insert('image', idx(f) + 1); filesTo(blocks.indexOf(b), [img]); return; }
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });
    document.addEventListener('selectionchange', fmtBar);
    document.addEventListener('mousedown', function (e) { if (ins && !ins.contains(e.target) && !e.target.closest('[data-ins],[data-a=addend]')) closeIns(); });
    // přetahování bloků
    var dragI = -1, dropAt = -1, ind = $('#drop', el);
    el.addEventListener('dragstart', function (e) {
      var h = e.target.closest && e.target.closest('.eb-drag'); if (!h) return; dragI = idx(h); var n = h.closest('.eb');
      e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'blok'); e.dataTransfer.setDragImage(n, 30, 20); setTimeout(function () { n.classList.add('dragging'); }, 0);
    });
    cv.addEventListener('dragover', function (e) {
      var files = e.dataTransfer.types.indexOf('Files') > -1; if (dragI < 0 && !files) return; e.preventDefault();
      var ns = $$('.eb', doc), d = $('.ed-doc', el).getBoundingClientRect(), x = e.clientX, y = e.clientY, best = null, bd = 1e9;
      ns.forEach(function (n, k) { var r = n.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = { k: k, r: r, part: n.classList.contains('eb-part') }; } });
      if (!best) { dropAt = 0; return; }
      var r = best.r, after = best.part ? x > r.left + r.width / 2 : y > r.top + r.height / 2; dropAt = best.k + (after ? 1 : 0);
      if (best.part) gsap.to(ind, { left: (after ? r.right + 6 : r.left - 9) - d.left, top: r.top - d.top, width: 3, height: r.height, opacity: 1, duration: .15, ease: 'power2.out' });
      else gsap.to(ind, { left: r.left - d.left - 12, top: (after ? r.bottom + 8 : r.top - 12) - d.top, width: r.width + 24, height: 3, opacity: 1, duration: .15, ease: 'power2.out' });
    });
    // změna šířky bloku tažením za pravý okraj (mřížka 12 sloupců)
    var SN = [3, 4, 6, 8, 9, 12];
    doc.addEventListener('pointerdown', function (e) {
      var h = e.target.closest('.eb-rs'); if (!h) return; e.preventDefault(); var n = h.closest('.eb'), i = idx(n), b = blocks[i], dr = doc.getBoundingClientRect(), left = n.getBoundingClientRect().left, lab = $('.eb-w', n);
      select(i); n.classList.add('rsz'); h.setPointerCapture(e.pointerId); var sp = +((b.lay || {}).span) || 12;
      var mv = function (ev) { var w = (ev.clientX - left) / dr.width * 12, nsp = SN.reduce(function (a, c) { return Math.abs(c - w) < Math.abs(a - w) ? c : a; }, 12);
        if (nsp !== sp) { sp = nsp; n.style.gridColumn = 'span ' + sp; lab.textContent = { 12: '1/1', 9: '3/4', 8: '2/3', 6: '1/2', 4: '1/3', 3: '1/4' }[sp]; gsap.fromTo(lab, { scale: 1.25 }, { scale: 1, duration: .3, ease: 'back.out(3)' }); } };
      var up = function () { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); n.classList.remove('rsz'); setOpt('lay.span', String(sp)); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
    cv.addEventListener('dragleave', function (e) { if (!cv.contains(e.relatedTarget)) gsap.to(ind, { opacity: 0, duration: .15 }); });
    cv.addEventListener('drop', function (e) {
      e.preventDefault(); gsap.to(ind, { opacity: 0, duration: .15 });
      var files = [].slice.call(e.dataTransfer.files || []).filter(function (f) { return /^image\//.test(f.type); });
      if (files.length && dragI < 0) {   // obrázky z počítače → nový blok na místo puštění
        var b = insert(files.length > 1 ? 'gallery' : 'image', dropAt); filesTo(blocks.indexOf(b), files); return;
      }
      if (dragI > -1) { var to = dropAt > dragI ? dropAt - 1 : dropAt; move(dragI, to); }
    });
    el.addEventListener('dragend', function () { dragI = -1; $$('.dragging', el).forEach(function (n) { n.classList.remove('dragging'); }); gsap.to(ind, { opacity: 0, duration: .15 }); });
    window.addEventListener('beforeunload', unload);
  }
  function unload(e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } }

  // ---------- uložení ----------
  function plain() { var d = document.createElement('div'); return blocks.map(function (b) { d.innerHTML = [b.title, b.html, b.title2, b.html2, b.caption, b.note, (b.pros || []).join('\n'), (b.cons || []).join('\n'), (b.items || []).map(function (x) { return typeof x === 'string' ? x : Object.values(x).join(' '); }).join('\n'), (b.rows || []).map(function (r) { return r.join(' '); }).join('\n')].filter(Boolean).join('\n'); return d.textContent.trim(); }).filter(Boolean).join('\n\n'); }
  async function save(publish) {
    var title = $('.ed-title', el).value.trim(); if (!title) { toast(EV ? 'Doplňte název semináře' : 'Doplňte nadpis článku', true); $('.ed-title', el).focus(); return; }
    if (EV) return saveEvent(publish, title);
    if (PR) return saveProduct(title);
    if (NL) return saveNL();
    if (publish === true && !post.published_at) post.published_at = new Date().toISOString();
    if (publish === false && !(post.published_at && new Date(post.published_at) <= new Date())) post.published_at = post.published_at || null;
    var clean = blocks.map(function (b) { var c = Object.assign({}, b); delete c.id; Object.keys(c).forEach(function (k) { if (c[k] === undefined || c[k] === '') delete c[k]; }); return c; })
      .filter(function (b) { return !(b.type === 'paragraph' && !b.html); });
    var rec = { title: title, excerpt: (post.excerpt || '').trim() || null, slug: (post.slug || '').trim() || slugify(title), cover_path: post.cover_path || null, published_at: post.published_at || null,
      blocks: clean, style: style, body: plain(), lang: 'cs', updated_at: new Date().toISOString(), seo: post.seo || {} };
    $('#edsv', el).textContent = 'Ukládám…';
    var r = post.id ? await sb.from('posts').update(rec).eq('id', post.id).select().single() : await sb.from('posts').insert(rec).select().single();
    if (r.error) { $('#edsv', el).textContent = 'Neuloženo'; toast(/duplicate|unique/.test(r.error.message) ? 'Článek se stejnou adresou už existuje – změňte adresu' : r.error.message, true); return; }
    post = Object.assign(post, r.data); dirty = false; try { localStorage.removeItem('hp-draft-new'); localStorage.removeItem('hp-draft-' + post.id); } catch (e) {}
    $('#edsv', el).textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); status();
    toast(publish === true ? 'Článek je na webu' : 'Uloženo');
  }
  async function saveProduct(title) {
    var clean = blocks.map(function (b) { var c = Object.assign({}, b); delete c.id; Object.keys(c).forEach(function (k) { if (c[k] === undefined || c[k] === '') delete c[k]; }); return c; }).filter(function (b) { return !(b.type === 'paragraph' && !b.html); });
    $('#edsv', el).textContent = 'Ukládám…';
    var r = await sb.from('products').update({ title_cs: title, subtitle: (post.subtitle || '').trim() || null, description_cs: (post.description_cs || '').trim() || null, blocks: clean, style: style, seo: post.seo || {} }).eq('id', post.id).select().single();
    if (r.error) { $('#edsv', el).textContent = 'Neuloženo'; toast(r.error.message, true); return; }
    post = Object.assign(post, r.data); dirty = false; $('#edsv', el).textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); status(); toast('Stránka produktu uložena');
  }
  async function saveNL() {
    var title = $('.ed-title', el).value.trim(); if (!title) { toast('Doplňte předmět e-mailu', true); $('.ed-title', el).focus(); return false; }
    if (post.status && post.status !== 'draft') return true;
    var clean = blocks.map(function (b) { var c = Object.assign({}, b); delete c.id; Object.keys(c).forEach(function (k) { if (c[k] === undefined || c[k] === '') delete c[k]; }); return c; }).filter(function (b) { return !(b.type === 'paragraph' && !b.html); });
    var rec = { subject: title, preheader: (post.preheader || '').trim() || null, blocks: clean, style: style, audience: post.audience || 'all', updated_at: new Date().toISOString() };
    $('#edsv', el).textContent = 'Ukládám…';
    var r = post.id ? await sb.from('newsletters').update(rec).eq('id', post.id).select().single() : await sb.from('newsletters').insert(rec).select().single();
    if (r.error) { $('#edsv', el).textContent = 'Neuloženo'; toast(r.error.message, true); return false; }
    post = Object.assign(post, r.data); dirty = false; $('#edsv', el).textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); status(); return true;
  }
  async function previewMail() {
    if (!(await saveNL())) return;
    var r = await extra.call('render', { id: post.id }); if (!r.html) return toast('Náhled se nepodařilo připravit', true);
    var m = document.createElement('div'); m.className = 'mpv'; m.innerHTML = '<div class="mpv-bg"></div><div class="mpv-p"><header><b>Náhled e-mailu</b><div class="seg"><span class="seg-i"></span><button data-w="680" class="on">Počítač</button><button data-w="390">Mobil</button></div><button class="ic-b" data-x>' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></header>' +
      '<div class="mpv-meta"><span>Předmět:</span> <b>' + esc(post.subject) + '</b>' + (post.preheader ? '<span class="mut"> – ' + esc(post.preheader) + '</span>' : '') + '</div><div class="mpv-f"><iframe sandbox="allow-same-origin"></iframe></div></div>';
    document.body.appendChild(m); var fr = $('iframe', m); fr.srcdoc = r.html;
    gsap.fromTo($('.mpv-bg', m), { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 }); gsap.fromTo($('.mpv-p', m), { y: 40, autoAlpha: 0, scale: .97 }, { y: 0, autoAlpha: 1, scale: 1, duration: .6, ease: 'expo.out' });
    var ind = $('.seg-i', m), place = function (b) { $$('.seg button', m).forEach(function (x) { x.classList.toggle('on', x === b); }); gsap.to(ind, { x: b.offsetLeft - 3, width: b.offsetWidth, duration: .4, ease: 'expo.out' }); gsap.to(fr, { width: +b.dataset.w, duration: .6, ease: 'expo.inOut' }); };
    setTimeout(function () { place($('.seg button', m)); }, 30);
    m.onclick = function (e) { var b = e.target.closest('[data-w]'); if (b) return place(b);
      if (e.target.closest('[data-x]') || e.target.classList.contains('mpv-bg')) gsap.to(m, { autoAlpha: 0, duration: .25, onComplete: function () { m.remove(); } }); };
  }
  async function sendNL() {
    if (!(await saveNL())) return;
    var n = (extra.counts || {})[post.audience || 'all'] || 0;
    if (!n) return toast('V této skupině nejsou žádní odběratelé', true);
    if (!confirm('Odeslat e-mail „' + post.subject + '“ ' + n + ' odběratelům?\n\nOdeslání nejde vrátit. Větší počet odejde po částech, nejvýš 80 denně.')) return;
    var pb = $('[data-a=pub]', el); pb.disabled = true; pb.textContent = 'Odesílám…';
    var r = await extra.call('send', { id: post.id });
    if (r.ok) { post.status = r.left ? 'sending' : 'sent'; post.recipients = r.total || r.sent; post.failed = r.failed; post.sent_at = new Date().toISOString(); status(); panel('doc'); toast('Odesláno ' + r.sent + ' odběratelům' + (r.left ? ', zbývajících ' + r.left + ' odejde během dalších dní' : '') + (r.failed ? ', ' + r.failed + ' se nepodařilo' : '')); }
    else { pb.disabled = false; pb.textContent = 'Odeslat…'; toast({ already: 'Tento e-mail už byl odeslán', nobody: 'Nejsou žádní odběratelé', domain: 'Hromadné posílání ještě není zapnuté – dokončuji nastavení Vaší e-mailové adresy', empty: 'E-mail je prázdný' }[r.error] || 'Odeslání se nepodařilo', true); }
  }
  async function saveEvent(publish, title) {
    if (!post.starts_at) { toast('Vyplňte začátek semináře (vpravo)', true); panel('doc'); return; }
    if (publish === true) post.published = true;
    var clean = blocks.map(function (b) { var c = Object.assign({}, b); delete c.id; Object.keys(c).forEach(function (k) { if (c[k] === undefined || c[k] === '') delete c[k]; }); return c; }).filter(function (b) { return !(b.type === 'paragraph' && !b.html); });
    var rec = { title: title, description: (post.description || '').trim() || null, place: (post.place || '').trim() || null, starts_at: post.starts_at, ends_at: post.ends_at || null,
      price_czk: post.price_czk ?? null, capacity: post.capacity > 0 ? post.capacity : null, booking_enabled: !!post.booking_enabled, signup_url: (post.signup_url || '').trim() || null,
      published: !!post.published, cover_path: post.cover_path || null, blocks: clean, style: style, lang: 'cs', seo: post.seo || {},
      slug: (post.slug || '').trim() || (slugify(title) + '-' + post.starts_at.slice(0, 10)) };
    $('#edsv', el).textContent = 'Ukládám…';
    var r = post.id ? await sb.from('events').update(rec).eq('id', post.id).select().single() : await sb.from('events').insert(rec).select().single();
    if (r.error) { $('#edsv', el).textContent = 'Neuloženo'; toast(r.error.message, true); return; }
    post = Object.assign(post, r.data); dirty = false;
    $('#edsv', el).textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); status(); panel('doc');
    toast(publish === true ? 'Seminář je na webu' : 'Uloženo');
  }
  function close(force) {
    if (force !== true && dirty && !confirm('Máte neuložené změny. Opravdu odejít?')) return;
    window.removeEventListener('beforeunload', unload); document.removeEventListener('selectionchange', fmtBar); hideFmt(); closeIns();
    gsap.to(el, { autoAlpha: 0, duration: .3, onComplete: function () { el.remove(); document.body.style.overflow = ''; after && after(); } });
  }
  return { open: open };
})();
