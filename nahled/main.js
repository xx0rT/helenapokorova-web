/* MVDr. Helena Pokorová – náhled v4. Veškerý pohyb řídí GSAP (CSS transitions jsou vypnuté).
   Animuje se transform/opacity a stroke kreseb – nic nepřekresluje celou obrazovku. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, page = document.body.className.replace('p-', '');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
CustomEase.create('out', '0.16,1,0.3,1'); CustomEase.create('io', '0.7,0,0.25,1');
gsap.defaults({ ease: 'out', duration: 1 });
ScrollTrigger.config({ ignoreMobileResize: true });
if (RM) gsap.globalTimeline.timeScale(50);

/* ---------- přechod stránek ---------- */
const trp = $('.tr-p'), trm = $('.tr-mk');
const arriving = root.classList.contains('tr-in'), D0 = arriving ? .5 : .1;
if (arriving) {
  gsap.set(trp, { yPercent: 0, y: 0 }); gsap.set(trm, { opacity: 1 }); root.classList.remove('tr-in');
  gsap.timeline().to(trm, { opacity: 0, y: -10, duration: .3, ease: 'power2.in' }).to(trp, { yPercent: -101, duration: .8, ease: 'io' }, .05);
} else gsap.set(trp, { yPercent: 101, y: 0 });
const pre = new Set();
$$('a[href$=".html"],a[href*=".html#"]').forEach(a => {
  const u = new URL(a.href, location.href);
  a.addEventListener('pointerenter', () => { if (pre.has(u.pathname) || u.pathname === location.pathname) return; pre.add(u.pathname);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.pathname; document.head.appendChild(l); }, { passive: true });
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || a.target || RM || u.origin !== location.origin) return;
    if (u.pathname === location.pathname) { if (!u.hash) e.preventDefault(); return; }
    e.preventDefault(); try { sessionStorage.setItem('tr', '1') } catch (x) {}
    if (root.classList.contains('nm-open')) toggleMenu(false);
    gsap.timeline({ onComplete: () => location.href = a.href }).set('.tr', { pointerEvents: 'auto' })
      .fromTo(trp, { yPercent: 101 }, { yPercent: 0, duration: .55, ease: 'io' })
      .fromTo(trm, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .3 }, .3);
  });
});
addEventListener('pageshow', e => { if (e.persisted) { gsap.set(trp, { yPercent: 101 }); gsap.set(trm, { opacity: 0 }); gsap.set('.tr', { pointerEvents: 'none' }); } });

/* ---------- navbar ---------- */
const nb = $('#nb');
let lastY = scrollY, ticking = false, solid = false, hid = false;
const setBar = () => { const y = scrollY, s = y > 30;
  if (s !== solid) { solid = s; gsap.to(nb, { backgroundColor: s ? 'rgba(236,228,211,.96)' : 'rgba(236,228,211,0)', boxShadow: s ? '0 1px 0 rgba(34,38,28,.16)' : '0 1px 0 rgba(34,38,28,0)', duration: .35, ease: 'power1.out' }); }
  const h = !root.classList.contains('nm-open') && !openDd && y > lastY && y > 400;
  if (h !== hid && (h || y < lastY || y < 400)) { hid = h; gsap.to(nb, { yPercent: h ? -101 : 0, duration: .55, ease: 'io' }); }
  lastY = y; ticking = false; };
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(setBar); } }, { passive: true });
gsap.set(nb, { backgroundColor: 'rgba(236,228,211,0)' });

/* ručně tažená linka pod položkami */
$$('.nb-l').forEach(a => { const p = $('.nb-u path', a); if (a.hasAttribute('aria-current')) return;
  a.addEventListener('mouseenter', () => gsap.to(p, { strokeDashoffset: 0, duration: .5, ease: 'power2.out', overwrite: true }));
  a.addEventListener('mouseleave', () => { if (a.getAttribute('aria-expanded') !== 'true') gsap.to(p, { strokeDashoffset: 1, duration: .35, ease: 'power2.in', overwrite: true }); }); });

let openDd = null, ddT;
const panel = id => $('#nbp-' + id), trig = id => $(`.nb-l[data-dd="${id}"]`);
const line = (id, on) => { const t = trig(id); if (!t || t.hasAttribute('aria-current')) return; gsap.to($('.nb-u path', t), { strokeDashoffset: on ? 0 : 1, duration: .4, overwrite: true }); };
function ddShow(id) {
  if (openDd === id) return; ddHide(true); const p = panel(id); if (!p) return; openDd = id; const t = trig(id); t.setAttribute('aria-expanded', 'true'); p.hidden = false; line(id, true);
  if (p.classList.contains('nbp-sm')) { const r = t.getBoundingClientRect(), nr = nb.getBoundingClientRect(); p.style.left = Math.max(16, Math.min(r.left - nr.left - 14, nr.width - p.offsetWidth - 16)) + 'px'; }   /* 17.12.: malé panely pod svou položkou */
  gsap.to($('.nb-car', t), { rotate: 180, duration: .4 });
  gsap.fromTo(p, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: .45, overwrite: true });
  gsap.fromTo($$('.nbp-r, .nbp-a, .nbp-ft', p), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .5, stagger: .02, delay: .06, overwrite: true });
}
function ddHide(quick) {
  if (!openDd) return; const id = openDd, p = panel(id), t = trig(id); t.setAttribute('aria-expanded', 'false'); openDd = null; line(id, false);
  gsap.to($('.nb-car', t), { rotate: 0, duration: .3 });
  gsap.to(p, { autoAlpha: 0, y: -8, duration: quick ? .15 : .3, overwrite: true, onComplete: () => { if (openDd !== id) p.hidden = true; } });
}
$$('.nb-l').forEach(a => {
  a.addEventListener('mouseenter', () => { clearTimeout(ddT); a.dataset.dd ? ddShow(a.dataset.dd) : ddHide(); });
  a.addEventListener('focus', () => { a.dataset.dd ? ddShow(a.dataset.dd) : ddHide(); });
});
nb.addEventListener('mouseleave', () => { ddT = setTimeout(() => ddHide(), 200); });
nb.addEventListener('mouseenter', () => clearTimeout(ddT));
addEventListener('keydown', e => { if (e.key === 'Escape') { ddHide(); if (root.classList.contains('nm-open')) toggleMenu(false); } });
document.addEventListener('focusin', e => { if (openDd && !nb.contains(e.target)) ddHide(); });
const nbimg = $('#nbpimg');
/* 26.12.: náhledové fotky k menu se ukazují jen pod myší → na dotyku je nestahovat, jinak až po načtení stránky */
function preImg(u) { if (!matchMedia('(hover:hover)').matches) return; const f = () => setTimeout(() => { new Image().src = u; }, 1500); document.readyState === 'complete' ? f() : addEventListener('load', f, { once: true }); }
$$('.nbp-r').forEach(r => { preImg(r.dataset.img);
  r.addEventListener('mouseenter', () => { if (nbimg.getAttribute('src') === r.dataset.img) return;
    gsap.to(nbimg, { opacity: 0, duration: .15, overwrite: true, onComplete: () => { nbimg.src = r.dataset.img; gsap.fromTo(nbimg, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: .5 }); } }); }); });

/* mobilní menu */
const nm = $('#nm'), nbb = $('#nbb');
const mtl = gsap.timeline({ paused: true, defaults: { ease: 'io' } }).set(nm, { visibility: 'visible' })
  .to(nm, { yPercent: 101, duration: .7 })
  .to('.nb-bgl i:first-child', { y: 4.25, rotate: 45, duration: .45 }, 0).to('.nb-bgl i:last-child', { y: -4.25, rotate: -45, duration: .45 }, 0)
  .from('.nm-list a', { yPercent: 60, opacity: 0, stagger: .05, duration: .7, ease: 'out' }, .3)
  .from('.nm-d, .nm-c', { opacity: 0, y: 16, stagger: .06, duration: .5, ease: 'out' }, .5)
  .from('.nm-horse', { opacity: 0, x: 40, duration: 1, ease: 'out' }, .4);
function toggleMenu(o) { root.classList.toggle('nm-open', o); nbb.setAttribute('aria-expanded', o); nm.setAttribute('aria-hidden', !o); $('.nb-bgt').textContent = o ? 'Zavřít' : 'Menu';
  document.body.style.overflow = o ? 'hidden' : ''; if (o) gsap.to(nb, { yPercent: 0, backgroundColor: 'rgba(236,228,211,0)', boxShadow: 'none', duration: .3 }); else { solid = !solid; setBar(); }
  o ? mtl.timeScale(1).play() : mtl.timeScale(1.6).reverse(); }
nbb.addEventListener('click', () => toggleMenu(!root.classList.contains('nm-open')));

/* ---------- mikrointerakce (GSAP místo CSS transitions) ---------- */
function hovers() {
  if (!FINE) return;
  const pair = (el, on, off) => { el.addEventListener('mouseenter', on); el.addEventListener('mouseleave', off); };
  $$('.btn').forEach(b => { const f = document.createElement('span'); f.className = 'btn-f'; f.setAttribute('aria-hidden', 'true'); b.prepend(f);
    pair(b, () => gsap.to(f, { scale: 1.05, duration: .5, overwrite: true }), () => gsap.to(f, { scale: 0, duration: .4, overwrite: true })); });
  $$('.u-lnk, .fo-mail, .kt-mail').forEach(l => { const ic = $('.ic', l);
    pair(l, () => { gsap.to(l, { backgroundSize: '32% 1.5px', duration: .5, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 4, duration: .4 }); },
      () => { gsap.to(l, { backgroundSize: '100% 1.5px', duration: .5, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 0, duration: .4 }); }); });
  const shift = (sel, inner, x = 10) => $$(sel).forEach(r => { const n = $(inner, r), ic = $(':scope > .ic, .ic', r);
    pair(r, () => { gsap.to(n, { x, color: '#A3492A', duration: .45, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 4, duration: .4 }); },
      () => { gsap.to(n, { x: 0, color: '', duration: .45, overwrite: 'auto' }); if (ic) gsap.to(ic, { x: 0, duration: .4 }); }); });
  shift('.u-tr', '.u-tr-n'); shift('.ab-m', '.ab-mn'); shift('.bg-r', '.bg-t h2', 8); shift('.se-rh', '.se-n', 8);
  $$('.nbp-r, .nbp-a').forEach(r => { const n = $('.nbp-n', r); pair(r, () => gsap.to(n, { x: 4, duration: .4 }), () => gsap.to(n, { x: 0, duration: .4 })); });
  $$('.u-bp, .u-lek, .bg-r, .at-next > a, .se-rv').forEach(c => { const i = $('img', c); if (i) pair(c, () => gsap.to(i, { scale: 1.05, duration: .9, overwrite: 'auto' }), () => gsap.to(i, { scale: 1, duration: .9, overwrite: 'auto' })); });
  $$('.fo-tel, .kt-tel, .nb-tel').forEach(t => pair(t, () => gsap.to(t, { color: t.closest('.fo') ? '#D08A62' : '#A3492A', duration: .3 }), () => gsap.to(t, { color: '', duration: .3 })));
  $$('.nb-cta').forEach(t => pair(t, () => gsap.to(t, { backgroundColor: '#A3492A', duration: .35 }), () => gsap.to(t, { backgroundColor: '#22261C', duration: .35 })));
  $$('.fo-col a').forEach(t => pair(t, () => gsap.to(t, { color: '#F6F1E6', x: 3, duration: .3 }), () => gsap.to(t, { color: '', x: 0, duration: .3 })));
}
/* fotka, která jede za kurzorem nad řádky */
function follow(rowSel, figSel) {
  const f = $(figSel); if (!FINE || !f || /[?&]hpedit=/.test(location.search)) return; const fi = $('img', f);
  const fx = gsap.quickTo(f, 'x', { duration: .55 }), fy = gsap.quickTo(f, 'y', { duration: .55 }); gsap.set(f, { scale: .9 });
  $$(rowSel).forEach(r => { preImg(r.dataset.img);
    r.addEventListener('mouseenter', e => { fi.src = r.dataset.img; gsap.set(f, { x: e.clientX + 24, y: e.clientY - 150 }); gsap.to(f, { autoAlpha: 1, scale: 1, rotate: -2, duration: .45, overwrite: 'auto' }); });
    r.addEventListener('mouseleave', () => gsap.to(f, { autoAlpha: 0, scale: .9, rotate: 0, duration: .35, overwrite: 'auto' }));
    r.addEventListener('mousemove', e => { fx(e.clientX + 24); fy(e.clientY - 150); }, { passive: true }); });
}

/* ---------- pomocníci ---------- */
const lines = el => SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 105, stagger: .08, duration: 1.05, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }) });
function heroWords(sel, d = 0) { const h = $(sel); if (!h) return;
  SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 108, stagger: .09, duration: 1.15, delay: D0 + d }) }); }
const rise = (sel, opt = {}) => ScrollTrigger.batch(sel, { start: 'top 90%', once: true, onEnter: b => gsap.from(b, { y: 36, opacity: 0, stagger: .09, duration: .9, ...opt }) });
const photoIn = (sel, d = 0) => { $$(sel).forEach((f, i) => { gsap.from(f, { y: 50, opacity: 0, duration: 1.2, delay: D0 + d + i * .1 }); const im = $('img', f); if (im) gsap.from(im, { scale: 1.12, duration: 1.8, delay: D0 + d + i * .1 }); }); };
const draw = (paths, opt) => { paths.forEach(p => { const L = p.getTotalLength(); gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); }); return gsap.to(paths, { strokeDashoffset: 0, ...opt }); };
const mm = gsap.matchMedia();

const PG = {};
PG.index = () => {
  heroWords('.u-h1');
  gsap.from('.u-lede, .hp-sig, .u-act, .u-facts > div', { y: 22, opacity: 0, stagger: .07, duration: .9, delay: D0 + .35 });
  rise('.hp-card', { y: 30 });
  photoIn('.u-ph1'); gsap.from('.u-ph2', { y: 80, opacity: 0, duration: 1.3, delay: D0 + .2 });
  mm.add('(min-width: 901px)', () => { gsap.to('.u-ph2', { yPercent: -16, ease: 'none', scrollTrigger: { trigger: '.u-hero', start: 'top top', end: 'bottom top', scrub: true } }); });
  /* anatomická tabule */
  const paths = $$('.u-horse path');
  const tw = draw(paths, { duration: 2.4, ease: 'power2.inOut', stagger: { amount: .9 }, paused: true });
  ScrollTrigger.create({ trigger: '.u-plate', start: 'top 75%', once: true, onEnter: () => tw.play() });
  const steps = $$('.u-st'), spots = $$('.u-spot'); let cur = -1;
  const spot = (s, on) => { gsap.to($('i', s), { scale: on ? 1 : 0, duration: on ? .5 : .3, ease: on ? 'back.out(2)' : 'power2.in', overwrite: true }); gsap.to($('b', s), { opacity: on ? 1 : 0, y: on ? 0 : 6, duration: .4, overwrite: true }); };
  const act = i => { if (i === cur) return; cur = i; steps.forEach((s, k) => { s.classList.toggle('on', k === i); gsap.to(s, { opacity: k === i ? 1 : .32, duration: .5, overwrite: true }); });
    const on = (steps[i]?.dataset.spots || '').split('|'); spots.forEach(s => spot(s, on.includes(s.dataset.k))); };
  const HPEDIT = /[?&]hpedit=/.test(location.search);   /* v editoru nepřipínat: zůstalo by po tom prázdné místo (Helena 28. 12.) */
  if (!HPEDIT) mm.add('(min-width: 901px)', () => { const pl = $('.u-plate'); pl.classList.add('pinned'); cur = -1; act(0);
    const st = ScrollTrigger.create({ trigger: pl, start: 'center center', end: '+=' + steps.length * 320, pin: true, anticipatePin: 1, onUpdate: s => act(Math.min(steps.length - 1, Math.floor(s.progress * steps.length))) });
    return () => { pl.classList.remove('pinned'); st.kill(); gsap.set(steps, { opacity: 1 }); }; });
  mm.add('(max-width: 900px)', () => { ScrollTrigger.create({ trigger: '.u-plate', start: 'top 70%', once: true, onEnter: () => spots.forEach((s, k) => gsap.to($('i', s), { scale: 1, duration: .5, delay: 1 + k * .08, ease: 'back.out(2)' })) }); rise('.u-st');
    /* mobil: ťuknutí na číslo na koni nebo na řádek seznamu zvýrazní obojí */
    const leg = $$('.u-legend li'), pick = k => { spots.forEach(s => s.classList.toggle('on', s.dataset.k === k)); leg.forEach(l => l.classList.toggle('on', l.dataset.k === k)); };
    const tap = e => { const k = e.currentTarget.dataset.k; pick(e.currentTarget.classList.contains('on') ? null : k); };
    spots.concat(leg).forEach(x => x.addEventListener('click', tap));
    return () => { spots.concat(leg).forEach(x => x.removeEventListener('click', tap)); pick(null); }; });
  rise('.u-tt li', { y: 24 }); follow('.u-tr', '.u-tt-f');
  gsap.from('.u-story-f', { y: 60, opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.u-story', start: 'top 75%', once: true } });
  gsap.fromTo('.u-story-f img', { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.u-story', start: 'top bottom', end: 'bottom top', scrub: true } });
  rise('.u-cred li', { x: 24, y: 0 });
  SplitText.create('.u-credo p', { type: 'words', onSplit: s => gsap.fromTo(s.words, { opacity: .18 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.u-credo', start: 'top 80%', end: 'bottom 55%', scrub: true } }) });
  rise('.u-lek');
  gsap.from('.u-voice-f', { y: 50, opacity: 0, duration: 1.2, scrollTrigger: { trigger: '.u-voice', start: 'top 75%', once: true } });
  rise('.u-q, .u-q2, .u-voice-a'); rise('.u-bp', { y: 50 });
};

PG.chiropraxe = () => {
  heroWords('.cx-title');
  gsap.from('.cx-ht .lede, .cx-price, .cx-ht .u-act', { y: 24, opacity: 0, stagger: .08, duration: .9, delay: D0 + .35 });
  photoIn('.cx-hv figure', .1);
  { const b = $('.cx-pr b'), o = { v: 0 }; gsap.to(o, { v: 2000, duration: 1.6, delay: D0 + .5, ease: 'power3.out', onUpdate: () => b.textContent = Math.round(o.v).toLocaleString('cs-CZ') + ' Kč' }); }
  /* kroky ošetření: vodorovná dráha připnutá ke scrollu */
  const track = $('.cx-track');
  mm.add('(min-width: 901px)', () => {
    const run = gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '.cx-run', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true } });
    $$('.cx-p').forEach(p => { gsap.from($('.cx-n', p), { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: run, start: 'left 85%', end: 'left 45%', scrub: true } });
      gsap.fromTo($('img', p), { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: run, start: 'left right', end: 'right left', scrub: true } }); });
  });
  mm.add('(max-width: 900px)', () => rise('.cx-p', { y: 50 }));
  const ql = draw($$('.cx-qline path'), { duration: 1.6, ease: 'power2.inOut', paused: true });
  ScrollTrigger.create({ trigger: '.cx-q', start: 'top 75%', once: true, onEnter: () => ql.play() });
  SplitText.create('.cx-q blockquote p', { type: 'words', onSplit: s => gsap.from(s.words, { opacity: 0, y: 14, stagger: .03, duration: .7, scrollTrigger: { trigger: '.cx-q', start: 'top 70%', once: true } }) });
  rise('.cx-qs, .cx-q .u-lnk');
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.cx-fb', start: 'top 70%', once: true } });
  tl.from('.cx-phone', { y: 70, rotate: 4, opacity: 0, duration: 1.1 }).from('.cx-ph-top', { opacity: 0, duration: .4 }, .4);
  $$('.cx-bub').forEach((b, i) => tl.from(b, { scale: .7, opacity: 0, transformOrigin: '0% 100%', duration: .45, ease: 'back.out(2)' }, .7 + i * .65));
  rise('.cx-fbt > *');
};

PG.seminare = () => {
  heroWords('.se-ht .h1'); gsap.from('.se-ht .lede', { y: 24, opacity: 0, duration: .9, delay: D0 + .4 });
  gsap.from('.se-note > *', { y: 20, opacity: 0, stagger: .08, duration: .8, delay: D0 + .55 });
  photoIn('.se-hv figure', .1);
  rise('.se-r', { y: 24 });
  /* program: rozbalovací řádky */
  $$('.se-rh').forEach(b => b.addEventListener('click', () => { const r = b.closest('.se-r'), body = $('.se-rb', r), o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', o); gsap.to($('.se-pl', b), { rotate: o ? 45 : 0, duration: .45 });
    gsap.to(body, { height: o ? 'auto' : 0, duration: o ? .7 : .5, ease: 'io', onComplete: () => ScrollTrigger.refresh() });
    if (o) gsap.from($$('.se-rbi > *', r), { y: 20, opacity: 0, stagger: .08, duration: .7, delay: .15 }); }));
  /* filtr: Flip přeskládá řádky */
  const chips = $$('.se-chip'), rows = $$('.se-r');
  chips.forEach(c => c.addEventListener('click', () => { const st = Flip.getState(rows); chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    rows.forEach(r => r.style.display = c.dataset.f === 'all' || r.dataset.c === c.dataset.f ? '' : 'none');
    Flip.from(st, { duration: .6, ease: 'io', absolute: true, onEnter: e => gsap.fromTo(e, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .45 }), onLeave: e => gsap.to(e, { opacity: 0, duration: .25 }), onComplete: () => ScrollTrigger.refresh() }); }));
  /* seminář na přání: tečky účastníků se rozsvítí */
  $$('.se-ti').forEach(t => { const tl = gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 85%', once: true } });
    tl.from($$('circle', t), { scale: 0, transformOrigin: '50% 50%', stagger: .03, duration: .4, ease: 'back.out(2)' }).from($('p', t), { x: 20, opacity: 0, duration: .6 }, .1); });
  rise('.se-top li', { y: 14, stagger: .04 });
  gsap.from('.se-play', { scale: .6, opacity: 0, duration: 1, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.se-reel', start: 'top 75%', once: true } });
  rise('.se-reel > div > *');
};

PG['o-mne'] = () => {
  heroWords('.ab-ht .h1'); gsap.from('.ab-ht .lede', { y: 20, opacity: 0, duration: .9, delay: D0 + .5 }); photoIn('.ab-hf');
  /* cesta příběhem: linka se kreslí se scrollem, kapitoly naskakují */
  /* linka příběhu: generuje se v pixelech přes body kapitol, kreslí se tak, že její špička drží střed obrazovky */
  const path = $('.ab-path'), svg = $('.ab-line'), lb = $('.ab-lb'), lf = $('.ab-lf'); let lineST;
  const buildLine = () => {
    const pr = path.getBoundingClientRect(), H = path.offsetHeight, W = path.offsetWidth, c0 = $('.ab-c', path).getBoundingClientRect();
    const X = innerWidth > 900 ? W / 2 : c0.left - pr.left + 20;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
    const ys = [0, ...$$('.ab-c', path).map(c => { const r = c.getBoundingClientRect(); return r.top - pr.top + r.height / 2; }), H];
    let d = `M${X} ${ys[0]}`;
    for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], b = ys[i], m = (b - a) / 2, sw = i % 2 ? 14 : -14; d += ` C${X + sw} ${a + m * .6} ${X + sw} ${b - m * .6} ${X} ${b}`; }
    lb.setAttribute('d', d); lf.setAttribute('d', d);
    const L = lf.getTotalLength(); gsap.set(lf, { strokeDasharray: L, strokeDashoffset: L * (1 - (lineST ? lineST.progress : 0)) });
    return L; };
  let LEN = buildLine();
  lineST = ScrollTrigger.create({ trigger: path, start: 'top center', end: 'bottom center', scrub: .4,
    onUpdate: s => gsap.set(lf, { strokeDashoffset: LEN * (1 - s.progress) }) });
  ScrollTrigger.addEventListener('refreshInit', () => { LEN = buildLine(); });
  gsap.utils.toArray('.ab-c').forEach(c => ScrollTrigger.create({ trigger: c, start: 'center center', onEnter: () => c.classList.add('lit'), onLeaveBack: () => c.classList.remove('lit') }));
  $$('.ab-c').forEach(c => { const tl = gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 78%', once: true } });
    tl.from($('figure', c), { y: 50, opacity: 0, duration: 1.1 }).from($('img', c), { scale: 1.12, duration: 1.6 }, 0)
      .from($$('.ab-ct > *', c), { y: 24, opacity: 0, stagger: .08, duration: .8 }, .15).from($$('.ab-st li', c), { x: -16, opacity: 0, stagger: .07, duration: .5 }, .4); });
  rise('.ab-cred dl div', { y: 20 });
  gsap.from('.ab-bk', { rotateY: -40, x: -40, opacity: 0, duration: 1.4, ease: 'io', scrollTrigger: { trigger: '.ab-book', start: 'top 70%', once: true } });
  const bk = $('.ab-bk'); if (FINE && bk) { const rx = gsap.quickTo(bk, 'rotateX', { duration: .6 }), ry = gsap.quickTo(bk, 'rotateY', { duration: .6 });
    $('.ab-book').addEventListener('mousemove', e => { const r = bk.getBoundingClientRect(); ry(gsap.utils.clamp(-18, 18, ((e.clientX - r.left) / r.width - .5) * 22)); rx(gsap.utils.clamp(-10, 10, -((e.clientY - r.top) / r.height - .5) * 12)); });
    $('.ab-book').addEventListener('mouseleave', () => { rx(0); ry(0); }); }
  rise('.ab-m', { y: 24 }); follow('.ab-m', '.ab-mf');
  const g = $('.ab-gr'); gsap.fromTo(g, { x: 0 }, { x: () => -(g.scrollWidth - innerWidth) * .7, ease: 'none', scrollTrigger: { trigger: '.ab-gal', start: 'top bottom', end: 'bottom top', scrub: .5, invalidateOnRefresh: true } });
};

PG.blog = () => {
  heroWords('.bg-h .h1'); gsap.from('.bg-h .lede', { y: 24, opacity: 0, delay: D0 + .4 });
  $$('.bg-r').forEach((r, i) => { const tl = gsap.timeline({ delay: i === 0 ? D0 + .3 : 0, scrollTrigger: i ? { trigger: r, start: 'top 88%', once: true } : undefined });
    tl.from($('.bg-th', r), { y: 30, rotate: -4, opacity: 0, duration: 1 }).from($$('.bg-t > *', r), { y: 20, opacity: 0, stagger: .07, duration: .8 }, .1); });
};

PG.kontakt = () => {
  heroWords('.kt-t .h1');
  gsap.from('.kt-tel, .kt-mail', { y: 24, opacity: 0, stagger: .1, duration: .9, delay: D0 + .4 });
  gsap.from('.kt-me figure', { rotate: -12, y: 40, opacity: 0, duration: 1.2, ease: 'back.out(1.4)', delay: D0 + .6 });
  gsap.from('.kt-me dl div', { x: 20, opacity: 0, stagger: .07, duration: .7, delay: D0 + .7 });
  gsap.from('.kt-f', { y: 50, opacity: 0, duration: 1.1, delay: D0 + .25 }); gsap.from('.kt-f > *', { y: 16, opacity: 0, stagger: .05, duration: .6, delay: D0 + .45 });
  $$('.kt-o input').forEach(i => i.addEventListener('change', () => gsap.fromTo(i.nextElementSibling, { scale: .9 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.5)' })));
  $$('.kt-l input, .kt-l textarea').forEach(i => { i.addEventListener('focus', () => gsap.to(i.previousElementSibling, { color: '#A3492A', x: 2, duration: .3 })); i.addEventListener('blur', () => gsap.to(i.previousElementSibling, { color: '', x: 0, duration: .3 })); });
  const cf = $('#cf'); cf.addEventListener('submit', e => { e.preventDefault(); if (!cf.reportValidity()) return;
    /* 28. 12.: zpráva se připraví do WhatsAppu nebo e-mailu návštěvníka (dřív jen ukázka, nic se neodesílalo) */
    const t = $$('.kt-l input', cf), want = $$('.kt-o input:checked', cf).map(x => x.nextElementSibling.textContent.trim());
    const msg = 'Dobrý den,\n\n' + ($('textarea', cf).value.trim() ? $('textarea', cf).value.trim() + '\n\n' : '') + (want.length ? 'Mám zájem o: ' + want.join(', ') + '\n' : '') + 'Jméno: ' + t[0].value.trim() + '\nKontakt: ' + t[1].value.trim();
    const wa = e.submitter && e.submitter.dataset.via === 'wa', mail = $('.kt-mail').getAttribute('href').replace('mailto:', '');
    const u = wa ? $('.kt-tel').href + '?text=' + encodeURIComponent(msg) : 'mailto:' + mail + '?subject=' + encodeURIComponent('Zpráva z webu – ' + t[0].value.trim()) + '&body=' + encodeURIComponent(msg);
    const ok = $('.ok', cf); ok.textContent = wa ? 'Otevřel se WhatsApp s připravenou zprávou. Stačí ji odeslat.' : 'Otevřel se Váš e-mail s připravenou zprávou. Stačí ji odeslat.'; ok.hidden = false; gsap.from(ok, { y: 10, opacity: 0 });
    if (wa) window.open(u, '_blank', 'noopener'); else location.href = u; });
};

PG.lektorky = () => { heroWords('.lk-h .h1'); gsap.from('.lk-logo', { scale: .7, opacity: 0, duration: 1.2, delay: D0 + .3 });
  photoIn('.lk-group figure', .2); rise('.lk-c', { y: 60 }); };
PG['zpetne-vazby'] = () => { heroWords('.zv-h .h1'); gsap.from('.zv-c', { y: 60, opacity: 0, stagger: .12, duration: 1.1, delay: D0 + .2 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.zv-c.chat', start: 'top 70%', once: true } }); $$('.zv-c.chat .bub').forEach((b, i) => tl.from(b, { scale: .7, opacity: 0, transformOrigin: '0% 100%', duration: .45, ease: 'back.out(2)' }, i * .55)); };
PG.publikace = () => { heroWords('.pb .h1'); gsap.from('.pb .lede, .pb-p, .pb-a', { y: 20, opacity: 0, stagger: .1, delay: D0 + .4 });
  gsap.from('.pb .bk img', { rotateY: -50, x: -40, opacity: 0, duration: 1.5, ease: 'io', delay: D0 });
  const bk = $('.pb .bk img'); if (FINE && bk) { const rx = gsap.quickTo(bk, 'rotateX', { duration: .6 }), ry = gsap.quickTo(bk, 'rotateY', { duration: .6 });
    $('.pb .bk').addEventListener('mousemove', e => { const r = bk.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 20); rx(-((e.clientY - r.top) / r.height - .5) * 12); });
    $('.pb .bk').addEventListener('mouseleave', () => { rx(0); ry(0); }); }
  rise('.pb2 article'); };

function semDetail() {
  heroWords('.sd-title'); gsap.from('.sd-cat, .sd-h .lede, .sd-h .btn', { y: 20, opacity: 0, stagger: .08, delay: D0 + .35 });
  photoIn('.sd-f'); gsap.from('.sd-facts', { y: 40, opacity: 0, duration: 1, delay: D0 + .4 });
  rise('.sd-pts li', { x: -24, y: 0 }); rise('.sd-txt > p', { y: 20 }); rise('.sd-gal figure', { y: 60 });
  gsap.from('.sd-q blockquote', { y: 40, opacity: 0, duration: 1.1, scrollTrigger: { trigger: '.sd-q', start: 'top 80%', once: true } });
}
function article() {
  const pr = document.createElement('div'); pr.className = 'at-pr'; document.body.appendChild(pr);
  gsap.to(pr, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.at-b', start: 'top 60%', end: 'bottom bottom', scrub: true } });
  heroWords('.at-h .h1'); gsap.from('.at-h .lede, .at-m', { y: 20, opacity: 0, stagger: .1, delay: D0 + .35 });
  gsap.from('.at-th', { y: 60, rotate: 8, opacity: 0, duration: 1.4, ease: 'back.out(1.2)', delay: D0 + .2 });
  rise('.at-b > p', { y: 20, duration: .7 });
  $$('.at-q').forEach(q => { const tl = gsap.timeline({ scrollTrigger: { trigger: q, start: 'top 80%', once: true } });
    tl.from(q, { borderTopColor: 'rgba(34,38,28,0)', borderBottomColor: 'rgba(34,38,28,0)', duration: .8 }).from($('p', q), { y: 20, opacity: 0, duration: .9 }, .1); });
  rise('.at-next > *', { y: 30 });
}

function common() {
  $$('.h2').forEach(h => { if (!h.closest('.u-hero')) lines(h); });
  rise('.pn a', { y: 24 }); rise('.sd-fl .fl', { y: 50 });
  $$('.fl').forEach(f => f.addEventListener('click', () => { const d = document.createElement('div'); d.className = 'lbx'; d.innerHTML = `<img src="${$('img', f).src}" alt="">`; document.body.appendChild(d);
    gsap.from(d, { opacity: 0, duration: .25 }); gsap.from($('img', d), { scale: .94, duration: .45 }); d.addEventListener('click', () => gsap.to(d, { opacity: 0, duration: .2, onComplete: () => d.remove() })); }));
  /* patička: kruhy dojezdu se rozvinou ze středu (Líšnice), Vltava se nakreslí */
  
  const ftl = gsap.timeline({ paused: true });
  ftl.from('.mp-sat', { opacity: 0, scale: 1.06, svgOrigin: '200 170', duration: 1.8, ease: 'power2.out' }, 0)
     .from('.mp-r', { scale: .3, opacity: 0, svgOrigin: '200 170', stagger: .12, duration: 1.1 })
     .from('.mp-t, .mp-c', { opacity: 0, y: 6, stagger: .06, duration: .5 }, .5)
     .from('.mp-sr', { scale: 0, transformOrigin: '50% 50%', duration: .6, ease: 'back.out(2)' }, .9)
     .from('.mp-k', { opacity: 0, duration: .5 }, .8)
     .from('.fo-say > *', { y: 24, opacity: 0, stagger: .07, duration: .8 }, 0)
     .from('.fo-map figcaption', { opacity: 0, y: 10, duration: .6 }, .9);
  ScrollTrigger.create({ trigger: '.fo', start: 'top 75%', once: true, onEnter: () => ftl.play() });
  gsap.fromTo('.mp-pulse', { scale: .6, opacity: .55, svgOrigin: '200 170' }, { scale: 2.8, opacity: 0, svgOrigin: '200 170', duration: 2.6, ease: 'power1.out', repeat: -1 });
  rise('.fo-col', { y: 24 });
  const up = $('.fo-up'); if (up) up.addEventListener('click', () => window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
  hovers();
}

/* 22. 12.: Spolupráce s koňmi (dva koně se kreslí linkou) + karty zpětných vazeb */
function coop() {
  $$('.hp-co').forEach(sec => {
    const ps = $$('.hp-co-ill path', sec); gsap.set(ps, { strokeDasharray: 1, strokeDashoffset: 1 });
    const tl = gsap.timeline({ paused: true }).to($('.hp-co-g', sec), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' })
      .to($('.hp-co-a', sec), { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut' }, .1).to($('.hp-co-b', sec), { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut' }, .45);
    ScrollTrigger.create({ trigger: sec, start: 'top 75%', once: true, onEnter: () => tl.play() });
    gsap.fromTo($$('.hp-co-t > *', sec), { y: 28, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, duration: .9, overwrite: true, scrollTrigger: { trigger: sec, start: 'top 78%', once: true } });   // overwrite: .u-act animuje i úvod (hero)
  });
  rise('.tm-c', { y: 40 });
}

function start() {
  (PG[page] || ($('.sd-h') ? semDetail : $('.art, .at') ? article : () => {}))(); common(); coop();
  addEventListener('load', () => ScrollTrigger.refresh());
}
document.fonts.ready.then(start);
