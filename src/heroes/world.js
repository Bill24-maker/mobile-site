// The two places of the game: a working ice cream plant and the ice field behind its freezer door.
// Each zone is built from primitives, merged per zone and lit by one sun, one sky and a moving lamp.
import { T, solid, Builder, M, lin, rand, makeEnv, dotTexture } from '../shared/gfx.js';
import { GATE_X, SEGMENTS } from './data.js';

const P2 = Math.PI / 2, SS = '#b9c0c7', SS2 = '#8d959e', RED = '#c8000e', AMB = '#ffb14a', PAINT = [0.38, 0.05, 0], SAT = [0.38, 1, 0], ST = [0.24, 1, 0];

/* ── factory parts ── */
function wall(b, x0, x1, r) {
  for (let x = x0; x < x1; x += 6.5) {
    const c = x + 3.25;
    for (let i = 0; i < 5; i++) b.box(1.26, 3.1, 0.16, i % 2 ? '#4a565d' : '#525f66', [0.55, 0.1, 0], { at: [x + 0.65 + i * 1.3, 1.5, -8.6], r: 0.03 });
    b.box(6.5, 0.5, 0.2, RED, PAINT, { at: [c, 0.25, -8.5], r: 0.03 }); b.box(6.5, 0.16, 0.24, '#d9a514', PAINT, { at: [c, 0.58, -8.5], r: 0.02 });
    for (let i = 0; i < 3; i++) { b.box(1.72, 2.7, 0.06, '#ffc987', [0.5, 0, 0.42], { at: [x + 1.3 + i * 1.98, 4.9, -8.75], sharp: true }); for (let k = 0; k < 3; k++) b.box(1.8, 0.07, 0.14, '#2a2d31', [0.5, 0.4, 0], { at: [x + 1.3 + i * 1.98, 3.65 + k * 1.25, -8.62], sharp: true }); b.box(0.09, 2.8, 0.16, '#2a2d31', [0.5, 0.4, 0], { at: [x + 1.3 + i * 1.98, 4.9, -8.62], sharp: true }); for (const s of [-1, 1]) b.box(0.24, 3, 0.26, '#3b4046', [0.5, 0.5, 0], { at: [x + 1.3 + i * 1.98 + s * 0.98, 4.9, -8.6], sharp: true }); }
    b.box(6.5, 1.8, 0.2, '#4c545b', [0.6, 0.1, 0], { at: [c, 7.4, -8.7], sharp: true });
    // steel portal frame with haunch
    b.box(0.5, 8.6, 0.6, '#59626b', [0.45, 0.4, 0], { at: [x, 4.3, -7.7], r: 0.04 }); b.box(0.16, 8.6, 0.9, '#6a747d', [0.45, 0.4, 0], { at: [x, 4.3, -7.7], r: 0.02 }); b.box(0.75, 1.1, 0.95, '#d9a514', PAINT, { at: [x, 0.55, -7.7], r: 0.05 }); for (let i = 0; i < 4; i++) b.box(0.78, 0.13, 0.97, '#17181a', PAINT, { at: [x, 0.2 + i * 0.27, -7.7], rot: [0, 0, 0], sharp: true });
    b.box(0.4, 0.5, 12, '#59626b', [0.45, 0.4, 0], { at: [x, 8.1, -2.5], r: 0.04 });
  }
  // services along the ceiling
  for (const [y, z, r0, c, rm] of [[6.6, -6.6, 0.17, SS, ST], [6.25, -6.35, 0.12, '#c8000e', PAINT], [6.95, -6.2, 0.22, SS, ST], [6.35, -5.8, 0.09, '#2a7fb8', PAINT], [6.7, -5.6, 0.12, '#d9a514', PAINT]]) { b.cyl(r0, r0, x1 - x0, c, rm, { at: [(x0 + x1) / 2, y, z], rot: [0, 0, P2], seg: 12 }); for (let x = x0 + 1; x < x1; x += 3.25) b.tor(r0 + 0.03, 0.035, SS2, ST, { at: [x, y, z], rot: [0, P2, 0], rows: 6, seg: 14 }); }
  for (let x = x0 + 1.6; x < x1; x += 3.25) b.box(0.07, 0.07, 2.4, SS2, SAT, { at: [x, 6.05, -6.1], sharp: true });
}
function tank(b, x, z, r, h, o = {}) { // dished vessel on legs with manway, gauge and agitator
  b.push(x, 0, z); const y = 0.75, L = [[0.01, y - 0.32], [r * 0.55, y - 0.24], [r * 0.9, y - 0.06], [r, y + 0.1], [r, y + h], [r * 0.9, y + h + 0.18], [r * 0.5, y + h + 0.34], [0.01, y + h + 0.38]]; b.lathe(L, o.c || SS, [0.22, 1, 0], { seg: 32 });
  for (const q of [0.12, 0.5, 0.88]) b.tor(r + 0.01, 0.035, SS2, ST, { at: [0, y + h * q, 0], rot: [P2, 0, 0], rows: 6, seg: 36 }); if (o.band) b.cyl(r + 0.012, r + 0.012, h * 0.16, o.band, PAINT, { at: [0, y + h * 0.69, 0], seg: 36, open: true });
  for (let i = 0; i < 4; i++) { const a = i * P2 + 0.78; b.cyl(0.07, 0.07, y, SS2, ST, { at: [Math.cos(a) * r * 0.8, y / 2, Math.sin(a) * r * 0.8], seg: 10 }); b.cyl(0.14, 0.16, 0.06, '#1b1c1f', M.rubber, { at: [Math.cos(a) * r * 0.8, 0.03, Math.sin(a) * r * 0.8], seg: 14 }); }
  b.cyl(r * 0.3, r * 0.3, 0.1, SS2, ST, { at: [0, y + h * 0.42, r], rot: [P2, 0, 0], seg: 24 }); b.tor(r * 0.31, 0.03, SS, ST, { at: [0, y + h * 0.42, r + 0.05], seg: 24 }); b.cyl(0.13, 0.13, 0.05, '#f2f2f0', PAINT, { at: [r * 0.55, y + h * 0.72, r * 0.86], rot: [P2, 0, 0], seg: 18 }); b.tor(0.135, 0.02, '#1b1c1f', PAINT, { at: [r * 0.55, y + h * 0.72, r * 0.88], seg: 18 });
  if (o.mix !== 0) { b.cyl(0.2, 0.24, 0.36, SS2, ST, { at: [0, y + h + 0.52, 0] }); b.cyl(0.2, 0.2, 0.5, o.motor || RED, PAINT, { at: [0, y + h + 0.94, 0] }); for (let i = 0; i < 6; i++) b.cyl(0.225, 0.225, 0.02, o.motor || RED, PAINT, { at: [0, y + h + 0.76 + i * 0.07, 0] }); b.cyl(0.21, 0.21, 0.06, '#1b1c1f', PAINT, { at: [0, y + h + 1.22, 0] }); }
  b.tube([[0, y - 0.3, 0], [0, 0.22, 0.05], [0.3, 0.2, 0.4], [r + 0.4, 0.2, 0.5]], 0.07, SS, ST, { rows: 9, seg: 22 }); b.pop();
}
const lamp = (b, L, x, z, y = 5.6) => { b.cyl(0.02, 0.02, 8 - y, '#17181a', PAINT, { at: [x, y + (8 - y) / 2 + 0.3, z], seg: 6 }); b.lathe([[0.62, 0], [0.5, 0.2], [0.2, 0.42], [0.1, 0.62], [0.0, 0.62]], '#2c3036', [0.35, 0.6, 0], { at: [x, y, z], seg: 26 }); b.cyl(0.5, 0.5, 0.03, '#ffe3b0', [0.5, 0, 1], { at: [x, y + 0.03, z], seg: 22 }); L.push([x, y, z]); };
const sack = (b, x, y, z, c, a) => b.box(0.95, 0.3, 0.62, c, [0.92, 0, 0], { at: [x, y, z], rot: [0, a, 0], r: 0.13, seg: 3 });
const drum = (b, x, z, c, y = 0) => { b.cyl(0.36, 0.36, 1.0, c, [0.36, 0.1, 0], { at: [x, y + 0.52, z], seg: 22 }); for (const q of [0.06, 0.36, 0.68, 1.0]) b.tor(0.365, 0.025, c, [0.36, 0.1, 0], { at: [x, y + q, z], rot: [P2, 0, 0], rows: 6, seg: 22 }); };
function rack(b, x, z, r) { // pallet racking with sacks and drums
  for (const q of [0, 3.1]) for (const d of [-0.55, 0.55]) b.box(0.12, 5.0, 0.12, '#1f5fa8', PAINT, { at: [x + q, 2.5, z + d], sharp: true }); for (let l = 0; l < 3; l++) { const y = l * 1.62 + 0.1; for (const d of [-0.55, 0.55]) b.box(3.2, 0.16, 0.07, '#e2670e', PAINT, { at: [x + 1.55, y + 0.05, z + d], sharp: true }); b.box(3.0, 0.07, 1.1, '#a87c4a', [0.85, 0, 0], { at: [x + 1.55, y + 0.16, z], sharp: true });
    if (l === 1 && r() < 0.6) { for (let i = 0; i < 4; i++) drum(b, x + 0.42 + i * 0.76, z, ['#c8000e', '#2a7fb8', '#e8e8e4', '#d9a514'][(i + Math.floor(r() * 4)) % 4], y + 0.18); } else for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) sack(b, x + 0.55 + i * 1.0, y + 0.36 + k * 0.28, z + (r() - 0.5) * 0.1, ['#d8c6a0', '#c9b48a', '#e4dcc8'][(i + k) % 3], (r() - 0.5) * 0.2); }
}
function pallet(b, x, z, r, n = 3) { b.box(1.3, 0.14, 1.0, '#a87c4a', [0.85, 0, 0], { at: [x, 0.08, z], sharp: true }); for (let k = 0; k < n; k++) for (const q of [-0.3, 0.3]) b.box(1.0, 0.3, 0.55, ['#d8c6a0', '#cdb890'][k % 2], [0.92, 0, 0], { at: [x + (r() - 0.5) * 0.12, 0.32 + k * 0.28, z + q], rot: [0, (r() - 0.5) * 0.15, 0], r: 0.13, seg: 3 }); }
const pipe = (b, pts, r0 = 0.1, c = SS, rm = ST) => b.tube(pts, r0, c, rm, { rows: 10, seg: pts.length * 9, tension: 0.12 });

function factoryZone(i, L) {
  const b = new Builder(), r = rand(31 + i * 7), s = [[-10, 26], [26, 52], [52, 78], [78, 112]][i]; wall(b, s[0], s[1], r);
  for (let x = Math.ceil(s[0] / 6.5) * 6.5 + 3; x < s[1]; x += 6.5) lamp(b, L, x, -1.6);
  if (i === 0) { for (const x of [-8, -4.2, 0.4, 4.4, 15.8, 19.8]) rack(b, x, -5.6, r); pallet(b, 9.4, -4.2, r, 4); pallet(b, 11.3, -4.6, r, 2); drum(b, 13.0, -3.9, '#2a7fb8'); drum(b, 13.8, -4.3, '#c8000e'); tank(b, 11.2, -7.2, 1.05, 3.4, { band: '#2a7fb8' }); drum(b, 24.4, -3.8, '#d9a514'); drum(b, 23.6, -4.2, '#e8e8e4'); }
  if (i === 1) {
    tank(b, 29.2, -5.2, 1.25, 2.1, { band: RED }); tank(b, 32.6, -5.4, 1.25, 2.1, { band: '#d9a514' }); tank(b, 36, -5.2, 1.25, 2.1, { band: '#2a7fb8' }); pipe(b, [[29.2, 4.3, -5.2], [29.2, 5.0, -5.2], [30.4, 5.2, -5.2], [35, 5.2, -5.2], [36, 5.0, -5.2], [36, 4.3, -5.2]]);
    // plate heat exchanger
    b.box(0.2, 2.6, 1.5, RED, PAINT, { at: [40, 1.4, -5], r: 0.05 }); b.box(0.2, 2.6, 1.5, RED, PAINT, { at: [43, 1.4, -5], r: 0.05 }); for (let k = 0; k < 34; k++) b.box(0.05, 2.2, 1.3, k % 2 ? SS : SS2, ST, { at: [40.4 + k * 0.066, 1.4, -5], sharp: true }); for (const y of [2.75, 0.2]) b.cyl(0.09, 0.09, 3.8, SS, ST, { at: [41.6, y, -5], rot: [0, 0, P2] }); for (const y of [0.8, 2.0]) for (const z of [-5.5, -4.5]) b.cyl(0.05, 0.05, 3.5, SS, ST, { at: [41.6, y, z], rot: [0, 0, P2], seg: 8 });
    // holding tube, glowing hot
    const pts = []; for (let k = 0; k < 7; k++) { const y = 1.0 + k * 0.42; pts.push(...(k % 2 ? [[49.6, y, -5.4], [45.4, y, -5.4]] : [[45.4, y, -5.4], [49.6, y, -5.4]])); } b.tube(pts, 0.12, '#ff7a2a', [0.35, 0.6, 0.4], { rows: 9, seg: 170, tension: 0.35 }); for (const x of [45, 47.5, 50]) b.box(0.12, 4.4, 0.12, '#3b4046', SAT, { at: [x, 2.2, -5.7], sharp: true });
  }
  if (i === 2) {
    // homogenizer block
    b.box(3.2, 2.2, 1.7, '#e6e8ea', PAINT, { at: [55.6, 1.3, -5], r: 0.18, seg: 2 }); b.box(3.3, 0.35, 1.8, RED, PAINT, { at: [55.6, 0.35, -5], r: 0.08 }); b.box(1.2, 0.9, 1.1, SS, ST, { at: [57.6, 1.2, -4.6], r: 0.08 }); for (let k = 0; k < 3; k++) { b.cyl(0.16, 0.16, 0.5, SS, ST, { at: [57.25 + k * 0.36, 1.9, -4.6] }); b.cyl(0.1, 0.1, 0.5, SS2, ST, { at: [57.25 + k * 0.36, 1.2, -4.0], rot: [P2, 0, 0] }); } b.cyl(0.26, 0.26, 0.1, '#f2f2f0', PAINT, { at: [55.0, 1.9, -4.1], rot: [P2, 0, 0], seg: 26 }); b.tor(0.27, 0.035, '#1b1c1f', PAINT, { at: [55.0, 1.9, -4.05], seg: 26 }); b.box(0.02, 0.2, 0.02, RED, PAINT, { at: [55.04, 1.96, -4.03], rot: [0, 0, -0.5], sharp: true });
    for (const [k, x] of [61.4, 65, 68.6, 72.2].entries()) tank(b, x, -5.8, 1.4, 4.0, { band: [RED, '#e8e8e4', '#2a7fb8', RED][k], motor: '#1f5fa8' }); pipe(b, [[58.2, 1.2, -4.0], [59.2, 1.2, -3.6], [59.4, 0.25, -3.6], [73, 0.25, -3.6], [75.5, 0.25, -3.8], [76, 1.2, -4.4], [76, 6, -5.2]], 0.12); for (const x of [61.4, 65, 68.6, 72.2]) { b.cyl(0.18, 0.18, 0.22, SS2, ST, { at: [x, 0.25, -3.6], rot: [0, 0, P2] }); b.tor(0.2, 0.025, RED, PAINT, { at: [x, 0.58, -3.6], rot: [P2, 0, 0] }); }
  }
  if (i === 3) { // hall of the first boss: huge extraction fan, warning beacons, stacked cone sleeves
    b.tor(2.9, 0.34, '#3b4046', [0.4, 0.8, 0], { at: [87, 4.6, -8.1], rows: 10, seg: 44 }); b.tor(2.45, 0.1, '#d9a514', PAINT, { at: [87, 4.6, -7.9], rows: 8, seg: 44 }); b.cyl(2.5, 2.5, 0.05, '#ffcf8a', [0.5, 0, 1], { at: [87, 4.6, -8.55], rot: [P2, 0, 0], seg: 40 }); for (let k = 0; k < 3; k++) b.box(5.2, 0.14, 0.14, '#24272b', [0.5, 0.6, 0], { at: [87, 4.6, -7.75], rot: [0, 0, k * 1.047], sharp: true });
    for (const x of [79.6, 94.4]) { b.box(0.5, 5.6, 0.5, '#d9a514', PAINT, { at: [x, 2.8, -5.8], r: 0.04 }); for (let k = 0; k < 9; k++) b.box(0.52, 0.18, 0.52, '#17181a', PAINT, { at: [x, 0.3 + k * 0.6, -5.8], sharp: true }); b.cyl(0.24, 0.28, 0.4, '#ff2416', [0.2, 0, 0.9], { at: [x, 5.85, -5.8], seg: 20 }); }
    for (let k = 0; k < 5; k++) { const x = 81.4 + (k % 2) * 0.9 + (k > 2 ? 10 : 0), h = 1.3 + (k % 3) * 0.5; for (let q = 0; q < h * 9; q++) b.cyl(0.3, 0.05, 0.62, '#c98a3c', [0.8, 0, 0], { at: [x, 0.4 + q * 0.11, -4.9 - (k % 3) * 0.5], seg: 14, open: true }); }
    pallet(b, 84, -4.6, r, 2); tank(b, 105, -6, 1.3, 3, { band: '#2a7fb8' });
  }
  return b.build();
}
function floorGeo(x0, x1) { const g = new T.PlaneGeometry(x1 - x0, 23, 1, 1).rotateX(-P2); g.translate((x0 + x1) / 2, 0, 2.3); return g; }

/* ── ice field parts ── */
export function hexPrism(b, x, y, z, r, h, rot, c, rm, ao) { const g = new T.CylinderGeometry(r * 0.72, r, h, 6, 1), tip = new T.ConeGeometry(r * 0.72, r * 1.5, 6, 1); g.translate(0, h / 2, 0); tip.translate(0, h + r * 0.75, 0); for (const q of [g, tip]) b.geo(q.index ? q.toNonIndexed() : q, c, rm, { at: [x, y, z], rot, ao }); }
const lampOut = (b, x, y) => { b.box(0.5, 0.2, 0.5, '#2c3036', SAT, { at: [x, y, -6.6], sharp: true }); b.box(0.36, 0.06, 0.36, '#ffcf8a', [0.5, 0, 1], { at: [x, y - 0.12, -6.6], sharp: true }); };
function iceZone() {
  const b = new Builder(), r = rand(77), C = ['#bfe6ff', '#8fd0ff', '#d9f3ff', '#6db9f2'], ice = [0.1, 0.02, 0.0];
  const spires = (x, z, n, s) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * s * 0.8, h = s * (0.7 + r() * 1.7) * (1 - d / s * 0.5); hexPrism(b, x + Math.cos(a) * d, -0.2, z + Math.sin(a) * d * 0.7, s * (0.14 + r() * 0.2), h, [Math.sin(a) * 0.35 * d / s, r() * 2, -Math.cos(a) * 0.45 * d / s], C[Math.floor(r() * 4)], ice, (v) => 0.45 + Math.min(0.75, v.y * 0.28)); } };
  for (let x = 103; x < 214; x += 5.2 + r() * 4) spires(x, -4.4 - r() * 3.2, 4 + Math.floor(r() * 4), 1.2 + r() * 1.3); for (let x = 108; x < 210; x += 13 + r() * 6) spires(x, 4.2, 3, 0.7);
  // broken cold chain: two reefer containers half in the snow
  const box = (x, z, ry, rz, c) => { b.push(x, 0.9, z, 0, ry, rz); b.box(6.2, 2.7, 2.5, c, [0.42, 0.15, 0], { at: [0, 0.6, 0], r: 0.05 }); for (let i = 0; i < 20; i++) b.box(0.13, 2.4, 2.56, c, [0.42, 0.15, 0], { at: [-2.85 + i * 0.3, 0.6, 0], r: 0.03 }); b.box(6.3, 0.18, 2.62, '#2c3036', SAT, { at: [0, -0.7, 0], sharp: true }); b.box(6.3, 0.18, 2.62, '#2c3036', SAT, { at: [0, 1.95, 0], sharp: true }); b.box(0.1, 2.2, 2.1, '#15171a', M.rubber, { at: [3.12, 0.6, 0], sharp: true }); b.box(0.08, 2.4, 1.2, '#e8eaec', PAINT, { at: [3.5, 0.6, 1.75], rot: [0, 0.9, 0], r: 0.02 }); b.box(1.3, 1.6, 0.2, '#e8eaec', PAINT, { at: [-1.6, 0.6, 1.33], r: 0.05 }); b.cyl(0.5, 0.5, 0.06, '#17181a', PAINT, { at: [-1.6, 0.6, 1.45], rot: [P2, 0, 0], seg: 26 }); for (let k = 0; k < 4; k++) b.box(0.94, 0.1, 0.03, '#6a7178', SAT, { at: [-1.6, 0.6, 1.49], rot: [0, 0, k * 0.785 + 0.2], sharp: true }); b.pop(); };
  box(161, -5.4, 0.18, 0.1, '#d8dde1'); box(169.5, -6, -0.3, -0.16, '#b8000e'); for (let i = 0; i < 3; i++) b.tube([[163.8, 2.2 - i * 0.3, -4.4], [164.8, 0.9, -3.8 - i * 0.3], [165.8, 0.2, -4.2], [166.6 + i * 0.5, 0.06, -3.7]], 0.05, i === 1 ? RED : '#17181a', M.rubber, { rows: 7, seg: 26, tension: 0.5 }); b.box(0.3, 6, 0.3, '#3b4046', SAT, { at: [176, 2.4, -6], rot: [0, 0, 0.45], sharp: true });
  // the plant seen from outside, its open door still lit
  b.box(24, 10, 12, '#38424c', [0.7, 0.2, 0], { at: [84, 4.6, -13], sharp: true }); for (let i = 0; i < 40; i++) b.box(0.12, 10, 0.16, '#2b343d', [0.6, 0.3, 0], { at: [72.3 + i * 0.6, 4.6, -6.95], sharp: true }); b.box(24.2, 0.5, 0.3, RED, PAINT, { at: [84, 8.2, -6.9], sharp: true }); b.box(24.6, 0.5, 12.6, '#e8f0f6', [0.8, 0, 0], { at: [84, 9.8, -13], r: 0.2 }); b.box(0.2, 6.6, 5.4, '#ffb867', [0.5, 0, 0.9], { at: [96.05, 3.2, -10.6], sharp: true }); for (const z of [-7.6, -13.6]) b.box(0.6, 7.4, 0.6, '#d9a514', PAINT, { at: [96.2, 3.5, z], sharp: true }); lampOut(b, 90, 7.1); lampOut(b, 78, 7.1);
  // throne of overgrown crystals at the end
  for (let i = 0; i < 26; i++) { const a = -0.2 + i / 25 * 3.5, d = 5 + r() * 3.4, h = 3 + r() * 6.2 * Math.sin(Math.min(3.1, Math.max(0.05, a))); hexPrism(b, 193 + Math.cos(a) * d * 1.5, -0.4, -8.6 - Math.sin(a) * d * 0.5, 0.4 + r() * 0.6, h * 1.15, [-0.12, r() * 2, -Math.cos(a) * 0.4], ['#2f6fb8', '#3f86cc', '#1f4f94', '#5fa4dc'][Math.floor(r() * 4)], [0.12, 0.02, 0.02], (v) => 0.3 + Math.min(0.6, v.y * 0.1)); }
  return b.build();
}
function snowGround() {
  const g = new T.PlaneGeometry(160, 40, 190, 46).rotateX(-P2), p = g.attributes.position, n = (x, z) => Math.sin(x * 0.31 + z * 0.4) * 0.5 + Math.sin(x * 0.13 - z * 0.7 + 2) * 0.8 + Math.sin(x * 0.7 + z * 1.3) * 0.18;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 144, z = p.getZ(i) - 13, k = Math.max(0, Math.min(1, (-z - 3.4) / 4)), f = Math.max(0, Math.min(1, (z - 2.6) / 2)); p.setXYZ(i, x, -0.02 + k * (0.5 + n(x, z) * 0.5 + Math.max(0, -z - 10) * 0.12) + f * (0.1 + 0.16 * n(x * 1.7, z)), z); }
  g.computeVertexNormals(); const c = p.count, col = new Float32Array(c * 3).fill(0.82), rm = new Float32Array(c * 3); for (let i = 0; i < c; i++) { rm[i * 3] = 0.6; col[i * 3] = 0.30; col[i * 3 + 1] = 0.42; col[i * 3 + 2] = 0.64; } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aRM', new T.BufferAttribute(rm, 3)); return g;
}
function range(seed, w, h, z, y0, lit, shade, haze) { // ridge line, rock and snow drawn per pixel from ridged noise
  const m = new T.Mesh(new T.PlaneGeometry(w, h).translate(0, y0 + h / 2, z), new T.ShaderMaterial({ transparent: true, fog: false, uniforms: { a: { value: lin(lit) }, b: { value: lin(shade) }, c: { value: lin(haze) }, k: { value: new T.Vector2(w / h, seed) } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u; uniform vec3 a,b,c; uniform vec2 k; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float rd(vec2 p){ float s=0.,q=.5; for(int i=0;i<5;i++){ float v=1.-abs(n(p)*2.-1.); s+=v*v*q; q*=.5; p=p*2.07+3.1; } return s; }
    void main(){ float x=u.x*k.x; float H=.20+.80*rd(vec2(x*.62+k.y,k.y*1.7)); float d=H-u.y; float A=smoothstep(0.,.006,d); if(A<=0.) discard; vec2 p=vec2(x*1.5+k.y*3.,u.y*1.1); vec2 w=vec2(n(p*2.2),n(p*2.2+7.))*.35; float e=.02; float g=rd(p+w+vec2(e,0.))-rd(p+w-vec2(e,0.)); float g2=rd(p+w+vec2(0.,e))-rd(p+w-vec2(0.,e)); float l=clamp(.5+g*3.2+g2*1.4,0.,1.); vec3 q=mix(b,a,smoothstep(.25,.8,l)); float rk=smoothstep(.55,.75,n(p*vec2(9.,5.)+w*4.)+abs(g)*1.4-.18); q=mix(q,b*.62,rk*.55); q=mix(q,c,smoothstep(.45,.0,u.y)*.75); gl_FragColor=vec4(q,A); }` })); return m;
}

const SKY = `varying vec2 u; uniform float t,z; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.03)*.25+n(p*4.1)*.125;}
void main(){ vec3 c=mix(vec3(.16,.34,.60),vec3(.008,.024,.10),pow(clamp(u.y*1.25,0.,1.),.6)); c=mix(c,vec3(.95,.50,.30),smoothstep(.30,.10,u.y)*.5);
  for(int i=0;i<3;i++){ float k=float(i); float x=u.x*5.+k*1.7; float b=.52+.1*k+.1*sin(x*.9+t*.12+k)+.07*fb(vec2(x*1.4-t*.09,k)); float s=smoothstep(0.,.025,u.y-b)*smoothstep(.34,.0,u.y-b); float r=.45+.55*fb(vec2(x*9.+t*.25,k*3.)); c+=mix(vec3(.10,.95,.62),vec3(.55,.35,1.),smoothstep(.0,.26,u.y-b))*s*r*(.85-k*.16); }
  float st=step(.9972,h(floor(u*vec2(420.,190.)))); c+=st*smoothstep(.36,.7,u.y)*.9; gl_FragColor=vec4(c,1.); }`;

export class World {
  constructor(renderer, scene, hi) {
    this.r = renderer; this.scene = scene; this.hi = hi; this.t = 0; this.zone = 'factory'; this.shake_ = [0, 0, 0]; this.gateK = 0; this.opening = false;
    this.envF = makeEnv(renderer, false); this.envI = makeEnv(renderer, true); scene.environment = this.envF; scene.fog = new T.Fog('#4a2a1a', 14, 46);
    this.hemi = new T.HemisphereLight('#ffd9a8', '#2a1a14', 0.55); this.sun = new T.DirectionalLight('#ffd3a0', 2.4); this.rim = new T.DirectionalLight('#5fd0e8', 1.5); scene.add(this.hemi, this.sun, this.sun.target, this.rim, this.rim.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 9, bottom: -7, near: 1, far: 40 }); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.03;
    this.pt = new T.PointLight('#ff8a3a', 0, 12, 1.6); this.pt2 = new T.PointLight('#ffb060', 14, 13, 1.7); scene.add(this.pt, this.pt2); this.ptK = 0;
    this.factory = new T.Group(); this.ice = new T.Group(); this.ice.visible = false; scene.add(this.factory, this.ice); this.buildFactory(); this.buildGate(); this.buildIce();
  }
  buildFactory() {
    const L = [], mat = solid({ brushed: true, scale: 0.42, grain: 0.9, em: 2.4 }); this.fmat = mat;
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(factoryZone(i, L), mat); m.receiveShadow = true; m.castShadow = false; this.factory.add(m); }
    // wet epoxy floor. On the high setting it mirrors the previous frame.
    const fm = this.floorMat = new T.MeshStandardMaterial({ color: '#3d474d', roughness: 0.5, metalness: 0, envMapIntensity: 0.9 }); this.fu = { uDet: { value: mat.userData.u.uDet.value }, uPrev: { value: null }, uVP: { value: new T.Matrix4() }, uMir: { value: 0 } };
    fm.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.fu); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uDet,uPrev; uniform mat4 uVP; uniform float uMir; float wet;')
        .replace('#include <color_fragment>', `vec4 d1=texture2D(uDet,vW.xz*.11),d2=texture2D(uDet,vW.xz*.43); vec2 q=abs(fract(vW.xz/vec2(2.6,2.6))-.5); float jt=smoothstep(.492,.498,max(q.x,q.y)); wet=smoothstep(.42,.66,d1.r*.75+d2.r*.25); diffuseColor.rgb*=.82+d2.r*.42; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),jt*.75);
          float ln=smoothstep(.09,.07,abs(vW.z-2.35)); float hz=step(.5,fract((vW.x+vW.z)*.9)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.02),vec3(.80,.52,.02),hz),smoothstep(.17,.15,abs(vW.z+3.2))*(.72+.28*d2.r)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.02,.03),ln*(.6+.4*d2.r)); diffuseColor.rgb*=mix(1.,.55,wet);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.46+d2.r*.2,.07,wet);')
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          if(uMir>0.){ vec3 V=normalize(vW-cameraPosition); vec3 N=normalize(vec3((d2.r-.5)*.035,1.,(d2.a-.5)*.03)); vec3 R=reflect(V,N); float zp=vW.z>.25?0.:-5.4; float tt=(zp-vW.z)/R.z; vec4 pp=uVP*vec4(vW+R*tt,1.); vec2 uv=pp.xy/pp.w*.5+.5; float ed=smoothstep(0.,.08,uv.x)*smoothstep(1.,.92,uv.x)*smoothstep(1.,.86,uv.y)*step(0.,uv.y); float F=.05+.95*pow(1.-abs(V.y),4.); vec3 mc=texture2D(uPrev,uv).rgb; mc=(mc.r>=0.&&mc.r<60.&&mc.g>=0.&&mc.g<60.&&mc.b>=0.&&mc.b<60.)?min(mc,vec3(4.)):vec3(0.); gl_FragColor.rgb+=mc*ed*F*mix(.16,.95,wet)*uMir; }`); };
    const f = new T.Mesh(floorGeo(-14, 114), fm); f.receiveShadow = true; this.factory.add(f);
    // light cones under the lamps, shafts from the windows, steam
    const cone = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){u=uv; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(normalMatrix*mat3(instanceMatrix)*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ float f=pow(abs(dot(n,v)),1.6); gl_FragColor=vec4(vec3(1.,.70,.38)*f*pow(max(u.y,0.),1.7)*.13,1.); }' });
    const cg = new T.CylinderGeometry(0.45, 2.5, 5.4, 24, 1, true); this.cones = new T.InstancedMesh(cg, cone, L.length); const m4 = new T.Matrix4(); L.forEach((q, i) => this.cones.setMatrixAt(i, m4.makeTranslation(q[0], q[1] - 2.7, q[2]))); this.cones.frustumCulled = false; this.factory.add(this.cones);
    const sh = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; varying float w; void main(){u=uv; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.x; gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 u; varying float w; uniform float t; void main(){ float e=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x); float d=.72+.28*sin(u.x*21.+w+t*.3)*sin(u.x*9.-t*.2); gl_FragColor=vec4(vec3(1.,.66,.32)*e*d*pow(clamp(u.y,0.,1.),1.6)*.075,1.); }' }); this.shaft = sh;
    const n = 34; this.shafts = new T.InstancedMesh(new T.PlaneGeometry(1.7, 9.6), sh, n); for (let i = 0; i < n; i++) { m4.compose(new T.Vector3(-9 + i * 3.4, 2.4, -5.0), new T.Quaternion().setFromEuler(new T.Euler(0.75, 0, -0.28)), new T.Vector3(1, 1, 1)); this.shafts.setMatrixAt(i, m4); } this.shafts.frustumCulled = false; this.factory.add(this.shafts);
    // foreground silhouettes, out of focus dark steel passing close to the camera
    const fb = new Builder(), r = rand(5), DK = '#17110e', dm = [0.6, 0.2, 0]; for (const [y, z, q] of [[5.05, 4.4, 0.13], [5.35, 4.0, 0.2]]) { fb.cyl(q, q, 112, DK, dm, { at: [46, y, z], rot: [0, 0, P2], seg: 12 }); for (let x = -8; x < 100; x += 7 + r() * 3) fb.tor(q + 0.05, 0.05, DK, dm, { at: [x, y, z], rot: [0, P2, 0], seg: 14 }); }
    for (let x = -2; x < 98; x += 9 + r() * 8) { fb.tube([[x, 5.2, 4.3], [x + 0.5, 4.1 - r() * 0.5, 4.5], [x + 1.6, 4.2 - r() * 0.4, 4.5], [x + 2.2, 5.2, 4.3]], 0.045, DK, dm, { rows: 7, seg: 22, tension: 0.5 }); if (r() < 0.6) { fb.cyl(0.02, 0.02, 1.0, DK, dm, { at: [x + 5, 4.7, 4.3], seg: 6 }); fb.tor(0.13, 0.035, DK, dm, { at: [x + 5, 4.1, 4.3], seg: 16 }); } } this.fgF = new T.Mesh(fb.build(), solid({ scale: 0.3 })); this.factory.add(this.fgF);
    const fan = new Builder(); for (let i = 0; i < 6; i++) fan.box(0.85, 2.25, 0.09, '#2b2f34', [0.4, 0.7, 0], { at: [Math.sin(i * 1.047) * 1.2, Math.cos(i * 1.047) * 1.2, 0], rot: [0, 0.5, -i * 1.047], r: 0.03 }); fan.cyl(0.4, 0.4, 0.3, '#3b4046', SAT, { at: [0, 0, 0], rot: [P2, 0, 0] }); this.fan = new T.Mesh(fan.build(), mat); this.fan.position.set(87, 4.6, -8.2); this.factory.add(this.fan);
  }
  buildGate() {
    const b = new Builder(), z = -4.9, g = this.gate = new T.Group(); this.factory.add(g);
    for (const s of [-1, 1]) { b.box(1.1, 8.6, 1.3, '#e6e9ec', PAINT, { at: [GATE_X + s * 5.3, 4.3, z], r: 0.08 }); for (let i = 0; i < 12; i++) b.box(1.12, 0.36, 0.1, i % 2 ? '#17181a' : '#d9a514', PAINT, { at: [GATE_X + s * 5.3, 0.4 + i * 0.7, z + 0.64], rot: [0, 0, 0.5], sharp: true }); b.cyl(0.26, 0.3, 0.42, '#ff2416', [0.2, 0, 0.8], { at: [GATE_X + s * 5.3, 8.85, z + 0.3] }); }
    b.box(11.8, 1.3, 1.4, '#e6e9ec', PAINT, { at: [GATE_X, 8.2, z], r: 0.08 }); b.box(11.9, 0.22, 1.44, RED, PAINT, { at: [GATE_X, 7.62, z], sharp: true }); for (let i = 0; i < 26; i++) { const q = 0.3 + ((i * 7) % 5) * 0.16; b.cyl(0.02, 0.09, q, '#dff3ff', [0.08, 0, 0.1], { at: [GATE_X - 4.7 + i * 0.376, 7.5 - q / 2, z + 0.66], rot: [Math.PI, 0, 0], seg: 7 }); }
    g.add(new T.Mesh(b.build(), this.fmat)); const door = (s) => { const d = new Builder(); d.box(4.7, 7.4, 0.55, '#cfd6db', [0.34, 0.75, 0], { at: [0, 3.75, 0], r: 0.06 }); for (const y of [1.1, 3.75, 6.4]) d.box(4.5, 0.32, 0.72, '#9aa3ab', SAT, { at: [0, y, 0], r: 0.04 }); d.tor(0.8, 0.09, RED, PAINT, { at: [-s * 1.35, 3.75, 0.55], seg: 30 }); for (let i = 0; i < 5; i++) d.box(1.5, 0.08, 0.08, RED, PAINT, { at: [-s * 1.35, 3.75, 0.55], rot: [0, 0, i * 0.628], sharp: true }); d.cyl(0.2, 0.2, 0.5, SS2, ST, { at: [-s * 1.35, 3.75, 0.4], rot: [P2, 0, 0] }); const q = rand(s + 9); for (let i = 0; i < 170; i++) { const e = q(), x = e < 0.45 ? (q() < 0.5 ? -1 : 1) * (2.3 - q() * q() * 0.9) : (q() - 0.5) * 4.6, y = e < 0.45 ? q() * 7.3 : e < 0.85 ? 0.05 + q() * q() * 1.7 : 7.3 - q() * q() * 1.1; d.geo(new T.IcosahedronGeometry(0.04 + q() * 0.11, 1), '#eaf6ff', [0.8, 0, 0.03], { at: [x, y, 0.29], scale: [1.6 + q(), 0.9, 0.12], rot: [0, 0, q() * 3] }); } const m = new T.Mesh(d.build(), this.fmat); m.position.set(GATE_X + s * 2.36, 0, z + 0.1); g.add(m); return m; }; this.dl = door(-1); this.dr = door(1);
    this.glow = new T.Mesh(new T.PlaneGeometry(9.6, 7.6), new T.MeshBasicMaterial({ color: new T.Color(3, 3.6, 4.2), transparent: true, opacity: 0, fog: false, toneMapped: false })); this.glow.position.set(GATE_X, 3.8, z - 0.3); g.add(this.glow);
  }
  buildIce() {
    const g = this.ice, im = solid({ scale: 0.5, grain: 0.7, rim: 0.85, rimC: '#5fd0ff', em: 2.4, flat: true, snow: 0.42, icy: [0.62, 0.55, 0.5] }), sm = solid({ scale: 0.16, grain: 0.8 }); const m = new T.Mesh(iceZone(), im); m.castShadow = m.receiveShadow = true; g.add(m); const s = new T.Mesh(snowGround(), sm); s.receiveShadow = true; g.add(s); this.imat = im;
    this.sky = new T.Mesh(new T.PlaneGeometry(260, 84), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY, depthWrite: false, fog: false })); this.sky.renderOrder = -5; g.add(this.sky); this.m1 = range(3.1, 230, 30, -62, -5, '#7fa6d6', '#1f3d70', '#4a78b4'); this.m2 = range(8.4, 200, 15, -44, -4, '#b9d3ee', '#2f5793', '#6f9bcf'); g.add(this.m1, this.m2);
    this.sunD = new T.Sprite(new T.SpriteMaterial({ map: dotTexture(), color: new T.Color(1.5, 1.15, 0.85), blending: T.AdditiveBlending, depthWrite: false, fog: false })); this.sunD.scale.setScalar(15); g.add(this.sunD);
    const n = this.hi ? 520 : 190, p = new Float32Array(n * 3), r = rand(3); for (let i = 0; i < n; i++) p.set([r() * 34, r() * 13, r() * 14 - 8], i * 3); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(p, 3)); this.snow = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: 0 }, s: { value: 1 } }, vertexShader: 'uniform float t,c,s; varying float a; void main(){ vec3 p=position; p.x=mod(p.x-t*(2.4+fract(p.z*7.)*2.)-c,34.)-17.+c; p.y=mod(p.y-t*(1.5+fract(p.x*.3+p.z)*1.1),13.)-.6; p.x+=sin(t*1.4+p.z*4.)*.3; vec4 q=viewMatrix*vec4(p,1.); gl_PointSize=s*(14.+18.*fract(p.z*3.3))/-q.z*3.; a=.9; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.1,d)*a); }' })); this.snow.frustumCulled = false; g.add(this.snow);
  }
  setZone(ice) {
    this.zone = ice ? 'ice' : 'factory'; this.factory.visible = !ice; this.ice.visible = ice; const s = this.scene; s.environment = ice ? this.envI : this.envF; s.environmentIntensity = ice ? 0.42 : 0.62; s.fog.color.set(ice ? '#3f6da6' : '#2a1a14'); s.fog.near = ice ? 16 : 14; s.fog.far = ice ? 88 : 46; s.background = lin(ice ? '#24508c' : '#1c1009');
    this.hemi.color.set(ice ? '#7fb4ff' : '#ffd9a8'); this.hemi.groundColor.set(ice ? '#2a5a94' : '#2a1a14'); this.hemi.intensity = ice ? 0.42 : 0.3; this.sun.color.set(ice ? '#ffc9a0' : '#ffd3a0'); this.sun.intensity = ice ? 1.9 : 2.4; this.rim.color.set(ice ? '#58ffc4' : '#5fd0e8'); this.rim.intensity = ice ? 1.5 : 1.5; this.pt2.visible = !ice; document.body.classList.toggle('ice', ice);
  }
  resetGate() { this.gateK = 0; this.opening = false; this.glow.material.opacity = 0; this.setZone(false); }
  flash(color, k) { this.pt.color.set(color); this.ptK = k; }
  shake(a, d) { const [x, t, D] = this.shake_; if (a >= x * Math.max(0, 1 - t / Math.max(D, 0.001))) this.shake_ = [a, 0, d]; }
  update(real, dt, camX, cam) {
    this.t += dt; const t = this.t; this.sun.position.set(camX - 6, 11, 8); this.sun.target.position.set(camX, 0.5, -0.5); this.rim.position.set(camX + 7, 6, -9); this.rim.target.position.set(camX, 1, 0); this.pt2.position.set(camX + 1.5, 4.8, -3.4); this.pt2.intensity = 15 + Math.sin(t * 7) * 0.8; this.ptK *= Math.pow(0.012, real); this.pt.intensity = this.ptK;
    this.fan.rotation.z -= dt * 1.7; this.shaft.uniforms.t.value = t; if (this.opening && this.gateK < 1) { this.gateK = Math.min(1, this.gateK + real / 1.1); const k = 1 - Math.pow(1 - this.gateK, 3); this.dl.position.x = GATE_X - 2.36 - k * 4.5; this.dr.position.x = GATE_X + 2.36 + k * 4.5; this.glow.material.opacity = Math.min(1, k * 1.5); } else if (!this.opening) { this.dl.position.x = GATE_X - 2.36; this.dr.position.x = GATE_X + 2.36; }
    if (this.zone === 'ice') { this.sky.position.set(camX * 0.985, 24, -78); this.m1.position.x = camX * 0.93; this.m2.position.x = camX * 0.86; this.sunD.position.set(camX * 0.97 + 22, 11, -72); this.sky.material.uniforms.t.value = t; const u = this.snow.material.uniforms; u.t.value = t; u.c.value = camX; }
    const s = this.shake_; s[1] += real; if (s[1] < s[2]) { const a = Math.exp(-4 * s[1] / s[2]) * s[0] * 0.012; this.sx = (Math.random() * 2 - 1) * a; this.sy = (Math.random() * 2 - 1) * a; } else this.sx = this.sy = 0;
  }
}
