(function () {
const BUILD = '4142fa83be'; window.__build = BUILD;
/* stale or broken 3D: refetch the page once under a fresh URL, and if that does not help show the stills instead of a black canvas */
window.__toStills = function () { const r = document.documentElement; r.classList.remove('film', 'ready'); r.classList.add('stills'); window.__filmReady = false; window.__stills && window.__stills(); };
window.__stale = function () { try { if (!sessionStorage.getItem('hb-refetch')) { sessionStorage.setItem('hb-refetch', '1'); const u = new URL(location.href); u.searchParams.set('b', Date.now()); location.replace(u.href); return; } } catch (e) {} window.__toStills(); };
if (window.__idx !== BUILD) { window.__stale(); }
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const END = 11, SPOT = { top: .0, A: 2.85, B: 6.08, C: 8.8, D: 11 }, ORDER = ['top', 'A', 'B', 'C', 'D'];
/* footage dissolves sit at T 1.69-1.90, 3.14-3.36, 4.48-4.66, 6.47-6.64, 8.26-8.35: no card is on screen while one runs */
const SHOW = [[-1, .8], [2.3, 3.14], [3.6, 4.1], [4.67, 5.25], [5.86, 6.3], [7.74, 8.24], [8.66, 8.98], [9.55, 10.05], [10.35, 99]];
const glass = $('.glass'), scrim = $('.scrim'), scrimB = $('.scrim.b'), film = $('#film'), stage = $('.stage'), lines = $$('.line'), pinBox = $('.pins'), pins = {}; $$('.pin').forEach(p => pins[p.dataset.site] = p);
const isFilm = () => root.classList.contains('film'), span = () => film.offsetHeight - stage.offsetHeight;
/* scroll to film time: slower at the stops, quicker through the hops */
let pace = null; /* scroll share for each film step, set from the camera path so turns and travel stay gentle */
function s2t(s) { if (pace) { const n = pace.length - 1; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; pace[m] <= s ? a = m : b = m; } return (a + clamp((s - pace[a]) / ((pace[b] - pace[a]) || 1))) / n * END; } return s * END; }
function t2s(t) { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; s2t(m) < t ? a = m : b = m; } return a; }
/* hop line: a ball arcs from site to site */
const svg = $('.hops'), NS = 'http://www.w3.org/2000/svg', ball = $('.ball'), X = [10, 46, 82, 118, 154], dots = $$('.hop'); let last = -1, flying = false;
function go(id, focusAfter) {
  const t = SPOT[id]; if (!isFilm()) { const e = document.getElementById('s-' + id); e && e.scrollIntoView(); return; }
  const y = film.offsetTop + t2s(t) * span(); if (window.__fly && !flying) { flying = true; root.classList.add('flying'); window.__fly(t, () => { scrollTo({ top: y, behavior: 'instant' }); flying = false; root.classList.remove('flying'); }); } else scrollTo({ top: y, behavior: 'instant' });
}
$$('[data-site]').forEach(b => b.addEventListener('click', () => go(b.dataset.site)));
$$('[data-hop]').forEach(b => b.addEventListener('click', () => go(b.dataset.hop)));
$$('a[href="#more"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.__snap = true; scrollTo({ top: $('#more').getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }); }));
$$('.more').forEach(b => b.addEventListener('click', () => { const c = b.closest('.card'), o = c.classList.toggle('open'); b.setAttribute('aria-expanded', o); }));
/* the opening plays once; any scroll finishes it at once */
const skipIntro = () => { root.classList.add('skip-intro'); removeEventListener('scroll', onIntroScroll); }, onIntroScroll = () => { if (scrollY > 8) skipIntro(); }; addEventListener('scroll', onIntroScroll, { passive: true }); setTimeout(() => root.classList.add('intro-done'), 2600);
/* cursor ring, desktop only */
const ring = $('.ring'); if (ring && matchMedia('(pointer:fine)').matches) { let x = -99, y = -99, rx = -99, ry = -99; addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; root.classList.add('ringon'); ring.classList.toggle('big', !!e.target.closest('a,button,input,textarea')); }, { passive: true }); (function tick() { rx += (x - rx) * .22; ry += (y - ry) * .22; ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)'; requestAnimationFrame(tick); })(); }
$$('a[href="#contact"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); window.__snap = true; const c = $('#contact'); scrollTo({ top: c.getBoundingClientRect().top + scrollY, behavior: 'instant' }); $('#f-name').focus({ preventScroll: true }); }));
$('.brand').addEventListener('click', e => { e.preventDefault(); window.__snap = true; scrollTo({ top: 0, behavior: 'instant' }); });
const menu = $('#menuBtn'), closeMenu = () => { root.classList.remove('menu-open'); menu.setAttribute('aria-expanded', false); };
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', root.classList.toggle('menu-open')));
$$('#sheet a').forEach(a => a.addEventListener('click', closeMenu)); addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
const solid = () => root.classList.toggle('scrolled', scrollY > 30); solid(); addEventListener('scroll', solid, { passive: true });
['wheel', 'touchmove'].forEach(n => addEventListener(n, e => { if (flying) e.preventDefault(); }, { passive: false }));
addEventListener('scroll', () => root.classList.toggle('past', $('#contact').getBoundingClientRect().top < 110), { passive: true });
const form = $('form'); form.addEventListener('submit', e => { e.preventDefault(); const bad = [...form.querySelectorAll('[required]')].find(f => !f.value.trim() || (f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value.trim()))); if (bad) { bad.focus(); bad.setCustomValidity('Please fill this in'); bad.reportValidity(); bad.addEventListener('input', () => bad.setCustomValidity(''), { once: true }); return; } const btn = form.querySelector('button[type=submit]'); btn.disabled = true; fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() }).then(r => { if (!r.ok) throw 0; form.classList.add('sent'); $('.done').focus(); }).catch(() => { btn.disabled = false; alert('Sorry, that did not send. Please email info@hallbridge.co.'); }); });
const inkDark = T => T > .8;
window.__page = { END, SPOT, clamp, ss, pins, SHOW, t2s, film,
  setPace(p) { const t = pace ? s2t(clamp((scrollY - film.offsetTop) / span())) : 0; const past = scrollY > film.offsetTop + span() + 2; pace = p; if (t && !past) scrollTo({ top: film.offsetTop + t2s(t) * span(), behavior: 'instant' }); },
  target() { return s2t(clamp((scrollY - film.offsetTop) / span())); },
  shade(T, as) { const p = as < 1; const n = .5 * (1 - ss(2.0, 2.2, T) * (1 - ss(3.5, 3.7, T)) - ss(5.66, 5.82, T) * (1 - ss(6.26, 6.4, T)) - ss(7.65, 7.8, T) * (1 - ss(8.5, 8.62, T))); return p ? [0, .2 * (1 - ss(.5, 1.1, T)), 0] : [.1 * (1 - ss(.5, 1.1, T)), 0, 0]; },
  update(T, fl) {
    if (!isFinite(T)) return; if (Math.abs(T - last) < 1e-4 && !fl) return; last = T;
    lines.forEach((l, i) => { const [a, b] = SHOW[i]; let o = ss(a, a + .12, T) * (1 - ss(b - .12, b, T)); if (flying) o = 0; l.style.opacity = o.toFixed(3); l.style.visibility = o < .01 ? 'hidden' : 'visible'; l.style.transform = 'translate3d(0,' + ((1 - ss(a, a + .25, T)) * 28 - ss(b - .16, b, T) * 20).toFixed(1) + 'px,0)'; });
    let sc = 0; lines.forEach((l, i) => { if (l.hasAttribute('data-scrim') && !(l.classList.contains('low-m') && innerWidth <= 820)) sc = Math.max(sc, +l.style.opacity); }); scrim.style.opacity = sc.toFixed(3); let sb = 0; if (innerWidth <= 820) lines.forEach(l => { if (l.classList.contains('low') || l.classList.contains('low-m')) sb = Math.max(sb, +l.style.opacity); }); scrimB.style.opacity = sb.toFixed(3);
    const po = flying ? 0 : 1 - ss(.35, .75, T); pinBox.style.opacity = po.toFixed(3); pinBox.style.visibility = po < .02 ? 'hidden' : 'visible';
    root.classList.toggle('at-top', T < .6); root.classList.toggle('dark-ink', inkDark(T) && !flying);
    let k = 0; while (k < 3 && T > SPOT[ORDER[k + 1]]) k++; const u = clamp((T - SPOT[ORDER[k]]) / (SPOT[ORDER[k + 1]] - SPOT[ORDER[k]])), e = u * u * (3 - 2 * u); const bx = X[k] + (X[k + 1] - X[k]) * e, by = 30 - Math.sin(Math.PI * e) * 20; if (isFinite(bx) && isFinite(by)) { ball.setAttribute('cx', bx.toFixed(1)); ball.setAttribute('cy', by.toFixed(1)); }
    const gq = (T - 8.535) / .02; glass.style.opacity = flying ? 0 : (Math.exp(-gq * gq) * .6).toFixed(3);
    const n = ORDER.reduce((m, id, i) => Math.abs(SPOT[id] - T) < Math.abs(SPOT[ORDER[m]] - T) ? i : m, 0); dots.forEach((x, i) => x.setAttribute('aria-current', i === n ? 'step' : 'false'));
  } };
window.__stills = function () { $$('.line').forEach(l => { if (l.querySelector('picture')) return; const id = l.dataset.still, i = new Image(), p = document.createElement('picture'), s = document.createElement('source'); i.alt = l.dataset.alt; i.loading = id === 'top' ? 'eager' : 'lazy'; s.media = '(max-width:700px)'; const pre = '/fly/stills/' + (window.__mode === '3d' ? '' : 'r-') + id; const ver = '?v=' + BUILD, ext = '.jpg' + ver; s.srcset = pre + '-m' + ext; p.append(s, i); i.src = pre + ext; l.prepend(p); }); };
})();
