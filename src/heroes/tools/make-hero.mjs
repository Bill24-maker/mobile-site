// Models the hero of game E from distance fields and writes games/heroes/assets/hero.bin.
// Everything is original geometry: body volumes (7.6 heads tall), a soft protective suit with
// folds, and hard armour plates that are offsets of the body, so they fit it exactly.
// Usage: node src/heroes/tools/make-hero.mjs [preview.obj]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer';

import { BONES } from '../bones.js';
export { BONES };
const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const { sqrt, abs, min, max, sin, cos, exp, hypot, sign } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = hypot(px, py, pz), k1 = hypot(px / rx, py / ry, pz / rz); return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; };
const cone = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(ra, rb, t); };
const box = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const qx = abs(x - cx) - hx + r, qy = abs(y - cy) - hy + r, qz = abs(z - cz) - hz + r; return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r; };
const cylX = (x, y, z, cx, cy, cz, r, h, e) => { const d = hypot(y - cy, z - cz) - r + e, q = abs(x - cx) - h + e; return hypot(max(d, 0), max(q, 0)) + min(max(d, q), 0) - e; };
const cylY = (x, y, z, cx, cy, cz, r, h, e) => cylX(y, x, z, cy, cx, cz, r, h, e);

// ---- body volumes (no folds): used both for the suit and as the base of every plate
function flesh(x0, y, z) {
  const s = x0 < 0 ? -1 : 1, x = abs(x0);
  let d = ell(x, y, z, 0, 1.07, -0.005, 0.172, 0.13, 0.122);
  d = smin(d, ell(x, y, z, 0, 1.23, 0, 0.142, 0.17, 0.1), 0.09);
  d = smin(d, ell(x, y, z, 0, 1.47, -0.008, 0.186, 0.21, 0.128), 0.1);
  d = smin(d, ell(x, y, z, 0.082, 1.53, 0.078, 0.1, 0.08, 0.056), 0.05);             // chest
  d = smin(d, ell(x, y, z, 0.105, 1.5, -0.09, 0.09, 0.14, 0.05), 0.06);              // back
  d = smin(d, cone(x, y, z, 0.02, 1.725, -0.02, 0.2, 1.655, -0.012, 0.062, 0.07), 0.08);
  d = smin(d, cone(x, y, z, 0, 1.68, -0.012, 0, 1.84, 0.005, 0.07, 0.066), 0.04);
  d = smin(d, ell(x, y, z, 0.075, 1.045, -0.065, 0.095, 0.1, 0.085), 0.06);          // seat
  // arm
  let a = ell(x, y, z, 0.24, 1.655, -0.01, 0.098, 0.09, 0.092);
  a = smin(a, cone(x, y, z, 0.25, 1.655, -0.01, 0.53, 1.655, -0.01, 0.078, 0.056), 0.05);
  a = smin(a, ell(x, y, z, 0.375, 1.668, 0.02, 0.1, 0.05, 0.05), 0.04); a = smin(a, ell(x, y, z, 0.38, 1.645, -0.045, 0.12, 0.05, 0.045), 0.04);
  a = smin(a, cone(x, y, z, 0.53, 1.655, -0.01, 0.82, 1.655, -0.01, 0.06, 0.04), 0.04);
  a = smin(a, ell(x, y, z, 0.615, 1.655, -0.008, 0.095, 0.058, 0.06), 0.04);
  d = smin(d, a, 0.06);
  // leg
  let l = cone(x, y, z, 0.118, 0.985, 0, 0.115, 0.56, 0.008, 0.104, 0.068);
  l = smin(l, ell(x, y, z, 0.126, 0.8, 0.038, 0.08, 0.19, 0.08), 0.05);
  l = smin(l, cone(x, y, z, 0.115, 0.56, 0.008, 0.12, 0.1, -0.015, 0.07, 0.046), 0.04);
  l = smin(l, ell(x, y, z, 0.12, 0.405, -0.03, 0.062, 0.135, 0.066), 0.04);
  d = smin(d, l, 0.02 + 0.03 * ss(0.03, 0.09, x));
  return d;
}
const h3 = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const f = (a, b, c) => h3(i + a, j + b, k + c); return mix(mix(mix(f(0, 0, 0), f(1, 0, 0), u), mix(f(0, 1, 0), f(1, 1, 0), u), v), mix(mix(f(0, 0, 1), f(1, 0, 1), u), mix(f(0, 1, 1), f(1, 1, 1), u), v), w); };
function suit(x, y, z) {
  const ax = abs(x); let d = flesh(x, y, z); if (d > 0.09) return d;
  d -= 0.012;                                                                          // cloth thickness
  const n = noise(x * 9, y * 9, z * 9) * 2 - 1, arm = ss(0.2, 0.26, ax);
  const near = (v, c, w) => exp(-(((v - c) / w) ** 2));
  const elbow = near(ax, 0.53, 0.075) * arm, wrist = near(ax, 0.77, 0.05) * arm, shoulder = near(ax, 0.29, 0.05) * arm, knee = near(y, 0.56, 0.085) * (1 - arm), ankle = near(y, 0.3, 0.07) * (1 - arm), waist = near(y, 1.2, 0.09) * (1 - arm), groin = near(y, 0.97, 0.06) * (1 - arm);
  const alongArm = sin((ax + n * 0.018 + z * 0.25) * 150), alongLeg = sin((y + n * 0.022 + z * 0.35 + ax * 0.25) * 135);
  d -= (elbow + wrist * 0.8 + shoulder * 0.7) * alongArm * 0.0052 + (knee + ankle * 0.9 + waist * 0.8 + groin * 0.7) * alongLeg * 0.006;
  d -= n * 0.0035 * (1 - near(y, 1.5, 0.2));
  return d;
}
// ---- parts. col: linear-ish 0..1 colour, rm: roughness, metalness, emission
const C = { suit: [0.11, 0.125, 0.15], white: [0.83, 0.85, 0.86], red: [0.78, 0.012, 0.03], steel: [0.62, 0.65, 0.69], dark: [0.035, 0.04, 0.047], visor: [1, 0.46, 0.1], rubber: [0.05, 0.052, 0.058] };
const plate = (off, region, bevel = 0.014) => (x, y, z) => { const r = region(x, y, z); return r > 0.05 ? r : smax(flesh(x, y, z) - off, r, bevel); };
const side = (f) => [['L', (x, y, z) => f(x, y, z)], ['R', (x, y, z) => f(-x, y, z)]];
const parts = [];
const add = (name, bone, f, bb, res, col, rm, paint) => parts.push({ name, bone: B[bone], f, bb, res, col, rm, paint });
const LR = (name, bone, f, bb, res, col, rm, paint) => { for (const [s, g] of side(f)) add(name + s, bone + s, g, s === 'L' ? bb : [-bb[3], bb[1], bb[2], -bb[0], bb[4], bb[5]], res, col, rm, paint && ((x, y, z) => paint(s === 'L' ? x : -x, y, z))); };

// torso
add('chest', 'chest', (x, y, z) => { let r = box(x, y, z, 0, 1.505, 0.12, 0.158 + (y - 1.5) * 0.22, 0.142, 0.12, 0.04); r = smax(r, -box(x, y, z, 0, 1.68, 0.12, 0.07, 0.06, 0.2, 0.03), 0.02); let d = plate(0.04, () => r)(x, y, z); d = max(d, -(abs(x) - 0.0035)); return d; }, [-0.24, 1.33, -0.02, 0.24, 1.7, 0.2], 0.0125, C.white, [0.42, 0.05, 0], (x, y) => (x > 0.035 && y > 1.5 && y < 1.565) ? C.red : null);
add('collar', 'chest', (x, y, z) => { const q = hypot(x * 1.0, z + 0.01) - 0.105, h = abs(y - 1.735 - z * 0.12) - 0.028; return hypot(max(q - 0.004, 0) , max(h, 0)) + min(max(abs(q) - 0.012, h), 0) + max(abs(q) - 0.012, 0) - 0.008; }, [-0.15, 1.67, -0.16, 0.15, 1.81, 0.14], 0.012, C.steel, [0.34, 1, 0]);
for (let i = 0; i < 3; i++) add('abs' + i, i < 2 ? 'spine' : 'spine', plate(0.027, (x, y, z) => box(x, y, z, 0, 1.34 - i * 0.062, 0.11, 0.105 - i * 0.012, 0.026, 0.11, 0.014), 0.008), [-0.15, 1.15, 0, 0.15, 1.39, 0.18], 0.0125, i === 1 ? C.white : C.dark, [0.45, 0.1, 0]);
add('back', 'chest', plate(0.036, (x, y, z) => box(x, y, z, 0, 1.5, -0.12, 0.15, 0.15, 0.11, 0.04)), [-0.22, 1.32, -0.24, 0.22, 1.68, 0.02], 0.0135, C.white, [0.42, 0.05, 0]);
add('tank', 'chest', (x, y, z) => min(smin(cone(x, y, z, 0.066, 1.33, -0.235, 0.066, 1.57, -0.235, 0.058, 0.058), cylY(x, y, z, 0.066, 1.65, -0.235, 0.02, 0.03, 0.006), 0.02), smin(cone(x, y, z, -0.066, 1.33, -0.235, -0.066, 1.57, -0.235, 0.058, 0.058), cylY(x, y, z, -0.066, 1.65, -0.235, 0.02, 0.03, 0.006), 0.02), box(x, y, z, 0, 1.45, -0.19, 0.12, 0.028, 0.04, 0.008)), [-0.15, 1.24, -0.31, 0.15, 1.71, -0.12], 0.0135, C.steel, [0.26, 1, 0], (x, y) => (y > 1.5 && y < 1.54) ? C.red : (y > 1.42 && y < 1.48) ? C.dark : null);
add('belt', 'hips', (x, y, z) => { let d = plate(0.026, (a, b, c) => abs(b - 1.095 - 0.01 * cos(a * 12)) - 0.024, 0.008)(x, y, z); d = min(d, box(x, y, z, 0, 1.095, 0.132, 0.036, 0.03, 0.022, 0.008)); d = min(d, box(abs(x), y, z, 0.142, 1.05, 0.055, 0.032, 0.055, 0.04, 0.012)); d = min(d, box(abs(x), y, z, 0.12, 1.06, -0.115, 0.04, 0.045, 0.034, 0.012)); return d; }, [-0.24, 0.97, -0.19, 0.24, 1.15, 0.19], 0.013, C.dark, [0.6, 0.1, 0], (x, y, z) => (abs(x) < 0.04 && z > 0.13) ? C.steel : null);
// helmet, visor, respirator
const skull = (x, y, z) => smin(ell(x, y, z, 0, 1.955, -0.004, 0.118, 0.138, 0.142), ell(x, y, z, 0, 1.885, 0.03, 0.088, 0.1, 0.1), 0.06);
const window_ = (x, y, z) => box(x, y, z, 0, 1.946, 0.14, 0.092, 0.036 - abs(x) * 0.07, 0.09, 0.02);
add('helmet', 'head', (x, y, z) => { let d = smax(skull(x, y, z), -window_(x, y, z), 0.012); d = smin(d, box(x, y, z, 0, 2.06, 0.02, 0.014, 0.05, 0.1, 0.012), 0.02); d = min(d, cylX(abs(x), y, z, 0.116, 1.93, -0.005, 0.042, 0.016, 0.006)); d = max(d, 1.8 - y); return d; }, [-0.16, 1.78, -0.17, 0.16, 2.13, 0.18], 0.0118, C.white, [0.34, 0.04, 0], (x, y, z) => (abs(x) < 0.02 && y > 2.0) ? C.red : abs(x) > 0.118 ? C.steel : (y < 1.84) ? C.dark : null);
add('visor', 'head', (x, y, z) => smax(skull(x, y, z) + 0.006, window_(x, y, z) - 0.006, 0.008), [-0.12, 1.87, 0.02, 0.12, 2.01, 0.16], 0.0125, C.visor, [0.08, 0.35, 0.85]);
add('mask', 'head', (x, y, z) => { let d = smin(ell(x, y, z, 0, 1.862, 0.115, 0.05, 0.045, 0.045), box(x, y, z, 0, 1.835, 0.09, 0.05, 0.03, 0.05, 0.02), 0.03); const a = abs(x), u = (a - 0.066) * 0.8 + (z - 0.115) * 0.6, v = -(a - 0.066) * 0.6 + (z - 0.115) * 0.8; const q = hypot(v, y - 1.848) - 0.034, h = abs(u) - 0.026; d = min(d, hypot(max(q, 0), max(h, 0)) + min(max(q, h), 0) - 0.004); return d; }, [-0.13, 1.78, 0.03, 0.13, 1.93, 0.19], 0.0105, C.dark, [0.5, 0.2, 0], (x, y, z) => (abs(x) > 0.068 && hypot(abs(x) - 0.088, z - 0.135) < 0.034 && y > 1.8) ? C.steel : null);
// arms
LR('pad', 'arm', (x, y, z) => { let d = smax(ell(x, y, z, 0.262, 1.672, -0.01, 0.118, 0.108, 0.118), -ell(x, y, z, 0.255, 1.655, -0.01, 0.096, 0.09, 0.098), 0.006); d = smax(d, 1.645 - y + (x - 0.26) * 0.25, 0.014); d = smax(d, 0.17 - x, 0.014); return d; }, [0.12, 1.6, -0.15, 0.41, 1.81, 0.13], 0.0125, C.white, [0.4, 0.05, 0], (x) => x > 0.345 ? C.red : null);
LR('cuff', 'arm', plate(0.026, (x, y, z) => box(x, y, z, 0.425, 1.655, -0.01, 0.042, 0.12, 0.12, 0.01), 0.008), [0.36, 1.55, -0.12, 0.49, 1.76, 0.1], 0.0125, C.dark, [0.5, 0.2, 0]);
LR('vambrace', 'fore', plate(0.03, (x, y, z) => smax(box(x, y, z, 0.685, 1.655, -0.01, 0.1, 0.13, 0.13, 0.012), -(cylX(x, y, z, 0.685, 1.56, -0.01, 0.055, 0.3, 0.01)), 0.012), 0.01), [0.56, 1.54, -0.13, 0.81, 1.77, 0.11], 0.0125, C.white, [0.4, 0.05, 0], (x) => (x > 0.745 && x < 0.77) ? C.red : null);
LR('elbow', 'fore', (x, y, z) => smax(ell(x, y, z, 0.53, 1.655, -0.05, 0.052, 0.056, 0.05), -(flesh(x, y, z) - 0.008), 0.01), [0.45, 1.58, -0.12, 0.61, 1.73, 0.02], 0.0125, C.steel, [0.36, 1, 0]);
LR('fist', 'hand', (x, y, z) => { let d = box(x, y, z, 0.875, 1.652, -0.006, 0.05, 0.042, 0.043, 0.022); d = smin(d, cone(x, y, z, 0.8, 1.655, -0.01, 0.845, 1.655, -0.008, 0.041, 0.043), 0.02); d += 0.0045 * ss(0.86, 0.9, x) * abs(sin((z + 0.05) * 145)); d = smin(d, cone(x, y, z, 0.85, 1.64, 0.035, 0.905, 1.628, 0.042, 0.017, 0.014), 0.008); return d; }, [0.75, 1.58, -0.08, 0.96, 1.72, 0.08], 0.0105, C.rubber, [0.7, 0, 0]);
LR('knuckle', 'hand', (x, y, z) => box(x, y, z, 0.874, 1.7, -0.006, 0.034, 0.012, 0.036, 0.009), [0.82, 1.67, -0.06, 0.93, 1.73, 0.05], 0.0095, C.steel, [0.35, 1, 0]);
// legs
LR('thighp', 'thigh', plate(0.032, (x, y, z) => box(x, y, z, 0.158, 0.82, 0.055, 0.09, 0.125 , 0.11, 0.03)), [0.04, 0.66, -0.08, 0.28, 0.98, 0.19], 0.0135, C.white, [0.42, 0.05, 0], (x, y) => (y < 0.735) ? C.red : null);
LR('knee', 'shin', (x, y, z) => smax(smin(ell(x, y, z, 0.116, 0.572, 0.065, 0.062, 0.072, 0.052), box(x, y, z, 0.116, 0.572, 0.075, 0.03, 0.05, 0.04, 0.014), 0.02), -(flesh(x, y, z) - 0.006), 0.01), [0.03, 0.47, 0.01, 0.2, 0.67, 0.15], 0.012, C.dark, [0.48, 0.25, 0]);
LR('shinp', 'shin', plate(0.03, (x, y, z) => box(x, y, z, 0.118, 0.365, 0.075, 0.06 + (y - 0.36) * 0.1, 0.125, 0.09, 0.02)), [0.03, 0.22, -0.02, 0.21, 0.52, 0.15], 0.0125, C.white, [0.4, 0.05, 0], (x) => abs(x - 0.118) < 0.012 ? C.red : null);
LR('boot', 'foot', (x, y, z) => { let d = smin(box(x, y, z, 0.123, 0.058, 0.045, 0.052 - max(0, z - 0.1) * 0.15, 0.052 - max(0, z - 0.02) * 0.1, 0.145, 0.032), cone(x, y, z, 0.12, 0.09, -0.02, 0.12, 0.215, -0.012, 0.074, 0.076), 0.05); d = min(d, box(x, y, z, 0.123, 0.014, 0.045, 0.06, 0.016, 0.158, 0.008)); d = max(d, y - 0.235); d = max(d, -y); return d; }, [0.04, -0.02, -0.14, 0.21, 0.26, 0.23], 0.0125, C.rubber, [0.62, 0.05, 0], (x, y, z) => y < 0.03 ? C.dark : (y > 0.06 && y < 0.105 && z > 0.1) ? C.steel : null);

// ---- surface nets
function mesh(f, bb, h) {
  const [x0, y0, z0, x1, y1, z1] = bb, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; const c = []; for (let q = 0; q < 8; q++) c.push(F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]);
    for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) { if (a & e) continue; const b = a | e; if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); sx += (a & 1) + (e === 1 ? t : 0); sy += (a >> 1 & 1) + (e === 2 ? t : 0); sz += (a >> 2) + (e === 4 ? t : 0); n++; }
    if (n) { V[id(i, j, k)] = P.length / 3; P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h); }
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (s !== (F[id(i + 1, j, k)] < 0)) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j - 1, k)], V[id(i, j, k)], !s);
    if (s !== (F[id(i, j + 1, k)] < 0)) quad(V[id(i - 1, j, k - 1)], V[id(i, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], s);
    if (s !== (F[id(i, j, k + 1)] < 0)) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i - 1, j, k)], V[id(i, j, k)], !s);
  }
  const N = new Float32Array(P.length), e = h * 0.35;
  for (let v = 0; v < P.length; v += 3) {
    let gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 3; it++) { const x = P[v], y = P[v + 1], z = P[v + 2], d = f(x, y, z); gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const m = clamp(d, -h * 0.5, h * 0.5) * 0.8; P[v] -= gx * m; P[v + 1] -= gy * m; P[v + 2] -= gz * m; }
    N[v] = gx; N[v + 1] = gy; N[v + 2] = gz;
  }
  return { P, N, I };
}

// ---- skin weights of the soft suit
const seg = (a, b) => [B[a], ...BONES[B[a]].slice(2), ...BONES[B[b]].slice(2)];
const segs = [[B.hips, 0, 1.0, 0, 0, 1.13, 0], [B.spine, 0, 1.17, 0, 0, 1.34, 0], [B.chest, 0, 1.4, 0, 0, 1.66, 0], [B.neck, 0, 1.73, 0, 0, 1.82, 0],
  ...['L', 'R'].flatMap((s) => { const k = s === 'L' ? 1 : -1; return [[B['clav' + s], 0.07 * k, 1.665, 0, 0.18 * k, 1.66, 0], [B['arm' + s], 0.235 * k, 1.655, -0.01, 0.5 * k, 1.655, -0.01], [B['fore' + s], 0.56 * k, 1.655, -0.01, 0.84 * k, 1.655, -0.01], [B['thigh' + s], 0.108 * k, 0.98, 0, 0.115 * k, 0.6, 0.008], [B['shin' + s], 0.115 * k, 0.52, 0.008, 0.12 * k, 0.16, -0.015], [B['foot' + s], 0.12 * k, 0.1, -0.015, 0.12 * k, 0.05, 0.1]]; })];
function weights(x, y, z) {
  const w = segs.map(([b, ...q]) => { const side = BONES[b][0].slice(-1); if ((side === 'L' && x < -0.02) || (side === 'R' && x > 0.02)) return [b, 0]; const d = max(cone(x, y, z, ...q, 0, 0), 0.02); return [b, Math.pow(d, -5)]; }).sort((a, c) => c[1] - a[1]).slice(0, 4);
  const s = w.reduce((a, c) => a + c[1], 0); return w.map(([b, v]) => [b, v / s]);
}
// drop triangles buried inside other parts, then simplify within 1.5 mm
function tidy(m, p, all, keep) {
  const n = m.P.length / 3, hid = new Uint8Array(n);
  for (let v = 0; v < n; v++) { const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2]; for (const o of all) { if (o === p || x < o.bb[0] || x > o.bb[3] || y < o.bb[1] || y > o.bb[4] || z < o.bb[2] || z > o.bb[5]) continue; if (o.f(x, y, z) < -0.008) { hid[v] = 1; break; } } }
  let I = []; for (let k = 0; k < m.I.length; k += 3) if (!(hid[m.I[k]] && hid[m.I[k + 1]] && hid[m.I[k + 2]])) I.push(m.I[k], m.I[k + 1], m.I[k + 2]);
  const pos = new Float32Array(m.P), sc = MeshoptSimplifier.getScale(pos, 3), t = Math.floor(I.length * (p.skin ? keep * 1.15 : keep) / 3) * 3;
  I = [...MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I), pos, 3, m.N, 3, [0.35, 0.35, 0.35], null, t, 0.004 / sc)[0]];
  const map = new Int32Array(n).fill(-1), P = [], N = []; for (let k = 0; k < I.length; k++) { let v = I[k]; if (map[v] < 0) { map[v] = P.length / 3; P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); } I[k] = map[v]; } return { P, N, I };
}
const srgb = (v) => Math.round(255 * Math.pow(clamp(v, 0, 1), 1 / 2.2));

export function build(quiet, keep = 0.42) {
  const all = [{ name: 'suit', f: suit, bb: [-0.9, 0.14, -0.2, 0.9, 1.9, 0.2], res: 0.0235, col: C.suit, rm: [0.82, 0, 0], skin: true }, ...parts];
  const world = (x, y, z) => { let d = suit(x, y, z); for (const p of parts) if (x > p.bb[0] && x < p.bb[3] && y > p.bb[1] && y < p.bb[4] && z > p.bb[2] && z < p.bb[5]) d = min(d, p.f(x, y, z)); return d; };
  const P = [], N = [], Col = [], RM = [], SI = [], SW = [], I = []; let base = 0;
  for (const p of all) {
    const raw = mesh(p.f, p.bb, p.res), m = tidy(raw, p, all, keep), n = m.P.length / 3;
    for (let v = 0; v < n; v++) {
      const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], nx = m.N[v * 3], ny = m.N[v * 3 + 1], nz = m.N[v * 3 + 2];
      let ao = 1; for (const [s, k] of [[0.02, 0.45], [0.05, 0.3], [0.1, 0.2]]) ao -= k * clamp((s - world(x + nx * s, y + ny * s, z + nz * s)) / s, 0, 1);
      ao = clamp(ao, 0.18, 1); const c = (p.paint && p.paint(x, y, z)) || p.col, steel = c === C.steel;
      P.push(x, y, z); N.push(nx, ny, nz); Col.push(srgb(c[0] * ao), srgb(c[1] * ao), srgb(c[2] * ao)); RM.push(Math.round((steel ? 0.3 : p.rm[0]) * 255), Math.round((steel ? 1 : p.rm[1]) * 255), Math.round(p.rm[2] * 255));
      const w = p.skin ? weights(x, y, z) : [[p.bone, 1]]; let left = 255; for (let q = 0; q < 4; q++) { SI.push(w[q] ? w[q][0] : 0); const u = q === 3 ? left : min(left, Math.round((w[q] ? w[q][1] : 0) * 255)); SW.push(u); left -= u; } if (left) SW[SW.length - 4] += left;
    }
    for (const i of m.I) I.push(i + base); base += n; if (!quiet) console.log(p.name.padEnd(10), n, 'verts', m.I.length / 3, 'tris');
  }
  return { P, N, Col, RM, SI, SW, I, n: base };
}
export function pack(m) {
  const S = 2.2, n = m.n, ni = m.I.length, buf = Buffer.alloc(16 + n * 24 + ni * (n > 65535 ? 4 : 2)); buf.write('THU1', 0); buf.writeUInt32LE(n, 4); buf.writeUInt32LE(ni, 8); buf.writeFloatLE(S, 12);
  let o = 16; for (const v of m.P) { buf.writeInt16LE(Math.round(clamp(v / S, -1, 1) * 32767), o); o += 2; }
  for (const a of [m.N.map((v) => Math.round(v * 127) & 255), m.Col, m.RM, m.SI, m.SW]) { for (const v of a) buf[o++] = v; }
  o = 16 + n * 24; for (const i of m.I) { buf.writeUInt16LE(i, o); o += 2; } return buf;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await MeshoptSimplifier.ready; const m = build(); console.log('total', m.n, 'verts', m.I.length / 3, 'tris');
  if (m.n > 65535) throw new Error('too many vertices for 16-bit indices');
  const out = fileURLToPath(new URL('../../../games/heroes/assets/hero.bin', import.meta.url)); const b = pack(m); writeFileSync(out, b); console.log(out, b.length);
}
