/* Hallbridge flyover, footage mode: the Higgsfield clips as one scroll-scrubbed frame sequence on a 2D canvas.
   Frames come from tools/frames.py (the frames manifest). The page logic (cards, dots, pace) is shared with the 3D scene through window.__page. */
(function () {
const BUILD = 'c02a67f9e7'; const root = document.documentElement, page = window.__page;
if (!page || window.__build !== BUILD) { window.__stale && window.__stale(); return; }
const { clamp, END } = page, cv = document.getElementById('reel'), stage = cv.parentNode, ctx = cv.getContext('2d', { alpha: false });
const toStills = () => { dead = true; window.__toStills && window.__toStills(); };
let dead = false, M = null, set = '', N = 0, has = [], blobs = [], bmps = new Map(), pend = new Set(), dec = new Set(), fails = [], active = 0;
let miss = 0, started = false, T = 0, disp = 0, dir = 1, fly = null, first = true, lastKey = '', prev = 0;
const isPhone = () => innerWidth / innerHeight < .7;
/* scroll share for each film step: a smooth monotone curve through the plan's stops, so the flight eases into every stop and never jumps speed */
function pace() {
  const x = M.T, y = M.scroll, n = x.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h.push(x[i + 1] - x[i]); d.push((y[i + 1] - y[i]) / h[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  const S = 440, out = []; let c = 0; for (let i = 0; i <= S; i++) { const t = i / S * END; while (c < n - 2 && t > x[c + 1]) c++; const k = clamp((t - x[c]) / h[c]), k2 = k * k, k3 = k2 * k;
    out.push(((2 * k3 - 3 * k2 + 1) * y[c] + (k3 - 2 * k2 + k) * h[c] * m[c] + (-2 * k3 + 3 * k2) * y[c + 1] + (k3 - k2) * h[c] * m[c + 1]) / 100); }
  out[0] = 0; out[S] = 1; for (let i = 1; i <= S; i++) if (out[i] < out[i - 1]) out[i] = out[i - 1]; page.setPace(out);
}
/* film time to frame position */
function t2f(t) { const x = M.T; let c = 0; while (c < x.length - 2 && t > x[c + 1]) c++; const k = clamp((t - x[c]) / (x[c + 1] - x[c])); return Math.min(N - 1, M.start[c] + k * M.counts[c]); }
const url = i => '/fly/frames/' + set + '/' + String(i).padStart(4, '0') + '.webp?v=' + M.id;
function pick() { const s = isPhone() ? 'm' : 'd'; if (s === set) return; set = s; bmps.forEach(b => b.close && b.close()); bmps = new Map(); blobs = []; fails = []; pend = new Set(); dec = new Set(); cv.width = M[s].w; cv.height = M[s].h; root.classList.toggle('reel-m', s === 'm'); lastKey = ''; place(); measure(); }
/* the four site pins sit on the first frame */
const PIN = { A: [.45, .67], B: [.70, .27], C: [.92, .75], D: [.45, .31] };
function place() { if (!M) return; const w = stage.clientWidth, h = stage.clientHeight, fa = cv.width / cv.height; for (const id in PIN) { const p = page.pins[id]; if (!p) continue; let [x, y] = PIN[id]; if (set === 'm') x = (x - M.cx[0]) / M.m.cw + .5;
    const X = w / h > fa ? x * w : (x - .5) * h * fa + w / 2, Y = w / h > fa ? (y - .5) * w / fa + h / 2 : y * h, ok = isFinite(X) && isFinite(Y) && x > .06 && x < .94 && X > 30 && X < w - 30; p.style.display = ok ? '' : 'none'; if (ok) p.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)'; } }
/* ---- loading: what is just ahead first, then the stops, then a thin pass over the whole flight ---- */
const ok = i => i >= 0 && i < N && has[i] && !blobs[i] && !pend.has(i) && (fails[i] || 0) < 2;
/* before the first scroll only the opening second of the flight is fetched */
function nextFetch() { const f = Math.round(disp); if (fly && ok(fly.f)) return fly.f; if (!started) { if (scrollY > 8 || fly) started = true; else { for (let k = 0; k <= 20; k++) if (ok(k)) return k; for (const s of M.stops) if (ok(s)) return s; return -1; } } for (const s of M.stops) if (ok(s)) return s; for (let k = 0; k <= 56; k++) if (ok(f + dir * k)) return f + dir * k; for (let k = 1; k <= 16; k++) if (ok(f - dir * k)) return f - dir * k; for (let i = 0; i < N; i += 4) if (ok(i)) return i; for (let i = 0; i < N; i++) if (ok(i)) return i; return -1; }
function pump() { if (dead) return; while (active < (set === 'm' ? 6 : 10)) { const i = nextFetch(); if (i < 0) break; const s = set; pend.add(i); active++;
    fetch(url(i)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { if (s === set) blobs[i] = b; }, () => { if (s === set) fails[i] = (fails[i] || 0) + 1; }).then(() => { active--; if (s === set) pend.delete(i); pump(); decode(); }); } }
const toBitmap = b => window.createImageBitmap ? createImageBitmap(b) : new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = rej; im.src = u; });
function decode() { if (dead) return; const f = Math.round(disp), cap = set === 'm' ? 64 : 44, want = []; if (fly) want.push(fly.f); for (let k = 0; k <= 18; k++) want.push(f + dir * k); for (let k = 1; k <= 8; k++) want.push(f - dir * k); want.push(...M.stops);
  for (const i of want) { if (dec.size >= 4) break; if (i < 0 || i >= N || !blobs[i] || bmps.has(i) || dec.has(i)) continue; const s = set; dec.add(i); toBitmap(blobs[i]).then(b => { if (s === set) bmps.set(i, b); else b.close && b.close(); }, () => { if (s === set) { blobs[i] = null; fails[i] = (fails[i] || 0) + 1; } }).then(() => { dec.delete(i); lastKey = ''; decode(); }); }
  if (bmps.size > cap) { const far = [...bmps.keys()].filter(i => !(fly && i === fly.f) && !M.stops.includes(i)).sort((a, b) => Math.abs(b - f) - Math.abs(a - f)); for (let k = 0; k < bmps.size - cap; k++) { const b = bmps.get(far[k]); b && b.close && b.close(); bmps.delete(far[k]); } } }
/* ---- drawing: blend the two nearest decoded frames, so slow scrolling glides and clip joins dissolve ---- */
function near(f) { let lo = -1, hi = -1; for (let i = Math.floor(f); i >= 0; i--) if (bmps.has(i)) { lo = i; break; } for (let i = Math.floor(f) + 1; i < N; i++) if (bmps.has(i)) { hi = i; break; } return [lo, hi]; }
/* the rooftop sign sits at the very top of the last stills: from the climb-out on, the picture slides down by the header's height so the sign clears it */
let hdrH = 0, dropPx = 0; function measure() { const hd = document.querySelector('.hdr'), w = stage.clientWidth, h = stage.clientHeight, s = Math.max(w / cv.width, h / cv.height) || 1; hdrH = hd && getComputedStyle(hd).display !== 'none' ? hd.offsetHeight + 8 : 0; dropPx = hdrH ? Math.min(cv.height * .14, (cv.height * s - h) / 2 / s + hdrH / s) : 0; lastKey = ''; }
const drop = t => dropPx * page.ss(9.42, 9.78, t);
function paint() { let [lo, hi] = near(disp); if ((lo < 0 || disp - lo > 6) && (hi < 0 || hi - disp > 6)) { let b = -1; for (const s of M.stops) if (bmps.has(s) && (b < 0 || Math.abs(s - disp) < Math.abs(b - disp))) b = s; if (b >= 0) { lo = b; hi = -1; } } /* photos still arriving: show the nearest stop's photo, so the picture always matches the card */ if (lo < 0 && hi < 0) return false; let a = lo < 0 ? 1 : hi < 0 ? 0 : clamp((disp - lo) / (hi - lo)); if (a < .004) a = 0; if (a > .996) a = 1; if (lo >= 0 && hi - lo > 1) miss++;
  const fu = fly && fly.go ? fly.u * fly.u * (3 - 2 * fly.u) : 0, key = lo + ':' + hi + ':' + a.toFixed(3) + ':' + fu.toFixed(3) + ':' + drop(T).toFixed(1); if (key === lastKey) return true; lastKey = key; const w = cv.width, h = cv.height;
  const sy = drop(T), put = (b, al, y) => { ctx.globalAlpha = al; if (y > .5) { ctx.drawImage(b, 0, 0, b.width, 2, 0, 0, w, y + 1); ctx.drawImage(b, 0, y, w, h); } else ctx.drawImage(b, 0, 0, w, h); };
  if (a < 1) put(bmps.get(lo), 1, sy); if (a > 0) put(bmps.get(hi), a, sy);
  if (fu > 0 && bmps.has(fly.f)) put(bmps.get(fly.f), fu, drop(fly.t)); ctx.globalAlpha = 1; return true; }
/* nearest frame that exists on disk: where the picture comes to rest */
function fade(f) { const z = M.fades || []; for (let i = 0; i < z.length; i++) if (f > z[i][0] && f < z[i][1]) return z[i]; return null; }
/* a cross-fade never stays half done: it finishes the way the visitor was going */
function rest(f) { const z = fade(f); if (z) return dir > 0 ? z[1] : z[0]; let a = Math.round(f); for (let k = 0; k < N; k++) { if (has[a - k]) return a - k; if (has[a + k]) return a + k; } return a; }
function loop(now) {
  if (dead) return; requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (document.hidden) return;
  const forced = window.__T !== null && window.__T !== undefined, goal = forced ? window.__T : page.target(); let still = false;
  if (fly) { if (!fly.go && (bmps.has(fly.f) || now - fly.t0 > 2500)) fly.go = true; if (fly.go) { fly.u = Math.min(1, fly.u + dt / .7); if (fly.u >= 1) { const d = fly.done; T = fly.t; disp = fly.f; fly = null; lastKey = ''; d && d(); } } }
  else if (forced || window.__snap) { T = goal; disp = t2f(T); window.__snap = false; }
  else { const k = 1 - Math.exp(-dt * 4.4), d = clamp((goal - T) * k, -dt * 3.4, dt * 3.4); if (Math.abs(d) > 1e-6) dir = d > 0 ? 1 : -1; T += d; if (Math.abs(goal - T) < .0004) { T = goal; still = true; }
    const f = t2f(T), z = still ? null : fade(f); let tgt = still ? rest(f) : f; if (z && disp >= z[0] && disp <= z[1] && (disp - f) * dir > 0) tgt = disp; /* scrolling on from a finished cross-fade: wait for the scroll to catch up, never fade backwards */
    disp += (tgt - disp) * (1 - Math.exp(-dt * (still ? 6 : 40))); if (Math.abs(tgt - disp) < .002) disp = tgt; }
  if (!isFinite(T) || !isFinite(disp)) { T = 0; disp = 0; }
  window.__frames = (window.__frames || 0) + 1; if (window.__frames % 4 === 0) { pump(); decode(); }
  const drawn = paint(); page.update(T, !!fly);
  if (first && drawn) { first = false; try { sessionStorage.removeItem('hb-refetch'); } catch (e) {} window.__filmReady = true; clearTimeout(window.__boot); root.classList.add('ready'); }
}
window.__fly = (t, done) => { fly = { t, f: rest(t2f(t)), done, u: 0, go: false, t0: performance.now() }; pump(); decode(); };
window.__info = () => ({ mode: 'reel', set, T, frame: +disp.toFixed(2), frames: N, loaded: blobs.filter(Boolean).length, decoded: bmps.size, miss, lite: set === 'm' });
fetch('/fly/frames/manifest.json?v=c02a67f9e7').then(r => { if (!r.ok) throw 0; return r.json(); }).then(m => {
  if (!m || !m.total || !m.T || !m.counts || m.T.length !== m.counts.length + 1) throw 0; M = m; N = m.total; has = [...m.has].map(c => c === '1'); window.__T = window.__T === undefined ? null : window.__T;
  pick(); pace(); T = page.target(); disp = rest(t2f(T)); pump();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { pick(); place(); measure(); pump(); }, 120); });
  requestAnimationFrame(t => { prev = t; loop(t); });
}).catch(toStills);
})();
