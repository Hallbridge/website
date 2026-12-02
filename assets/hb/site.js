// The Hallbridge Company: shared behaviour for home, about, recruiting and candidates
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 700px)').matches;
  const IO = 'IntersectionObserver' in window;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a))), ease = t => t * t * (3 - 2 * t);
  const onView = (el, fn, opts) => { if (!IO) return fn(true); new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting, e)), opts).observe(el); };

  // header + menu
  const hdr = $('#hdr'), burger = $('#burger');
  const onScroll = () => hdr.classList.toggle('solid', scrollY > 40 || document.body.classList.contains('menu-open'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const setMenu = o => { document.body.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); onScroll(); };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#mmenu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // reveal on scroll
  if (RM || !IO) $$('.rv').forEach(e => e.classList.add('in'));
  else { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.rv').forEach(e => o.observe(e)); }

  // videos: data-src base name; data-mode="hero" plays at once and holds, "once" plays when seen, "loop" loops while seen
  $$('video[data-base]').forEach(v => {
    const base = v.dataset.base + (phone && v.dataset.phone ? '-phone' : ''), mode = v.dataset.mode;
    v.poster = base + (RM ? '-last.webp' : '-first.webp');
    if (RM) return;
    const start = () => { if (!v.src) v.src = base + '.mp4'; const p = v.play(); if (p) p.catch(() => { v.poster = base + '-last.webp'; }); };
    if (mode === 'hero') return start();
    let done = false;
    onView(v, vis => { if (mode === 'loop') { vis ? start() : v.pause(); } else if (vis && !done) { done = true; start(); } }, { threshold: .4 });
  });
  if ($('.hero')) requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.add('ready'), RM ? 0 : 250));

  // drawn scenes from the live site, driven by scroll
  const scrub = (svg, draw, k = .92) => {
    if (RM) return draw(1);
    const box = svg.parentNode; let near = false, ticking = false;
    const update = () => { ticking = false; const r = box.getBoundingClientRect(), vh = innerHeight, s = vh * k, e = vh * .5 - r.height * .5; draw(Math.max(0, Math.min(1, (s - r.top) / (s - e)))); };
    const tick = () => { if (near && !ticking) { ticking = true; requestAnimationFrame(update); } };
    onView(box, v => { near = v; if (v) tick(); }, { rootMargin: '200px 0px' });
    addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); draw(0); update();
  };
  const gap = $('#gapScene');
  if (gap) {
    const q = c => $$(c, gap), st = q('.s-strand'), br = q('.s-braid'), lab = q('.s-label'), col = $('.s-collar', gap), glow = $('.s-glow', gap), mid = $('.s-mid', gap);
    scrub(gap, p => {
      lab.forEach(e => e.style.opacity = seg(p, 0, .18));
      st.forEach(e => { const o = +e.getAttribute('data-o'); e.style.strokeDashoffset = 1 - ease(seg(p, .04 + .16 * (1 - o), .44 + .16 * (1 - o))); });
      if (col) col.style.opacity = seg(p, .52, .62);
      const b = 1 - ease(seg(p, .56, .9)); br.forEach(e => e.style.strokeDashoffset = b);
      const g = ease(seg(p, .88, 1)); if (glow) { glow.style.transform = 'scale(' + g + ')'; glow.style.opacity = g; }
      if (mid) mid.style.opacity = ease(seg(p, .92, 1));
    });
  }
  const plan = $('#planScene');
  if (plan) {
    const q = c => $$(c, plan), lines = q('.b-line'), anno = q('.b-anno'), build = $('.b-build', plan), hatch = $('.b-hatch', plan), gp = $('.b-gap', plan), piece = $('.b-piece', plan), glow = $('.b-glow', plan), n1 = $('.b-note1', plan), n2 = $('.b-note2', plan);
    scrub(plan, p => {
      lines.forEach(e => { const o = +e.getAttribute('data-o'); e.style.strokeDashoffset = 1 - ease(seg(p, .02 + .34 * o, .16 + .34 * o)); });
      hatch.style.opacity = seg(p, .05, .2);
      const a = seg(p, .12, .36); anno.forEach(e => e.style.opacity = a * .9);
      const lock = ease(seg(p, .84, .96));
      build.style.opacity = .5 + .5 * lock;
      gp.style.opacity = seg(p, .34, .46) * (1 - lock);
      const t = ease(seg(p, .46, .86));
      piece.style.opacity = seg(p, .44, .5); piece.style.transform = 'translateY(' + (-(1 - t) * 205) + 'px)';
      glow.style.transform = 'scale(' + lock + ')'; glow.style.opacity = lock * (1 - .45 * seg(p, .96, 1));
      n1.style.opacity = seg(p, .34, .46) * (1 - ease(seg(p, .78, .85)));
      n2.style.opacity = ease(seg(p, .88, .97));
    }, .95);
  }

  // field / executive compare slider
  const cmp = $('.cmp');
  if (cmp) {
    const range = $('input', cmp), set = v => { cmp.style.setProperty('--x', v + '%'); range.value = Math.round(v); };
    range.addEventListener('input', () => { cmp.classList.remove('anim'); set(+range.value); });
    if (!RM) {
      let hinted = false;
      onView(cmp, v => { if (!v || hinted) return; hinted = true; cmp.classList.add('anim'); setTimeout(() => set(18), 400); setTimeout(() => set(90), 2100); }, { threshold: .5 });
    }
  }

  // placements map lights up state by state
  const map = $('.map');
  if (map && !RM) {
    const on = $$('.tile.on', map); on.forEach(t => t.classList.remove('on'));
    let done = false;
    onView(map, v => { if (!v || done) return; done = true; on.forEach((t, i) => setTimeout(() => t.classList.add('on', 'lit'), 60 * i)); }, { threshold: .35 });
  }

  // testimonials
  const qs = $$('.quote');
  if (qs.length) {
    let set = 'c', i = 0;
    const cnt = $('#qCount'), pad = n => String(n).padStart(2, '0'), list = () => qs.filter(q => q.dataset.set === set);
    const show = () => { qs.forEach(q => q.classList.remove('on')); const l = list(); l[i].classList.add('on'); cnt.textContent = pad(i + 1) + ' / ' + pad(l.length); };
    $$('.tabs button').forEach(b => b.addEventListener('click', () => { set = b.dataset.set; i = 0; $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); show(); stop(); }));
    const step = d => { const n = list().length; i = (i + d + n) % n; show(); };
    $('#qPrev').addEventListener('click', () => { step(-1); stop(); }); $('#qNext').addEventListener('click', () => { step(1); stop(); });
    let auto = RM ? null : setInterval(() => step(1), 8000); const stop = () => { if (auto) { clearInterval(auto); auto = null; } };
    ['pointerdown', 'focusin'].forEach(ev => $('.tst').addEventListener(ev, stop, { passive: true }));
    show();
  }

  // markets rail arrows
  $$('[data-rail]').forEach(b => b.addEventListener('click', () => { const r = $('.markets'), c = $('.mk', r); r.scrollBy({ left: (c.getBoundingClientRect().width + 20) * +b.dataset.rail, behavior: RM ? 'auto' : 'smooth' }); }));

  // Start a Search chooser (as live): company stays for the contact form, candidate goes to the candidates page
  const pick = $('#pick'), ss = $('#startSearch');
  if (pick && ss) {
    let last = null;
    const open = e => { e.preventDefault(); last = document.activeElement; pick.classList.add('on'); pick.setAttribute('aria-hidden', 'false'); setTimeout(() => $('.pick-card', pick).focus(), 60); };
    const close = () => { pick.classList.remove('on'); pick.setAttribute('aria-hidden', 'true'); if (last) last.focus(); };
    ss.addEventListener('click', open);
    $('.pick-x', pick).addEventListener('click', close);
    pick.addEventListener('click', e => { if (e.target === pick) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && pick.classList.contains('on')) close(); });
    $('[data-stay]', pick).addEventListener('click', e => { e.preventDefault(); close(); setTimeout(() => $('#contact').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }), 80); });
  }

  // home contact form posts to Netlify and comes back to /?sent=1#contact: show the thank-you line
  const hc = $('#homeContact');
  if (hc && /[?&]sent=1/.test(location.search)) hc.classList.add('done');
})();
