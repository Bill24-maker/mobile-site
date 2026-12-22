// Game E, 食科英雄：wires the rules (logic.js) to the picture, the sound and the buttons.
import { T, solid, lin } from '../shared/gfx.js';
import { Game } from './logic.js';
import { SEGMENTS, GATE_X, ICE_SEG, END_TIPS } from './data.js';
import { loadHeroMesh, HeroView } from './hero.js';
import { BONES } from './bones.js';
import { World } from './world.js';
import { Foes, healGeo } from './foes.js';
import { FX } from './fx.js';
import { Post } from './post.js';
import { Sound } from './audio.js';
import { Hud, el, mmss } from './hud.js';

const FOV = 0.78, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, q = new URLSearchParams(location.search);
const load = (k, d) => { try { return localStorage.getItem('thu-heroes-' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('thu-heroes-' + k, v); } catch { /* private mode */ } };
const snd = new Sound(), hud = new Hud(calm), canvas = el('game');

document.body.classList.toggle('tall', innerWidth / innerHeight < 0.95);
let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { fail('這台裝置的瀏覽器沒有開啟 WebGL，無法顯示遊戲畫面。請改用新版的 Safari 或 Chrome。'); throw new Error('no webgl'); }
function fail(t) { el('btnStart').disabled = true; el('btnStart').textContent = '無法載入'; el('loadText').textContent = t; el('loadRow').classList.add('bad'); }

// three picture levels. 高 has bloom and floor reflections, 低 keeps the same models without shadows.
const TIER = { hi: { name: '高', dpr: 2, post: true, shadow: true, n: 1 }, mid: { name: '中', dpr: 1.5, post: false, shadow: true, n: 0.7 }, lo: { name: '低', dpr: 1, post: false, shadow: false, n: 0.45 } }, ORDER = ['hi', 'mid', 'lo'];
const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4; let tier = q.get('q') || load('q', '') || (cores <= 4 || mem <= 2 ? 'mid' : 'hi'), manual = !!(q.get('q') || load('q', '')); if (!TIER[tier]) tier = 'mid';

const scene = new T.Scene(), cam = new T.PerspectiveCamera(T.MathUtils.radToDeg(FOV), 2, 0.3, 190); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false;
const world = new World(renderer, scene, tier === 'hi'), foes = new Foes(scene), fx = new FX(scene, tier !== 'lo'); let post = null, hero = null, view = { w: 1, h: 1, dist: 9.6, aspect: 2 };
world.setZone(false);

// effect shaders write linear light; the same source works with and without the post pass
const patched = new WeakSet(); function finish(root) { root.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) if (m.isShaderMaterial && !patched.has(m)) { patched.add(m); m.fragmentShader = m.fragmentShader.replace(/}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); } }); } finish(scene);

const healG = healGeo(), healM = solid({ local: true, rim: 0.6, rimC: '#ffd9b0', grain: 0.4 }), heals = new Map();
const sporeG = new T.IcosahedronGeometry(0.17, 1), sporeM = new T.MeshStandardMaterial({ color: '#9dbb3a', roughness: 0.6, emissive: '#6a8a10', emissiveIntensity: 1.2 }), spores = new Map();
const COL = { ecoli: '#a04ae0', salmonella: '#e0305a', listeria: '#3fd0e8', mold: '#a9c24a', fat: '#f2b93a', blobling: '#f2b93a', crystal: '#9fe0ff', shard: '#9fe0ff', surgical: '#f2b93a', arm: '#ff8a3a', fourarm: '#9fe0ff' }, EL = { fire: lin('#ff6a1a'), ice: lin('#5fd0ff'), thunder: lin('#8a8cff'), phys: lin('#ffb27a') };
let el3 = 'phys', cine = 0, zoom = 0, punch = 0, hitPulse = 0, exposure = 1, gateRun = false, dustT = 0, iceZone = false;

const p3 = V(); function toScreen(x, y, z) { p3.set(x, y, z).project(cam); return [(p3.x * 0.5 + 0.5) * view.cw, (-p3.y * 0.5 + 0.5) * view.ch]; }
const metal = (e) => e.def.robot && e.kind !== 'fourarm';
const io = {
  land(e) { fx.quake(e.x, 0.9, '#ff9a9a'); snd.squish(); world.shake(4, 0.2); },
  slam(e, x, r, type) { snd.impact(0, 1.05); world.shake(type === 'crystal' ? 7 : 14, 0.45); if (type === 'fire') { fx.fire(x, 0.85); fx.quake(x, r); world.flash('#ff7a2a', 90); } else if (type === 'quake') { fx.quake(x, r); snd.quake(0, 0.7); } else { fx.ice(x, r * 1.15, type === 'ice' ? 1.25 : 1.0, 0.34); snd.iceCrack(); world.flash('#4fb4ff', 110); } punch = 0.5; },
  enrage(e) { snd.roar(); world.shake(12, 0.7); hud.banner(e.def.name, '暴走了，出手變快', 'red'); fx.ring(e.x, 6, '#ff3a2a', 0.8); hud.flash('#ff2a1a', 0.35); },
  warn() { snd.warn(); }, telegraph(o) { fx.mark(o); }, removeTele(o) { fx.unmark(o); },
  spit(s) { const m = new T.Mesh(sporeG, sporeM); scene.add(m); spores.set(s, m); snd.spit(); }, removeSpore(s, hit) { const m = spores.get(s); if (!m) return; scene.remove(m); spores.delete(s); if (hit) fx.splat(s.x, Math.max(0.1, s.y), 0, '#9dbb3a'); },
  spawn(e) { foes.add(e); if (e.y > 3) return; fx.dust(e.x, 0, iceZone); }, remove(e) { foes.remove(e); },
  tip(h) { hud.tip(h); },
  bossIn(e) { hud.bossName(e.def.name); hud.banner(e.def.name, '頭目來襲', 'red'); snd.bossIntro(); snd.setMusic('boss'); cine = 1.5; world.shake(9, 0.8); setTimeout(() => { fx.quake(e.x, 2.6); world.shake(16, 0.5); snd.impact(0, 1.3); }, 650); },
  bossDown(e, ice) { snd.impact(0, 1.5); snd.subDrop(); hud.flash('#fff', 0.55); hud.banner('擊破', e.def.name, ''); world.shake(16, 0.9); for (let i = 0; i < 5; i++) setTimeout(() => { fx.splat(e.x + rnd(-1.2, 1.2), rnd(0.6, 3), e.z, COL[e.kind], true); fx.ring(e.x, 3 + i, '#fff2d0', 0.6); if (metal(e)) snd.clank(); }, i * 170); snd.setMusic(ice ? 'ice' : 'factory'); },
  heroHurt(n) { snd.hurt(); hud.hurt(); hitPulse = 1; world.shake(8, 0.28); const h = game.hero, s = toScreen(h.x, 2.3, 0); hud.num(s[0], s[1], '-' + Math.round(n), 'me'); fx.burst(10, () => ({ x: h.x, y: 1.2, z: 0.4, vx: rnd(-5, 5), vy: rnd(0, 6), k: 1, s: rnd(0.3, 0.6), L: rnd(0.15, 0.35), d: 3, g: 8, c: [3, 0.3, 0.2] })); try { if (snd.enabled) navigator.vibrate?.(35); } catch { /* not allowed */ } },
  heroDown() { snd.subDrop(); hud.flash('#000', 0.5); }, lose() { el('lose').hidden = false; show(false); snd.setMusic('off'); },
  hit(e, n, type, tag, heavy) {
    const y = e.centerY(), dir = Math.sign(e.x - game.hero.x) || 1; if (type === 'phys') fx.hit(e.x - dir * e.def.radius * 0.6, Math.min(y + rnd(-0.2, 0.3), 2.2), e.z, dir, metal(e) ? '#ffd9a0' : COL[e.kind], heavy); else fx.splat(e.x, y, e.z, type === 'fire' ? '#ff7a1a' : type === 'ice' ? '#8fe0ff' : type === 'thunder' ? '#8a9aff' : COL[e.kind]);
    if (type === 'phys') { snd.punch(heavy); metal(e) ? snd.clank() : snd.squish(); world.shake(heavy ? 7 : 2.4, heavy ? 0.22 : 0.1); if (heavy) punch = Math.max(punch, 0.7); }
    const s = toScreen(e.x, y + e.def.height * 0.45, e.z); hud.num(s[0], s[1], n, tag + ' ' + type + (heavy ? ' heavy' : ''));
  },
  kill(e) { fx.splat(e.x, e.centerY(), e.z, COL[e.kind], e.def.boss); snd.splat(!!e.def.boss); if (e.kind === 'crystal' || e.kind === 'shard') snd.glass(0, 0.4); },
  swing() { el3 = 'phys'; snd.swing(); }, strike(i, n, heavy) { if (heavy) { const x = game.hero.x + game.hero.face * 1.3; fx.ring(x, 2.2, '#ffb27a', 0.35); if (!n) world.shake(3, 0.14); } },
  cast(k) { el3 = k; snd.skill(k); const h = game.hero; if (k === 'ice') fx.seal(h.x, 1.35, -0.7, 1.9, 0.5, true, -1); const c = EL[k]; fx.burst(18, () => { const a = rnd(0, 6.28), r = rnd(1, 2); return { x: h.x + Math.cos(a) * r, y: 1.2 + Math.sin(a) * r, z: 0.2, vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, k: 1, s: rnd(0.25, 0.5), L: 0.22, d: 0, c: [c.r * 3, c.g * 3, c.b * 3] }; }); },
  fire(x) { fx.fire(x); world.flash('#ff7a2a', 150); world.shake(9, 0.35); punch = 0.8; },
  ice(x) { fx.ice(x); world.flash('#3f9cff', 95); world.shake(13, 0.34); hud.flash('#bfe6ff', 0.4); punch = 1.2; exposure = 1.15; },
  thunder(x, chain) { const from = V(x, 2.6, 0.2); fx.thunder(from, chain.length ? chain.map((e) => V(e.x, e.centerY(), e.z)) : [V(x + game.hero.face * 4, 0.2, 0)]); world.flash('#9aa4ff', 160); world.shake(8, 0.3); hud.flash('#cdd4ff', 0.28); punch = 0.7; },
  ultStart(card) { if (card.kind === 'ice_glass') fx.seal(game.hero.x, 1.7, -0.9, 3.1, 0.9, true, -1); snd.ult(card.kind); hud.ult(card); cine = 1.4; exposure = 0.35; el3 = card.kind === 'ice_glass' ? 'ice' : card.kind === 'lightning' ? 'thunder' : 'fire'; },
  ultHit(card, hits, sh) {
    world.shake(sh[0] * (calm ? 0.3 : 1.2), sh[1]); hud.flash('#fff', 0.85); exposure = 1.9; punch = 1.4; const k = card.kind, x = game.hero.x, c = game.camX, W = game.halfW, n = 5;
    const at = (i) => c - W * 0.85 + (i + 0.5) / n * W * 1.7;
    if (k === 'fire' || k === 'mix') for (let i = 0; i < n; i++) setTimeout(() => fx.fire(at(i), 1.15), i * 60);
    if (k === 'ice_glass' || k === 'mix') for (let i = 0; i < n; i++) setTimeout(() => fx.ice(at(i), 2.9, 1.75, 0.5), i * 55 + (k === 'mix' ? 200 : 0));
    if (k === 'lightning' || k === 'mix') for (let i = 0; i < 6; i++) setTimeout(() => fx.thunder(V(at(i % n), 7, 0), [V(at(i % n) + rnd(-1, 1), 0.4, 0)]), i * 80);
    if (k === 'sonic_quake') for (let i = 0; i < 6; i++) setTimeout(() => { fx.ring(x, 5 + i * 2.2, i % 2 ? '#ffe2c0' : '#8fe0ff', 0.75); fx.quake(x + (i % 2 ? 1 : -1) * i * 1.6, 1.6); }, i * 85);
    world.flash(k === 'ice_glass' ? '#8fe0ff' : k === 'lightning' ? '#aab4ff' : '#ff9a4a', 260);
  },
  segment(i, label) { hud.stage(label); const [a, b] = label.split(' ').length > 2 ? [label.split(' ').slice(2).join(' ') || label, label.split(' ').slice(0, 2).join(' ')] : [label.split(' ')[1], label.split(' ')[0]]; if (!SEGMENTS[i].boss) hud.banner(a, b); hud.go(false); iceZone = i >= ICE_SEG; if ((world.zone === 'ice') !== iceZone) world.setZone(iceZone); if (!SEGMENTS[i].boss) snd.setMusic(iceZone ? 'ice' : 'factory'); },
  wave(n, t) { hud.wave(n, t); }, go(b) { hud.go(b); if (b) snd.heal(); },
  gate(s) { if (s === 'start') { hud.go(false); hud.cine(true); snd.gateOpen(); world.shake(6, 1.8); hud.banner('急速冷凍庫', '大門開啟中', ''); gateRun = true; } else if (s === 'move') { world.opening = true; world.shake(12, 0.9); } else if (s === 'burst') { hud.flash('#e9f7ff', 1); exposure = 2.6; world.shake(20, 1.1); for (let i = 0; i < 3; i++) setTimeout(() => fx.ice(GATE_X - 5 + i * 3, 2.4, 1.2), i * 120); setTimeout(() => { world.setZone(true); iceZone = true; }, 650); } else { hud.cine(false); hud.go(true); snd.setMusic('ice'); gateRun = false; } },
  win() { snd.win(); hud.banner('冷鏈守護成功', '最終頭目 粗大冰晶 已擊破'); hud.flash('#fff', 0.7); for (let i = 0; i < 7; i++) setTimeout(() => fx.ring(game.hero.x, 4 + i * 1.5, i % 2 ? '#fff' : '#ffb27a', 0.9), i * 260); },
  result(s) { show(false); snd.setMusic('off'); el('endStats').innerHTML = [['通關時間', mmss(s.time)], ['擊倒敵人', s.kills + ' 個'], ['最高連擊', s.best], ['全攻擊', s.ults + ' 次'], ['重新挑戰', s.retries + ' 次'], ['剩餘血量', s.hp + ' / 220']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); el('endTips').innerHTML = s.tips.map((t) => `<p>${t}</p>`).join('') + END_TIPS; el('end').hidden = false; el('end').scrollTop = 0; },
  reset() { fx.clear(); hud.clear(); world.resetGate(); iceZone = false; snd.setMusic('factory'); }, retry(ice) { fx.clear(); hud.clear(); world.setZone(ice); snd.setMusic(ice ? 'ice' : 'factory'); },
  heal(n) { snd.heal(); const h = game.hero, s = toScreen(h.x, 2.4, 0); hud.num(s[0], s[1], '+' + n, 'heal'); fx.burst(18, () => ({ x: h.x + rnd(-0.5, 0.5), y: rnd(0.2, 1.4), z: 0.3, vy: rnd(1.5, 3.5), k: 0, s: rnd(0.12, 0.26), L: rnd(0.5, 0.9), d: 1, c: [1.6, 1.4, 1.1] })); }, removeHeal(p) { const m = heals.get(p); if (m) { scene.remove(m); heals.delete(p); } },
};
fx.onShatter = (x, R, k) => { snd.glass(0, 0.9 * k); snd.impact(0, 0.55); world.shake(9 * Math.min(1.3, k), 0.26); world.flash('#4fa8ff', 60); punch = Math.max(punch, 0.8); };
const game = new Game(io);

function applyTier() {
  const t = TIER[tier]; if (t.post && !post) { try { post = new Post(renderer); } catch { tier = 'mid'; return applyTier(); } } renderer.shadowMap.enabled = t.shadow; world.sun.castShadow = t.shadow; fx.setLevel(tier !== 'lo'); world.fu.uMir.value = t.post ? 1 : 0; world.snow.geometry.setDrawRange(0, Math.round(world.snow.geometry.attributes.position.count * t.n)); world.shafts.count = tier === 'lo' ? 12 : 34; scene.traverse((o) => { if (o.material && !o.material.isShaderMaterial) for (const m of [].concat(o.material)) m.needsUpdate = true; }); el('btnQuality').querySelector('b').textContent = t.name; el('btnQuality').setAttribute('aria-label', '畫質' + t.name); resize();
}
function resize() {
  const W = innerWidth, H = innerHeight, tall = W / H < 0.95; document.body.classList.toggle('tall', tall); const box = canvas.getBoundingClientRect(), cw = Math.max(1, box.width), ch = Math.max(1, box.height), d = Math.min(TIER[tier].dpr, devicePixelRatio || 1) * (view.cut || 1);
  renderer.setPixelRatio(1); const w = Math.round(cw * d), h = Math.round(ch * d); if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false); post?.size(w, h); const a = cw / ch; Object.assign(view, { w, h, cw, ch, aspect: a, dist: a < 1.2 ? 14 : a < 1.5 ? 11 : 9.6 }); cam.aspect = a; lift(tall); game.halfW = view.dist * Math.tan(FOV / 2) * a; world.snow.material.uniforms.s.value = h / 600; hud.v.pos = null;
}
// On a low landscape screen the buttons need the bottom strip, so the whole picture moves up until the feet of the fighters stand above them.
function lift(tall) {
  const b = document.body.classList.contains('playing') && !tall ? el('btnFire').getBoundingClientRect() : null, g = view.ch * 0.755; let up = 0; if (b && b.height) up = Math.max(0, Math.min(view.ch * 0.16, g - (b.top - view.ch * 0.045)));
  if (up > 1) cam.setViewOffset(view.cw, view.ch, 0, up, view.cw, view.ch); else cam.clearViewOffset(); cam.updateProjectionMatrix(); view.up = up;
}
let pend = 0; const later = () => { clearTimeout(pend); pend = setTimeout(resize, 90); }; addEventListener('resize', later); addEventListener('orientationchange', later); window.visualViewport?.addEventListener('resize', later);

const hand = [V(), V()], ID = Object.fromEntries(BONES.map((b, i) => [b[0], i])), vp = new T.Matrix4(); let time = 0;
function draw(real, dt) { animate(real, dt); paint(real); }
function animate(real, dt) {
  time += real; const h = game.hero, x = game.camX; for (const [p, m] of spores) { m.position.set(p.x, p.y, 0); m.rotation.set(p.t * 5, p.t * 4, 0); if (Math.random() < 0.4) fx.p({ x: p.x, y: p.y, z: 0, k: 2, s: 0.2, s1: 0.5, L: 0.35, a: 0.35, c: [0.5, 0.6, 0.2] }); }
  for (const p of game.heals) { let m = heals.get(p); if (!m) { m = new T.Mesh(healG, healM); m.castShadow = true; scene.add(m); heals.set(p, m); } m.position.set(p.x, 0.62 + Math.sin(p.t * 3.4) * 0.1, 0.3); m.rotation.set(0.12, p.t * 2.2, 0.1); m.visible = p.t < 11 || Math.floor(p.t * 8) % 2 === 0; }
  hero.element.lerp(EL[el3], Math.min(1, real * 14)); hero.update(dt, real, h, iceZone ? -2.4 : 0); const on = h.act && (h.act.kind === 'atk' || h.act.kind === 'ult' || h.act.kind === 'fire') && h.act.t > h.act.hitAt * 0.45 && h.act.t < h.act.hitAt * 2.0; if (dt > 0) fx.sword(hero.tip, hero.base, on, EL[el3]);
  { const a = h.act, k = a && a.kind !== 'atk' ? (a.t < a.hitAt || a.kind === 'ult' ? Math.min(1, a.t / 0.12) : Math.max(0, 1 - (a.t - a.hitAt) / 0.22)) : 0; hand[0].setFromMatrixPosition(hero.bones[ID.handR].matrixWorld); hand[1].setFromMatrixPosition(hero.bones[ID.handL].matrixWorld); fx.hands(hand, k, EL[el3]); }
  if (h.moving && (dustT -= dt) < 0) { dustT = 0.13; fx.dust(h.x - h.face * 0.2, h.face, iceZone); }
  foes.update(dt, h); if (TIER[tier].n > 0.5 && Math.random() < real * 5 && !iceZone) fx.p({ x: x + rnd(-9, 9), y: 0.1, z: rnd(-5, -2.4), vy: rnd(0.5, 1), k: 2, s: 0.8, s1: 2.6, L: 2.4, a: 0.1, c: [0.8, 0.6, 0.45] }); fx.update(dt, real);
  cine = Math.max(0, cine - real); zoom += ((cine > 0 ? 1 : 0) - zoom) * Math.min(1, real * 5); punch *= Math.pow(0.002, real); hitPulse *= Math.pow(0.02, real); exposure += (1 - exposure) * Math.min(1, real * 3.2);
  const amp = calm ? 0.25 : 1, g = gateRun ? 1 : 0; view.g = (view.g || 0) + (g - (view.g || 0)) * Math.min(1, real * 2); const dist = view.dist * (1 - zoom * 0.1 - punch * 0.022 * amp + view.g * 0.16), lead = (h.x - x) * 0.05; world.update(real, dt, x, cam);
  cam.position.set(x + lead + world.sx * amp, 2.75 + zoom * -0.35 + view.g * 0.5 + world.sy * amp + (view.aspect < 1.2 ? 0.6 : 0), dist); cam.lookAt(x + lead * 1.6 + world.sx * amp * 0.6, 2.02 + view.g * 0.9 + world.sy * amp * 0.7 + (view.aspect < 1.2 ? 0.35 : 0), 0); cam.rotation.z += world.sx * 0.012 * amp; cam.updateMatrixWorld();
}
function paint() {
  const amp = calm ? 0.25 : 1; renderer.info.reset(); if (TIER[tier].post) { const t = post.render(scene, cam, { hit: hitPulse * amp, ice: iceZone ? 1 : 0, t: time, ex: exposure * 1.05 }); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); world.fu.uPrev.value = t; world.fu.uVP.value.copy(vp); } else { renderer.toneMappingExposure = 1.05 * exposure; renderer.setRenderTarget(null); renderer.render(scene, cam); }
}

/* loop, with a step down when the phone cannot keep up */
let last = 0, raf = 0, slow = 0, frames = 0, acc = 0, paused = false, idle = 0; const perf = { fps: 0 };
function frame(t) {
  raf = requestAnimationFrame(frame); let real = (t - last) / 1000; last = t; if (!(real > 0)) return; if (real > 0.25) real = 0.016; acc += real; frames++;
  if (acc > 1) { perf.fps = frames / acc; if (game.running && !paused) { slow = perf.fps < 42 ? slow + 1 : Math.max(0, slow - 1); if (slow >= 3) { slow = 0; if (!manual && tier !== 'lo') { tier = ORDER[ORDER.indexOf(tier) + 1]; applyTier(); } else if ((view.cut || 1) > 0.7) { view.cut = (view.cut || 1) * 0.85; resize(); } } } acc = frames = 0; }
  if (paused) return; if (!game.running) { idle += real; if (idle < 0.033) return; real = idle; idle = 0; attract(real); return; } step(Math.min(real, 0.05));
}
function step(real) { const dt = game.update(real); draw(real, dt); hud.stats(game); }
// behind the title card the hero stands guard and the plant keeps running
function attract(real) { if (el('start').hidden) { draw(real, game.held ? 0 : real * 0.6); return; } game.camX = 9.5 + Math.sin(time * 0.16) * 2.2; game.hero.x = game.camX + (view.aspect > 1.2 ? game.halfW * 0.44 : 0.4); game.hero.face = -1; draw(real, real); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); snd.ctx?.suspend(); } else { last = performance.now(); raf = requestAnimationFrame(frame); if (!paused) snd.ctx?.resume(); } });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); fail('顯示記憶體不足，畫面已停止。請重新整理頁面再試一次。'); el('start').hidden = false; });

/* buttons */
const show = (b) => { document.body.classList.toggle('playing', b); el('hud').hidden = el('controls').hidden = !b; resize(); if (!b) { game.input.left = game.input.right = game.input.attack = false; } };
const hold = (b, k, f) => { const dn = (e) => { e.preventDefault(); snd.unlock(); b.classList.add('down'); if (k) game.input[k] = true; f?.(); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } }, up = () => { b.classList.remove('down'); if (k) game.input[k] = false; }; b.addEventListener('pointerdown', dn); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
hold(el('btnAttack'), 'attack', () => game.attack()); for (const k of ['fire', 'ice', 'thunder']) hold(el('btn' + k[0].toUpperCase() + k.slice(1)), null, () => game.skill(k)); hold(el('btnUlt'), null, () => game.ult());
// Safari: a touch on the controls must not start a page swipe, a text selection or a double-tap zoom
el('controls').addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
// one wide pad: the first touch picks the side, after that a short slide the other way turns the hero at once
{ const pad = el('pad'), L = el('btnLeft'), R = el('btnRight'); let id = null; let dir = 0, far = 0; const TURN = 16, set = (d) => { dir = d; game.input.left = d < 0; game.input.right = d > 0; L.classList.toggle('down', d < 0); R.classList.toggle('down', d > 0); }, at = (e, first) => { const x = e.clientX; if (first) { const b = pad.getBoundingClientRect(); far = x; set(x > b.left + b.width / 2 ? 1 : -1); return; } if ((x - far) * dir > 0) far = x; else if ((far - x) * dir > TURN) { far = x; set(-dir); } }, off = (e) => { if (e.pointerId !== id) return; id = null; set(0); }; pad.addEventListener('pointerdown', (e) => { e.preventDefault(); snd.unlock(); id = e.pointerId; try { pad.setPointerCapture(id); } catch { /* synthetic event */ } at(e, true); }); pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, off); pad.addEventListener('contextmenu', (e) => e.preventDefault()); }
const KEY = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyJ: 'attack' }; addEventListener('keydown', (e) => { if (!game.running || paused) return; if (KEY[e.code]) { game.input[KEY[e.code]] = true; if (e.code === 'KeyJ' && !e.repeat) game.attack(); e.preventDefault(); } else if (!e.repeat) { const k = { Digit1: 'fire', Digit2: 'ice', Digit3: 'thunder' }[e.code]; if (k) game.skill(k); else if (e.code === 'KeyK' || e.code === 'Space') { e.preventDefault(); game.ult(); } } }); addEventListener('keyup', (e) => { if (KEY[e.code]) game.input[KEY[e.code]] = false; }); addEventListener('blur', () => { game.input.left = game.input.right = game.input.attack = false; });
const mute = (on) => { snd.setEnabled(on); const b = el('btnSound'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? '音效開' : '音效關'); save('snd', on ? '1' : '0'); }; mute(load('snd', '1') === '1'); el('btnSound').onclick = () => { snd.unlock(); mute(!snd.enabled); };
el('btnQuality').onclick = () => { tier = ORDER[(ORDER.indexOf(tier) + 1) % 3]; manual = true; view.cut = 1; save('q', tier); applyTier(); };
const fsE = () => document.fullscreenElement || document.webkitFullscreenElement, root = document.documentElement; if (!(root.requestFullscreen || root.webkitRequestFullscreen)) { el('btnFull').hidden = true; el('a2hs').hidden = !touch || navigator.standalone === true; } el('btnFull').onclick = async () => { try { if (fsE()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root); await screen.orientation?.lock?.('landscape'); } } catch { /* orientation lock is optional */ } };
const pause = (b) => { if (!game.running) return; paused = b; el('pause').hidden = !b; if (b) { game.input.left = game.input.right = game.input.attack = false; snd.ctx?.suspend(); } else { last = performance.now(); snd.ctx?.resume(); } }; el('btnPause').onclick = () => pause(true); el('btnResume').onclick = () => pause(false); addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') pause(!paused); });
const begin = () => { snd.unlock(); for (const i of ['start', 'end', 'lose', 'pause']) el(i).hidden = true; paused = false; show(true); game.start(); hud.v = {}; last = performance.now(); };
el('btnStart').onclick = begin; el('btnAgain').onclick = begin; el('btnRetry').onclick = () => { snd.unlock(); el('lose').hidden = true; show(true); game.retry(); };

async function boot() {
  const bar = (k) => { el('loadFill').style.transform = `scaleX(${k})`; el('loadText').textContent = '載入中 ' + Math.round(k * 100) + '%'; };
  try {
    bar(0.05); const geo = await loadHeroMesh(new URL('hero.bin', import.meta.url), (k) => bar(0.05 + k * 0.6)); hero = new HeroView(geo); hero.group.scale.setScalar(1.18); scene.add(hero.group); for (const r of hero.rib) scene.add(r.m); finish(scene); applyTier(); bar(0.75); await new Promise((r) => setTimeout(r, 30));
    // build every shader before the first fight so nothing stutters later
    const fake = Object.keys(foes.g).map((k, i) => { const m = new T.Mesh(foes.g[k], foes.mat(k)); m.position.set(8 + i, 1, 0); m.castShadow = true; scene.add(m); (foes.pool[k] ||= []).push(m); return m; }); renderer.compile(scene, cam); bar(0.9); await new Promise((r) => setTimeout(r, 30)); draw(0.016, 0.016); for (const m of fake) { scene.remove(m); } bar(1);
    el('btnStart').disabled = false; el('btnStart').textContent = '開始遊戲'; el('loadRow').classList.add('done'); document.body.classList.add('ready'); if (!q.has('hold')) { last = performance.now(); raf = requestAnimationFrame(frame); }
  } catch (e) { console.error(e); fail('載入失敗，請檢查網路後重新整理頁面。'); }
}
// test hook, used by the acceptance scripts
window.__game = { game, world, fx, foes, hud, snd, step, draw, lite: animate, attract, begin, perf, view, feet: () => toScreen(game.camX, 0, 0)[1], get tier() { return tier; }, info: () => ({ ...renderer.info.render, programs: renderer.info.programs.length }), warp(i) { game.clear(); if (i >= ICE_SEG) { game.gateDone = true; world.setZone(true); } game.hero.x = SEGMENTS[i].x0 + 2; game.camX = game.hero.x + 4; game.enter(i); }, killAll() { for (const e of game.enemies.slice()) if (!e.dead) { e.hp = 1; game.damage(e, 9999, 'phys', 0); } }, setTier(t) { tier = t; manual = true; applyTier(); } };
boot();
