/* Obsah z administrace: nové články na blogu, článek podle ?s=, nadcházející termíny seminářů. */
(function () {
  var A = window.HPapi;
  var md = function (s) {   // jednoduchý text → odstavce, **tučně**, [odkaz](url)
    return A.esc(s).split(/\n\s*\n/).map(function (p) {
      return '<p>' + p.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\n/g, '<br>') + '</p>';
    }).join('');
  };
  var img = function (p) { return window.HP.url + '/storage/v1/object/public/media/' + p; };
  // ---------- blog z administrace: stejná podoba jako ručně psané články ----------
  var STATIC = [['blog-biotensegrita.html', 'Biotensegrita', 'Seminář výměny rolí – a proč koně „dopředu dolů“ nemusí být to pravé.', 'img/field.webp'],
    ['blog-odmenuj-stedre.html', 'Odměňuj štědře', 'Údiv, zvědavost a překvapení – co se stane, když ustoupíme ve správnou chvíli.', 'img/sit.webp'],
    ['blog-kulhani-z-demotivace.html', 'Kulhání z demotivace', 'Kobylka, která přestala kulhat, když „práce“ přestala být prací.', 'img/whitehorse.webp']];
  var ARR = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  var words = function (p) { var d = document.createElement('div'); d.innerHTML = (p.blocks || []).map(function (b) { return [b.html, b.title, b.caption, (b.items || []).join(' ')].join(' '); }).join(' ') || p.body || ''; return d.textContent.split(/\s+/).filter(Boolean).length; };
  var mins = function (p) { return Math.max(1, Math.round(words(p) / 200)); };
  var PG = (window.HP && HP.pages) || {}, pg = function (k, s, fb) { return (PG[k] || {})[s] || fb; };
  var href = function (p) { return pg('post', p.slug, 'clanek.html?s=' + encodeURIComponent(p.slug)); };
  var hover = function (els) { if (!window.gsap) return; els.forEach(function (r) { var h = r.querySelector('.bg-t h2, b, h3'), i = r.querySelector('img'), ic = r.querySelector(':scope > .ic');
    r.addEventListener('mouseenter', function () { if (h && r.classList.contains('bg-r')) gsap.to(h, { x: 8, color: '#A3492A', duration: .45, overwrite: 'auto' }); if (i) gsap.to(i, { scale: 1.05, duration: .9, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 4, duration: .4 }); });
    r.addEventListener('mouseleave', function () { if (h && r.classList.contains('bg-r')) gsap.to(h, { x: 0, color: '', duration: .45, overwrite: 'auto' }); if (i) gsap.to(i, { scale: 1, duration: .9, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 0, duration: .4 }); }); }); };
  // na ostrém webu jen články schválené autorkou (koncepty k odsouhlasení mají seo.review = pending)
  var LIVEH = /(^|\.)helenapokorova\.cz$/.test(location.hostname), REV = LIVEH ? '&or=(seo->>review.is.null,seo->>review.neq.pending)' : '';
  var POSTS = A.get('posts?select=slug,title,excerpt,cover_path,published_at,blocks,body&lang=eq.cs&published_at=lte.' + new Date().toISOString() + REV + '&order=published_at.desc').catch(function () { return []; });
  var list = document.querySelector('.p-blog .bg-list');
  if (list) POSTS.then(function (ps) {
    if (!ps.length) return;
    list.querySelectorAll('.bg-r.big').forEach(function (r) { r.classList.remove('big'); });
    list.insertAdjacentHTML('afterbegin', ps.map(function (p, k) {
      return '<a class="bg-r db' + (k === 0 ? ' big' : '') + '" href="' + href(p) + '"><figure class="bg-th">' + (p.cover_path ? '<img src="' + img(p.cover_path) + '" alt="' + A.esc(p.title) + '" loading="lazy">' : '<span class="bg-ph">' + A.esc(p.title.charAt(0)) + '</span>') + '</figure>' +
        '<div class="bg-t"><h2>' + A.esc(p.title) + '</h2><p>' + A.esc(p.excerpt || '') + '</p><span class="bg-m">' + mins(p) + ' min čtení · ' + new Date(p.published_at).toLocaleDateString('cs-CZ') + '</span></div>' + ARR + '</a>'; }).join(''));
    var rows = [].slice.call(list.querySelectorAll('.bg-r.db')); hover(rows);
    if (window.gsap) rows.forEach(function (r, i) { var tl = gsap.timeline({ delay: i === 0 ? .2 : 0, scrollTrigger: i && window.ScrollTrigger ? { trigger: r, start: 'top 88%', once: true } : undefined });
      tl.from(r.querySelector('.bg-th'), { y: 30, rotate: -4, opacity: 0, duration: 1, ease: 'expo.out' }).from(r.querySelectorAll('.bg-t > *'), { y: 20, opacity: 0, stagger: .07, duration: .8, ease: 'expo.out' }, .1); });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
  var home = document.querySelector('.u-bl');
  if (home) POSTS.then(function (ps) {
    if (!ps.length) return;
    var cards = [].slice.call(home.querySelectorAll('.u-bp')), add = ps.slice(0, cards.length);
    add.forEach(function (p, k) { var c = cards[cards.length - 1 - k]; c.remove(); });
    home.insertAdjacentHTML('afterbegin', add.map(function (p) { return '<a class="u-bp" href="' + href(p) + '"><figure>' + (p.cover_path ? '<img src="' + img(p.cover_path) + '" alt="" loading="lazy">' : '') + '</figure><h3>' + A.esc(p.title) + '</h3><p>' + A.esc(p.excerpt || '') + '</p><span class="u-lnk">Číst článek ' + ARR + '</span></a>'; }).join(''));
  });
  var ar = document.getElementById('article');
  if (ar) {
    var s0 = new URLSearchParams(location.search).get('s') || document.body.dataset.slug || '';
    Promise.all([A.get('posts?select=title,slug,excerpt,body,blocks,style,cover_path,published_at&lang=eq.cs&slug=eq.' + encodeURIComponent(s0)), POSTS]).then(function (r) {
      var p = r[0][0]; if (!p) { ar.innerHTML = '<div class="at-h"><div><h1 class="h1">Článek nenalezen</h1><p><a class="u-lnk" href="blog.html">Zpět na blog</a></p></div></div>'; return; }
      document.title = p.title + ' – blog | MVDr. Helena Pokorová';
      var others = r[1].filter(function (x) { return x.slug !== p.slug; }).map(function (x) { return [href(x), x.title, x.excerpt || '', x.cover_path ? img(x.cover_path) : '']; }).concat(STATIC), nx = others[0];
      var body = p.blocks && p.blocks.length && window.HPblocks ? HPblocks.render(p.blocks, p.style) : md(p.body);
      var cr0 = ar.querySelector('.crumb');
      ar.outerHTML = '<article class="at at-db"><header class="at-h"><div>' + (cr0 ? cr0.outerHTML : '<p class="crumb"><a href="index.html">Úvod</a> / <a href="blog.html">Blog</a> / <span>' + A.esc(p.title) + '</span></p>') +
        '<h1 class="h1">' + A.esc(p.title) + '</h1>' + (p.excerpt ? '<p class="lede">' + A.esc(p.excerpt) + '</p>' : '') +
        '<p class="at-m">MVDr. Helena Pokorová · ' + mins(p) + ' min čtení · ' + new Date(p.published_at).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }) + '</p></div>' +
        (p.cover_path ? '<figure class="at-th"><img src="' + img(p.cover_path) + '" alt="' + A.esc(p.title) + '"></figure>' : '') + '</header>' +
        '<div class="at-b">' + body + '</div></article>' +
        '<nav class="at-next" aria-label="Další článek"><a href="' + nx[0] + '"><figure>' + (nx[3] ? '<img src="' + nx[3] + '" alt="">' : '<span class="bg-ph" style="font-size:2.4rem">' + A.esc(nx[1].charAt(0)) + '</span>') + '</figure><span><small>Další článek</small><b>' + A.esc(nx[1]) + '</b><i>' + A.esc(nx[2]) + '</i></span>' + ARR + '</a>' +
        '<a class="u-lnk" href="blog.html">Všechny články ' + ARR + '</a></nav>';
      var b = document.querySelector('.at-b'), fp = b.querySelector('.bk-p, :scope > p'); if (fp) fp.classList.add('at-first');
      hover([].slice.call(document.querySelectorAll('.at-next > a:first-child')));
      if (!window.gsap) return;
      var pr = document.createElement('div'); pr.className = 'at-pr'; document.body.appendChild(pr);
      if (window.ScrollTrigger) gsap.to(pr, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.at-b', start: 'top 60%', end: 'bottom bottom', scrub: true } });
      var h1 = document.querySelector('.at-h .h1');
      if (window.SplitText) SplitText.create(h1, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (sp) { return gsap.from(sp.lines, { yPercent: 108, stagger: .09, duration: 1.15, ease: 'expo.out' }); } });
      gsap.from('.at-h .crumb, .at-h .lede, .at-m', { y: 20, opacity: 0, stagger: .1, delay: .3, duration: .9, ease: 'expo.out' });
      gsap.from('.at-th', { y: 60, rotate: 8, opacity: 0, duration: 1.4, ease: 'back.out(1.2)', delay: .2 });
      if (window.ScrollTrigger) { ScrollTrigger.batch('.at-b .bk', { start: 'top 90%', once: true, onEnter: function (bt) { gsap.from(bt, { y: 20, opacity: 0, stagger: .09, duration: .7, ease: 'expo.out' }); } });
        ScrollTrigger.batch('.at-next > *', { start: 'top 90%', once: true, onEnter: function (bt) { gsap.from(bt, { y: 30, opacity: 0, stagger: .09, duration: .9, ease: 'expo.out' }); } }); ScrollTrigger.refresh(); }
    }).catch(function () {});
  }

  // ---------- seznam online testů ----------
  var tl = document.getElementById('tests');
  if (tl) A.get('quizzes?select=slug,title,intro,cover_path,quiz_questions(count),quiz_types(name_cs,color)&published=eq.true&order=sort,created_at').then(function (qs) {
    tl.innerHTML = qs.map(function (q) { var n = (q.quiz_questions[0] || {}).count || 0, href = pg('quiz', q.slug, 'test.html?t=' + encodeURIComponent(q.slug));
      return '<a class="tl-c" href="' + href + '"><div class="tl-f"' + (q.cover_path ? ' style="background-image:url(' + img(q.cover_path) + ')"' : '') + '><span class="tl-d">' + q.quiz_types.map(function (t) { return '<i style="background:' + A.esc(t.color || '#A3492A') + '"></i>'; }).join('') + '</span></div>' +
        '<div class="tl-t"><p class="tl-k">' + n + ' ' + (n === 1 ? 'otázka' : n < 5 ? 'otázky' : 'otázek') + ' · výsledek e-mailem</p><h2>' + A.esc(q.title) + '</h2>' + (q.intro ? '<p>' + A.esc(q.intro) + '</p>' : '') + '<span class="u-lnk">Spustit test</span></div></a>'; }).join('') || '<p class="sh-empty">Testy brzy přidám.</p>';
    if (window.gsap) gsap.from('.tl-c', { y: 40, autoAlpha: 0, stagger: .1, duration: 1.1, ease: 'expo.out' });
  }).catch(function () { tl.innerHTML = '<p class="sh-empty">Testy se teď nepodařilo načíst.</p>'; });

  // ---------- semináře: seznam, detail, rezervace ----------
  var MON = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'], BK = { ev: {}, tk: {} };
  var tm = function (d) { return d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); };
  var whenTxt = function (e) { var d = new Date(e.starts_at), d2 = e.ends_at && new Date(e.ends_at);
    return d.toLocaleDateString('cs-CZ', { weekday: 'long' }) + ' ' + d.getDate() + '. ' + MON[d.getMonth()] + ' · ' + tm(d) + (d2 ? (d2.toDateString() === d.toDateString() ? '–' + tm(d2) : ' – ' + d2.getDate() + '. ' + MON[d2.getMonth()]) : ''); };
  var leftOf = function (e) { return e.capacity ? Math.max(0, e.capacity - (BK.tk[e.id] || 0)) : null; };
  var online = function (e) { return e.booking_enabled && e.price_czk; };
  var bookBtn = function (e, big) { var l = leftOf(e); if (online(e) && BK.paused) return '<span class="ev-full">' + A.esc(BK.paused) + '</span>'; return online(e) ? (l === 0 ? '<span class="ev-full">Obsazeno</span>' : '<button class="btn' + (big ? ' btn-big' : '') + '" type="button" data-book="' + e.id + '">Rezervovat místo</button>') : '<a class="btn" href="' + A.esc(e.signup_url || 'kontakt.html') + '">Přihlásit se</a>'; };
  var leftTag = function (e) { var l = leftOf(e); return l !== null && l > 0 && online(e) ? '<span class="evx-l' + (l <= 3 ? ' hot' : '') + '">' + (l <= 3 ? 'Poslední místa: ' : 'Volná místa: ') + l + '</span>' : ''; };
  var taken = Promise.all([A.get('rpc/event_taken').then(function (r) { r.forEach(function (t) { BK.tk[t.event_id] = +t.taken; }); }).catch(function () {}),
    (window.HPset || Promise.resolve({})).then(function (S) { var sh = S.shop || {}; if (sh.bookings_enabled === false) BK.paused = sh.bookings_note || 'Rezervace jsou teď pozastavené'; })]);
  var SEL = 'id,slug,title,description,place,starts_at,ends_at,price_czk,capacity,booking_enabled,signup_url,cover_path';
  var ev = document.getElementById('events-db');
  if (ev) {
    if (/zruseno=1/.test(location.search)) document.getElementById('ev-cancel').hidden = false;
    Promise.all([A.get('events?select=' + SEL + ',blocks&lang=eq.cs&published=eq.true&starts_at=gte.' + new Date().toISOString() + '&order=starts_at'), taken]).then(function (r) {
      var EVS = r[0]; if (!EVS.length) return;
      ev.querySelector('.ev-g').innerHTML = EVS.map(function (e) {
        BK.ev[e.id] = e; var d = new Date(e.starts_at), more = true, href = pg('event', e.slug || e.id, 'seminar.html?s=' + encodeURIComponent(e.slug || e.id));
        return '<article class="evx"><div class="evx-d"><b>' + d.getDate() + '</b><span>' + MON[d.getMonth()].slice(0, 3) + '</span></div>' +
          (e.cover_path ? '<figure class="evx-f"><img src="' + img(e.cover_path) + '" alt="" loading="lazy"></figure>' : '') +
          '<div class="evx-t"><h3>' + (more ? '<a href="' + href + '">' + A.esc(e.title) + '</a>' : A.esc(e.title)) + '</h3><p class="evx-m">' + whenTxt(e) + (e.place ? '<br>' + A.esc(e.place) : '') + '</p>' + (e.description ? '<p class="evx-p">' + A.esc(e.description) + '</p>' : '') +
          (more ? '<a class="u-lnk evx-more" href="' + href + '">Více o semináři</a>' : '') + '</div>' +
          '<div class="evx-b">' + (e.price_czk ? '<b class="evx-pr">' + A.kc(e.price_czk) + '</b>' : '') + leftTag(e) + bookBtn(e) + '</div></article>';
      }).join(''); ev.hidden = false;
      if (window.gsap) { gsap.from(ev.querySelectorAll('.ev-hd > *'), { y: 30, autoAlpha: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: window.ScrollTrigger ? { trigger: ev, start: 'top 85%' } : undefined });
        gsap.from(ev.querySelectorAll('.evx'), { y: 50, autoAlpha: 0, stagger: .1, duration: 1.1, ease: 'expo.out', scrollTrigger: window.ScrollTrigger ? { trigger: ev, start: 'top 80%' } : undefined }); }
    }).catch(function () {});
  }
  var sm = document.getElementById('sem');
  if (sm) {
    var key = new URLSearchParams(location.search).get('s') || document.body.dataset.slug || '';
    Promise.all([A.get('events?select=' + SEL + ',blocks,style&published=eq.true&' + (/^[0-9a-f-]{36}$/.test(key) ? 'id' : 'slug') + '=eq.' + encodeURIComponent(key)), taken]).then(function (r) {
      var e = r[0][0]; if (!e) { sm.innerHTML = '<h1 class="h1">Seminář nenalezen</h1><p><a class="u-lnk" href="seminare.html">Všechny semináře</a></p>'; return; }
      BK.ev[e.id] = e; document.title = e.title + ' – seminář – Helena Pokorová';
      var past = new Date(e.starts_at) < new Date(), d = new Date(e.starts_at);
      sm.innerHTML = '<p class="crumb"><a href="index.html">Úvod</a> / <a href="seminare.html">Semináře</a></p><div class="smh"><div class="smh-t"><p class="ev-k">Seminář · ' + d.getDate() + '. ' + MON[d.getMonth()] + ' ' + d.getFullYear() + '</p><h1 class="h1">' + A.esc(e.title) + '</h1>' +
        (e.description ? '<p class="smh-l">' + A.esc(e.description) + '</p>' : '') + '</div>' +
        '<aside class="smb"><dl><div><dt>Kdy</dt><dd>' + whenTxt(e) + '</dd></div>' + (e.place ? '<div><dt>Kde</dt><dd>' + A.esc(e.place) + '</dd></div>' : '') + (e.price_czk ? '<div><dt>Cena</dt><dd class="smb-p">' + A.kc(e.price_czk) + '</dd></div>' : '') + '</dl>' +
        (past ? '<span class="ev-full">Seminář už proběhl</span>' : leftTag(e) + bookBtn(e, true)) + '</aside></div>' +
        (e.cover_path ? '<figure class="sm-f"><img src="' + img(e.cover_path) + '" alt=""></figure>' : '') +
        '<div class="sm-b">' + (e.blocks && e.blocks.length && window.HPblocks ? HPblocks.render(e.blocks, e.style) : '') + '</div>' +
        (past || !online(e) ? '' : '<div class="sm-cta"><div><b>' + A.esc(e.title) + '</b><span>' + whenTxt(e) + '</span></div>' + bookBtn(e) + '</div>') + '<p><a class="u-lnk" href="seminare.html">Všechny semináře</a></p>';
      if (window.gsap) { gsap.from('.smh-t > *, .smb', { y: 30, autoAlpha: 0, stagger: .08, duration: 1.1, ease: 'expo.out' }); gsap.from('.sm-f', { y: 50, autoAlpha: 0, duration: 1.3, delay: .25, ease: 'expo.out' });
        if (window.ScrollTrigger) gsap.utils.toArray('.sm-b .bk').forEach(function (b) { gsap.from(b, { y: 30, autoAlpha: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: b, start: 'top 88%' } }); }); }
    }).catch(function () {});
  }
  var dlg = document.getElementById('book');
  if (dlg) {
    var f = dlg.querySelector('form'), cur, qty = 1;
    var maxQ = function () { var l = leftOf(cur); return Math.min(6, l === null ? 6 : l); };
    var upd = function () { f.qty.value = qty; dlg.querySelector('.bk-sum').textContent = A.kc(cur.price_czk * qty); var l = leftOf(cur);
      dlg.querySelector('.bk-left').textContent = l === null ? '' : 'volných ' + l; dlg.querySelector('[data-q="1"]').disabled = qty >= maxQ(); dlg.querySelector('[data-q="-1"]').disabled = qty <= 1; };
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-book]'); if (!b) return;
      cur = BK.ev[b.dataset.book]; qty = 1; f.event_id.value = cur.id;
      dlg.querySelector('.by-t').textContent = cur.title; dlg.querySelector('.bk-when').innerHTML = whenTxt(cur) + (cur.place ? '<br>' + A.esc(cur.place) : ''); dlg.dataset.cover = cur.cover_path ? img(cur.cover_path) : ''; upd(); dlg.showModal(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
      var q = e.target.closest('[data-q]'); if (q) { qty = Math.max(1, Math.min(maxQ(), qty + +q.dataset.q)); upd(); if (window.gsap) gsap.fromTo(f.qty, { scale: 1.3 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); } });
    f.company_toggle.addEventListener('change', function () { f.querySelector('.by-co').hidden = !this.checked; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var b = f.querySelector('[type=submit]'), m = f.querySelector('.by-err');
      if (!f.name.value.trim() || !/\S+@\S+\.\S+/.test(f.email.value)) { m.textContent = 'Vyplňte prosím jméno a e-mail.'; return; }
      if (!f.terms.checked) { m.textContent = 'Pro pokračování prosím potvrďte souhlas s podmínkami.'; return; }
      m.textContent = '';
      var co = f.company_toggle.checked;
      HPpay.go(dlg, { items: [{ event_id: cur.id, qty: qty }], email: f.email.value, name: f.name.value, phone: f.phone.value, note: f.note.value, terms: true, lang: 'cs', website: f.website.value,
        company: co ? f.company.value : null, ico: co ? f.ico.value : null, dic: co ? f.dic.value : null },
        { title: cur.title + (qty > 1 ? ' · ' + qty + ' místa' : ''), total: A.kc(cur.price_czk * qty), okTitle: 'Místo je Vaše',
          okText: 'Rezervace je potvrzená. Všechny informace a fakturu posílám na <b>' + A.esc(f.email.value) + '</b>. Moc se na Vás těším!' })
        .catch(function (j) { m.textContent = j && j.error === 'full' ? (j.left ? 'Zbývá už jen ' + j.left + ' míst – snižte prosím počet.' : 'Termín se mezitím zaplnil, omlouvám se.') : j && j.error === 'closed' ? 'Rezervace jsou teď pozastavené.' : 'Něco se nepovedlo – zkontrolujte prosím údaje a zkuste to znovu.'; });
    });
  }
})();
