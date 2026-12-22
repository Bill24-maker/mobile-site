// Game B, 超聲波殺菌 空穴效應劇場：one acoustic cycle, slowed down millions of times where it matters.
import { Scene } from './scene.js';
import { simulate, at, pressureOf, blake, lethality, WEIBULL, GAS } from './bubble.js';
import { Sound } from './sound.js';
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, q = new URLSearchParams(location.search), snd = new Sound(), cv = $('stage3d'), box = $('theater');
let hi = q.get('q') ? q.get('q') === 'hi' : !((navigator.hardwareConcurrency || 4) <= 3 || (navigator.deviceMemory || 4) <= 2), sc = null;
const S = { f: 20, w: 300, t: 5 }; let sim, res, tl, clock = 0, last = 0, raf = 0, vis = true, seen = -1, dprCut = 1, cutW = 1;

// Wall-clock plan of one loop. Each part maps screen seconds to real seconds in the liquid.
function plan() {
  const u = 1 / sim.f, k = sim.inertial, R = sim.R, T = sim.t; if (!k) return { L: 4.2, parts: [['pulse', 0, 4.2, 0, u * 1.0]], k };
  let t35 = sim.tMin; for (let i = T.length - 1; i > 0; i--) if (T[i] < sim.tMin && R[i] > Math.max(sim.Rmax * 0.30, 6e-6)) { t35 = T[i]; break; }
  return { k, L: 9.4, t35, parts: [['nucleate', 0, 0.8, 0, u * 0.10], ['grow', 0.8, 2.7, u * 0.10, sim.tMax], ['collapse', 2.7, 3.35, sim.tMax, t35], ['jet', 3.35, 4.65, t35, sim.tMin], ['shock', 4.65, 6.25, sim.tMin, sim.tMin + 60e-9], ['rebound', 6.25, 9.4, sim.tMin + 60e-9, Math.min(sim.end, sim.tMin + u * 0.32)]] };
}
const NAMES = { pulse: ['小幅脈動', '聲壓還沒超過門檻，氣泡只跟著聲波微微脹縮，細胞沒有受損。'], nucleate: ['成核', '稀疏波把液體往外拉，水裡的微小氣核開始長大。'], grow: ['膨脹', '壓力持續偏低，氣泡在半個週期內脹到原來的好幾倍。'], collapse: ['崩潰', '壓力轉正，周圍的水一起往內衝，越縮越快。'], jet: ['微射流', '靠近固體表面的氣泡不會縮成圓的，遠側先凹陷，水柱貫穿氣泡射向表面。'], shock: ['震波', '縮到最小的瞬間，高溫高壓的氣體反彈，震波以每秒約 1,500 公尺向外傳。'], rebound: ['裂解', '細胞膜被擊穿，細胞質與 DNA 流出，細胞失去膨壓而塌陷。'] };

function recompute(live) {
  sim = simulate(S.f * 1e3, pressureOf(S.w)); res = lethality(sim, S.t); tl = plan(); const um = sim.Rmax * 1e6; $('vF').textContent = S.f; $('vW').textContent = S.w; $('vT').textContent = S.t;
  $('mP').innerHTML = (sim.Pa / 1e5).toFixed(2) + '<small> bar</small>'; $('mR').innerHTML = (um < 10 ? um.toFixed(1) : Math.round(um)) + '<small> µm</small>'; const cr = (sim.Rmax / sim.Rmin) ** 3; $('mC').innerHTML = !sim.inertial ? Math.max(1, cr).toFixed(1) + '<small> 倍</small>' : (cr >= 1e6 ? (cr / 1e4 >= 1000 ? Math.round(cr / 1e6) * 100 : Math.round(cr / 1e4)) : (cr / 1e4).toFixed(1)) + '<small> 萬倍</small>'; $('mN').innerHTML = S.f / 10 + '<small> 萬次</small>'; $('mN').innerHTML = (sim.inertial ? (S.f / 10).toString() : '0') + '<small>' + (sim.inertial ? ' 萬次' : ' 次') + '</small>';
  const st = $('state'); st.textContent = sim.inertial ? '已超過空穴門檻，氣泡會劇烈崩潰' : '聲壓低於空穴門檻，氣泡不會崩潰'; st.className = sim.inertial ? 'on' : ''; drawCurve(); drawTrace(); sc?.setKill(1 - Math.pow(10, -res.log)); if (live) { if (clock < 0.8 || tl.k !== (seen > 0)) clock = 0; seen = tl.k ? 1 : 0; }
}

/* charts: plain canvas, lines black and red */
const ctx2 = (c) => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; };
const FN = '600 12px "THU Latin","THU Game","PingFang TC","Noto Sans TC",sans-serif';
let trace = null; function drawTrace() {
  const [x, w, h] = ctx2($('trace')); if (!w) return; const L = 14, R = w - 14, T = 26, B = h - 24, mid = (T + B) / 2, end = 1.15 / sim.f, X = (t) => L + (R - L) * t / end, rm = sim.Rmax, Y = (r) => B - (B - T) * Math.min(1, r / rm) * 0.98; trace = { X, Y, T, B, end };
  x.fillStyle = '#f2f2f2'; x.fillRect(X(0), T, X(0.5 / sim.f) - X(0), B - T); x.fillStyle = '#4a4a4a'; x.font = FN; x.textAlign = 'center'; x.fillText('稀疏相，壓力低', X(0.25 / sim.f), 16); x.fillText('壓縮相，壓力高', X(0.75 / sim.f), 16);
  x.lineWidth = 1.5; x.strokeStyle = '#8a8a8a'; x.beginPath(); for (let i = 0; i <= 120; i++) { const t = end * i / 120, y = mid + Math.sin(2 * Math.PI * sim.f * t) * (B - T) * 0.44; i ? x.lineTo(X(t), y) : x.moveTo(X(t), y); } x.stroke();
  x.strokeStyle = '#e30613'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.beginPath(); let px = -9; for (let i = 0; i < sim.t.length; i++) { if (sim.t[i] > end) break; const a = X(sim.t[i]); if (a - px < 0.4 && i % 4) continue; px = a; i ? x.lineTo(a, Y(sim.R[i])) : x.moveTo(a, Y(sim.R[i])); } x.stroke(); x.strokeStyle = '#111'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, B + 0.5); x.lineTo(R, B + 0.5); x.stroke(); x.fillStyle = '#111'; x.textAlign = 'left'; x.fillText('0', L, h - 8); x.textAlign = 'right'; x.fillText((1e6 / sim.f).toFixed(sim.f > 50e3 ? 1 : 0) + ' µs', X(1 / sim.f), h - 8);
}
function drawCurve() {
  const [x, w, h] = ctx2($('curve')); if (!w) return; const L = 44, R = w - 14, T = 12, B = h - 30, X = (t) => L + (R - L) * t / 15, Y = (l) => T + (B - T) * l / 8; x.font = FN; x.fillStyle = '#4a4a4a'; x.strokeStyle = '#d9d9d9'; x.lineWidth = 1; x.textAlign = 'right'; for (let l = 0; l <= 8; l += 2) { x.beginPath(); x.moveTo(L, Y(l) + 0.5); x.lineTo(R, Y(l) + 0.5); x.stroke(); x.fillText(l ? '−' + l : '0', L - 8, Y(l) + 4); } x.textAlign = 'center'; for (let t = 0; t <= 15; t += 5) x.fillText(t + (t === 15 ? ' 分' : ''), X(t) - (t === 15 ? 8 : 0), h - 9);
  const lg = (t) => (res.j ? Math.min(8, Math.pow(t / res.alpha, WEIBULL.beta)) : 0); x.strokeStyle = '#e30613'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 6; i ? x.lineTo(X(t), Y(lg(t))) : x.moveTo(X(t), Y(0)); } x.stroke(); const a = X(S.t), b = Y(res.log); x.setLineDash([4, 4]); x.strokeStyle = '#111'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(a, B); x.lineTo(a, b); x.lineTo(L, b); x.stroke(); x.setLineDash([]); x.fillStyle = '#111'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 2.4, 0, 7); x.fill();
  $('logv').textContent = res.log < 0.005 ? '0' : res.log.toFixed(1); const left = Math.pow(10, 6 - res.log); $('left').textContent = res.log < 0.005 ? '1,000,000' : left >= 1 ? Math.round(left).toLocaleString('en-US') : '不到 1';
}

/* one frame of the event */
const st = { F: 200, cy: 40, px: 0 }; let fired = {};
function frame(dt) {
  clock += dt; if (clock >= tl.L) { clock -= tl.L; fired = {}; } const P = tl.parts.find((p) => clock < p[2]) || tl.parts[tl.parts.length - 1], k = clamp((clock - P[1]) / (P[2] - P[1]), 0, 1), id = P[0], W = sim.f * 2 * Math.PI, Rm = sim.Rmax * 1e6; let e = k; if (id === 'jet') e = 1 - Math.pow(1 - k, 2.2); if (id === 'shock') e = k; if (id === 'collapse') e = k; let tReal = lerp(P[3], P[4], e); const Rt = at(sim, tReal) * 1e6, rate = (P[4] - P[3]) / (P[2] - P[1]);
  const small = 1.75, NF = 8.6, NC = 1.35, wide = Math.max(46, Rm * 3.1); let F = wide, cy = wide * 0.36, R = Rt, y = Rm * 0.98 + 0.4, dent = 0, jet = 0, tor = 0, wall = 0, visB = 1, flash = 0, s1 = 0, a1 = 0, s2 = 0, a2 = 0, hit = 0, dark = 0, rough = 0, harm = 1;
  if (id === 'pulse') { F = 46; cy = 15; R = Rt; y = 9.5; harm = 0; }
  else if (id === 'nucleate') { visB = sm(0, 0.35, k); y = lerp(Math.max(8, Rm * 0.5), Rm * 0.98, 0); F = lerp(wide * 0.62, wide, sm(0, 1, k)); cy = F * 0.36; }
  else if (id === 'grow') { y = lerp(Math.max(8, Rm * 0.5), Rm * 1.0 + 0.6, sm(0, 1, k)); }
  else if (id === 'collapse') { const c = 1 - Rt / Rm; y = lerp(Rm + 0.6, Rm * 0.62 + 1.2, c * c); dent = sm(0.45, 1, c) * 0.35; F = lerp(wide, wide * 0.55, k * k * k); cy = F * 0.36; dark = k * k * 0.45; rough = c * 0.4; }
  else if (id === 'jet') { const r0 = at(sim, P[3]) * 1e6, y0 = Rm * 0.62 + 1.2, z = sm(0, 0.72, k); R = Math.exp(lerp(Math.log(Math.max(Rt, 0.5)), Math.log(small), sm(0.35, 0.9, k))) * 1; if (k < 0.35) R = Math.max(Rt, small); R = Math.max(R, small * lerp(1, 0.55, sm(0.86, 1, k))); y = lerp(y0, 0.78 + R * 0.98, sm(0, 0.6, k)); F = Math.exp(lerp(Math.log(wide * 0.55), Math.log(NF), z)); cy = lerp(wide * 0.55 * 0.36, NC, z); dent = lerp(0.35, 1, sm(0.05, 0.5, k)); jet = sm(0.42, 0.90, k); wall = sm(0.2, 0.7, k) * 0.8; tor = sm(0.86, 1, k); hit = sm(0.90, 1, k) * 0.12; dark = 0.45 + 0.47 * sm(0, 0.8, k); rough = 0.5 + k; }
  else if (id === 'shock') { R = small * lerp(0.36, 0.9, sm(0.05, 0.8, k)); y = 0.85 + R * 0.85; F = lerp(NF, 11, sm(0.1, 1, k)); cy = lerp(NC, 1.9, sm(0.1, 1, k)); s1 = 0.3 + k * 17; a1 = Math.pow(1 - k, 0.7) * 1.05; if (k > 0.10) { s2 = (k - 0.10) * 15; a2 = (1 - k) * 0.6; } flash = Math.exp(-k * 9) * 1.6 + (k > 0.10 ? Math.exp(-(k - 0.10) * 16) * 0.45 : 0); dark = 0.7 * Math.pow(1 - k, 2.2); hit = 0.12 + 0.40 * (1 - Math.pow(1 - k, 2)); visB = 1 - sm(0.35, 0.95, k); rough = 1.5; dent = 0.25 * (1 - k); }
  else { hit = 0.52 + 0.48 * k; visB = 0; F = lerp(11, 9.4, sm(0, 0.6, k)); cy = lerp(1.9, 1.65, sm(0, 0.6, k)); const o = sm(0.86, 1, k); if (o > 0) { F = Math.exp(lerp(Math.log(9.4), Math.log(wide * 0.62), o)); cy = lerp(1.65 / 9.4, 0.36, o) * F; } }
  const pw = clamp((S.w - 180) / 420, 0, 1), str = clamp(0.55 + Math.log10(Math.max(1, Rm)) * 0.22 + pw * 0.2, 0.5, 1.15); if (id === 'jet' && !fired.s) { fired.s = 1; snd.suck(1.22); } if (id === 'jet' && k > 0.9 && !fired.p) { fired.p = 1; snd.pierce(); } if (id === 'shock' && !fired.b) { fired.b = 1; sc.shake = 1.1 * str; snd.boom(str); snd.c && navigator.vibrate?.(30); box.classList.remove('hit'); void box.offsetWidth; box.classList.add('hit'); } if (id === 'rebound' && !fired.l) { fired.l = 1; snd.leak(); }
  snd.hum(sim.f, S.w, id === 'jet' ? 0.45 : id === 'shock' ? 0.3 : id === 'rebound' ? 0.6 : 1);
  sc.draw(dt, { F, cy, px: 0, R, y, dent, jet, tor, wall, vis: visB, flash: flash * str, s1, a1: a1 * str, s2, a2: a2 * str, hit, harm, dark, rough, p: -Math.sin(W * tReal), burst: id === 'shock' ? 0.001 + k * 0.42 : id === 'rebound' ? 0.42 + k * 0.62 : 0, crowd: sim.inertial ? clamp(0.25 + S.f / 100 * 0.6 + pw * 0.3, 0.2, 1) : 0.22, Fw: wide, rad: (d) => at(sim, Math.max(0, tReal - d / sim.f)) * 1e6 });
  // labels
  if (id !== label.id) { label.id = id; $('ph').textContent = NAMES[id][0]; $('phd').textContent = NAMES[id][1]; $('ph').parentNode.classList.remove('in'); void $('ph').offsetWidth; $('ph').parentNode.classList.add('in'); } const slow = 1 / rate, tx = slow > 1e8 ? Math.round(slow / 1e8) + ' 億倍' : slow > 1e4 ? Math.round(slow / 1e4).toLocaleString('en-US') + ' 萬倍' : Math.round(slow) + ' 倍'; if (tx !== label.s) { label.s = tx; $('slow').textContent = '慢放 ' + tx; } const n = [1, 2, 5, 10, 20, 50, 100, 200].reverse().find((v) => v / F < 0.24) || 1, px = n / F * sc.r.domElement.clientHeight; $('bar').style.width = px.toFixed(1) + 'px'; if (n !== label.n) { label.n = n; $('barv').textContent = n + ' µm'; }
  if (trace) { const c = $('cur'); c.style.transform = `translate(${trace.X(Math.min(tReal, trace.end)).toFixed(1)}px,${trace.Y(Math.min(1, Rt / Rm) * sim.Rmax).toFixed(1)}px)`; }
}
const label = {};

function size() { const w = box.clientWidth, h = box.clientHeight; sc?.size(w, h, Math.min(devicePixelRatio || 1, hi ? 2 : 1.4) * cutW); if (sim) { drawTrace(); drawCurve(); } }
let slowN = 0, acc = 0, fr = 0; function loop(t) { raf = requestAnimationFrame(loop); let dt = (t - last) / 1000; last = t; if (!(dt > 0)) return; acc += dt; fr++; if (acc > 1) { slowN = fr / acc < 40 ? slowN + 1 : 0; if (slowN >= 2 && cutW > 0.55) { cutW *= 0.82; slowN = 0; size(); } acc = fr = 0; } frame(Math.min(dt, 0.05)); }
const run = () => { cancelAnimationFrame(raf); if (vis && !document.hidden && sc && !q.has('hold')) { last = performance.now(); raf = requestAnimationFrame(loop); } else snd.quiet(); };
for (const [id, k] of [['rF', 'f'], ['rW', 'w'], ['rT', 't']]) { const r = $(id), up = () => { S[k] = +r.value; r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min)); }; r.addEventListener('input', () => { up(); snd.tick(); recompute(true); }); up(); }
for (const b of document.querySelectorAll('[data-set]')) b.addEventListener('click', () => { const [f, w, t] = b.dataset.set.split(',').map(Number); for (const [id, v] of [['rF', f], ['rW', w], ['rT', t]]) { $(id).value = v; $(id).dispatchEvent(new Event('input')); } clock = 0; fired = {}; snd.unlock(); });
const mute = $('mute'); snd.on = false; const setSnd = (on) => { snd.on = on; if (on) snd.unlock(); snd.mute(on); mute.setAttribute('aria-pressed', on); mute.querySelector('span').textContent = on ? '音效開' : '開啟音效'; }; mute.addEventListener('click', () => setSnd(!snd.on));
$('blake').textContent = (blake() / 1e5).toFixed(2); $('r0').textContent = GAS.R0 * 1e6;
try { sc = new Scene(cv, hi, calm); } catch (e) { console.error(e); box.classList.add('nogl'); } recompute(); size(); addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 100); }); document.fonts?.ready.then(() => { drawTrace(); drawCurve(); });
if ('IntersectionObserver' in window) new IntersectionObserver((e) => { vis = e[0].isIntersecting; run(); }, { threshold: 0.05 }).observe(box); document.addEventListener('visibilitychange', () => { run(); document.hidden ? snd.c?.suspend() : snd.c?.resume(); }); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); box.classList.add('nogl'); });
window.__sonic = { S, frame, get sc() { return sc; }, get sim() { return sim; }, get clock() { return clock; }, set clock(v) { clock = v; }, recompute }; run();
