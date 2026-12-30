/* Můj účet: přihlášení kódem z e-mailu, knihovna, nákupy a faktury. */
(function () {
  var R = document.getElementById('acc'), X = window.HPacc, A = window.HPapi, G = window.gsap; if (!R) return;
  var E = A.esc, Q = new URLSearchParams(location.search), mail = (Q.get('e') || '').trim();
  var MEDIA = window.HP.url + '/storage/v1/object/public/media/';
  var day = function (s) { return new Date(s).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' }); };
  var clean = function (t) { return String(t || '').replace(/^E-kniha\s+/i, ''); };
  function show(h) { R.innerHTML = h; if (G) G.from(R.querySelectorAll('.ac-in > *'), { y: 22, autoAlpha: 0, stagger: .06, duration: .8, ease: 'expo.out', clearProps: 'all' }); var f = R.querySelector('[autofocus]'); if (f) f.focus({ preventScroll: true });
    var rf = function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }; setTimeout(rf, 60); [].forEach.call(R.querySelectorAll('img'), function (i) { i.loading = 'eager'; i.addEventListener('load', rf, { once: true }); }); }   // výška stránky se změnila → přepočítat patičku
  var err = function (m) { var p = R.querySelector('.ac-err'); if (p) p.textContent = m || ''; };
  var wait = function (b, on, t) { b.disabled = on; if (on) { b.dataset.l = b.textContent; b.textContent = t; } else b.textContent = b.dataset.l; };

  function login(pw) {
    show('<div class="ac-in ac-log"><h1 class="h1">Můj <em>účet</em></h1><p class="lede">' + (pw ? 'Přihlaste se e-mailem a heslem.' : 'Najdete tu knihy, které jste koupili nebo dostali jako dárek. Napište svůj e-mail a pošlu Vám na něj kód.') + '</p>' +
      '<form class="ac-f" novalidate><label><span>E-mail</span><input name="email" type="email" autocomplete="email" autofocus value="' + E(mail) + '"></label>' +
      (pw ? '<label><span>Heslo</span><input name="pw" type="password" autocomplete="current-password"></label>' : '') + '<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="btn" type="submit">' + (pw ? 'Přihlásit se' : 'Poslat kód') + '</button><p class="ac-err" aria-live="polite"></p></form>' +
      '<p class="ac-alt"><button class="ac-l" type="button">' + (pw ? 'Přihlásit se kódem z e-mailu' : 'Mám nastavené heslo') + '</button></p><p class="ac-n">Účet nemáte? Vznikne sám při prvním přihlášení. Více v <a href="ochrana-udaju.html">ochraně osobních údajů</a>.</p></div>');
    R.querySelector('.ac-l').onclick = function () { mail = R.querySelector('[name=email]').value.trim(); login(!pw); };
    R.querySelector('form').onsubmit = function (e) { e.preventDefault(); var f = this, b = f.querySelector('.btn'); mail = f.email.value.trim();
      if (!/\S+@\S+\.\S+/.test(mail)) return err('Zkontrolujte prosím e-mail.');
      err(); wait(b, true, pw ? 'Přihlašuji…' : 'Posílám kód…');
      (pw ? X.login(mail, f.pw.value).then(home) : X.code(mail, f.website.value).then(codeForm)).catch(function (j) { wait(b, false); err(pw ? 'E-mail nebo heslo nesouhlasí.' : j && j.error === 'many' ? 'Kódů už bylo hodně. Zkuste to prosím za čtvrt hodiny.' : 'Kód se nepodařilo poslat. Zkuste to prosím za chvíli.'); }); };
  }
  function codeForm() {
    show('<div class="ac-in ac-log"><h1 class="h1">Zadejte <em>kód</em></h1><p class="lede">Poslala jsem ho na <b>' + E(mail) + '</b>. Pokud do pár minut nedorazí, podívejte se i do spamu.</p>' +
      '<form class="ac-f" novalidate><label><span>Kód z e-mailu</span><input class="ac-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="12" autofocus></label><button class="btn" type="submit">Přihlásit se</button><p class="ac-err" aria-live="polite"></p></form>' +
      '<p class="ac-alt"><button class="ac-l" type="button">Změnit e-mail nebo poslat nový kód</button></p></div>');
    R.querySelector('.ac-l').onclick = function () { login(); };
    R.querySelector('form').onsubmit = function (e) { e.preventDefault(); var b = this.querySelector('.btn'), c = this.code.value.replace(/\D/g, ''); if (c.length < 6) return err('Opište prosím celý kód z e-mailu.');
      err(); wait(b, true, 'Přihlašuji…'); X.verify(mail, c).then(home).catch(function () { wait(b, false); err('Kód nesouhlasí nebo už vypršel. Zkontrolujte ho, nebo si nechte poslat nový.'); }); };
  }
  function cover(p) {
    return '<div class="bkx"><div class="bkx-c">' + (p.cover_path ? '<img src="' + MEDIA + E(p.cover_path) + '" alt="" loading="lazy">' : '<div class="bk-gen" style="--c:' + (/^#[0-9a-f]{3,8}$/i.test(p.cover_color || '') ? p.cover_color : '#2D3829') + '"><span class="bk-au">Helena Pokorová</span><span class="bk-ti">' + E(clean(p.title_cs)) + '</span></div>') + '</div></div>';
  }
  function home() {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    return X.call('me').then(function (d) {
      var books = d.books.map(function (p) { return '<article class="sx-card ac-b"><div class="sx-card-cv">' + cover(p) + '</div><div class="sx-card-t"><h3>' + E(clean(p.title_cs)) + '</h3>' +
        (p.from ? '<p class="ac-gift">Dárek od: ' + E(p.from) + '</p>' + (p.message ? '<p class="ac-msg">' + E(p.message) + '</p>' : '') : '<p>' + E(p.subtitle || '') + '</p>') +
        '<div class="sx-card-b">' + (p.read ? '<button class="btn ac-dl" type="button" data-read="' + E(p.id) + '" data-t="' + E(clean(p.title_cs)) + '" data-p="' + (+p.page || 1) + '">' + (p.page > 1 ? 'Pokračovat na straně ' + (+p.page) : 'Číst') + '</button>' : '<button class="btn ac-dl" type="button" data-dl="' + E(p.id) + '">Stáhnout ' + E(p.format || '') + '</button>') + '</div></div></article>'; }).join('');
      var orders = d.orders.map(function (o) { return '<li><span>' + day(o.at) + '</span><b>' + o.items.map(function (i) { return E(i.title); }).join(', ') + (o.gift ? '<small>dárek pro ' + E(o.gift.name || o.gift.email) + '</small>' : '') + '</b><span>' + A.kc(o.total) + '</span>' + (o.invoice ? '<button class="ac-l" type="button" data-inv="' + E(o.id) + '">Faktura</button>' : '<i></i>') + '</li>'; }).join('');
      show('<div class="ac-in"><div class="ac-hd"><h1 class="h1">Moje <em>knihy</em></h1><p>' + E(d.email) + ' <button class="ac-l" type="button" data-out>Odhlásit</button></p></div>' +
        (books ? '<div class="sx-grid ac-g">' + books + '</div><p class="ac-n">Knihy čtete přímo tady, na počítači, tabletu i telefonu. Licence je jen pro Vás a na stránkách je Váš e-mail.</p>' : '<p class="lede">Zatím tu žádná kniha není. Pokud jste ji koupili na jiný e-mail, přihlaste se prosím tím.</p><p><a class="btn" href="obchod.html">Vybrat knihu</a></p>') + '<p class="ac-err" aria-live="polite"></p>' +
        (orders ? '<section class="ac-s"><h2 class="h2">Nákupy</h2><ul class="ac-o">' + orders + '</ul></section>' : '') +
        '<section class="ac-s"><h2 class="h2">Heslo</h2><p class="ac-n">Není povinné. Hodí se, když se nechcete přihlašovat kódem.</p><form class="ac-f ac-pw" novalidate><label><span>Nové heslo (aspoň 10 znaků)</span><input name="pw" type="password" autocomplete="new-password"></label><button class="btn ghost" type="submit">Uložit heslo</button><p class="ac-pm" aria-live="polite"></p></form></section></div>');
      if (R.querySelector('[data-read]')) setTimeout(HPreader.warm, 300);   // probudit čtečku předem
      R.querySelector('.ac-pw').onsubmit = function (e) { e.preventDefault(); var f = this, m = f.querySelector('.ac-pm'), b = f.querySelector('.btn'); if (f.pw.value.length < 10) { m.textContent = 'Heslo potřebuje aspoň 10 znaků.'; return; }
        wait(b, true, 'Ukládám…'); X.setPw(f.pw.value).then(function () { m.textContent = 'Heslo je uložené.'; f.pw.value = ''; }, function (j) { m.textContent = /same|different/i.test((j && (j.msg || j.error_code)) || '') ? 'Tohle heslo už máte nastavené.' : 'Heslo se nepodařilo uložit. Zkuste jiné.'; }).then(function () { wait(b, false); }); };
    }).catch(function (j) { if (j && j.error === 'auth') return X.out().then(function () { login(); }); show('<div class="ac-in ac-log"><h1 class="h1">Můj <em>účet</em></h1><p class="lede">Účet se teď nepodařilo načíst. Zkuste to prosím za chvíli.</p></div>'); });
  }
  R.addEventListener('click', function (e) {
    var b = e.target.closest('[data-read],[data-dl],[data-inv],[data-out]'); if (!b) return;
    if (b.dataset.read) return window.HPreader.open(b.dataset.read, b.dataset.t, function (id, n) { b.textContent = n > 1 ? 'Pokračovat na straně ' + n : 'Číst'; b.dataset.p = n; b.focus({ preventScroll: true }); }, +b.dataset.p);
    if ('out' in b.dataset) return X.out().then(function () { mail = ''; login(); });
    err(); wait(b, true, 'Připravuji…');
    X.call(b.dataset.dl ? 'download' : 'invoice', { id: b.dataset.dl || b.dataset.inv }).then(function (j) { location.href = j.url; setTimeout(function () { wait(b, false); }, 2500); }, function (j) { wait(b, false); if (j && j.error === 'auth') return login(); err('Soubor se nepodařilo připravit. Zkuste to prosím znovu.'); });
  });
  X.token().then(function (t) { var g = Q.get('e'); if (t && (!g || g.toLowerCase() === X.email())) home(); else { login(); if (Q.get('kod') === '1' && mail) R.querySelector('form .btn').click(); } });   // odkaz z dárku na jiný e-mail → přihlásit se jím
})();
