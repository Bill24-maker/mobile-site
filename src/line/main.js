// Game C, conveyor quality control：60 seconds, two lanes, tap the bad cones. The rules live in logic.js.
import { CONES, LABEL, RANKS, RULE, TUT } from './data.js';
import { Line } from './logic.js';
import { makeSound } from './sound.js';
import { Plant } from './scene.js';
const $ = (i) => document.getElementById(i), q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => setTimeout(r, ms));
let hi = q.get('q') ? q.get('q') === 'hi' : !((navigator.hardwareConcurrency || 4) <= 3 || (navigator.deviceMemory || 4) <= 2), cut = 1;
const stage = $('stage'), layer = $('hits'), body = document.body, dpr = () => Math.min(devicePixelRatio || 1, hi ? 1.75 : 1.25) * cut; let plant = null, vis = true, raf = 0, last = 0, spd = 0.5, last10 = false, flat = false;
const G = new Line({
  spawn(it) { plant?.add(it); const b = it.btn = document.createElement('button'); b.type = 'button'; b.className = 'hit'; b.setAttribute('aria-label', '輸送帶上的冰淇淋，點按進行品管判斷'); const f = (e) => { e.preventDefault(); G.judge(it); }; b.addEventListener('pointerdown', f); b.addEventListener('click', f); layer.append(b); },
  caught(it, n) { off(it); const p = at(it); plant?.catch_(it); pop(p, `+${n} ${LABEL[it.kind]}攔下！`); SND.sndCatchDefect(); SND.shatter(0.55); if (G.combo >= 2) SND.sndCombo(G.combo); if (G.combo % 5 === 0) banner(G.combo); hud(); },
  wrong(it) { off(it); const p = at(it); plant?.wrong_(it); pop(p, '−30 這是良品！', 'bad'); flash(); SND.sndWrong(); hud(); },
  ship(it) { const p = at(it); off(it); plant?.gone(it, 1); pop(p, '+20 出貨', 'ok'); SND.sndGoodShip(); hud(); },
  miss(it) { const p = at(it); off(it); plant?.gone(it, 0); pop(p, '漏失 −50', 'bad'); flash(); SND.sndMiss(); SND.steam(0.4); hud(); },
  second(s) { if (s <= 10 && s >= 1) SND.sndLastSeconds(s); hud(); }, end() { finish(); },
});
const SND = makeSound(() => G);
const off = (it) => it.btn?.remove();
function at(it) { if (!plant || !it.view) return [stage.clientWidth / 2, 200]; const b = plant.box(it.view); return [Math.max(74, Math.min(stage.clientWidth - 74, b.x)), Math.max(130, b.y0)]; }
function pop([x, y], t, c = '') { const e = document.createElement('div'); e.className = 'pop ' + c; e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px'; stage.append(e); setTimeout(() => e.remove(), 950); }
function flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
function banner(n) { const b = $('banner'); b.innerHTML = `<b>×${n}</b>連擊`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); SND.ting(0.12); }
function hud() { const s = Math.ceil(G.timeLeft); $('timeVal').textContent = s; $('scoreVal').textContent = G.score; const c = $('comboVal'); if (c.textContent !== '×' + G.combo) { c.textContent = '×' + G.combo; c.classList.toggle('hot', G.combo >= 5); } $('caughtVal').textContent = G.caught; $('missedVal').textContent = G.missed; $('wrongVal').textContent = G.wrong; const l = s <= 10 && G.phase === 'run'; if (l !== last10) { last10 = l; stage.classList.toggle('rush', l); } }
const show = (id) => { for (const e of stage.querySelectorAll('.ov')) e.hidden = e.id !== id; stage.classList.toggle('asking', !!id); };
function full(on) { stage.classList.toggle('full', on); body.classList.toggle('playing', on); size(); }

async function tutorial() { show('ovTut'); let stop = false; $('tutSkip').onclick = () => { stop = true; }; for (let i = 0; i < 3 && !stop; i++) { $('tutN').textContent = i + 1; $('tutTitle').textContent = TUT[i][0]; $('tutText').textContent = TUT[i][1]; $('tutPic').dataset.k = i; $('tutBox').classList.remove('in'); void $('tutBox').offsetWidth; $('tutBox').classList.add('in'); SND.tone({ freq: 880 + i * 220, dur: 0.12, type: 'triangle', vol: 0.28 }); SND.ting(0.06); for (let t = 0; t < 17 && !stop; t++) await wait(100); } }
let seen = false, busy = false;
async function start() {
  if (busy) return; busy = true; full(true); G.reset(); G.phase = 'count'; plant?.clear(); layer.textContent = ''; $('result').hidden = true; hud(); SND.ambStart(); if (!seen) { seen = true; await tutorial(); } show('ovCount');
  for (const n of calm ? ['開始'] : ['3', '2', '1', '開始']) { const e = $('countNum'); e.textContent = n; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); SND.sndTick(n === '開始'); if (n === '開始') SND.steam(0.6); await wait(calm ? 300 : 560); }
  show(null); G.phase = 'run'; last10 = false; $('pauseBtn').disabled = false; SND.musStart(); busy = false; hud(); go();
}
function pause() { if (G.phase !== 'run') return; G.phase = 'pause'; SND.sndPause(); SND.musStop(); SND.ambStop(); show('ovPause'); $('pauseBtn').querySelector('span').textContent = '繼續'; }
function resume() { if (G.phase !== 'pause') return; G.phase = 'run'; SND.sndResume(); SND.ambStart(); SND.musStart(); show(null); $('pauseBtn').querySelector('span').textContent = '暫停'; go(); }
function finish() {
  $('pauseBtn').disabled = true; stage.classList.remove('rush'); layer.textContent = ''; SND.musStop(); setTimeout(() => SND.ambStop(), 1600); SND.sndTimeUp(); setTimeout(() => SND.sndStamp(), 620); const [r, m] = RANKS[G.rank()]; for (const i of ['rankVal', 'rankVal2']) $(i).textContent = r; $('ovScore').textContent = G.score; $('endScore').textContent = G.score; $('endCaught').textContent = `${G.caught} / ${G.defects}`; $('endMissed').textContent = G.missed; $('endWrong').textContent = G.wrong; $('endShipped').textContent = G.shipped; $('endCombo').textContent = '×' + G.maxCombo; $('endMsg').textContent = m; $('shareNote').textContent = ''; $('result').hidden = false; show('ovEnd'); hud();
  if (plant) for (let i = 0; i < 5; i++) setTimeout(() => { plant.burst({ x: (Math.random() - 0.5) * plant.W * 0.7, y: plant.dy + 1 + Math.random() * 1.6, z: 1.2, clone() { return { ...this, add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; } }; } }, ['#e30613', '#ffffff', '#f0a2ae', '#9db45a', '#f8efdc'][i], 24, 1); SND.ting(0.08); }, 200 + i * 260);
}
function leave(id) { full(false); show('ovStart'); plant?.clear(); G.phase = 'idle'; const e = $(id); e.scrollIntoView({ behavior: 'auto', block: 'start' }); }
for (const i of ['startBtn', 'againBtn', 'againBtn2']) $(i).onclick = start; $('resumeBtn').onclick = resume; $('pauseBtn').onclick = () => (G.phase === 'run' ? pause() : resume()); $('quitBtn').onclick = () => { SND.ambStop(); leave('h-game'); $('pauseBtn').querySelector('span').textContent = '暫停'; }; $('sheetBtn').onclick = () => leave('result'); $('reviewBtn').onclick = () => $('h-how').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
$('sndBtn').onclick = () => { const on = SND.on = !SND.on; const b = $('sndBtn'); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? '音效開' : '音效關'; if (on) { SND.beep(760, 0.09, 'sine', 0.04, 1040); if (G.phase === 'run' || G.phase === 'count') { SND.ambStart(); if (G.phase === 'run') SND.musStart(); } } else { SND.musStop(); SND.ambStop(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); cancelAnimationFrame(raf); } else go(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') G.phase === 'run' ? pause() : resume(); });

/* score card, 1080 x 1920 */
function card() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'), F = "'THU Latin','THU Game','PingFang TC','Microsoft JhengHei',sans-serif", W = (t, x, y, s, col, al = 'left', w = 900) => { g.fillStyle = col; g.textAlign = al; g.font = `${w} ${s}px ${F}`; g.fillText(t, x, y); }; g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#e30613'; g.fillRect(0, 0, 1080, 300); W('THU FOODVERSE', 80, 130, 64, '#fff'); W('遊戲 C　智慧工廠輸送帶品管', 80, 215, 46, '#fff');
  if (plant) { plant.draw(); const s = plant.r.domElement, k = Math.max(1080 / s.width, 620 / s.height), w = 1080 / k, h = 620 / k; g.drawImage(s, (s.width - w) / 2, Math.max(0, (s.height - h) * 0.55), w, h, 0, 300, 1080, 620); }
  g.fillStyle = '#111'; g.fillRect(0, 920, 1080, 14); W(RANKS[G.rank()][0], 80, 1060, 92, '#111'); W(String(G.score), 72, 1290, 230, '#e30613'); W('總分', 1000, 1290, 52, '#111', 'right'); [['攔下瑕疵', $('endCaught').textContent], ['漏失', $('endMissed').textContent], ['誤點', $('endWrong').textContent], ['最高連擊', $('endCombo').textContent]].forEach(([a, b], i) => { const y = 1410 + i * 88; g.fillStyle = '#111'; g.fillRect(80, y - 62, 920, 3); W(a, 80, y, 44, '#111', 'left', 700); W(b, 1000, y, 54, '#111', 'right'); }); W('你也來挑戰品管員！', 80, 1800, 50, '#e30613'); W('東海大學食品科學系　bill24-maker.github.io/mobile-site', 80, 1862, 32, '#111', 'left', 700); return c;
}
$('shareBtn').onclick = () => card().toBlob((b) => { if (!b) return; const f = new File([b], 'THU_FOODVERSE_score.png', { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f], title: 'THU FOODVERSE 成績卡' }).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; body.append(a); a.click(); a.remove(); $('shareNote').textContent = '成績卡已下載，可以從相簿分享到 IG 限時動態。'; } }, 'image/png');

function size() { if (!plant) return; const w = stage.clientWidth, h = stage.clientHeight; plant.size(w, h, dpr(), stage.classList.contains('full') ? (w < h ? 104 : 46) : 0); G.W = plant.W; }
let z = 0; addEventListener('resize', () => { clearTimeout(z); z = setTimeout(size, 90); });
const B = {}; function place() { for (const it of G.items) { if (!it.view || !it.btn) continue; const b = plant.box(it.view, B), w = Math.max(78, plant.k * 1.12); it.btn.style.cssText = `transform:translate(${(b.x - w / 2).toFixed(1)}px,${(b.y0 - 6).toFixed(1)}px);width:${w.toFixed(0)}px;height:${(b.y1 - b.y0 + 12).toFixed(0)}px;z-index:${it.lane + 1}`; } }
let demo = 0.4, scr = 0, acc = 0, fr = 0, low = 0;
function step(dt) {
  if (G.phase === 'run') G.update(dt); else if (G.phase === 'idle' && plant) { // the line keeps running before the shift starts
    demo -= dt; for (const it of [...G.items]) { it.x += it.speed * dt; if (it.x > G.x1) { G.drop(it); plant.gone(it, 1); it.view.g.u.sel.value = 0; plant.green = 0; } } if (demo < 0) { demo = 1.5; const it = { id: ++G.id, lane: G.id % 2, kind: 'good', cone: CONES[(G.id * 5) % 6], x: G.x0, speed: (G.x1 - G.x0) / 5.4 }; G.items.push(it); plant.add(it); } }
  const want = G.phase === 'run' ? (G.x1 - G.x0) / (4.9 - 2 * G.progress) : G.phase === 'pause' ? 0 : (G.x1 - G.x0) / 5.4; spd += (want - spd) * Math.min(1, dt * 5); if (!plant) return; plant.frame(dt, spd); if (G.phase === 'run') place(); if ((scr -= dt) < 0) { scr = 0.25; plant.screen({ v: G.phase === 'run' ? 0.3 + 0.7 * G.progress : 0.25, s: Math.ceil(G.timeLeft), ok: G.shipped, ng: G.caught }); }
}
function loop(t) { raf = requestAnimationFrame(loop); let dt = (t - last) / 1000; last = t; if (!(dt > 0)) return; if (!vis && !stage.classList.contains('full')) return; acc += dt; fr++; if (acc > 1) { low = fr / acc < 40 ? low + 1 : 0; if (low >= 2 && G.phase !== 'pause') { low = 0; if (cut > 0.62) { cut *= 0.82; size(); } else if (plant?.rt) { plant.rt.dispose(); plant.rt = null; plant.fu.on.value = 0; } } acc = fr = 0; } step(Math.min(dt, 0.05)); }
const go = () => { cancelAnimationFrame(raf); if (q.has('hold')) return; last = performance.now(); raf = requestAnimationFrame(loop); };
if ('IntersectionObserver' in window) new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; }, { rootMargin: '60px' }).observe(stage);
(async () => {
  try { plant = new Plant($('view'), hi, calm); await plant.load(); plant.on = (n) => { if (n === 'to') SND.servo(0.3); else if (n === 'down') SND.servo(0.18); else if (n === 'close') SND.pneu(0.18); else if (n === 'lift') { SND.clunk(); SND.ting(0.10); } else if (n === 'open') SND.pneu(0.14); else if (n === 'bin') { SND.sndBinDrop(); SND.shatter(0.8); } else if (n === 'scan' && G.phase === 'run') SND.scan(); }; size(); stage.classList.add('ready'); } catch (e) { console.error(e); plant = null; flat = true; stage.classList.add('flat'); $('ovStart').querySelector('h3').textContent = '這支手機開不了立體畫面'; $('ovStart').querySelector('p').textContent = '請更新瀏覽器或換一支手機再試。下面的玩法說明和瑕疵圖鑑可以先看。'; }
  $('startBtn').disabled = !plant; window.__line = { G, SND, step, size, get plant() { return plant; }, full, show, finish, card, place }; body.classList.add('loaded'); go(); void flat; void RULE;
})();
$('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); pause(); });
