/* Online testy – otázky z administrace, animované přechody (GSAP), výsledek se ukáže hned a podrobně přijde e-mailem. */
(function () {
  var A = window.HPapi, root = document.getElementById('quiz'); if (!root) return;
  var G = window.gsap, Q = [], T = [], ans = {}, i = 0, dir = 1, busy = false, QZ;
  var el = function (s) { return root.querySelector(s); }, els = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var slug = root.dataset.quiz || new URLSearchParams(location.search).get('t') || '';
  var plural = function (n) { return n === 1 ? 'otázka' : n > 1 && n < 5 ? 'otázky' : 'otázek'; };
  var COL = ['#A3492A', '#2D3829', '#C4892F', '#7D8B67', '#5A6C85'];

  // dekorace karty: barevné „kapky“ výsledků, které pomalu dýchají
  root.insertAdjacentHTML('afterbegin', '<div class="qz-orbs" aria-hidden="true"><i></i><i></i><i></i></div><div class="qz-dots" aria-hidden="true"></div>');
  var orbs = els('.qz-orbs i');
  if (G) orbs.forEach(function (o, k) { G.to(o, { x: 'random(-40,40)', y: 'random(-30,30)', scale: 'random(.85,1.15)', duration: 'random(5,8)', repeat: -1, yoyo: true, ease: 'sine.inOut', delay: k * .6 }); });

  A.get('quizzes?select=id,title,intro,quiz_questions(id,sort,text_cs,quiz_answers(id,sort,text_cs)),quiz_types(name_cs,color,sort)&published=eq.true&slug=eq.' + encodeURIComponent(slug)).then(function (r) {
    QZ = r[0]; if (!QZ) throw 0;
    Q = QZ.quiz_questions.sort(function (a, b) { return a.sort - b.sort; }).map(function (q) { q.quiz_answers.sort(function (a, b) { return a.sort - b.sort; }); return q; });
    T = (QZ.quiz_types || []).sort(function (a, b) { return a.sort - b.sort; });
    orbs.forEach(function (o, k) { o.style.background = (T[k] && T[k].color) || COL[k]; });
    var h = document.querySelector('.qz-h'), w = QZ.title.trim().split(/\s+/);
    if (h) { h.innerHTML = A.esc(w.slice(0, Math.max(1, w.length - 2)).join(' ')) + (w.length > 2 ? ' <em>' + A.esc(w.slice(-2).join(' ')) + '</em>' : ''); document.title = QZ.title + ' – Helena Pokorová'; }
    var l = document.querySelector('.qz-lead'); if (l && QZ.intro) l.textContent = QZ.intro;
    el('.qz-n').textContent = Q.length + ' ' + plural(Q.length);
    el('.qz-dots').innerHTML = Q.map(function () { return '<span></span>'; }).join('') + '<span class="m"></span>';
    root.classList.add('ready');
    if (G) {
      if (window.SplitText && h) SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (s) { return G.from(s.lines, { yPercent: 110, stagger: .1, duration: 1.2, ease: 'expo.out' }); } });
      G.from('.qz-lead, .qz-pts li', { y: 20, autoAlpha: 0, stagger: .07, duration: .9, delay: .3, ease: 'expo.out', clearProps: 'opacity,visibility,transform' });
      G.from(root, { y: 60, rotate: 1.5, autoAlpha: 0, duration: 1.3, delay: .2, ease: 'expo.out', clearProps: 'opacity,visibility,transform' });
      G.from('.qz-intro > *', { y: 24, autoAlpha: 0, stagger: .1, duration: .9, delay: .55, ease: 'expo.out' });
    }
  }).catch(function () { el('.qz-intro p').textContent = 'Test se teď nepodařilo načíst. Zkuste to prosím za chvíli.'; });

  var panel = function () { return el({ intro: '.qz-intro', q: '.qz-step', mail: '.qz-form', done: '.qz-done' }[root.dataset.step]); };
  // přechod mezi kroky: starý obsah odjede, karta plynule změní výšku, nový přijede z opačné strany
  function go(step, fill) {
    if (busy) return; busy = true;
    if (G) { G.killTweensOf(root, 'opacity,visibility'); G.set(root, { autoAlpha: 1 }); }
    var from = panel(), h0 = root.offsetHeight;
    var swap = function () {
      fill && fill(); root.dataset.step = step; var to = panel();
      if (!G) { busy = false; return; }
      G.set(root, { height: 'auto' }); var h1 = root.offsetHeight; G.fromTo(root, { height: h0 }, { height: h1, duration: .55, ease: 'expo.inOut', clearProps: 'height' });
      var kids = [].slice.call(to.children).filter(function (c) { return !c.hidden; });
      G.fromTo(kids, { x: 50 * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .75, stagger: .06, ease: 'expo.out', onComplete: function () { busy = false; } });
      if (step === 'q') { var qe = el('.qz-q'); if (window.SplitText) { var sp = SplitText.create(qe, { type: 'words' }); G.from(sp.words, { y: 18, autoAlpha: 0, rotate: 4, stagger: .025, duration: .6, ease: 'back.out(2)', delay: .05 }); } }
    };
    if (!G || !from) return swap();
    G.to([].slice.call(from.children), { x: -40 * dir, autoAlpha: 0, duration: .32, stagger: .03, ease: 'power2.in', onComplete: function () { G.set(from.children, { clearProps: 'all' }); swap(); } });
  }
  function progress(k) {
    var p = k / Q.length; if (G) G.to(el('.qz-bar i'), { scaleX: p, duration: .8, ease: 'expo.out' }); else el('.qz-bar i').style.transform = 'scaleX(' + p + ')';
    els('.qz-dots span').forEach(function (d, j) { var on = j < k, cur = j === k; d.classList.toggle('on', on); d.classList.toggle('cur', cur); if (G && cur) G.fromTo(d, { scale: .4 }, { scale: 1, duration: .6, ease: 'back.out(3)' }); });
  }
  function fillQ() {
    var q = Q[i];
    el('.qz-k').textContent = 'Otázka ' + (i + 1) + ' z ' + Q.length;
    el('.qz-q').textContent = q.text_cs;
    el('.qz-opts').innerHTML = q.quiz_answers.map(function (a, k) {
      return '<button type="button" class="qz-o' + (ans[q.id] === a.id ? ' on' : '') + '" data-a="' + a.id + '"><kbd>' + (k + 1) + '</kbd><span>' + A.esc(a.text_cs) + '</span><i class="qz-rip"></i></button>';
    }).join('');
    el('.qz-back').hidden = i === 0;
  }
  function show(n, d) { dir = d || 1; i = n; progress(i); go('q', fillQ); }
  function pick(o, ev) {
    if (busy) return; ans[Q[i].id] = o.dataset.a; els('.qz-o').forEach(function (x) { x.classList.toggle('on', x === o); });
    if (G) {
      var r = o.getBoundingClientRect(), rip = o.querySelector('.qz-rip'), x = ev && ev.clientX ? ev.clientX - r.left : r.width / 2, y = ev && ev.clientY ? ev.clientY - r.top : r.height / 2;
      G.fromTo(rip, { x: x, y: y, scale: 0, opacity: .5 }, { scale: Math.max(r.width, r.height) / 10, opacity: 0, duration: .7, ease: 'power2.out' });
      G.fromTo(o, { scale: .97 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
      G.to(els('.qz-o').filter(function (x) { return x !== o; }), { autoAlpha: .35, duration: .25 });
    }
    setTimeout(function () {
      if (i + 1 < Q.length) show(i + 1, 1);
      else { progress(Q.length); dir = 1; go('mail', null); setTimeout(function () { el('#qz-email').focus({ preventScroll: true }); }, 700); }
    }, 420);
  }
  root.addEventListener('click', function (e) {
    var o = e.target.closest('.qz-o'), t = e.target.closest('[data-go]');
    if (t && t.dataset.go === 'start' && Q.length) show(0, 1);
    if (t && t.dataset.go === 'back') show(Math.max(0, i - 1), -1);
    if (o) pick(o, e);
  });
  document.addEventListener('keydown', function (e) {   // 1–9 = odpověď, Backspace = zpět
    if (root.dataset.step !== 'q' || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    var n = +e.key; if (n >= 1) { var o = els('.qz-o')[n - 1]; if (o) pick(o); }
    if (e.key === 'Backspace' && i > 0) show(i - 1, -1);
  });
  el('.qz-form').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector('button'), m = f.querySelector('.qz-err');
    if (!/\S+@\S+\.\S+/.test(f.email.value)) { m.textContent = 'Zkontrolujte prosím e-mail.'; if (G) G.fromTo(f.email, { x: -8 }, { x: 0, duration: .6, ease: 'elastic.out(1,.3)' }); return; }
    b.disabled = true; b.textContent = 'Vyhodnocuji…'; m.textContent = '';
    A.post('quiz-submit', {
      email: f.email.value, horse_name: f.horse.value, website: f.website.value,
      answers: Object.keys(ans).map(function (k) { return ans[k]; }), quiz_id: QZ.id,
      consent: f.consent.checked, consent_text: f.querySelector('.qz-c span').textContent, lang: 'cs'
    }).then(function (j) { reveal(j.result || {}, f.email.value, f.horse.value); })
      .catch(function (j) { b.disabled = false; b.textContent = 'Poslat výsledek'; m.textContent = j && j.error === 'limit' ? 'Z tohoto e-mailu už dnes přišlo několik testů, zkuste to prosím zítra.' : 'Zkontrolujte prosím e-mail a zkuste to znovu.'; });
  });
  // výsledek: barevný kruh, jméno typu po písmenech, výbuch teček
  function reveal(res, email, horse) {
    var c = res.color || '#A3492A';
    go('done', function () {
      el('.qz-done').innerHTML = '<div class="qz-res"><span class="qz-res-c" style="background:' + c + '"></span><div class="qz-burst"></div></div>' +
        '<p class="qz-k">' + (horse ? A.esc(horse) + ' – výsledek' : 'Váš výsledek') + '</p><h2 class="qz-dh">' + A.esc(res.name || 'Hotovo') + '</h2>' +
        '<p>Podrobný popis i doporučení jsem právě poslala na <b>' + A.esc(email) + '</b>. Pokud e-mail do pár minut nevidíte, mrkněte i do složky hromadné nebo spam.</p>' +
        '<div class="qz-next"><a class="btn" href="seminare.html">Semináře a termíny</a><a class="u-lnk" href="testy.html">Další testy</a></div>';
    });
    if (!G) return;
    (function wait() { if (!el('.qz-burst') || busy) return setTimeout(wait, 60);
      var ci = el('.qz-res-c'), bu = el('.qz-burst');
      G.fromTo(ci, { scale: 0 }, { scale: 1, duration: 1, ease: 'elastic.out(1,.5)' });
      for (var k = 0; k < 26; k++) { var d = document.createElement('i'); d.style.background = k % 3 ? c : ((T[k % T.length] || {}).color || '#C4892F'); bu.appendChild(d);
        var a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 90;
        G.fromTo(d, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0, opacity: 0, duration: 1.1 + Math.random() * .6, ease: 'expo.out', delay: .15 }); }
      if (window.SplitText) { var sp = SplitText.create(el('.qz-dh'), { type: 'chars' }); G.from(sp.chars, { y: 30, autoAlpha: 0, rotateX: -90, stagger: .03, duration: .7, ease: 'back.out(2)', delay: .3 }); }
      G.to(el('.qz-bar i'), { backgroundColor: c, duration: .6 });
      orbs.forEach(function (o) { G.to(o, { background: c, duration: 1.2 }); });
    })();
  }
})();
