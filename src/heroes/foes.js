// Enemies. Microbes are modelled after electron micrographs (rods with fimbriae and flagella,
// an Aspergillus head, fat globules, hexagonal ice) and blown up to monster size. The three
// bosses are articulated: their arms reach the marked spot by inverse kinematics.
import { T, solid, Builder, M, lin, rand, dotTexture } from '../shared/gfx.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { hexPrism } from './world.js';

const BIG = 1.16; // drawn a little larger than the collision radius so shapes read on a phone
const P2 = Math.PI / 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (x) => x * x * (3 - 2 * x);

// whips: x along the filament 0..1, y phase. The vertex shader bends them, no CPU work.
const WHIP_DECL = 'attribute vec3 aW; uniform float uSwim,uWob;';
const WHIP = `
 { float k=aW.x; if(k>0.){ float w=sin(uT*11.-k*7.+aW.y)*k; transformed+=vec3(cos(aW.z)*.0,1.,0.)*w*.17*uSwim; transformed.z+=cos(uT*11.-k*7.+aW.y)*k*.17*uSwim; }
   float b=sin(uT*7.+position.x*5.+position.y*4.)*.03*uWob; transformed+=objectNormal*b*(1.-step(.001,k)); }`;
class Bio extends Builder {
  constructor() { super(); this.w = []; }
  geo(g, col, rm, o = {}) { const n = g.attributes.position.count; super.geo(g, col, rm, o); for (let i = 0; i < n; i++) this.w.push(...(o.w ? o.w(i, n) : [0, 0, 0])); return this; }
  whip(a, dir, L, r, col, ph, seg = 12) { // tapered filament starting at a
    const pts = [], d = V(...dir).normalize(), s = V(0, 1, 0).cross(d).normalize(); for (let i = 0; i <= seg; i++) { const k = i / seg; pts.push(V(...a).addScaledVector(d, L * k).addScaledVector(s, Math.sin(k * 7 + ph) * 0.05 * k)); } const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 5), row = 6;
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.floor(i / row) / seg, c = pts[Math.min(seg, Math.floor(i / row))], q = 1 - k * 0.65; p.setXYZ(i, c.x + (p.getX(i) - c.x) * q, c.y + (p.getY(i) - c.y) * q, c.z + (p.getZ(i) - c.z) * q); } return this.geo(g, col, [0.3, 0, 0.1], { w: (i) => [Math.max(0.002, Math.floor(i / row) / seg), ph, 0] });
  }
  build() { const g = super.build(); g.setAttribute('aW', new T.Float32BufferAttribute(this.w, 3)); return g; }
}
const lump = (g, a, f) => { if (!g.index) { g.deleteAttribute('uv'); g = mergeVertices(g, 1e-3); } const p = g.attributes.position, n = g.attributes.normal, v = V(), m = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); const h = Math.sin(v.x * f + 1) * Math.sin(v.y * f * 1.3 + 2) * Math.sin(v.z * f * 1.1) + 0.5 * Math.sin(v.x * f * 2.3 + v.y * 5) * Math.sin(v.z * f * 2.1 + 1); v.addScaledVector(m, h * a); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
function rod(L, R, c, o = {}) { // cell facing -x (like the old models), poles rounded
  const b = new Bio(), r = rand(o.seed || 3), k = lin(c), deep = k.clone().multiplyScalar(0.35), g = lump(new T.CapsuleGeometry(R, L - 2 * R, 8, 22).rotateZ(P2), R * 0.06, 9 / R * 0.5); b.geo(g, k, [0.26, 0, 0.02]);
  for (let i = 0; i < 3; i++) b.sph(R * (0.42 - i * 0.06), o.core || '#ffd2f4', [0.4, 0, 0.5], { at: [(-0.24 + i * 0.24) * L, R * 0.12, R * 0.52], seg: 12, rows: 9, scale: [1.3, 0.8, 0.62] }); // nucleoid glowing through the wall
  for (let i = 0; i < (o.hair ?? 110); i++) { const a = r() * 6.28, x = (r() - 0.5) * (L - R * 1.1), q = Math.abs(x) > L / 2 - R ? 0.8 : 1; const g2 = new T.ConeGeometry(0.011, 0.13 + r() * 0.1, 3, 1); g2.translate(0, 0.06, 0); b.geo(g2, k.clone().lerp(new T.Color(1, 1, 1), 0.35), [0.5, 0, 0.06], { at: [x, Math.cos(a) * R * q, Math.sin(a) * R * q], rot: [a, 0, (r() - 0.5) * 0.9] }); }
  // attachment organ at the front: a ring of hooks around a dark pore
  b.tor(R * 0.36, R * 0.1, deep, [0.3, 0, 0], { at: [-L / 2 + R * 0.1, 0, 0], rot: [0, P2, 0], seg: 18 }); b.sph(R * 0.3, '#12020c', [0.2, 0, 0], { at: [-L / 2 + R * 0.14, 0, 0], seg: 12, rows: 8 }); for (let i = 0; i < 9; i++) { const a = i * 0.698, h = new T.ConeGeometry(R * 0.075, R * 0.42, 5); h.translate(0, R * 0.2, 0); b.geo(h, '#f3e8d0', [0.3, 0, 0.05], { at: [-L / 2 + R * 0.06, Math.cos(a) * R * 0.36, Math.sin(a) * R * 0.36], rot: [a, 0, 0.9, 'XYZ'] }); }
  for (const w of o.whips || []) b.whip(...w); return b.build();
}
const around = (n, R, L, len, seed) => { const r = rand(seed); return Array.from({ length: n }, (_, i) => { const a = i / n * 6.28 + r(), x = (r() - 0.3) * L * 0.8; return [[x, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9], [0.55 + r() * 0.6, Math.cos(a), Math.sin(a)], len * (0.8 + r() * 0.5), 0.022, '#ffb3cf', r() * 6]; }); };

function shapes() {
  const G = {};
  G.ecoli = rod(1.25, 0.37, '#6a2fae', { seed: 4, core: '#ff9df0', whips: [0, 1, 2, 3].map((i) => [[0.52, (i - 1.5) * 0.12, (i % 2 - 0.5) * 0.2], [1, (i - 1.5) * 0.16, (i % 2 - 0.5) * 0.4], 1.05, 0.026, '#c9a0ff', i * 1.4, 14]) });
  G.salmonella = rod(1.1, 0.36, '#b81a4c', { seed: 9, core: '#ffd08a', hair: 70, whips: around(13, 0.36, 1.1, 0.85, 5) });
  G.listeria = rod(0.82, 0.24, '#1f9fb8', { seed: 12, core: '#dffcff', hair: 60, whips: [0, 1, 2].map((i) => [[0.32, (i - 1) * 0.1, 0], [1, (i - 1) * 0.3, (i - 1) * 0.2], 0.6, 0.017, '#a9f2ff', i * 2, 10]) });
  { const b = new Bio(), r = rand(8); b.geo(lump(new T.SphereGeometry(0.34, 22, 16), 0.02, 14), '#5c6a24', [0.6, 0, 0.02]); for (let i = 0; i < 74; i++) { const y = 1 - (i + 0.5) / 74 * 1.75, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = V(Math.cos(a) * q, y, Math.sin(a) * q), n = 3 + (i % 2); b.geo(new T.ConeGeometry(0.035, 0.16, 5).translate(0, 0.08, 0), '#a7b565', [0.6, 0, 0], { at: d.clone().multiplyScalar(0.33).toArray(), rot: new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).toArray().slice(0, 3) }); for (let k = 0; k < n; k++) b.geo(new T.IcosahedronGeometry(0.062 - k * 0.004, 1), k % 2 ? '#7f9336' : '#93a84a', [0.75, 0, 0.03], { at: d.clone().multiplyScalar(0.52 + k * 0.1).add(V((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03)).toArray() }); } b.whip([0, -0.3, 0], [0.12, -1, 0], 1.25, 0.1, '#c5c79a', 0.5, 12); for (let i = 0; i < 4; i++) b.whip([0.05, -1.3, 0], [Math.cos(i * 1.6) * 0.8, -0.7, Math.sin(i * 1.6)], 0.5, 0.03, '#c5c79a', i, 8); G.mold = b.build(); }
  const fat = (R, seed) => { const b = new Bio(), r = rand(seed), g = lump(new T.IcosahedronGeometry(R, 4), R * 0.05, 3 / R); b.geo(g, '#e8a318', [0.1, 0, 0.03]); for (let i = 0; i < 9; i++) { const a = r() * 6.28, y = (r() - 0.55) * 1.4, q = Math.sqrt(Math.max(0, 1 - y * y)), s = R * (0.2 + r() * 0.26); b.geo(new T.IcosahedronGeometry(s, 3), i % 3 ? '#f2b93a' : '#d98e0c', [0.1, 0, 0.04], { at: [Math.cos(a) * q * R * 0.88, y * R * 0.88, Math.sin(a) * q * R * 0.88] }); } for (let i = 0; i < 3; i++) b.geo(new T.IcosahedronGeometry(R * 0.11, 2), '#fff3c9', [0.12, 0, 0.35], { at: [-R * 0.62, R * (0.3 - i * 0.28), R * (0.5 + 0.12 * (i % 2))] }); return b.build(); };
  G.fat = fat(0.62, 3); G.blobling = fat(0.32, 6);
  const ice = (n, s, seed) => { const b = new Bio(), r = rand(seed), C = ['#9fd8ff', '#cdefff', '#5fb0ee', '#e4f7ff']; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), t = i === 0 ? 0 : 0.35 + r() * 0.55; hexPrism(b, Math.cos(a) * 0.2 * s * (i ? 1 : 0), 0, Math.sin(a) * 0.16 * s * (i ? 1 : 0), (0.15 + r() * 0.1) * s, (i ? 0.55 + r() * 0.65 : 1.35) * s, [Math.sin(a) * t, r(), -Math.cos(a) * t], C[i % 4], [0.07, 0.02, 0.06], (v) => 0.5 + Math.min(0.7, v.y * 0.5 / s)); } b.geo(new T.OctahedronGeometry(0.2 * s, 0), '#2a8cff', [0.1, 0, 1], { at: [-0.12 * s, 0.62 * s, 0.3 * s] }); return b.build(); };
  G.crystal = ice(12, 1, 4); G.shard = ice(6, 0.46, 9); return G;
}
export class Foes {
  constructor(scene) {
    this.scene = scene; this.g = shapes(); this.list = new Map(); this.sg = new T.IcosahedronGeometry(0.17, 1); this.pool = {};
    this.spec = { ecoli: { rim: 1.5, rimC: '#ff8af0', wob: 1 }, salmonella: { rim: 1.4, rimC: '#ffb070', wob: 1 }, listeria: { rim: 1.7, rimC: '#c8ffff', wob: 0.6 }, mold: { rim: 0.7, rimC: '#e8ff9a', wob: 0.4 }, fat: { rim: 0.7, rimC: '#fff0b0', wob: 2.2, env: 1.5 }, blobling: { rim: 0.7, rimC: '#fff0b0', wob: 1.3, env: 1.5 }, crystal: { rim: 0.5, rimC: '#9fe6ff', wob: 0, flat: true, env: 1.4, icy: [1.0, 1.1, 0.45] }, shard: { rim: 0.5, rimC: '#9fe6ff', wob: 0, flat: true, env: 1.4, icy: [1.05, 1.9, 0.45] } };
    this.dis = { ecoli: '#ff5ae0', salmonella: '#ff7a3a', listeria: '#7af4ff', mold: '#d8ff5a', fat: '#ffd23a', blobling: '#ffd23a', crystal: '#9fe6ff', shard: '#9fe6ff' };
  }
  mat(kind) { const s = this.spec[kind], m = solid({ living: true, local: true, scale: 1.5, grain: 0.7, rim: s.rim, rimC: s.rimC, env: s.env ?? 1.1, flat: s.flat, icy: s.icy, vert: WHIP, em: 1.8 }), base = m.onBeforeCompile, sw = { value: 1 }, wb = { value: s.wob }; m.onBeforeCompile = (h) => { base(h); h.uniforms.uSwim = sw; h.uniforms.uWob = wb; h.vertexShader = h.vertexShader.replace('attribute vec3 aRM;', WHIP_DECL + 'attribute vec3 aRM;'); }; m.userData.u.uDisC.value.set(this.dis[kind]); return m; }
  add(e) {
    if (e.def.boss) { const b = new BOSS[e.kind](this.scene, e); this.list.set(e, b); return b; }
    const free = (this.pool[e.kind] ||= []).pop(), m = free || new T.Mesh(this.g[e.kind], this.mat(e.kind)); m.castShadow = true; m.frustumCulled = false; m.visible = true; const u = m.material.userData.u; u.uDis.value = u.uIce.value = u.uFlash.value = 0; this.scene.add(m); this.list.set(e, m); m.k = 0; m.sq = 1; m.yaw = e.face > 0 ? Math.PI : 0; return m;
  }
  remove(e) { const o = this.list.get(e); if (!o) return; this.list.delete(e); if (e.def.boss) o.dispose(); else { this.scene.remove(o); this.pool[e.kind].push(o); } }
  update(dt, hero) {
    for (const [e, o] of this.list) {
      if (e.def.boss) { o.update(dt, hero); continue; }
      const u = o.material.userData.u, k = e.kind, ph = e.phase, ice = k === 'crystal' || k === 'shard', wind = e.state === 'wind' ? clamp(e.t / (ice ? 0.7 : 0.28), 0, 1) : 0; u.uT.value = ph + e.id; e.lunge = Math.max(0, (e.lunge || 0) - dt * 5);
      u.uFlash.value = e.flash > 0 ? 0.75 : 0; u.uIce.value += ((e.frozen > 0 ? 1 : 0) - u.uIce.value) * Math.min(1, dt * 12);
      o.yaw += ((e.face > 0 ? Math.PI : 0) - o.yaw) * Math.min(1, dt * 9); let y = e.y, rz = 0, sx = 1, sy = 1, dx = 0; const f = e.face;
      if (e.dying > 0) { const q = clamp(e.dying / 0.55, 0, 1); u.uDis.value = q * 1.02; sx = sy = 1 + q * 0.3; rz = q * 0.8 * f; y += q * 0.25; }
      else if (k === 'ecoli' || k === 'listeria') { const s = k === 'listeria' ? 17 : 8.5; y += (k === 'listeria' ? 0.34 : 0.52) + Math.abs(Math.sin(ph * s * 0.5)) * (e.walking ? 0.12 : 0.03); rz = Math.sin(ph * s) * 0.1; sx = 1 + Math.sin(ph * s) * 0.07; dx = -f * wind * 0.28 + f * e.lunge * 0.5; sx += -wind * 0.16 + e.lunge * 0.25; sy = 2 - sx; rz += f * (wind * 0.35 - e.lunge * 0.25); }
      else if (k === 'salmonella') { y += 0.5 + Math.sin(ph * 6) * 0.04; if (e.state === 'hop') { rz = -f * clamp(e.vy * 0.07, -0.7, 0.7) * -1; sx = 1.18; sy = 0.88; } else { const c = clamp(1 - e.cd / 0.35, 0, 1) * (Math.abs(hero.x - e.x) < 5.4 ? 1 : 0); sy = 1 - c * 0.25 - wind * 0.15; sx = 1 + c * 0.14; rz = Math.sin(ph * 6) * 0.07; dx = f * e.lunge * 0.4; } }
      else if (k === 'mold') { y += 1.15 + Math.sin(ph * 2.2) * 0.25; rz = Math.sin(ph * 1.7) * 0.14 - e.vx * 0.02; const s = 1 + e.lunge * 0.22; sx = sy = s; o.spin = (o.spin || 0) + dt * 0.7; }
      else if (k === 'fat' || k === 'blobling') { const R = k === 'fat' ? 0.6 : 0.3; const v = clamp(e.vy * 0.06, -0.3, 0.3); o.sq += ((e.y > 0.02 ? 1 + v : 0.84 + Math.sin(ph * 5) * 0.03) - o.sq) * Math.min(1, dt * 16); sy = o.sq + e.lunge * 0.2 - wind * 0.2; sx = 1 / Math.sqrt(sy); y += R * sy; dx = f * e.lunge * 0.35; }
      else { rz = Math.sin(ph * 3.4) * (e.walking ? 0.07 : 0.015); y += e.walking ? Math.abs(Math.sin(ph * 3.4)) * 0.06 : 0; if (k === 'crystal') { rz += -f * wind * 0.42 + f * e.lunge * 0.5; const s = 1 + wind * 0.07; sx = sy = s; } }
      const grow = Math.min(1, e.age * 4); o.position.set(e.x + dx, e.y + (y - e.y) * BIG, e.z); o.rotation.set(0, o.yaw + (o.spin || 0) + (ice ? 0 : Math.sin(ph * 0.8 + e.id) * 0.2 - 0.25), 0); o.rotateOnWorldAxis(V(0, 0, 1), rz); o.scale.set(sx, sy, sx).multiplyScalar(grow * BIG);
    }
  }
}

/* ── bosses ── */
const mt = (o) => solid({ living: true, local: true, scale: 0.55, grain: 0.9, brushed: true, ...o });
class Boss {
  constructor(scene, e, o) { this.scene = scene; this.e = e; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body); scene.add(this.root); this.mats = []; this.arms = []; this.yaw = -1; this.sway = 0; this.eye = null; this.m = this.reg(mt(o)); this.lunge = 0; }
  reg(m) { this.mats.push(m); return m; }
  put(g, p = this.body, m = this.m) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; p.add(o); return o; }
  // two-link arm that aims its tip at a world point
  arm(at, L1, L2, g1, g2, tool, idle, bend = 1) { const s = new T.Group(), a = new T.Group(), b = new T.Group(), t = new T.Group(); s.position.set(...at); this.body.add(s); s.add(a); this.put(g1, a); b.position.y = L1; a.add(b); this.put(g2, b); t.position.y = L2; b.add(t); if (tool) this.put(tool, t); const o = { s, a, b, t, L1, L2, idle: V(...idle), cur: V(...idle), bend }; this.arms.push(o); return o; }
  aim(o, dt, sp) { // o.goal in body space
    o.cur.lerp(o.goal, 1 - Math.exp(-sp * dt)); const d = o.cur.clone().sub(o.s.position), yaw = Math.atan2(d.x, d.z), R = Math.hypot(d.x, d.z), Q = clamp(Math.hypot(R, d.y), 0.2, o.L1 + o.L2 - 0.02), el = Math.atan2(d.y, R), A = Math.acos(clamp((o.L1 ** 2 + Q * Q - o.L2 ** 2) / (2 * o.L1 * Q), -1, 1)), B = Math.acos(clamp((o.L1 ** 2 + o.L2 ** 2 - Q * Q) / (2 * o.L1 * o.L2), -1, 1));
    o.s.rotation.y = yaw; o.a.rotation.x = P2 - el - A * o.bend; o.b.rotation.x = (Math.PI - B) * o.bend; o.t.rotation.x = this.along ? -0.15 : Math.PI - o.a.rotation.x - o.b.rotation.x;
  }
  update(dt, hero) {
    const e = this.e, p = e.phase; this.yaw += (e.face - this.yaw) * Math.min(1, dt * 4); this.root.position.set(e.x, e.y, e.z - 0.3); this.root.rotation.y = this.yaw * (P2 - 0.42); this.root.rotation.z = 0; e.lunge = Math.max(0, (e.lunge || 0) - dt * 2.4); e.call = Math.max(0, (e.call || 0) - dt * 1.2);
    for (const m of this.mats) { const u = m.userData.u; u.uT.value = p; u.uFlash.value = e.flash > 0 ? 0.55 : 0; u.uIce.value += ((e.frozen > 0 ? 0.9 : 0) - u.uIce.value) * Math.min(1, dt * 10); if (e.dying > 0) u.uDis.value = clamp((e.dying - 0.35) / 1.1, 0, 1); }
    const c = Math.cos(-this.root.rotation.y), s = Math.sin(-this.root.rotation.y), loc = (x, y, z) => { const dx = x - e.x, dz = z - (e.z - 0.3); return V(dx * c + dz * s, y - e.y, -dx * s + dz * c); };
    const wind = e.state === 'wind' && e.aim, k = wind ? clamp(e.t / e.aim.delay, 0, 1) : 0; this.pose(dt, p, loc, wind ? k : 0, wind, e); this.breath = Math.sin(p * 1.8);
    if (e.dying > 0) { this.body.rotation.x = Math.min(0.5, e.dying * 0.5); this.body.position.y = -e.dying * 0.5; }
  }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); for (const m of this.mats) m.dispose(); }
}
const track = (b, w, L, z) => { b.box(0.42, 0.5, L, '#1a1b1d', M.rubber, { at: [w, 0.27, z], r: 0.2, seg: 2 }); for (let i = 0; i < 11; i++) for (const y of [0.03, 0.51]) b.box(0.46, 0.05, 0.09, '#2a2c2f', M.rubber, { at: [w, y, z - L / 2 + 0.2 + i * (L - 0.4) / 10], sharp: true }); for (let i = 0; i < 4; i++) b.cyl(0.17, 0.17, 0.46, '#6a7178', M.steel, { at: [w, 0.27, z - L / 2 + 0.3 + i * (L - 0.6) / 3], rot: [0, 0, P2], seg: 16 }); };
const eyeMat = (c) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(5), toneMapped: false });

class Surgical extends Boss { // surgical robot swallowed by clumped fat
  constructor(s, e) {
    super(s, e, { rim: 0.25, rimC: '#ffb27a' }); const W = '#dfe3e6', D = '#26292d', R = '#b8000e', pt = [0.3, 0.05, 0], b = new Builder(); track(b, -0.62, 1.9, 0); track(b, 0.62, 1.9, 0); b.box(1.5, 0.42, 1.5, D, [0.45, 0.4, 0], { at: [0, 0.62, 0], r: 0.1 }); b.cyl(0.42, 0.55, 0.5, W, pt, { at: [0, 1.0, 0], seg: 28 }); b.cyl(0.3, 0.36, 1.2, W, pt, { at: [0, 1.75, 0], seg: 28 }); b.tor(0.37, 0.05, R, pt, { at: [0, 1.3, 0], rot: [P2, 0, 0], seg: 28 }); b.box(1.35, 0.55, 0.85, W, pt, { at: [0, 2.45, 0], r: 0.2, seg: 3 }); b.box(1.37, 0.12, 0.87, R, pt, { at: [0, 2.3, 0], r: 0.05 }); b.box(0.7, 0.42, 0.5, D, [0.3, 0.3, 0], { at: [0, 2.9, 0.28], r: 0.12, seg: 2 }); for (const x of [-0.18, 0.18]) b.cyl(0.13, 0.15, 0.16, '#0b0c0d', [0.1, 0.2, 0], { at: [x, 2.9, 0.58], rot: [P2, 0, 0], seg: 22 }); for (let i = 0; i < 5; i++) b.tube([[-0.4 + i * 0.2, 2.2, -0.42], [-0.5 + i * 0.25, 1.6, -0.75], [-0.3 + i * 0.15, 0.9, -0.6]], 0.05, i % 2 ? D : R, M.rubber, { rows: 7, seg: 16, tension: 0.5 }); this.put(b.build());
    this.eye = new T.Mesh(new T.SphereGeometry(0.085, 14, 10), eyeMat('#ff2a14')); this.eye.position.set(0.18, 2.9, 0.66); const e2 = this.eye.clone(); e2.position.x = -0.18; this.body.add(this.eye, e2);
    const link = (L, r, c) => { const q = new Builder(); q.cyl(r * 1.35, r * 1.35, r * 2.8, D, [0.4, 0.4, 0], { rot: [0, 0, P2], seg: 20 }); q.cyl(r * 0.75, r, L, c, pt, { at: [0, L / 2, 0], seg: 18 }); q.tor(r * 1.05, r * 0.22, R, pt, { at: [0, L * 0.3, 0], rot: [P2, 0, 0], seg: 18, rows: 6 }); return q.build(); };
    const knife = () => { const q = new Builder(); q.cyl(0.1, 0.1, 0.2, D, [0.4, 0.4, 0], { seg: 16 }); const sh = [[-0.05, 0], [0.05, 0], [0.09, 0.5], [0.03, 0.95], [-0.05, 0.5]]; q.sheet(sh, 0.03, '#e8eef2', [0.12, 1, 0], { at: [0, 0.05, -0.015] }); return q.build(); }, claw = () => { const q = new Builder(); q.sph(0.14, D, [0.4, 0.4, 0]); for (const a of [-1, 1]) q.tube([[a * 0.05, 0.05, 0], [a * 0.22, 0.25, 0], [a * 0.18, 0.5, 0], [a * 0.03, 0.68, 0]], 0.045, '#c9d0d6', M.steel, { rows: 8, seg: 16, tension: 0.4 }); return q.build(); };
    for (const [x, y, id, t] of [[-0.72, 2.5, [-0.9, 3.7, 1.7], knife], [0.72, 2.5, [0.9, 3.6, -1.7], knife], [-0.6, 2.15, [-1.0, 1.5, 2.1], claw], [0.6, 2.15, [1.0, 1.6, -2.0], claw]]) this.arm([x, y, 0.1], 1.55, 1.45, link(1.55, 0.15, W), link(1.45, 0.12, W), t(), id);
    const f = new Bio(), r = rand(3); for (let i = 0; i < 46; i++) { const a = r() * 6.28, y = 0.85 + r() * 1.7, q = 0.3 + r() * 0.45, s = 0.13 + r() * 0.27; f.geo(lump(new T.IcosahedronGeometry(s, 2), s * 0.08, 5), ['#f2b93a', '#e8a318', '#d98e0c'][i % 3], [0.1, 0, 0.03], { at: [Math.cos(a) * q * 1.1, y, Math.sin(a) * q - 0.12] }); } this.fat = this.put(f.build(), this.body, this.reg(solid({ living: true, local: true, grain: 0.4, rim: 0.6, rimC: '#fff0b0', env: 1.4 })));
  }
  pose(dt, p, loc, k, wind, e) {
    this.body.position.y = Math.sin(p * 2) * 0.03; this.body.rotation.z = Math.sin(p * 1.3) * 0.02; this.fat.scale.setScalar(1 + Math.sin(p * 3) * 0.025); const lift = wind ? ease(Math.min(1, k / 0.72)) : 0, hit = e.lunge;
    this.arms.forEach((o, i) => { const g = o.idle.clone(); g.y += Math.sin(p * 2.1 + i * 1.7) * 0.18; g.x += Math.cos(p * 1.6 + i) * 0.12; if (wind || hit > 0.25) { const q = loc(e.aim.x + (i % 2 - 0.5) * 0.7, 0.75, (i > 1 ? 0.5 : -0.1)); if (hit > 0.25 && !wind) g.copy(q); else { const up = V(o.idle.x * 0.8, 4.5 + (i % 2) * 0.3, 0.4 - (i % 2) * 0.8); g.lerp(up, lift); if (k > 0.88) g.lerp(q, (k - 0.88) / 0.12); } } if (e.call > 0.2) g.set(o.idle.x * 1.3, 3.8, 0.4); o.goal = g; this.aim(o, dt, wind && k > 0.86 || hit > 0.3 ? 34 : 7); });
    this.eye.material.color.set('#ff2a14').multiplyScalar(3 + 4 * k + Math.sin(p * 9));
  }
}
class Arm extends Boss { // broken cold-store handling robot
  constructor(s, e) {
    super(s, e, { rim: 0.4, rimC: '#9fdcff', snow: 0.9 }); const O = '#d9480f', D = '#24272b', pt = [0.34, 0.08, 0], b = new Builder(); track(b, -0.85, 2.3, 0); track(b, 0.85, 2.3, 0); b.box(2.0, 0.5, 1.9, D, [0.45, 0.4, 0], { at: [0, 0.68, 0], r: 0.1 }); b.box(1.1, 1.0, 0.8, '#dfe3e6', pt, { at: [0, 1.3, -0.75], r: 0.08 }); for (let i = 0; i < 7; i++) b.box(0.9, 0.04, 0.04, '#17181a', pt, { at: [0, 0.98 + i * 0.1, -1.16], sharp: true }); b.cyl(0.66, 0.74, 0.42, O, pt, { at: [0, 1.08, 0.15], seg: 34 }); b.box(0.95, 0.9, 0.85, O, pt, { at: [0, 1.6, 0.15], r: 0.2, seg: 3 }); b.cyl(0.24, 0.24, 1.2, D, [0.4, 0.4, 0], { at: [0, 1.75, 0.2], rot: [0, 0, P2], seg: 26 }); for (let i = 0; i < 14; i++) { const q = 0.2 + (i * 7 % 5) * 0.1; b.cyl(0.015, 0.06, q, '#e4f5ff', [0.08, 0, 0.1], { at: [-0.9 + i * 0.14, 0.45 - q / 2, 0.96], rot: [Math.PI, 0, 0], seg: 6 }); } b.cyl(0.14, 0.18, 0.22, '#ff2416', [0.2, 0, 0.9], { at: [0.36, 1.92, -0.7], seg: 18 }); this.put(b.build());
    const l1 = new Builder(); l1.box(0.5, 2.1, 0.55, O, pt, { at: [0, 0.95, 0], r: 0.16, seg: 3 }); l1.box(0.52, 0.5, 0.57, D, [0.4, 0.3, 0], { at: [0, 0.95, 0], r: 0.05 }); l1.cyl(0.36, 0.36, 0.78, D, [0.4, 0.4, 0], { rot: [0, 0, P2], seg: 28 }); for (const x of [-0.3, 0.3]) l1.tube([[x, 0.1, -0.3], [x * 1.4, 1, -0.45], [x, 1.9, -0.3]], 0.06, '#17181a', M.rubber, { rows: 8, seg: 16 });
    const l2 = new Builder(); l2.cyl(0.32, 0.32, 0.72, D, [0.4, 0.4, 0], { rot: [0, 0, P2], seg: 28 }); l2.box(0.55, 0.62, 0.62, O, pt, { at: [0, 0.18, 0], r: 0.16, seg: 3 }); l2.cyl(0.17, 0.25, 1.75, O, pt, { at: [0, 1.0, 0], seg: 26 }); l2.tor(0.24, 0.05, '#d9a514', pt, { at: [0, 0.9, 0], rot: [P2, 0, 0] }); l2.tube([[0.2, 0.2, -0.25], [0.32, 0.9, -0.3], [0.16, 1.7, -0.18]], 0.05, '#17181a', M.rubber, { rows: 8, seg: 16 });
    const t = new Builder(); t.sph(0.27, D, [0.4, 0.4, 0]); t.cyl(0.3, 0.24, 0.3, '#8d959e', M.steel, { at: [0, 0.22, 0], seg: 26 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; t.tube([[Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2], [Math.cos(a) * 0.62, 0.55, Math.sin(a) * 0.62], [Math.cos(a) * 0.6, 0.95, Math.sin(a) * 0.6], [Math.cos(a) * 0.12, 1.25, Math.sin(a) * 0.12]], 0.1, '#aeb6be', M.steel, { rows: 9, seg: 20, tension: 0.3 }); t.sph(0.16, D, [0.4, 0.4, 0], { at: [Math.cos(a) * 0.62, 0.58, Math.sin(a) * 0.62], seg: 12, rows: 8 }); }
    this.arm([0, 1.75, 0.2], 1.95, 1.8, l1.build(), l2.build(), t.build(), [0.3, 2.6, 2.1]); this.eye = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), eyeMat('#ff3018')); this.eye.position.set(0, 1.62, 0.6); this.body.add(this.eye);
  }
  pose(dt, p, loc, k, wind, e) {
    const o = this.arms[0], g = o.idle.clone(); g.x += Math.sin(p * 1.2) * 0.5; g.y += Math.sin(p * 1.9) * 0.25; this.body.position.y = Math.sin(p * 9) * 0.008 * (e.walking ? 2.5 : 1); if (wind) { g.lerp(V(0.1, 5.0, 0.2), ease(Math.min(1, k / 0.75))); if (k > 0.86) g.lerp(loc(e.aim.x, 0.95, 0.1), (k - 0.86) / 0.14); } else if (e.lunge > 0.25) g.copy(loc(e.aim.x, 0.95, 0.1)); if (e.call > 0.2) g.set(0, 4.8, 0.6); o.goal = g; this.aim(o, dt, wind && k > 0.84 || e.lunge > 0.3 ? 30 : 5.5); this.body.rotation.x = wind ? -0.1 * Math.min(1, k * 1.3) : e.lunge * 0.12;
    this.eye.material.color.set('#ff3018').multiplyScalar(3 + 5 * k + (Math.sin(p * 21) > 0.7 ? 3 : 0));
  }
}
class FourArm extends Boss { // runaway ice crystal with four arms
  constructor(s, e) {
    super(s, e, { rim: 0.55, rimC: '#7fe4ff', env: 1.5, icy: [1.05, 0.95, 0.4], flat: true, brushed: false, grain: 0.6 }); this.along = true; const C = ['#1f63c4', '#58b0f0', '#123f94', '#a9e2ff'], ice = [0.07, 0.02, 0.04], r = rand(17), ao = (v) => 0.32 + Math.min(0.75, v.y * 0.17), b = new Builder();
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + r() * 0.3, t = 0.55 + r() * 0.35; hexPrism(b, Math.cos(a) * 0.5, -0.1, Math.sin(a) * 0.42, 0.17 + r() * 0.1, 0.55 + r() * 0.5, [Math.sin(a) * t, r(), -Math.cos(a) * t], C[i % 4], ice, ao); } // broken skirt
    for (const q of [-1, 1]) { hexPrism(b, q * 0.34, 0.05, 0, 0.26, 1.05, [0, 0.3, q * -0.12], C[2], ice, ao); hexPrism(b, q * 0.2, 1.05, 0.05, 0.3, 1.35, [-0.06, 0.2, q * -0.34], C[0], ice, ao); hexPrism(b, q * 0.3, 1.7, 0.3, 0.16, 0.85, [0.1, 0.5, q * -0.5], C[1], ice, ao); // legs, flared chest
      for (let i = 0; i < 6; i++) { const t = 0.5 + i * 0.17; hexPrism(b, q * (0.55 + (i % 2) * 0.12), 2.62, 0.12 - i * 0.09, 0.15 + (i % 3) * 0.04, 0.55 + (5 - i) * 0.13, [-0.15 * (i % 3), r(), q * -t], C[(i + 1) % 4], ice, ao); } } // shoulder blades
    for (let i = 0; i < 5; i++) hexPrism(b, (i - 2) * 0.26, 2.2, -0.42, 0.13, 1.7 - Math.abs(i - 2) * 0.35, [-0.42, 0, (i - 2) * -0.24], C[3 - (i % 2)], ice, ao); // spine
    b.geo(new T.OctahedronGeometry(0.34, 0), C[2], ice, { at: [0, 1.15, 0.02], scale: [1, 0.8, 0.9], ao: () => 0.6 });
    // head: helm of blades around two burning eyes
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; hexPrism(b, Math.sin(a) * 0.34, 3.45, 0.1 - Math.abs(a) * 0.15, 0.1 + (i === 3 ? 0.05 : 0), 0.7 + (3 - Math.abs(i - 3)) * 0.22, [-0.25, 0, -a * 0.9], C[i % 4], ice, () => 1.05); } b.geo(new T.OctahedronGeometry(0.46, 1), C[2], ice, { at: [0, 3.35, 0.12], scale: [0.9, 1.1, 0.9], ao: () => 0.8 }); hexPrism(b, 0, 3.0, 0.42, 0.1, 0.12, [2.6, 0, 0], C[3], ice, () => 1); this.put(b.build());
    this.core = new T.Mesh(new T.IcosahedronGeometry(0.27, 1), eyeMat('#2aa0ff')); this.core.position.set(0, 2.05, 0.46); this.body.add(this.core); this.halo = new T.Sprite(new T.SpriteMaterial({ map: dotTexture(), color: '#2a8cff', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); this.halo.position.set(0, 2.05, 0.7); this.body.add(this.halo); this.eye = new T.Mesh(new T.OctahedronGeometry(0.1, 0), eyeMat('#bff4ff')); this.eye.scale.set(1.7, 0.6, 0.8); this.eye.position.set(0.17, 3.4, 0.52); this.eye.rotation.z = 0.35; const q = this.eye.clone(); q.position.x = -0.17; q.rotation.z = -0.35; this.body.add(this.eye, q);
    const seg = (L, w, n) => { const k = new Builder(), z = rand(Math.round(L * 100 + w * 1000)); hexPrism(k, 0, -0.05, 0, w, L * 0.86, [0, 0.4, 0], C[n > 6 ? 0 : 1], ice, () => 0.95); for (let i = 0; i < n; i++) { const a = z() * 6.28, y = L * (0.1 + 0.75 * z()); hexPrism(k, Math.cos(a) * w * 0.5, y, Math.sin(a) * w * 0.5, w * 0.42, w * (1.6 + z() * 1.6), [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0], C[i % 4], ice, () => 0.9); } return k.build(); }, fist = () => { const k = new Builder(); k.geo(new T.OctahedronGeometry(0.27, 0), C[0], ice, { ao: () => 0.9 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; hexPrism(k, Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15, 0.085, 0.62 + (i % 2) * 0.22, [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], C[i % 2 ? 3 : 1], ice, () => 1.05); } for (let i = 0; i < 6; i++) { const a = i * 1.05; hexPrism(k, Math.cos(a) * 0.14, -0.1, Math.sin(a) * 0.14, 0.07, 0.3, [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], C[2], ice, () => 0.9); } return k.build(); };
    for (const [x, y, id] of [[-0.8, 2.75, [-1.0, 4.3, 2.3]], [0.8, 2.75, [1.0, 4.5, -2.2]], [-0.62, 2.05, [-1.1, 1.5, 2.5]], [0.62, 2.05, [1.1, 1.9, -2.5]]]) this.arm([x, y, 0.05], 1.75, 1.7, seg(1.75, 0.24, 7), seg(1.7, 0.2, 6), fist(), id);
  }
  pose(dt, p, loc, k, wind, e) {
    const rage = e.enraged ? 1.6 : 1; this.body.position.y = Math.sin(p * 1.7) * 0.05 + (e.walking ? Math.abs(Math.sin(p * 3)) * 0.07 : 0); this.body.rotation.z = Math.sin(p * 1.5) * 0.035; this.body.rotation.x = wind ? -0.12 * k : e.lunge * 0.16; const lift = wind ? ease(Math.min(1, k / 0.7)) : 0;
    this.arms.forEach((o, i) => { const g = o.idle.clone(); g.y += Math.sin(p * 1.7 * rage + i * 1.6) * 0.3; g.z += Math.cos(p * 1.3 + i * 2) * 0.28; if (wind) { g.lerp(V(Math.sign(o.idle.x) * 0.9, 5.4 - (i > 1 ? 0.8 : 0), (i % 2 ? -1 : 0.6) * (i > 1 ? 1.5 : 0.7)), lift); if (k > 0.86) g.lerp(loc(e.aim.x + (i % 2 - 0.5) * 1.2, 0.7, i > 1 ? 0.6 : 0), (k - 0.86) / 0.14); } else if (e.lunge > 0.25) g.copy(loc(e.aim.x + (i % 2 - 0.5) * 1.2, 0.7, i > 1 ? 0.6 : 0)); if (e.call > 0.2) g.set(o.idle.x * 1.2, 4.6, 0.2); o.goal = g; this.aim(o, dt, wind && k > 0.84 || e.lunge > 0.3 ? 28 : 5 * rage); });
    const hot = e.enraged ? '#ff4a6a' : '#2aa0ff'; this.core.material.color.set(hot).multiplyScalar(3.4 + Math.sin(p * 6 * rage) * 1.2 + 3 * k); this.halo.material.color.set(hot).multiplyScalar(0.9 + k * 1.2 + Math.sin(p * 6 * rage) * 0.2); this.halo.scale.setScalar(3 + k * 1.6); this.core.rotation.y = p; this.core.scale.setScalar(1 + Math.sin(p * 6 * rage) * 0.08); this.eye.material.color.set(e.enraged ? '#ff8a9a' : '#bff4ff').multiplyScalar(5 + 3 * k);
  }
}
const BOSS = { surgical: Surgical, arm: Arm, fourarm: FourArm };

// soft-serve cone that restores health
export function healGeo() { const b = new Builder(); b.cyl(0.21, 0.03, 0.5, '#c98a3c', [0.75, 0, 0], { at: [0, 0, 0], seg: 20 }); for (let i = 0; i < 10; i++) for (const s of [-1, 1]) b.tube([[Math.cos(i * 0.628) * 0.2, 0.22, Math.sin(i * 0.628) * 0.2], [Math.cos(i * 0.628 + s * 0.7) * 0.12, 0.0, Math.sin(i * 0.628 + s * 0.7) * 0.12], [Math.cos(i * 0.628 + s * 1.4) * 0.045, -0.22, Math.sin(i * 0.628 + s * 1.4) * 0.045]], 0.008, '#9a6224', [0.8, 0, 0], { rows: 4, seg: 8 }); const pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * 6.28 * 3.6; pts.push([Math.cos(a) * 0.17 * (1 - k * 0.93), 0.27 + k * 0.4, Math.sin(a) * 0.17 * (1 - k * 0.93)]); } b.tube(pts, 0.095, '#fff4ea', [0.35, 0, 0.08], { rows: 9, seg: 90, tension: 0.5 }); b.sph(0.075, '#c80010', [0.12, 0, 0.1], { at: [0.02, 0.74, 0], seg: 16 }); return b.build(); }
