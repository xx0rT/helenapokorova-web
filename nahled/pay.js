/* Platba přímo na webu (Stripe Embedded Checkout) uvnitř dialogu: údaje → platba → potvrzení, plynule přes GSAP. */
window.HPpay = (function () {
  var G = window.gsap, stripeP, cur;
  function loadStripe() {
    if (!stripeP) stripeP = new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = 'https://js.stripe.com/endive/stripe.js'; s.onload = function () { ok(Stripe(window.HP.stripe)); }; s.onerror = ko; document.head.appendChild(s); });
    return stripeP;
  }
  function ensure(dlg) {
    if (dlg.querySelector('.pay')) return;
    dlg.insertAdjacentHTML('beforeend', '<div class="pay" hidden><div class="pay-h"><button type="button" class="pay-back">← Zpět k údajům</button><span class="pay-lock"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>Zabezpečená platba</span></div>' +
      '<div class="pay-sum" hidden><span class="pay-t"></span><b class="pay-a"></b></div><div class="pay-el"><div class="pay-load"><i></i><i></i><i></i></div></div><p class="by-s">Platbu zpracovává Stripe. Údaje o kartě nikdy nevidím ani neukládám.</p></div>' +
      '<div class="pay-ok" hidden><svg class="pay-ck" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><path d="M19 33l9 9 17-19"/></svg><h2 class="by-t pay-okh">Platba proběhla</h2><p class="pay-okp"></p><div class="pay-dl"></div><button type="button" class="btn" data-close>Hotovo</button></div>');
    dlg.querySelector('.pay-back').onclick = function () { back(dlg); };
    dlg.addEventListener('close', function () { reset(dlg); if (dlg.dataset.paid) { delete dlg.dataset.paid; location.reload(); } });
  }
  function swap(dlg, from, to, d) {
    var h0 = dlg.offsetHeight, fin, pr = new Promise(function (r) { fin = r; });
    var go = function () { from.hidden = true; to.hidden = false; fin(); if (!G) return;
      var h1 = dlg.offsetHeight; G.fromTo(dlg, { height: h0 }, { height: h1, duration: .6, ease: 'expo.inOut', clearProps: 'height' }); dlg.scrollTop = 0;
      G.fromTo(to.children, { x: 40 * d, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .7, stagger: .05, ease: 'expo.out', delay: .1 }); };
    if (!G) { go(); return pr; }
    G.to(from.children, { x: -40 * d, autoAlpha: 0, duration: .3, stagger: .02, ease: 'power2.in', onComplete: function () { G.set(from.children, { clearProps: 'all' }); go(); } });
    return pr;
  }
  function reset(dlg) {
    if (cur) { try { cur.destroy(); } catch (e) {} cur = null; }
    var f = dlg.querySelector('form'), p = dlg.querySelector('.pay'), ok = dlg.querySelector('.pay-ok');
    if (p) { p.hidden = true; ok.hidden = true; p.querySelector('.pay-el').innerHTML = '<div class="pay-load"><i></i><i></i><i></i></div>'; } f.hidden = false;
    var b = f.querySelector('[type=submit]'); if (b) { b.disabled = false; b.textContent = b.dataset.label || b.textContent; }
  }
  function back(dlg) {
    if (cur) { try { cur.destroy(); } catch (e) {} cur = null; }
    var f = dlg.querySelector('form'), b = f.querySelector('[type=submit]'); b.disabled = false; b.textContent = b.dataset.label;
    swap(dlg, dlg.querySelector('.pay'), f, -1);
    setTimeout(function () { dlg.querySelector('.pay-el').innerHTML = '<div class="pay-load"><i></i><i></i><i></i></div>'; }, 400);
  }
  // payload → server (ověří údaje a místa) → přechod na platbu → Stripe formulář přímo v dialogu
  async function go(dlg, payload, o) {
    ensure(dlg);
    var f = dlg.querySelector('form'), b = f.querySelector('[type=submit]'); b.dataset.label = b.dataset.label || b.textContent;
    b.disabled = true; b.textContent = 'Připravuji platbu…';
    var stripe = loadStripe();
    var tk = window.HPacc ? await HPacc.token() : null;   // přihlášený → kniha rovnou na účet
    var j = await window.HPapi.post('checkout', Object.assign({ embedded: true }, payload), tk).catch(function (e) { b.disabled = false; b.textContent = b.dataset.label; throw e; });
    var p = dlg.querySelector('.pay'); p.querySelector('.pay-t').textContent = o.title; p.querySelector('.pay-a').textContent = o.total;
    var shown = swap(dlg, f, p, 1);
    if (G) G.to(p.querySelectorAll('.pay-load i'), { y: -8, duration: .4, stagger: .12, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    var s = await stripe;
    var mk = (s.createEmbeddedCheckoutPage || s.initEmbeddedCheckout).bind(s);
    cur = await mk({ fetchClientSecret: function () { return Promise.resolve(j.client_secret); }, onComplete: function () { done(dlg, o, j.order_id); } });
    await shown; await new Promise(function (r) { setTimeout(r, 450); });   // připojit až po dokončení přechodu (Stripe nesnese skrytý kontejner)
    var box = p.querySelector('.pay-el'); box.innerHTML = ''; cur.mount(box);
    if (G) G.fromTo(box, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .8, delay: .5, ease: 'expo.out' });
  }
  function done(dlg, o, orderId) {
    dlg.dataset.paid = 1;
    var p = dlg.querySelector('.pay'), ok = dlg.querySelector('.pay-ok'); ok.querySelector('.pay-okp').innerHTML = o.okText || 'Potvrzení a fakturu Vám posílám e-mailem.';
    if (o.okTitle) ok.querySelector('.pay-okh').textContent = o.okTitle;
    var sh = swap(dlg, p, ok, 1);
    if (G) sh.then(function () { var c = ok.querySelector('circle'), k = ok.querySelector('path');
      [c, k].forEach(function (x, n) { var L = x.getTotalLength(); G.fromTo(x, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: n ? .6 : 1, delay: n ? .7 : .1, ease: 'power2.inOut' }); });
      G.fromTo(ok.querySelector('.pay-ck'), { scale: .6 }, { scale: 1, duration: 1.1, ease: 'elastic.out(1,.5)' }); });
    if (cur) setTimeout(function () { try { cur.destroy(); } catch (e) {} cur = null; }, 1000);
    dlg.querySelector('.pay-dl').innerHTML = ''; dlg.querySelector('.pay-dl').dataset.read = o.read || ''; if (o.downloads) links(dlg, orderId, 0);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  // e-kniha ke stažení rovnou na webu (čeká, až Stripe potvrdí platbu)
  function links(dlg, id, n) {
    var box = dlg.querySelector('.pay-dl'); if (!n) box.innerHTML = '<p class="pay-wait">Připravuji knihu ve Vašem účtu…</p>';
    fetch(window.HP.url + '/functions/v1/order-links?o=' + encodeURIComponent(id)).then(function (r) { return r.json(); }).then(function (j) {
      if (j.status === 'paid' && j.read && box.dataset.read) { box.innerHTML = '<a class="btn" href="' + box.dataset.read + '">Začít číst</a>'; if (G) G.from(box.children, { y: 14, autoAlpha: 0, duration: .6, ease: 'expo.out' }); return; }   // PDF se čtou v účtu
      if (j.status !== 'paid' || !j.links || !j.links.length) {   /* 30. 12.: odkazy vznikají chvilku po zaplacení → zkusit znovu */
        if (n < 15) return setTimeout(function () { links(dlg, id, n + 1); }, 1500); box.innerHTML = ''; return; }
      box.innerHTML = j.links.map(function (l) { return '<a class="pay-dlb" href="' + l.url + '"><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg><span><b>Stáhnout</b>' + window.HPapi.esc(l.title) + '</span></a>'; }).join('');
      if (G) G.from(box.children, { y: 14, autoAlpha: 0, stagger: .08, duration: .6, ease: 'expo.out' });
    }).catch(function () { if (n < 15) setTimeout(function () { links(dlg, id, n + 1); }, 1500); });
  }
  return { go: go, links: links };
})();
