// The hero: skinned mesh from hero.bin, thermal blade, scarf, and hand-written poses.
import { T, solid, Builder, M, STEEL, DARK, lin } from '../shared/gfx.js';
import { BONES } from './bones.js';

const ID = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
export async function loadHeroMesh(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error('hero ' + r.status);
  const total = +r.headers.get('content-length') || 0; let buf;
  if (r.body && total && onProgress) { const rd = r.body.getReader(), ch = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; onProgress(Math.min(1, n / total)); } const a = new Uint8Array(n); let o = 0; for (const c of ch) { a.set(c, o); o += c.length; } buf = a.buffer; } else buf = await r.arrayBuffer();
  const dv = new DataView(buf), n = dv.getUint32(4, true), ni = dv.getUint32(8, true), S = dv.getFloat32(12, true); let o = 16;
  const pi = new Int16Array(buf, o, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = pi[i] / 32767 * S; o += n * 6;
  const take = (K, k) => { const a = new K(buf.slice(o, o + n * k)); o += n * k; return a; };
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(take(Int8Array, 3), 3, true));
  const srgb = take(Uint8Array, 3), col = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) col[i] = Math.pow(srgb[i] / 255, 2.2);
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aRM', new T.BufferAttribute(take(Uint8Array, 3), 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(take(Uint8Array, 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(take(Uint8Array, 4), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf, 16 + n * 24, ni), 1)); return g;
}

// Poses. Trunk and legs are joint angles in radians. Arms and blade are written as directions in
// body space (x left, y up, z forward), because that is how a fencing plate describes them:
// u = upper arm, f = forearm, sw = blade.
const guard = { hips: [0.04, -0.5, 0], spine: [0.1, 0.12, 0], chest: [0.06, 0.2, 0], neck: [0, 0.1, 0], head: [-0.08, 0.3, 0], clavL: [0, 0, 0], clavR: [0, 0, 0], uR: [-0.42, -0.86, 0.28], fR: [0.12, -0.12, 1], sw: [0.18, 0.66, 0.74], uL: [0.42, -0.86, 0.16], fL: [-0.42, 0.18, 0.9], handL: [0, 0, 0.1], thighL: [-0.42, 0.25, 0.1], shinL: [0.55, 0, 0], footL: [-0.12, 0.1, -0.05], thighR: [0.2, -0.35, -0.12], shinR: [0.42, 0, 0], footR: [-0.4, 0, 0.1], root: [0, -0.075, 0] };
const mixP = (o) => ({ ...guard, ...o });
const LUNGE = { thighL: [-0.92, 0.1, 0.05], shinL: [0.8, 0, 0], footL: [0.1, 0, 0], thighR: [0.62, -0.3, -0.1], shinR: [0.3, 0, 0], footR: [-0.45, 0, 0] };
const K = {
  idle: [[0, mixP({})], [0.5, mixP({ spine: [0.13, 0.12, 0], chest: [0.1, 0.2, 0], fR: [0.12, -0.17, 1], sw: [0.2, 0.6, 0.78], fL: [-0.42, 0.12, 0.9], root: [0, -0.092, 0], shinL: [0.6, 0, 0], thighL: [-0.45, 0.25, 0.1] })], [1, mixP({})]],
  slash1: [ // rising cut, low behind to high in front
    [0, mixP({ hips: [0.1, -0.95, 0], spine: [0.16, -0.35, 0], chest: [0.12, -0.45, 0.05], head: [-0.05, 1.05, 0], uR: [-0.6, -0.72, -0.45], fR: [-0.3, -0.75, -0.55], sw: [-0.25, -0.35, -1], uL: [0.25, -0.5, 0.8], fL: [-0.5, 0.1, 0.8], root: [0, -0.16, -0.05] })],
    [0.42, mixP({ ...LUNGE, hips: [0.06, 0.25, 0], spine: [0.05, 0.25, 0], chest: [0, 0.4, -0.08], head: [-0.05, -0.4, 0], uR: [-0.05, 0.08, 1], fR: [0.12, 0.22, 1], sw: [0.18, 0.42, 1], uL: [0.7, -0.5, -0.45], fL: [0.35, -0.4, -0.6], root: [0, -0.16, 0.24] })],
    [0.74, mixP({ ...LUNGE, hips: [0.02, 0.45, 0], spine: [-0.04, 0.3, 0], chest: [-0.1, 0.45, -0.1], head: [-0.05, -0.6, 0], uR: [0.25, 0.62, 0.75], fR: [0.35, 0.92, 0.1], sw: [0.25, 0.85, -0.6], uL: [0.7, -0.5, -0.5], fL: [0.3, -0.5, -0.5], root: [0, -0.14, 0.26] })],
    [1, mixP({})]],
  slash2: [ // falling cut from the shoulder
    [0, mixP({ ...LUNGE, hips: [0.02, 0.4, 0], spine: [-0.02, 0.3, 0], chest: [-0.06, 0.4, 0], head: [0, -0.5, 0], uR: [0.3, 0.6, 0.68], fR: [0.3, 0.9, -0.1], sw: [0.2, 0.55, -0.85], uL: [0.6, -0.6, -0.3], fL: [0.2, -0.3, 0.6], root: [0, -0.1, 0.1] })],
    [0.42, mixP({ hips: [0.12, -0.45, 0], spine: [0.18, -0.2, 0], chest: [0.14, -0.35, 0.08], head: [-0.1, 0.7, 0], uR: [-0.12, -0.1, 1], fR: [-0.16, -0.22, 1], sw: [-0.2, -0.28, 1], uL: [0.8, -0.35, -0.4], fL: [0.45, -0.1, -0.7], thighL: [-0.3, 0.3, 0.1], shinL: [0.6, 0, 0], footL: [-0.35, 0, 0], thighR: [-0.7, -0.2, -0.08], shinR: [0.9, 0, 0], footR: [-0.1, 0, 0], root: [0, -0.18, 0.32] })],
    [0.74, mixP({ hips: [0.12, -0.8, 0], spine: [0.2, -0.3, 0], chest: [0.16, -0.5, 0.08], head: [-0.1, 1.05, 0], uR: [-0.55, -0.8, 0.15], fR: [-0.55, -0.75, 0.2], sw: [-0.55, -0.62, -0.5], uL: [0.7, -0.5, -0.3], fL: [0.4, 0, -0.5], thighL: [-0.25, 0.3, 0.1], shinL: [0.6, 0, 0], thighR: [-0.68, -0.2, -0.08], shinR: [0.95, 0, 0], root: [0, -0.19, 0.32] })],
    [1, mixP({})]],
  slash3: [ // two hands over the head, whole body behind the chop
    [0, mixP({ hips: [-0.08, -0.2, 0], spine: [-0.2, 0, 0], chest: [-0.22, 0, 0], head: [0.15, 0.2, 0], uR: [-0.25, 0.92, 0.12], fR: [0.22, 0.66, -0.72], sw: [0.06, -0.15, -1], uL: [0.25, 0.92, 0.2], fL: [-0.25, 0.66, -0.7], thighL: [-1.05, 0.1, 0.05], shinL: [1.35, 0, 0], thighR: [0.05, -0.2, -0.1], shinR: [0.2, 0, 0], footR: [-0.25, 0, 0], root: [0, 0.14, 0] })],
    [0.42, mixP({ hips: [0.34, -0.05, 0], spine: [0.34, 0, 0], chest: [0.28, 0, 0], head: [-0.7, 0.05, 0], uR: [-0.18, -0.22, 1], fR: [0.2, -0.34, 1], sw: [0.04, -0.16, 1], uL: [0.2, -0.22, 1], fL: [-0.26, -0.4, 1], thighL: [-1.4, 0.15, 0.08], shinL: [1.3, 0, 0], footL: [0.1, 0, 0], thighR: [0.4, -0.3, -0.12], shinR: [0.8, 0, 0], footR: [-0.7, 0, 0], root: [0, -0.36, 0.38] })],
    [0.72, mixP({ hips: [0.4, -0.05, 0], spine: [0.4, 0, 0], chest: [0.34, 0, 0], head: [-0.8, 0.05, 0], uR: [-0.2, -0.62, 0.8], fR: [0.2, -0.66, 0.8], sw: [0.04, -0.42, 0.9], uL: [0.22, -0.62, 0.8], fL: [-0.26, -0.7, 0.8], thighL: [-1.45, 0.15, 0.08], shinL: [1.36, 0, 0], footL: [0.1, 0, 0], thighR: [0.38, -0.3, -0.12], shinR: [0.86, 0, 0], footR: [-0.7, 0, 0], root: [0, -0.4, 0.4] })],
    [1, mixP({})]],
  fire: [ // blade drawn back, open hand thrown forward
    [0, mixP({ hips: [0.02, -0.9, 0], spine: [0.06, -0.3, 0], chest: [0, -0.4, 0], head: [-0.02, 1.1, 0], uL: [0.55, -0.6, -0.4], fL: [0.05, 0.3, 0.9], uR: [-0.7, -0.5, -0.4], fR: [-0.4, 0.2, -0.7], sw: [-0.1, 0.3, -1], root: [0, -0.14, -0.12] })],
    [0.38, mixP({ ...LUNGE, hips: [0.1, 0.1, 0], spine: [0.1, 0.1, 0], chest: [0.08, 0.15, 0], head: [-0.15, -0.1, 0], uL: [0.1, 0.04, 1], fL: [0, 0.1, 1], handL: [0, 0, 1.15], uR: [-0.62, -0.35, -0.7], fR: [-0.45, -0.1, -0.85], sw: [-0.2, 0.14, -1], root: [0, -0.2, 0.3] })],
    [0.75, mixP({ ...LUNGE, hips: [0.08, 0.1, 0], spine: [0.1, 0.1, 0], chest: [0.05, 0.12, 0], head: [-0.15, -0.1, 0], uL: [0.1, 0.1, 1], fL: [0, 0.2, 1], handL: [0, 0, 1.0], uR: [-0.62, -0.4, -0.66], fR: [-0.45, -0.1, -0.85], sw: [-0.2, 0.14, -1], root: [0, -0.18, 0.28] })],
    [1, mixP({})]],
  ice: [ // drive the blade into the floor
    [0, mixP({ hips: [-0.05, -0.1, 0], spine: [-0.15, 0, 0], chest: [-0.12, 0, 0], head: [0.1, 0.1, 0], uR: [-0.3, 0.72, 0.62], fR: [0.42, 0.5, 0.45], sw: [0, -1, 0.12], uL: [0.3, 0.72, 0.62], fL: [-0.42, 0.5, 0.45], root: [0, 0.03, 0] })],
    [0.38, mixP({ hips: [0.42, 0, 0], spine: [0.36, 0, 0], chest: [0.26, 0, 0], head: [-0.55, 0.1, 0], uR: [-0.3, -0.72, 0.62], fR: [0.3, -0.3, 0.9], sw: [0, -1, 0.1], uL: [0.3, -0.72, 0.62], fL: [-0.34, -0.3, 0.9], thighL: [-1.75, 0.3, 0.1], shinL: [1.55, 0, 0], footL: [0.1, 0, 0], thighR: [-0.45, -0.35, -0.15], shinR: [1.85, 0, 0], footR: [-0.5, 0, 0], root: [0, -0.5, 0.05] })],
    [0.8, mixP({ hips: [0.4, 0, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [-0.45, 0.1, 0], uR: [-0.3, -0.7, 0.62], fR: [0.3, -0.26, 0.9], sw: [0, -1, 0.1], uL: [0.3, -0.7, 0.62], fL: [-0.34, -0.26, 0.9], thighL: [-1.72, 0.3, 0.1], shinL: [1.52, 0, 0], footL: [0.1, 0, 0], thighR: [-0.42, -0.35, -0.15], shinR: [1.8, 0, 0], footR: [-0.5, 0, 0], root: [0, -0.48, 0.05] })],
    [1, mixP({})]],
  thunder: [ // blade to the sky, then levelled at the target
    [0, mixP({ hips: [0, -0.4, 0], spine: [-0.08, 0, 0], chest: [-0.1, 0, 0], head: [-0.3, 0.3, 0], uR: [-0.3, 0.6, 0.6], fR: [0, 1, 0.2], sw: [0.05, 1, 0.1], root: [0, -0.03, 0] })],
    [0.38, mixP({ hips: [0, -0.45, 0], spine: [-0.14, 0, 0], chest: [-0.18, 0.05, 0], head: [-0.45, 0.3, 0], uR: [-0.16, 1, 0.14], fR: [0.02, 1, 0.06], sw: [0, 1, 0.02], uL: [0.7, -0.6, 0.1], fL: [0.3, -0.5, 0.6], thighL: [-0.45, 0.3, 0.16], shinL: [0.6, 0, 0], thighR: [0.22, -0.4, -0.18], root: [0, -0.09, 0] })],
    [0.66, mixP({ ...LUNGE, hips: [0.1, 0.1, 0], spine: [0.12, 0.1, 0], chest: [0.08, 0.2, 0], head: [-0.15, -0.2, 0], uR: [-0.06, 0.1, 1], fR: [0.02, 0.12, 1], sw: [0, 0.04, 1], uL: [0.7, -0.5, -0.4], fL: [0.4, -0.2, -0.7], root: [0, -0.17, 0.24] })],
    [1, mixP({})]],
  ult: [
    [0, mixP({ hips: [0.2, -0.7, 0], spine: [0.3, -0.2, 0], chest: [0.24, -0.3, 0], head: [-0.2, 0.9, 0], uR: [-0.6, -0.7, -0.4], fR: [-0.3, -0.5, -0.7], sw: [-0.2, -0.1, -1], uL: [0.2, -0.6, 0.7], fL: [-0.6, 0.1, 0.7], thighL: [-1.25, 0.3, 0.1], shinL: [1.5, 0, 0], thighR: [-0.45, -0.3, -0.1], shinR: [1.35, 0, 0], footR: [-0.5, 0, 0], root: [0, -0.38, 0] })],
    [0.22, mixP({ hips: [-0.05, -0.2, 0], spine: [-0.24, 0, 0], chest: [-0.26, 0, 0], head: [-0.3, 0.15, 0], uR: [-0.22, 1, 0.1], fR: [0.12, 1, -0.1], sw: [0.02, 1, -0.22], uL: [0.22, 1, 0.12], fL: [-0.16, 1, -0.05], thighL: [-0.5, 0.2, 0.2], shinL: [0.8, 0, 0], footL: [0.5, 0, 0], thighR: [0.2, -0.3, -0.2], shinR: [0.7, 0, 0], footR: [0.5, 0, 0], root: [0, 0.4, 0] })],
    [0.4, mixP({ hips: [0.42, 0, 0], spine: [0.42, 0, 0], chest: [0.34, 0, 0], head: [-0.8, 0.05, 0], uR: [-0.18, -0.4, 0.9], fR: [0.2, -0.6, 0.8], sw: [0.03, -0.5, 0.85], uL: [0.2, -0.4, 0.9], fL: [-0.26, -0.64, 0.8], thighL: [-1.7, 0.25, 0.1], shinL: [1.5, 0, 0], footL: [0.1, 0, 0], thighR: [0.05, -0.3, -0.15], shinR: [1.35, 0, 0], footR: [-0.6, 0, 0], root: [0, -0.48, 0.32] })],
    [0.82, mixP({ hips: [0.4, 0, 0], spine: [0.4, 0, 0], chest: [0.32, 0, 0], head: [-0.75, 0.05, 0], uR: [-0.18, -0.42, 0.9], fR: [0.2, -0.6, 0.8], sw: [0.03, -0.5, 0.85], uL: [0.2, -0.42, 0.9], fL: [-0.26, -0.64, 0.8], thighL: [-1.68, 0.25, 0.1], shinL: [1.5, 0, 0], footL: [0.1, 0, 0], thighR: [0.05, -0.3, -0.15], shinR: [1.35, 0, 0], footR: [-0.6, 0, 0], root: [0, -0.48, 0.32] })],
    [1, mixP({})]],
  hit: [[0, mixP({ hips: [-0.15, -0.5, 0], spine: [-0.28, -0.1, 0.05], chest: [-0.25, -0.15, 0.08], head: [0.35, 0.3, 0], uR: [-0.65, -0.45, 0.5], fR: [-0.2, 0.2, 0.95], sw: [-0.5, 0.75, 0.4], uL: [0.7, -0.2, 0.55], fL: [0.1, 0.6, 0.75], thighL: [-0.6, 0.2, 0.1], shinL: [0.6, 0, 0], thighR: [0.4, -0.3, -0.1], shinR: [0.6, 0, 0], root: [0, -0.1, -0.16] })], [1, mixP({})]],
  down: [
    [0, mixP({ spine: [-0.3, 0, 0], chest: [-0.25, 0, 0], head: [0.4, 0, 0], uR: [-0.8, -0.3, 0.3], fR: [-0.4, -0.3, 0.8], sw: [-0.6, 0.2, 0.7], uL: [0.8, -0.2, 0.3], fL: [0.3, 0.2, 0.9], root: [0, -0.1, -0.1] })],
    [0.45, mixP({ hips: [0.25, -0.3, 0], spine: [0.35, 0, 0], chest: [0.4, 0, 0], head: [0.45, 0, 0], uR: [-0.3, -0.9, 0.3], fR: [0, -0.9, 0.4], sw: [-0.3, -0.35, 0.9], uL: [0.3, -0.9, 0.3], fL: [-0.1, -0.9, 0.3], thighL: [-0.55, 0.1, 0.1], shinL: [2.0, 0, 0], footL: [-0.6, 0, 0], thighR: [-0.45, -0.1, -0.1], shinR: [1.95, 0, 0], footR: [-0.6, 0, 0], root: [0, -0.6, 0] })],
    [1, mixP({ hips: [1.42, -0.35, 0.1], spine: [0.1, 0.1, 0], chest: [0.05, 0, 0], head: [-0.1, 0.7, 0], uR: [-0.8, -0.05, 0.6], fR: [-0.1, 0.05, 1], sw: [-0.4, 0, 0.9], uL: [0.8, -0.05, 0.6], fL: [0.2, 0.05, 1], thighL: [-0.05, 0.1, 0.1], shinL: [0.3, 0, 0], footL: [0.5, 0, 0], thighR: [0.05, -0.1, -0.1], shinR: [0.55, 0, 0], footR: [0.5, 0, 0], root: [0, -0.9, -0.1] })]],
};
const JOINTS = [...BONES.map((b) => b[0]), 'root'], E = new T.Euler(), par = Object.fromEntries(BONES.map((b) => [b[0], b[1] < 0 ? null : BONES[b[1]][0]]));
const REST = { armL: new T.Vector3(1, 0, 0), foreL: new T.Vector3(1, 0, 0), armR: new T.Vector3(-1, 0, 0), foreR: new T.Vector3(-1, 0, 0), handR: new T.Vector3(0, 0, 1) }, SRC = { armL: 'uL', foreL: 'fL', armR: 'uR', foreR: 'fR', handR: 'sw' };
function compile(p) { // directions to joint rotations, walking down the skeleton
  const o = {}, W = {}, v = new T.Vector3(), qi = new T.Quaternion();
  for (const [n] of BONES) {
    const pw = par[n] ? W[par[n]] : new T.Quaternion(); let q;
    if (SRC[n]) { v.set(...p[SRC[n]]).normalize().applyQuaternion(qi.copy(pw).invert()); q = new T.Quaternion().setFromUnitVectors(REST[n], v); } else { const a = p[n] || [0, 0, 0]; q = new T.Quaternion().setFromEuler(E.set(a[0], a[1], a[2], 'YXZ')); }
    o[n] = q; W[n] = pw.clone().multiply(q);
  }
  o.root = new T.Vector3(...p.root); return o;
}
const quats = {}; for (const [n, keys] of Object.entries(K)) quats[n] = keys.map(([t, p]) => [t, compile(p)]);
const out = Object.fromEntries(JOINTS.map((j) => [j, j === 'root' ? new T.Vector3() : new T.Quaternion()]));
const snap = (x) => 1 - Math.pow(1 - x, 3), soft = (x) => x * x * (3 - 2 * x);
function sample(name, t, ease) {
  const k = quats[name]; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], u = (ease || soft)(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))));
  for (const j of JOINTS) j === 'root' ? out.root.lerpVectors(a[1].root, b[1].root, u) : out[j].slerpQuaternions(a[1][j], b[1][j], u); return out;
}
const q = new T.Quaternion(), RUN = Array.from({ length: 25 }, (_, i) => { // one cycle = two steps
  const ph = i / 24 * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph), k = (v) => Math.max(0, v);
  return compile({ hips: [0.2, s * 0.16, c * 0.03], spine: [0.14, -s * 0.12, 0], chest: [0.12, -s * 0.22, 0], neck: [-0.05, 0, 0], head: [-0.32, s * 0.14, 0],
    thighL: [-0.52 - s * 0.95, 0.05, 0.04], shinL: [0.35 + k(Math.sin(ph + 2.5)) * 1.6 + k(-s) * 0.15, 0, 0], footL: [0.1 + k(-s) * 0.55 - k(s) * 0.2, 0, 0],
    thighR: [-0.52 + s * 0.95, -0.05, -0.04], shinR: [0.35 + k(Math.sin(ph + 2.5 + Math.PI)) * 1.6 + k(s) * 0.15, 0, 0], footR: [0.1 + k(s) * 0.55 - k(-s) * 0.2, 0, 0],
    uL: [0.24, -0.86, -s * 0.85], fL: [-0.2, -0.15 + s * -0.35, 0.8 - s * 0.35], uR: [-0.42, -0.8, -0.3 + s * 0.28], fR: [-0.2, -0.72, 0.1 + s * 0.3], sw: [-0.16, -0.1 + c * 0.05, -1], handL: [0, 0, 0], root: [0, -0.07 + Math.abs(c) * 0.075, 0] });
}), RO = Object.fromEntries(JOINTS.map((j) => [j, j === 'root' ? new T.Vector3() : new T.Quaternion()]));
function run(ph) { const x = ((ph / (Math.PI * 2)) % 1 + 1) % 1 * 24, i = Math.floor(x), u = x - i, a = RUN[i], b = RUN[i + 1]; for (const j of JOINTS) j === 'root' ? RO.root.lerpVectors(a.root, b.root, u) : RO[j].slerpQuaternions(a[j], b[j], u); return RO; }

export class HeroView {
  constructor(geo, o) {
    this.group = new T.Group(); this.turn = new T.Group(); this.group.add(this.turn);
    const bones = BONES.map(([n]) => { const b = new T.Bone(); b.name = n; return b; });
    BONES.forEach(([, p, x, y, z], i) => { const a = p < 0 ? [0, 0, 0] : BONES[p].slice(2); bones[i].position.set(x - a[0], y - a[1], z - a[2]); if (p >= 0) bones[p].add(bones[i]); });
    this.bones = bones; this.hipY = BONES[0][3]; this.mat = solid({ living: true, local: true, scale: 1.7, grain: 0.42, rim: 0.6, rimC: '#ffd9b0', env: 1.35 });
    this.mesh = new T.SkinnedMesh(geo, this.mat); this.mesh.add(bones[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(bones)); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.turn.add(this.mesh);
    this.buildSword(); this.buildScarf(); this.cur = {}; for (const j of JOINTS) this.cur[j] = j === 'root' ? new T.Vector3() : new T.Quaternion();
    this.phase = 0; this.idleT = 0; this.yaw = 1; this.heat = 0; this.element = lin('#ff7a2a'); this.tip = new T.Vector3(); this.base = new T.Vector3(); this.set(sample('idle', 0), 1);
  }
  buildSword() {
    const b = new Builder(), prof = new T.Shape(); // cross section with a groove on both faces
    prof.moveTo(-0.052, 0); prof.lineTo(-0.02, 0.0125); prof.lineTo(-0.013, 0.0055); prof.lineTo(0.013, 0.0055); prof.lineTo(0.02, 0.0125); prof.lineTo(0.052, 0); prof.lineTo(0.02, -0.0125); prof.lineTo(0.013, -0.0055); prof.lineTo(-0.013, -0.0055); prof.lineTo(-0.02, -0.0125); prof.closePath();
    const g = new T.ExtrudeGeometry(prof, { depth: 1.12, bevelEnabled: false, steps: 10 }), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0.94 ? Math.max(0.02, 1 - (z - 0.94) / 0.18) : 1; p.setX(i, p.getX(i) * k * (1 - z * 0.1) + (z > 0.94 ? (z - 0.94) * 0.1 : 0)); p.setY(i, p.getY(i) * Math.max(0.1, k)); } g.computeVertexNormals();
    b.geo(g, '#d6dbe0', [0.2, 1, 0], { at: [0, 0, 0.1] }); b.tor(0.05, 0.016, STEEL, M.steel, { at: [0, 0, 0.085], rows: 10 }); b.cyl(0.056, 0.056, 0.03, DARK, M.paint, { at: [0, 0, 0.07], rot: [Math.PI / 2, 0, 0] }); b.box(0.2, 0.03, 0.035, STEEL, M.steel, { at: [0, 0, 0.05], r: 0.012 });
    b.cyl(0.021, 0.024, 0.26, '#17181b', M.rubber, { at: [0, 0, -0.08], rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) b.tor(0.024, 0.004, '#c00a14', M.paint, { at: [0, 0, -0.17 + i * 0.045], seg: 12, rows: 5 }); b.sph(0.032, STEEL, M.steel, { at: [0, 0, -0.225] });
    this.sword = new T.Group(); const mesh = new T.Mesh(b.build(), solid({ living: true, local: true, scale: 3, grain: 0.5 })); mesh.castShadow = true; this.sword.add(mesh);
    this.core = new T.Mesh(new T.BoxGeometry(0.022, 0.0135, 0.96).translate(0, 0, 0.62), new T.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false })); this.sword.add(this.core);
    this.sword.position.set(-0.062, -0.004, 0.0); this.sword.rotation.set(0, 0, 0); this.bones[ID.handR].add(this.sword);
  }
  buildScarf() { // two verlet ribbons tied behind the collar
    this.rib = [0, 1].map((k) => { const n = 11, pts = Array.from({ length: n }, () => ({ p: new T.Vector3(0, 1.7, 0), q: new T.Vector3(0, 1.7, 0) })), g = new T.BufferGeometry(), pos = new Float32Array(n * 2 * 3), nor = new Float32Array(n * 6), col = new Float32Array(n * 6), rm = new Float32Array(n * 6), idx = []; const c = lin(k ? '#a30410' : '#d90613'); for (let i = 0; i < n * 2; i++) { col.set([c.r, c.g, c.b], i * 3); rm.set([0.85, 0, 0.04], i * 3); } for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aRM', new T.BufferAttribute(rm, 3)); g.setIndex(idx); const m = new T.Mesh(g, solid({ side: T.DoubleSide, scale: 2.4, local: true })); m.frustumCulled = false; m.castShadow = true; return { pts, g, m, n, k, init: false }; });
  }
  set(p, w) { for (const j of JOINTS) j === 'root' ? this.cur.root.lerp(p.root, w) : this.cur[j].slerp(p[j], w); }
  update(dt, real, h, wind = 0) {
    this.idleT = (this.idleT + dt / 1.7) % 1; let w, pose;
    if (!h.alive) { this.downT = Math.min(1, (this.downT || 0) + dt / 1.05); pose = sample('down', this.downT); w = 1 - Math.pow(1e-6, dt); }
    else { this.downT = 0;
      if (h.act) { const a = h.act; pose = sample(a.anim, Math.min(1, a.t / a.dur), a.t < a.hitAt ? (x) => x * x * x : snap); w = 1 - Math.pow(1e-10, dt); }
      else if (h.hitT < 0.3) { pose = sample('hit', h.hitT / 0.3); w = 1 - Math.pow(1e-9, dt); }
      else if (h.moving) { this.phase += dt * 10.6; pose = run(this.phase); w = 1 - Math.pow(1e-6, dt); }
      else { pose = sample('idle', this.idleT); w = 1 - Math.pow(3e-5, dt); }
    }
    this.set(pose, w); for (const [n] of BONES) this.bones[ID[n]].quaternion.copy(this.cur[n]);
    const r = this.cur.root; this.bones[0].position.set(r.x, this.hipY + r.y, r.z);
    this.yaw += ((h.face > 0 ? 1 : -1) - this.yaw) * Math.min(1, real * 16); this.turn.rotation.y = this.yaw * (Math.PI / 2) - 0.28 * Math.abs(this.yaw) * Math.sign(this.yaw || 1); this.group.position.x = h.x;
    const u = this.mat.userData.u; u.uFlash.value = h.inv > 0 && h.alive && Math.floor(h.inv * 16) % 2 === 0 && !(h.act && h.act.kind === 'ult') ? 0.35 : 0; u.uFlashC.value.setRGB(1, 0.25, 0.2);
    this.heat += ((h.act ? 1 : 0.25) - this.heat) * Math.min(1, real * 9); this.core.material.color.copy(this.element).multiplyScalar(0.7 + this.heat * 3.2);
    this.group.updateMatrixWorld(true); this.tip.set(0, 0, 1.2).applyMatrix4(this.sword.matrixWorld); this.base.set(0, 0, 0.35).applyMatrix4(this.sword.matrixWorld); this.scarf(dt, h, wind);
  }
  scarf(dt, h, wind) {
    const c = this.bones[ID.chest], a = new T.Vector3(), side = new T.Vector3(1, 0, 0).applyQuaternion(c.getWorldQuaternion(q)), d = new T.Vector3(); this.st = (this.st || 0) + dt; const s = Math.min(dt, 0.033);
    for (const r of this.rib) {
      a.set(r.k ? -0.05 : 0.05, 0.3, -0.13).applyMatrix4(c.matrixWorld); if (!r.init || r.pts[0].p.distanceTo(a) > 2.5) { r.pts.forEach((p, i) => { p.p.copy(a).y -= i * 0.075; p.q.copy(p.p); }); r.init = true; }
      const L = 0.088; r.pts[0].p.copy(a);
      if (s > 0) for (let i = 1; i < r.n; i++) { const p = r.pts[i]; d.subVectors(p.p, p.q).multiplyScalar(0.93); p.q.copy(p.p); p.p.add(d); p.p.y -= 5.2 * s * s; p.p.x += (Math.sin(this.st * 5 + i * 0.8 + r.k) * 1.3 - h.face * 2.4 + wind) * s * s * (0.6 + i * 0.08); p.p.z += (Math.cos(this.st * 4.2 + i * 0.7 + r.k * 2) * 1.6 - 0.4) * s * s; }
      for (let it = 0; it < 4; it++) for (let i = 1; i < r.n; i++) { const p = r.pts[i], o = r.pts[i - 1]; d.subVectors(p.p, o.p); const l = d.length() || 1; p.p.addScaledVector(d, (L - l) / l * (i === 1 ? 1 : 0.55)); if (i > 1) o.p.addScaledVector(d, -(L - l) / l * 0.45); if (p.p.y < 0.03) p.p.y = 0.03; }
      const P = r.g.attributes.position, N = r.g.attributes.normal, t = new T.Vector3(), n = new T.Vector3();
      for (let i = 0; i < r.n; i++) { const p = r.pts[i].p, o = r.pts[Math.max(0, i - 1)].p, e = r.pts[Math.min(r.n - 1, i + 1)].p, w = 0.045 + i * 0.0035; t.subVectors(e, o).normalize(); n.crossVectors(t, side).normalize(); P.setXYZ(i * 2, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w); P.setXYZ(i * 2 + 1, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w); N.setXYZ(i * 2, n.x, n.y, n.z); N.setXYZ(i * 2 + 1, n.x, n.y, n.z); }
      P.needsUpdate = N.needsUpdate = true;
    }
  }
}
export { sample, run };
