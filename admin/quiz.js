/* Tvůrce online testů: test → výsledky (typy) + otázky s odpověďmi; body za odpověď pro každý výsledek. GSAP + Flip. */
window.HPquiz = (function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = function () { return 'n' + Math.random().toString(36).slice(2, 9); };
  var svg = function (p) { return '<svg viewBox="0 0 24 24">' + p + '</svg>'; };
  var IC = { back: '<path d="M15 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', drag: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
    del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>' };
  var COL = ['#A3492A', '#2D3829', '#C4892F', '#7D8B67', '#5A6C85', '#8C5B3E'];
  var sb, toast, slugify, after, Q, T, QS, del, dirty, el, stats;

  async function open(quiz, o) {
    sb = o.sb; toast = o.toast; slugify = o.slugify; after = o.after; dirty = false; del = { types: [], questions: [], answers: [] };
    var R = await Promise.all([sb.from('quiz_types').select('*').eq('quiz_id', quiz.id).order('sort'), sb.from('quiz_questions').select('*,quiz_answers(*)').eq('quiz_id', quiz.id).order('sort'),
      sb.from('quiz_submissions').select('result_code').eq('quiz_id', quiz.id)]);
    Q = Object.assign({}, quiz); T = (R[0].data || []).map(function (t, i) { return Object.assign({ k: t.id }, t, { color: t.color || COL[i % COL.length] }); });
    QS = (R[1].data || []).map(function (q) { q.k = q.id; q.quiz_answers.sort(function (a, b) { return a.sort - b.sort; }); q.answers = q.quiz_answers.map(function (a) { return Object.assign({ k: a.id }, a); }); delete q.quiz_answers; return q; });
    stats = {}; (R[2].data || []).forEach(function (s) { stats[s.result_code] = (stats[s.result_code] || 0) + 1; });
    el = document.createElement('div'); el.className = 'ed qb'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
    el.innerHTML = '<header class="ed-top"><button class="ic-b" data-a="close" title="Zpět">' + svg(IC.back) + '</button><div class="ed-st"><span class="chip" id="qst"></span><span>Tvůrce testu</span></div><span class="ed-sv" id="qsv"></span>' +
      '<a class="b g" id="qprev" target="_blank">' + svg(IC.eye) + '<span>Otevřít na webu</span></a><button class="b g" data-a="save">Uložit</button><button class="b" data-a="pub">Zveřejnit</button></header>' +
      '<div class="ed-main"><div class="ed-cv"><div class="ed-doc qb-doc"><textarea class="ed-title" rows="1" placeholder="Název testu, např. Jaký typ je Váš kůň?" data-q="title">' + esc(Q.title || '') + '</textarea>' +
      '<textarea class="qb-intro" rows="2" placeholder="Krátký úvod – o čem test je a co člověk dostane" data-q="intro">' + esc(Q.intro || '') + '</textarea>' +
      '<section class="qb-sec"><div class="qb-h"><div><h2>Výsledky</h2><p>Typy, které může test vyhodnotit. Každý má vlastní text, který přijde e-mailem.</p></div><button class="b g" data-a="addt">' + svg(IC.plus) + 'Výsledek</button></div><div class="qb-types" id="qtypes"></div></section>' +
      '<section class="qb-sec"><div class="qb-h"><div><h2>Otázky</h2><p>U každé odpovědi klikáním na barevné štítky nastavíte, kolik bodů dává kterému výsledku (0–3). Vyhraje výsledek s nejvíc body.</p></div></div><div id="qqs"></div>' +
      '<button class="ed-end" data-a="addq">' + svg(IC.plus) + 'Přidat otázku</button></section></div></div>' +
      '<aside class="ed-side"><div class="ed-pn" id="qpn"></div></aside></div>';
    status(); renderTypes(); renderQs(); side(); bind();
    $$('textarea', el).forEach(auto);
    gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: .35 });
    gsap.from('.qb-doc > *, .qt, .qq', { y: 24, opacity: 0, stagger: .04, duration: .8, delay: .1, ease: 'expo.out', clearProps: 'transform,opacity' });
    gsap.from('.ed-side', { x: 40, autoAlpha: 0, duration: .8, delay: .15, ease: 'expo.out', clearProps: 'all' });
  }
  function auto(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  function touch() { dirty = true; $('#qsv', el).textContent = 'Neuložené změny'; }
  function status() {
    var s = $('#qst', el); s.className = 'chip ' + (Q.published ? 'ok' : 'wait'); s.textContent = Q.published ? 'Na webu' : 'Skrytý';
    $('[data-a=pub]', el).textContent = Q.published ? 'Uložit a nechat na webu' : 'Zveřejnit'; $('#qprev', el).href = '../test.html?t=' + encodeURIComponent(Q.slug || '');
  }
  var plain = function (h) { return String(h || '').replace(/<\/p>\s*<p>/g, '\n\n').replace(/<br>/g, '\n').replace(/<\/?p>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); };
  var toHtml = function (t) { return t.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>'; }).join(''); };

  function renderTypes() {
    $('#qtypes', el).innerHTML = T.map(function (t, i) {
      return '<div class="qt" data-k="' + t.k + '" style="--c:' + t.color + '"><div class="qt-top"><label class="qt-c" title="Barva"><input type="color" value="' + t.color + '" data-tc></label><input class="qt-n" value="' + esc(t.name_cs || '') + '" placeholder="Název výsledku" data-tf="name_cs">' +
        '<span class="qt-s" title="Kolikrát vyšel">' + (stats[t.code] || 0) + '×</span><button class="ic-b" data-dt title="Smazat">' + svg(IC.x) + '</button></div>' +
        '<textarea data-tf="result_cs" rows="4" placeholder="Text výsledku – co typ znamená a co doporučujete. Odstavce oddělte prázdným řádkem.">' + esc(plain(t.result_cs)) + '</textarea>' +
        '<input data-tf="cta_url" value="' + esc(t.cta_url || '') + '" placeholder="Odkaz na konci výsledku (nepovinné), např. obchod.html"></div>';
    }).join('') + (T.length ? '' : '<p class="mut qb-empty">Nejdřív přidejte výsledky, např. „Vata“, „Pitta“, „Kapha“.</p>');
    $$('#qtypes textarea', el).forEach(auto);
  }
  function chips(a) {
    return T.map(function (t) { var v = (a.scores || {})[t.code || t.k] || 0;
      return '<button type="button" class="pc' + (v ? ' on' : '') + '" data-pc="' + esc(t.code || t.k) + '" style="--c:' + t.color + '" title="Klikněte pro přidání bodů">' + esc((t.name_cs || '?').split(/[–-]/)[0].trim()) + (v ? '<b>' + v + '</b>' : '') + '</button>'; }).join('');
  }
  function ansHtml(a) { return '<div class="qa" data-k="' + a.k + '"><input value="' + esc(a.text_cs || '') + '" placeholder="Odpověď" data-af><div class="qa-pc">' + chips(a) + '</div><button class="ic-b" data-da title="Odebrat odpověď">' + svg(IC.x) + '</button></div>'; }
  function qHtml(q, i) {
    return '<div class="qq" data-k="' + q.k + '" data-flip-id="' + q.k + '"><div class="qq-h"><span class="qn">' + (i + 1) + '</span><textarea rows="1" placeholder="Otázka" data-qf>' + esc(q.text_cs || '') + '</textarea>' +
      '<div class="qq-t"><button class="ic-b qq-drag" draggable="true" title="Přetáhnout">' + svg(IC.drag) + '</button><button class="ic-b" data-dupq title="Duplikovat">' + svg(IC.dup) + '</button><button class="ic-b" data-dq title="Smazat">' + svg(IC.del) + '</button></div></div>' +
      '<div class="qq-a">' + q.answers.map(ansHtml).join('') + '</div><button class="lnk qq-add" data-aa>+ Přidat odpověď</button></div>';
  }
  function renderQs(flip) { var st = flip && Flip.getState($$('.qq', el)); $('#qqs', el).innerHTML = QS.map(qHtml).join('') || '<p class="mut qb-empty">Zatím žádné otázky.</p>'; $$('#qqs textarea', el).forEach(auto); if (st) Flip.from(st, { duration: .5, ease: 'power3.inOut' }); }
  function side() {
    var tot = Object.values(stats).reduce(function (s, v) { return s + v; }, 0);
    $('#qpn', el).innerHTML = '<h4>Nastavení testu</h4><label class="sw"><input type="checkbox" data-qs="published"' + (Q.published ? ' checked' : '') + '><i></i>Zobrazit na webu</label>' +
      '<label class="opt"><span>Adresa testu</span><input data-qs="slug" value="' + esc(Q.slug || '') + '"></label>' +
      '<div class="opt"><span>Obrázek</span><label class="ed-cov" id="qcov"' + (Q.cover_path ? ' style="background-image:url(' + HPblocks.media(Q.cover_path) + ')"' : '') + '>' + (Q.cover_path ? '' : 'Klikněte a nahrajte') + '<input type="file" accept="image/*" data-qcov></label></div>' +
      '<label class="opt"><span>Úvodní věta e-mailu s výsledkem</span><textarea data-qs="email_intro" style="min-height:70px" placeholder="Děkuji, že jste si udělali čas na test. Tady je výsledek:">' + esc(Q.email_intro || '') + '</textarea></label>' +
      '<h4 style="margin-top:8px">Statistika</h4><p class="mut" style="margin:0;font-size:.88rem" id="qcount"></p>' +
      (tot ? '<div class="bars">' + T.map(function (t) { var v = stats[t.code] || 0; return '<div class="bar"><div class="bar-t"><span>' + esc(t.name_cs) + '</span><b>' + v + '</b></div><div class="bar-tr"><div class="bar-fl" style="width:' + (v / tot * 100) + '%;background:' + t.color + '"></div></div></div>'; }).join('') + '</div>' : '') +
      '<h4 style="margin-top:8px">Kontrola</h4><div id="qchk"></div>' +
      (Q.id ? '<div class="chips"><button type="button" data-a="delq" style="color:#B33A2A">Smazat celý test</button></div>' : '');
    check(); gsap.from($$('.bar-fl', el), { scaleX: 0, duration: 1.1, stagger: .08 });
  }
  function check() {   // upozornění na chyby v testu
    var w = [];
    if (T.length < 2) w.push('Přidejte alespoň 2 výsledky.');
    if (!QS.length) w.push('Přidejte otázky.');
    QS.forEach(function (q, i) { if (q.answers.length < 2) w.push('Otázka ' + (i + 1) + ' má méně než 2 odpovědi.');
      q.answers.forEach(function (a) { if (!Object.values(a.scores || {}).some(Boolean)) w.push('Otázka ' + (i + 1) + ': odpověď „' + (a.text_cs || '…') + '“ nedává body žádnému výsledku.'); }); });
    T.forEach(function (t) { if (!plain(t.result_cs).trim()) w.push('Výsledek „' + (t.name_cs || '?') + '“ nemá text.'); });
    var qc = $('#qcount', el); if (qc) qc.textContent = Object.values(stats).reduce(function (s, v) { return s + v; }, 0) + '× vyplněno · ' + QS.length + ' otázek · ' + T.length + ' výsledků';
    var c = $('#qchk', el); if (c) c.innerHTML = w.length ? '<ul class="qchk">' + w.slice(0, 8).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="qok">✓ Test je připravený</p>';
    return w;
  }
  var findQ = function (n) { var k = n.closest('.qq').dataset.k; return QS.find(function (q) { return q.k === k; }); };
  var findA = function (n) { var q = findQ(n), k = n.closest('.qa').dataset.k; return q.answers.find(function (a) { return a.k === k; }); };
  var findT = function (n) { var k = n.closest('.qt').dataset.k; return T.find(function (t) { return t.k === k; }); };

  function bind() {
    el.addEventListener('input', function (e) {
      var t = e.target, d = t.dataset; if (t.tagName === 'TEXTAREA') auto(t);
      if (d.q) Q[d.q] = t.value;
      else if (d.qs) Q[d.qs] = t.type === 'checkbox' ? t.checked : t.value;
      else if (d.tf) { var ty = findT(t); ty[d.tf] = d.tf === 'result_cs' ? toHtml(t.value) : t.value; if (d.tf === 'name_cs') { $$('[data-pc="' + (ty.code || ty.k) + '"]', el).forEach(function (b) { b.firstChild.textContent = (t.value || '?').split(/[–-]/)[0].trim(); }); } }
      else if (d.tc !== undefined) { var ty2 = findT(t); ty2.color = t.value; t.closest('.qt').style.setProperty('--c', t.value); $$('[data-pc="' + (ty2.code || ty2.k) + '"]', el).forEach(function (b) { b.style.setProperty('--c', t.value); }); }
      else if (d.qf !== undefined) findQ(t).text_cs = t.value;
      else if (d.af !== undefined) findA(t).text_cs = t.value;
      else return;
      touch(); if (d.qs === 'published') status(); clearTimeout(el._c); el._c = setTimeout(check, 400);
    });
    el.addEventListener('change', async function (e) {
      if (!e.target.matches('[data-qcov]')) return; var f = e.target.files[0]; if (!f) return;
      var path = 'quiz/' + Date.now() + '-' + slugify(f.name.replace(/\.[^.]+$/, '')) + '.' + f.name.split('.').pop().toLowerCase();
      var r = await sb.storage.from('media').upload(path, f, { contentType: f.type }); if (r.error) return toast(r.error.message, true);
      Q.cover_path = path; touch(); side();
    });
    el.addEventListener('click', async function (e) {
      var a = e.target.closest('[data-a]'), act = a && a.dataset.a;
      if (act === 'close') return close();
      if (act === 'save') return save(false);
      if (act === 'pub') return save(true);
      if (act === 'delq') { if (!confirm('Smazat celý test i s otázkami a výsledky?')) return; var r = await sb.from('quizzes').delete().eq('id', Q.id); if (r.error) return toast(r.error.message, true); dirty = false; toast('Test smazán'); return close(); }
      if (act === 'addt') { var t = { k: uid(), name_cs: '', result_cs: '', color: COL[T.length % COL.length], isNew: true }; t.code = t.k; T.push(t); renderTypes(); renderQs(); touch(); check();
        var n = $('.qt[data-k="' + t.k + '"]', el); gsap.from(n, { y: 20, scale: .96, opacity: 0, duration: .6, ease: 'back.out(1.5)' }); $('.qt-n', n).focus(); return; }
      if (act === 'addq') { var q = { k: uid(), text_cs: '', answers: [{ k: uid(), text_cs: '', scores: {} }, { k: uid(), text_cs: '', scores: {} }], isNew: true }; QS.push(q); renderQs(); touch(); check();
        var qn = $('.qq[data-k="' + q.k + '"]', el); gsap.from(qn, { y: 24, opacity: 0, duration: .6, ease: 'expo.out' }); $('textarea', qn).focus(); return; }
      if (e.target.closest('[data-dt]')) { var ty = findT(e.target); if (!confirm('Smazat výsledek „' + (ty.name_cs || '') + '“? Odeberou se i jeho body z odpovědí.')) return;
        var n2 = e.target.closest('.qt'); gsap.to(n2, { scale: .9, opacity: 0, duration: .3, onComplete: function () { T.splice(T.indexOf(ty), 1); if (ty.id) del.types.push(ty.id);
          QS.forEach(function (q) { q.answers.forEach(function (a) { if (a.scores) delete a.scores[ty.code]; }); }); renderTypes(); renderQs(); touch(); check(); } }); return; }
      var pc = e.target.closest('[data-pc]');
      if (pc) { var an = findA(pc); an.scores = an.scores || {}; var v = ((an.scores[pc.dataset.pc] || 0) + 1) % 4; if (v) an.scores[pc.dataset.pc] = v; else delete an.scores[pc.dataset.pc];
        pc.classList.toggle('on', !!v); var bdg = $('b', pc); if (v) { if (!bdg) { bdg = document.createElement('b'); pc.appendChild(bdg); } bdg.textContent = v; } else if (bdg) bdg.remove();
        gsap.fromTo(pc, { scale: .86 }, { scale: 1, duration: .45, ease: 'back.out(3)' }); touch(); clearTimeout(el._c); el._c = setTimeout(check, 300); return; }
      if (e.target.closest('[data-aa]')) { var q2 = findQ(e.target), na = { k: uid(), text_cs: '', scores: {}, isNew: true }; q2.answers.push(na); var box = $('.qq[data-k="' + q2.k + '"] .qq-a', el);
        box.insertAdjacentHTML('beforeend', ansHtml(na)); var ln = box.lastElementChild; gsap.from(ln, { y: 10, opacity: 0, duration: .4 }); $('input', ln).focus(); touch(); check(); return; }
      if (e.target.closest('[data-da]')) { var q3 = findQ(e.target), a3 = findA(e.target), row = e.target.closest('.qa');
        gsap.to(row, { height: 0, opacity: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: .3, onComplete: function () { row.remove(); q3.answers.splice(q3.answers.indexOf(a3), 1); if (a3.id) del.answers.push(a3.id); touch(); check(); } }); return; }
      if (e.target.closest('[data-dq]')) { var q4 = findQ(e.target); if ((q4.text_cs || q4.answers.some(function (x) { return x.text_cs; })) && !confirm('Smazat otázku?')) return;
        var qn4 = e.target.closest('.qq'); gsap.to(qn4, { height: 0, opacity: 0, marginBottom: 0, duration: .35, onComplete: function () { QS.splice(QS.indexOf(q4), 1); if (q4.id) del.questions.push(q4.id); renderQs(); touch(); check(); side(); } }); return; }
      if (e.target.closest('[data-dupq]')) { var q5 = findQ(e.target), c = { k: uid(), isNew: true, text_cs: q5.text_cs, answers: q5.answers.map(function (x) { return { k: uid(), isNew: true, text_cs: x.text_cs, scores: Object.assign({}, x.scores) }; }) };
        QS.splice(QS.indexOf(q5) + 1, 0, c); renderQs(true); touch(); return; }
    });
    // přetahování otázek
    var dragK = null;
    el.addEventListener('dragstart', function (e) { var h = e.target.closest && e.target.closest('.qq-drag'); if (!h) return; var n = h.closest('.qq'); dragK = n.dataset.k; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'q'); e.dataTransfer.setDragImage(n, 30, 20); setTimeout(function () { n.classList.add('dragging'); }, 0); });
    el.addEventListener('dragover', function (e) { if (!dragK) return; e.preventDefault(); var over = e.target.closest && e.target.closest('.qq'); if (!over || over.dataset.k === dragK) return;
      var r = over.getBoundingClientRect(), from = QS.findIndex(function (q) { return q.k === dragK; }), to = QS.findIndex(function (q) { return q.k === over.dataset.k; }) + (e.clientY > r.top + r.height / 2 ? 1 : 0);
      if (to > from) to--; if (to === from) return; var q = QS.splice(from, 1)[0]; QS.splice(to, 0, q); renderQs(true); var n = $('.qq[data-k="' + dragK + '"]', el); n && n.classList.add('dragging'); touch(); });
    el.addEventListener('dragend', function () { dragK = null; $$('.dragging', el).forEach(function (n) { n.classList.remove('dragging'); }); });
    el.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(null); }
      if (e.key === 'Enter' && e.target.matches('[data-af]')) { e.preventDefault(); var b = e.target.closest('.qq').querySelector('[data-aa]'); b.click(); } });
  }

  async function save(publish) {
    if (!(Q.title || '').trim()) { toast('Doplňte název testu', true); return; }
    if (publish === true) { var w = check(); if (w.length && !confirm('Test ještě není úplný:\n\n• ' + w.slice(0, 5).join('\n• ') + '\n\nPřesto zveřejnit?')) return; Q.published = true; }
    $('#qsv', el).textContent = 'Ukládám…';
    try {
      var rec = { title: Q.title.trim(), intro: (Q.intro || '').trim() || null, slug: (Q.slug || '').trim() || slugify(Q.title), cover_path: Q.cover_path || null, email_intro: (Q.email_intro || '').trim() || null, published: !!Q.published, updated_at: new Date().toISOString() };
      var r = Q.id ? await sb.from('quizzes').update(rec).eq('id', Q.id).select().single() : await sb.from('quizzes').insert(rec).select().single();
      if (r.error) throw r.error; Object.assign(Q, r.data);
      for (var id of del.answers) await chk(sb.from('quiz_answers').delete().eq('id', id));
      for (id of del.questions) await chk(sb.from('quiz_questions').delete().eq('id', id));
      for (id of del.types) await chk(sb.from('quiz_types').delete().eq('id', id));
      del = { types: [], questions: [], answers: [] };
      // nové výsledky dostanou trvalý kód (slug z názvu); body v odpovědích se přemapují
      var used = T.filter(function (t) { return !t.isNew; }).map(function (t) { return t.code; });
      for (var i = 0; i < T.length; i++) {
        var t = T[i];
        if (t.isNew) { var base = slugify(t.name_cs || 'vysledek') || 'vysledek', c = base, n = 2; while (used.indexOf(c) > -1) c = base + '-' + n++; used.push(c);
          QS.forEach(function (q) { q.answers.forEach(function (a) { if (a.scores && a.scores[t.code] !== undefined) { a.scores[c] = a.scores[t.code]; delete a.scores[t.code]; } }); }); t.code = c; }
        var tr = { quiz_id: Q.id, code: t.code, name_cs: t.name_cs || 'Výsledek', result_cs: t.result_cs || '', cta_url: (t.cta_url || '').trim() || null, color: t.color, sort: i };
        var x = !t.id ? await chk(sb.from('quiz_types').insert(tr).select().single()) : await chk(sb.from('quiz_types').update(tr).eq('id', t.id).select().single());
        Object.assign(t, x, { isNew: false });
      }
      for (i = 0; i < QS.length; i++) {
        var q = QS[i], qr = { quiz_id: Q.id, text_cs: (q.text_cs || '').trim() || 'Otázka', sort: i + 1 };
        var y = !q.id ? await chk(sb.from('quiz_questions').insert(qr).select().single()) : await chk(sb.from('quiz_questions').update(qr).eq('id', q.id).select().single());
        q.id = y.id; q.isNew = false;
        for (var j = 0; j < q.answers.length; j++) {
          var a = q.answers[j], ar = { question_id: q.id, text_cs: (a.text_cs || '').trim() || '…', scores: a.scores || {}, sort: j + 1 };
          var z = !a.id ? await chk(sb.from('quiz_answers').insert(ar).select().single()) : await chk(sb.from('quiz_answers').update(ar).eq('id', a.id).select().single());
          a.id = z.id; a.isNew = false;
        }
      }
      dirty = false; $('#qsv', el).textContent = 'Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); status(); side();
      toast(publish === true ? 'Test je na webu' : 'Test uložen');
    } catch (err) { $('#qsv', el).textContent = 'Neuloženo'; toast(/duplicate|unique/.test(err.message || '') ? 'Test se stejnou adresou už existuje – změňte adresu' : (err.message || 'Chyba'), true); }
  }
  async function chk(p) { var r = await p; if (r.error) throw r.error; return r.data; }
  function close() {
    if (dirty && !confirm('Máte neuložené změny. Opravdu odejít?')) return;
    gsap.to(el, { autoAlpha: 0, duration: .3, onComplete: function () { el.remove(); document.body.style.overflow = ''; after && after(); } });
  }
  return { open: open };
})();
