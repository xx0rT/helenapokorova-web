/* Obchod a stránka produktu: 3D obálky knih (GSAP), naklánění podle myši, objednávka → platba přímo na webu. */
(function () {
  var A = window.HPapi, G = window.gsap, list = document.getElementById('shop'), detail = document.getElementById('product');
  if (!list && !detail) return;
  var dlg = document.getElementById('buy'), form = dlg.querySelector('form'), P = [];
  var MEDIA = function (p) { return window.HP.url + '/storage/v1/object/public/media/' + p; };
  var KIND = { ebook: 'E-kniha', course: 'Online kurz', consultation: 'Konzultace', other: 'Produkt' };
  var href = function (p) { return ((window.HP.pages || {}).product || {})[p.slug] || 'produkt.html?p=' + encodeURIComponent(p.slug); };
  var clean = function (t) { return String(t || '').replace(/^E-kniha\s+/i, ''); };
  var longw = function (t) { return Math.max.apply(null, clean(t).split(/\s+/).map(function (w) { return w.length; })); };
  var col = function (p) { return /^#[0-9a-f]{3,8}$/i.test(p.cover_color || '') ? p.cover_color : '#2D3829'; };
  // kniha: obálka s hřbetem a stránkami (bez 3D triků)
  function cover(p, big) {
    var face = p.cover_path ? '<img src="' + MEDIA(p.cover_path) + '" alt="' + A.esc(p.title_cs) + '"' + (big ? '' : ' loading="lazy"') + '>'
      : '<div class="bk-gen" style="--c:' + col(p) + '"><span class="bk-au">Helena Pokorová</span><span class="bk-ti">' + A.esc(clean(p.title_cs)) + '</span><i></i><span class="bk-su">' + A.esc(p.subtitle || '') + '</span></div>';
    return '<div class="bkx' + (big ? ' bkx-lg' : '') + '"><div class="bkx-c">' + face + '</div></div>';
  }
  function fit(scope) {
    [].forEach.call(scope.querySelectorAll('.bk-ti'), function (t) { var f = parseFloat(getComputedStyle(t).fontSize), n = 0;
      while (t.scrollWidth > t.clientWidth + 1 && n++ < 30) { f *= .94; t.style.fontSize = f + 'px'; } });
  }
  function lift(scope) {   // jemné nadzvednutí při najetí
    fit(scope); if (!G || matchMedia('(hover: none)').matches) return;
    [].forEach.call(scope.querySelectorAll('.sx-card, .px-mi, .sx-feat'), function (c) { var bk = c.querySelector('.bkx');
      c.addEventListener('mouseenter', function () { G.to(bk, { y: -8, rotation: -1.2, duration: .6, ease: 'expo.out' }); });
      c.addEventListener('mouseleave', function () { G.to(bk, { y: 0, rotation: 0, duration: .7, ease: 'expo.out' }); }); });
  }
  function buy(p) {
    form.slug.value = p.slug; dlg.querySelector('.by-t').textContent = p.title_cs; dlg.querySelector('.by-p').textContent = A.kc(p.price_czk);
    dlg.dataset.cover = p.cover_path ? MEDIA(p.cover_path) : ''; dlg.querySelector('.by-k').textContent = (KIND[p.kind] || 'Produkt') + ' · čtení na webu'; who(); signed(); dlg.showModal();
  }
  /* 30. 12.: pro sebe / jako dárek; přihlášený kupuje na svůj účet */
  function who() {
    var g = form.who.value === 'gift', on = !!(window.HPacc && HPacc.email()), q = function (s) { return dlg.querySelector(s); };
    q('.by-gift').hidden = !g; q('.by-acc').hidden = g || on; q('.by-nm').textContent = g ? 'Vaše jméno a příjmení' : 'Jméno a příjmení';
    q('.by-em > span').textContent = g ? 'Váš e-mail (sem přijde faktura)' : 'E-mail (pod ním budete knihu číst)';
    if (G && g) G.from('.by-gift > *', { y: 14, autoAlpha: 0, stagger: .05, duration: .5, ease: 'expo.out', clearProps: 'all' });
  }
  function signed() {
    if (!window.HPacc) return;
    HPacc.token().then(function (t) { var e = t && HPacc.email(), n = dlg.querySelector('.by-in'); n.hidden = !e; form.email.readOnly = !!e; if (e) { form.email.value = e; n.innerHTML = 'Nakupujete přes účet <b>' + A.esc(e) + '</b>.'; } who(); });
  }
  [].forEach.call(form.who, function (r) { r.addEventListener('change', who); });
  var soon = function (p) { return p.kind === 'ebook' && !p.file_path; };
  var buyBtn = function (p, cls) { if (soon(p)) return '<span class="btn is-soon' + (cls || '') + '">Připravuji</span>'; return '<button class="btn' + (cls || '') + '" type="button" data-buy="' + A.esc(p.slug) + '">Koupit za ' + A.kc(p.price_czk) + '</button>'; };
  var plural = function (n) { return n + ' ' + (n === 1 ? 'strana' : n < 5 ? 'strany' : 'stran'); };

  var load = A.get('products?select=slug,kind,title_cs,subtitle,description_cs,price_czk,cover_path,cover_color,format,blocks,style,pages,year,sample_path,preview_paths,toc,file_path&active=eq.true&order=sort');
  load.then(function (ps) { P = ps; }).catch(function () {});

  if (list) {
    if (/zruseno=1/.test(location.search)) document.getElementById('shop-cancel').hidden = false;
    load.then(function (ps) {
      var st = document.getElementById('stack');
      st.innerHTML = ps.slice(0, 3).map(function (p, k) { return '<div class="sx-sb" style="--k:' + k + '">' + cover(p) + '</div>'; }).join('');
      var f = ps[0], rest = ps.slice(1);
      list.innerHTML = ps.length ? '<a class="sx-feat" href="' + href(f) + '"><div class="sx-feat-cv">' + cover(f, true) + '</div><div class="sx-feat-t"><p class="sx-k">Doporučuji začít touto knihou</p><h2>' + A.esc(clean(f.title_cs)) + '</h2>' +
          (f.subtitle ? '<p class="sx-sub">' + A.esc(f.subtitle) + '</p>' : '') + '<p class="sx-d">' + A.esc(f.description_cs || '') + '</p><p class="sx-meta">' + [f.pages ? plural(f.pages) : '', f.year].filter(Boolean).join(' · ') + '</p>' +
          '<span class="sx-feat-b"><b>' + A.kc(f.price_czk) + '</b><span class="u-lnk">Detail knihy</span></span></div></a>' +
        '<div class="sx-grid">' + rest.map(function (p) {
          return '<article class="sx-card"><a class="sx-card-cv" href="' + href(p) + '" aria-label="' + A.esc(p.title_cs) + '">' + cover(p) + '</a><div class="sx-card-t"><h3><a href="' + href(p) + '">' + A.esc(clean(p.title_cs)) + '</a></h3>' +
            (p.subtitle ? '<p>' + A.esc(p.subtitle) + '</p>' : '') + '<div class="sx-card-b"><b>' + A.kc(p.price_czk) + '</b>' + (soon(p) ? '<span class="sx-add is-soon">Připravuji</span>' : '<button class="sx-add" type="button" data-buy="' + A.esc(p.slug) + '">Koupit</button>') + '</div></div></article>'; }).join('') + '</div>'
        : '<p class="sh-empty">Produkty brzy přidám.</p>';
      lift(document); if (!G) return;
      if (window.SplitText) SplitText.create('.sx-ht .h1', { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (s) { return G.from(s.lines, { yPercent: 110, stagger: .1, duration: 1.2, ease: 'expo.out' }); } });
      G.from('.sx-lead, .sx-perks li', { y: 24, autoAlpha: 0, stagger: .08, duration: 1, delay: .35, ease: 'expo.out' });
      G.from('.sx-sb', { y: 100, rotation: function (k) { return [-12, 4, 14][k]; }, autoAlpha: 0, stagger: .12, duration: 1.4, delay: .25, ease: 'expo.out' });
      if (window.ScrollTrigger) {
        G.from('.sx-feat-cv .bkx, .sx-feat-t > *', { y: 40, autoAlpha: 0, stagger: .07, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.sx-feat', start: 'top 80%', once: true } });
        ScrollTrigger.batch('.sx-card', { start: 'top 90%', once: true, onEnter: function (b) { G.from(b, { y: 50, autoAlpha: 0, stagger: .08, duration: 1, ease: 'expo.out' }); } });
      }
    }).catch(function () { list.innerHTML = '<p class="sh-empty">Obchod se teď nepodařilo načíst. Zkuste to prosím za chvíli.</p>'; });
  }

  // prohlížeč ukázkových stránek
  function viewer(p, start) {
    var pv = (p.preview_paths || []).map(MEDIA); if (!pv.length) return; var i = start || 0;
    var v = document.createElement('div'); v.className = 'pvw'; v.innerHTML = '<div class="pvw-bg"></div><button class="pvw-x" type="button" aria-label="Zavřít">×</button><button class="pvw-a l" type="button" aria-label="Předchozí">‹</button><figure class="pvw-f"><img alt=""></figure><button class="pvw-a r" type="button" aria-label="Další">›</button><p class="pvw-n"></p>';
    document.body.appendChild(v); var im = v.querySelector('img'), n = v.querySelector('.pvw-n');
    var show = function (k, d) { i = (k + pv.length) % pv.length; n.textContent = 'Ukázka ' + (i + 1) + ' / ' + pv.length;
      if (!G || !d) { im.src = pv[i]; return; } G.to(im, { x: -40 * d, autoAlpha: 0, duration: .22, ease: 'power2.in', onComplete: function () { im.src = pv[i]; G.fromTo(im, { x: 40 * d, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .5, ease: 'expo.out' }); } }); };
    show(i); if (G) { G.from('.pvw-bg', { autoAlpha: 0, duration: .3 }); G.from(im, { y: 40, scale: .95, autoAlpha: 0, duration: .7, ease: 'expo.out' }); }
    var close = function () { document.removeEventListener('keydown', key); if (G) G.to(v, { autoAlpha: 0, duration: .25, onComplete: function () { v.remove(); } }); else v.remove(); };
    var key = function (e) { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(i + 1, 1); if (e.key === 'ArrowLeft') show(i - 1, -1); };
    document.addEventListener('keydown', key);
    v.addEventListener('click', function (e) { if (e.target.closest('.pvw-x') || e.target.classList.contains('pvw-bg')) close(); if (e.target.closest('.pvw-a.r')) show(i + 1, 1); if (e.target.closest('.pvw-a.l')) show(i - 1, -1); });
  }

  if (detail) load.then(function (ps) {
    var slug = new URLSearchParams(location.search).get('p') || document.body.dataset.slug || '', p = ps.find(function (x) { return x.slug === slug; });
    if (!p) { detail.innerHTML = '<h1 class="h1">Produkt nenalezen</h1><p><a class="u-lnk" href="obchod.html">Zpět do obchodu</a></p>'; return; }
    document.title = clean(p.title_cs) + ' – e-kniha | Helena Pokorová';
    var others = ps.filter(function (x) { return x.slug !== p.slug && x.kind === p.kind; }).slice(0, 4);
    var body = p.blocks && p.blocks.length && window.HPblocks ? HPblocks.render(p.blocks, p.style) : '', pv = p.preview_paths || [];
    var facts = [['Čtení', 'online v účtu, na počítači, tabletu i telefonu; soubor se nestahuje'], ['Rozsah', p.pages ? plural(p.pages) : ''], ['Vyšlo', p.year || ''], ['Jazyk', 'čeština'], ['Přístup', 'ihned po zaplacení']].filter(function (f) { return f[1]; });
    detail.innerHTML = '<p class="crumb"><a href="index.html">Úvod</a> / <a href="obchod.html">Obchod</a> / <span>' + A.esc(clean(p.title_cs)) + '</span></p>' +
      '<div class="pd"><div class="pd-cv"><div class="pd-st">' + cover(p, true) + '</div>' + (pv.length ? '<button class="pd-look" type="button" data-look="0"><svg viewBox="0 0 24 24"><path d="M3 5.5h7a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H3zM21 5.5h-7a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h7z"/></svg>Nahlédnout do knihy</button>' : '') + '</div>' +
      '<div class="pd-tx"><p class="sx-k">E-kniha · Helena Pokorová</p><h1 class="h1">' + A.esc(clean(p.title_cs)) + '</h1>' + (p.subtitle ? '<p class="pd-sub">' + A.esc(p.subtitle) + '</p>' : '') +
      (p.description_cs ? '<p class="pd-d">' + A.esc(p.description_cs) + '</p>' : '') +
      '<div class="pd-buy"><b class="pd-pr">' + A.kc(p.price_czk) + '</b>' + buyBtn(p, ' btn-big') + (p.sample_path ? '<a class="pd-smp" href="' + MEDIA(p.sample_path) + '" target="_blank" rel="noopener" download><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>Stáhnout ukázku zdarma</a>' : '') + '</div>' +
      '<dl class="pd-f">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + A.esc(String(f[1])) + '</dd></div>'; }).join('') + '</dl></div></div>' +
      (pv.length ? '<section class="pd-sec"><div class="pd-sh"><h2 class="h2">Ukázka z knihy</h2><span class="mut">Klikněte na stránku pro zvětšení</span></div><div class="pd-pages">' + pv.map(function (x, k) { return '<button type="button" class="pd-pg" data-look="' + k + '"><img src="' + MEDIA(x) + '" alt="Ukázková stránka ' + (k + 1) + '" loading="lazy"></button>'; }).join('') + '</div></section>' : '') +
      '<section class="pd-sec pd-two">' + (p.toc && p.toc.length ? '<div><h2 class="h2">Obsah</h2><ol class="pd-toc">' + p.toc.map(function (t, k) { return '<li><span>' + String(k + 1).padStart(2, '0') + '</span>' + A.esc(t) + '</li>'; }).join('') + '</ol></div>' : '') +
      (body ? '<div class="pd-b">' + body + '</div>' : '') + '</section>' +
      (others.length ? '<section class="pd-sec"><div class="pd-sh"><h2 class="h2">Další knihy</h2><a class="u-lnk" href="obchod.html">Všechny knihy</a></div><div class="sx-grid">' + others.map(function (o) {
        return '<article class="sx-card"><a class="sx-card-cv" href="' + href(o) + '">' + cover(o) + '</a><div class="sx-card-t"><h3><a href="' + href(o) + '">' + A.esc(clean(o.title_cs)) + '</a></h3><p>' + A.esc(o.subtitle || '') + '</p><div class="sx-card-b"><b>' + A.kc(o.price_czk) + '</b><button class="sx-add" type="button" data-buy="' + A.esc(o.slug) + '">Koupit</button></div></div></article>'; }).join('') + '</div></section>' : '') +
      '<div class="px-bar"><span><b>' + A.esc(clean(p.title_cs)) + '</b>' + A.kc(p.price_czk) + '</span>' + buyBtn(p) + '</div>';
    lift(detail);
    detail.addEventListener('click', function (e) { var l = e.target.closest('[data-look]'); if (l) viewer(p, +l.dataset.look); });
    if (!G) return;
    if (window.SplitText) SplitText.create('.pd-tx .h1', { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (s) { return G.from(s.lines, { yPercent: 110, stagger: .1, duration: 1.2, ease: 'expo.out' }); } });
    G.from('.pd-tx > *:not(.h1)', { y: 26, autoAlpha: 0, stagger: .07, duration: 1, delay: .25, ease: 'expo.out' });
    G.from('.pd-st .bkx', { y: 70, rotation: -4, autoAlpha: 0, duration: 1.5, ease: 'expo.out' }); G.from('.pd-look', { y: 20, autoAlpha: 0, duration: .9, delay: .6, ease: 'expo.out' });
    if (window.ScrollTrigger) {
      G.from('.pd-pg', { y: 60, rotation: function (k) { return k % 2 ? 3 : -3; }, autoAlpha: 0, stagger: .08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.pd-pages', start: 'top 85%', once: true } });
      ScrollTrigger.batch('.pd-toc li, .pd-b .bk, .sx-card', { start: 'top 92%', once: true, onEnter: function (b) { G.from(b, { y: 24, autoAlpha: 0, stagger: .05, duration: .8, ease: 'expo.out' }); } });
      var bar = detail.querySelector('.px-bar'); G.set(bar, { yPercent: 150 });
      ScrollTrigger.create({ trigger: '.pd-buy', start: 'bottom top', onEnter: function () { G.to(bar, { yPercent: 0, duration: .6, ease: 'expo.out' }); }, onLeaveBack: function () { G.to(bar, { yPercent: 150, duration: .4, ease: 'power3.in' }); } });
      ScrollTrigger.refresh();
    }
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-buy]'); if (!b) return;
    var p = P.find(function (x) { return x.slug === b.dataset.buy; }); if (p) buy(p);
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  form.company_toggle.addEventListener('change', function () { form.querySelector('.by-co').hidden = !this.checked; });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var f = form, m = f.querySelector('.by-err');
    if (!f.name.value.trim() || !/\S+@\S+\.\S+/.test(f.email.value)) { m.textContent = 'Vyplňte prosím jméno a e-mail.'; return; }
    var gift = f.who.value === 'gift', ge = f.gift_email.value.trim();
    if (gift && !/\S+@\S+\.\S+/.test(ge)) { m.textContent = 'Vyplňte prosím e-mail obdarovaného.'; return; }
    if (gift && ge.toLowerCase() === f.email.value.trim().toLowerCase()) { m.textContent = 'E-mail obdarovaného je stejný jako Váš. Pro sebe zvolte prosím „Pro sebe“.'; return; }
    if (!f.terms.checked || !f.digital.checked) { m.textContent = 'Pro pokračování prosím potvrďte oba souhlasy.'; return; }
    m.textContent = '';
    var co = f.company_toggle.checked;
    HPpay.go(dlg, { items: [{ slug: f.slug.value }], email: f.email.value, name: f.name.value, lang: 'cs', digital_consent: true, terms: true, account: !gift,
      gift: gift ? { email: ge, name: f.gift_name.value, message: f.gift_message.value } : null,
      company: co ? f.company.value : null, ico: co ? f.ico.value : null, dic: co ? f.dic.value : null,
      street: f.street.value, city: f.city.value, zip: f.zip.value }, { title: dlg.querySelector('.by-t').textContent, total: dlg.querySelector('.by-p').textContent,
      okTitle: gift ? 'Dárek je na cestě' : 'Děkuji za nákup', downloads: !gift, read: 'ucet.html?e=' + encodeURIComponent(f.email.value.trim()) + '&kod=1', okText: gift ? 'E-mail o dárku odchází na <b>' + A.esc(ge) + '</b>. Fakturu posílám Vám na <b>' + A.esc(f.email.value) + '</b>.' : 'Kniha čeká ve Vašem účtu.' + (window.HPacc && HPacc.email() ? '' : ' Přihlásíte se kódem, který Vám pošlu na <b>' + A.esc(f.email.value) + '</b>.') + ' Fakturu máte v e-mailu.' })
      .catch(function (j) { m.textContent = j && j.error === 'auth' ? 'Přihlášení vypršelo. Přihlaste se prosím znovu v Můj účet.' : j && j.error === 'gift_email' ? 'Zkontrolujte prosím e-mail obdarovaného.' : j && j.error === 'closed' ? 'Obchod je teď dočasně zavřený.' : 'Něco se nepovedlo – zkontrolujte prosím jméno a e-mail.'; });
  });
})();
