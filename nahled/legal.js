/* Právní stránky: obsah se zvýrazňuje podle čtené sekce, sekce plynule najíždějí. */
(function () {
  var G = window.gsap, toc = document.querySelector('.lg-toc'); if (!toc) return;
  var links = [].slice.call(toc.querySelectorAll('a')), ind = document.createElement('i'); ind.className = 'lg-ind'; toc.appendChild(ind);
  var mark = function (id) { var a = toc.querySelector('a[href="#' + id + '"]'); if (!a) return; links.forEach(function (l) { l.classList.toggle('on', l === a); });
    if (G) G.to(ind, { y: a.offsetTop, height: a.offsetHeight, duration: .5, ease: 'expo.out' }); };
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); }); }, { rootMargin: '-25% 0px -65% 0px' });
  document.querySelectorAll('.lg-s').forEach(function (s) { io.observe(s); });
  toc.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; e.preventDefault(); var t = document.querySelector(a.getAttribute('href'));
    scrollTo({ top: t.getBoundingClientRect().top + scrollY - 110, behavior: 'smooth' }); history.replaceState(null, '', a.getAttribute('href')); });
  mark((location.hash || '#' + links[0].getAttribute('href').slice(1)).slice(1));
  if (location.hash) setTimeout(function () { var t = document.querySelector(location.hash); if (t) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 110 }); }, 300);
  if (!G) return;
  G.from('.lg-hd > *', { y: 30, autoAlpha: 0, stagger: .08, duration: 1, ease: 'expo.out', delay: .1 });
  G.from('.lg-toc a', { x: -16, autoAlpha: 0, stagger: .03, duration: .7, ease: 'expo.out', delay: .35 });
  if (window.ScrollTrigger) ScrollTrigger.batch('.lg-s', { start: 'top 88%', once: true, onEnter: function (b) { G.from(b, { y: 34, autoAlpha: 0, stagger: .1, duration: .9, ease: 'expo.out' }); } });
})();
