// The automatic line as solid parts. Used by the page and by tools/bake-ao.mjs, so the baked
// shading always matches what is drawn. One unit is about 25 cm.
import { Builder, M } from '../shared/gfx.js';

export const PITCH = 1.5, Y1 = 6.1, Y2 = 3.05, Y3 = 0, CUT_X = 0.42;
export const RED = '#c9000d', SS = '#c3c8cd', SS2 = '#a9afb6', BLK = '#1b1c1f', WHT = '#e9eaea', POM = '#dfe3e6';
const steel = [0.27, 1, 0], satin = [0.4, 1, 0], paint = [0.32, 0, 0], rub = [0.75, 0, 0], matte = [0.55, 0, 0];

export function frameParts() {
  const b = new Builder(), P2 = Math.PI / 2, D = 1.3;
  const clamp3 = (x, y, z, r, axis = 'y') => b.tor(r, 0.026, SS, steel, { at: [x, y, z], rot: axis === 'y' ? [P2, 0, 0] : axis === 'x' ? [0, P2, 0] : [0, 0, 0], rows: 8, seg: 20 });
  const bolt = (x, y, z) => { b.cyl(0.032, 0.032, 0.03, SS2, steel, { at: [x, y, z], rot: [P2, 0, 0], seg: 6 }); };
  const conveyor = (y, x0, x1, drive) => {
    const w = x1 - x0, x = (x0 + x1) / 2;
    for (const z of [-D / 2, D / 2]) { b.box(w + 0.34, 0.27, 0.05, SS, satin, { at: [x, y - 0.13, z], r: 0.018 }); b.box(w + 0.1, 0.035, 0.09, POM, matte, { at: [x, y + 0.03, z * 0.955], r: 0.012 }); for (let i = x0 + 0.35; i < x1; i += 0.75) bolt(i, y - 0.13, z + Math.sign(z) * 0.035); }
    for (const e of [x0, x1]) { b.cyl(0.13, 0.13, D - 0.12, BLK, rub, { at: [e, y - 0.14, 0], rot: [P2, 0, 0], seg: 22 }); b.cyl(0.05, 0.05, D + 0.16, SS2, steel, { at: [e, y - 0.14, 0], rot: [P2, 0, 0], seg: 12 }); b.box(0.2, 0.2, 0.05, BLK, matte, { at: [e, y - 0.14, D / 2 + 0.045], r: 0.03 }); }
    for (let i = x0 + 0.5; i < x1 - 0.2; i += 0.9) b.box(0.07, 0.07, D - 0.05, SS2, satin, { at: [i, y - 0.3, 0], r: 0.015 });
    if (drive) { const [dx, s] = drive; b.box(0.34, 0.34, 0.3, SS2, satin, { at: [dx, y - 0.14, s * (D / 2 + 0.22)], r: 0.05 }); b.cyl(0.15, 0.15, 0.5, RED, paint, { at: [dx, y - 0.14, s * (D / 2 + 0.6)], rot: [P2, 0, 0] }); for (let i = 0; i < 6; i++) b.cyl(0.168, 0.168, 0.02, RED, paint, { at: [dx, y - 0.14, s * (D / 2 + 0.44 + i * 0.06)], rot: [P2, 0, 0] }); b.cyl(0.16, 0.16, 0.05, BLK, matte, { at: [dx, y - 0.14, s * (D / 2 + 0.87)], rot: [P2, 0, 0] }); }
  };
  conveyor(Y1, -2.2, 2.2, [2.2, -1]); conveyor(Y2, -2.2, 2.2, [-2.2, -1]); conveyor(Y3, -2.95, 6.4, null);
  // welded frame on levelling feet
  const X = [-2.5, 2.66], Z = [-0.86, 0.86];
  for (const x of X) for (const z of Z) { b.box(0.13, Y1 + 1.06, 0.13, SS, satin, { at: [x, (Y1 - 1.18) / 2 - 0.03, z], r: 0.02 }); b.box(0.15, 0.04, 0.15, BLK, matte, { at: [x, Y1 - 0.06, z], r: 0.01 }); b.cyl(0.03, 0.03, 0.24, SS2, steel, { at: [x, -1.26, z], seg: 10 }); b.cyl(0.13, 0.16, 0.06, BLK, rub, { at: [x, -1.38, z] }); }
  for (const y of [Y1 - 0.62, Y2 - 0.62, -0.66]) { for (const z of Z) b.box(5.05, 0.1, 0.1, SS, satin, { at: [0.08, y, z], r: 0.016 }); for (const x of X) b.box(0.1, 0.1, 1.62, SS, satin, { at: [x, y, 0], r: 0.016 }); }
  // feed hopper, sheet steel with a rolled rim
  const hopper = (x, y, r0, r1, h) => { for (let k = 0; k < 4; k++) { b.push(x, y, 0, 0, k * P2, 0); const tilt = Math.atan2(r1 - r0, h), L = Math.hypot(h, r1 - r0); b.sheet([[-r0, 0], [r0, 0], [r1, L], [-r1, L]], 0.028, SS, steel, { at: [0, 0, r0], rot: [tilt, 0, 0] }); b.tube([[-r1 - 0.02, h + 0.02, r1 + 0.03], [r1 + 0.02, h + 0.02, r1 + 0.03]], 0.05, RED, paint, { seg: 2 }); b.sph(0.052, RED, paint, { at: [r1 + 0.03, h + 0.02, r1 + 0.03], seg: 12, rows: 8 }); b.pop(); } };
  hopper(-PITCH, Y1 + 1.58, 0.36, 0.98, 1.2);
  b.box(0.82, 0.46, 0.82, SS, satin, { at: [-PITCH, Y1 + 1.34, 0], r: 0.03 }); b.box(0.86, 0.05, 0.86, BLK, rub, { at: [-PITCH, Y1 + 1.1, 0], r: 0.015 }); b.cyl(0.1, 0.1, 0.34, BLK, matte, { at: [-PITCH - 0.1, Y1 + 1.36, 0.56], rot: [P2, 0, 0] });
  for (const x of [-2.32, -0.68]) for (const z of [-0.72, 0.72]) b.box(0.075, 1.62, 0.075, SS, satin, { at: [x, Y1 + 0.75, z], r: 0.014 }); for (const z of [-0.72, 0.72]) b.box(1.7, 0.075, 0.075, SS, satin, { at: [-1.5, Y1 + 1.52, z], r: 0.014 });
  // wash arch, sanitary tube with clamp joints
  b.tube([[-0.62, Y1 + 0.02, -0.76], [-0.62, Y1 + 0.95, -0.76], [-0.62, Y1 + 1.22, -0.62], [-0.62, Y1 + 1.3, -0.3], [-0.62, Y1 + 1.3, 0.3], [-0.62, Y1 + 1.22, 0.62], [-0.62, Y1 + 0.95, 0.76], [-0.62, Y1 + 0.02, 0.76]], 0.052, SS, steel, { rows: 12, seg: 60, tension: 0.4 });
  for (const z of [-0.76, 0.76]) clamp3(-0.62, Y1 + 0.45, z, 0.066); for (const z of [-0.36, 0, 0.36]) { b.cyl(0.035, 0.055, 0.12, SS2, steel, { at: [-0.62, Y1 + 1.2, z], seg: 12 }); b.cyl(0.06, 0.04, 0.07, BLK, matte, { at: [-0.62, Y1 + 1.11, z], seg: 12 }); }
  b.tube([[-0.62, Y1 + 1.3, 0], [-0.62, Y1 + 1.75, 0], [-0.62, Y1 + 1.95, -0.3], [-0.62, Y1 + 2, -1.02], [0.3, Y1 + 2, -1.08], [2.6, Y1 + 2, -1.08], [2.92, Y1 + 1.8, -1.08], [2.92, Y1, -1.08], [2.92, 0.4, -1.08]], 0.075, SS, steel, { rows: 14, seg: 110, tension: 0.25 });
  for (const [x, y, z, a] of [[0.6, Y1 + 2, -1.08, 'x'], [2.0, Y1 + 2, -1.08, 'x'], [2.92, Y1 + 0.6, -1.08, 'y'], [2.92, Y2 + 1.4, -1.08, 'y'], [2.92, 1.2, -1.08, 'y']]) clamp3(x, y, z, 0.092, a);
  b.cyl(0.13, 0.13, 0.2, SS2, steel, { at: [2.92, Y1 - 0.5, -1.08] }); b.cyl(0.05, 0.05, 0.2, SS2, steel, { at: [2.92, Y1 - 0.5, -0.92], rot: [P2, 0, 0] }); b.tor(0.15, 0.022, RED, paint, { at: [2.92, Y1 - 0.5, -0.8] }); for (let i = 0; i < 3; i++) b.box(0.28, 0.025, 0.025, RED, paint, { at: [2.92, Y1 - 0.5, -0.8], rot: [0, 0, i * 1.047], r: 0.008 });
  // vision camera with ring light, looks at the freshly cut slices
  b.cyl(0.03, 0.03, 1.5, SS2, steel, { at: [1.52, Y1 + 0.72, -0.78], seg: 12 }); b.box(0.07, 0.07, 0.86, SS2, satin, { at: [1.52, Y1 + 1.44, -0.4], r: 0.012 }); b.box(0.2, 0.3, 0.2, BLK, [0.4, 0.1, 0], { at: [1.52, Y1 + 1.3, 0], r: 0.03 }); b.cyl(0.075, 0.085, 0.16, '#2b2d31', [0.3, 0.2, 0], { at: [1.52, Y1 + 1.08, 0], seg: 22 }); b.tor(0.17, 0.028, '#ffffff', [0.4, 0, 0.75], { at: [1.52, Y1 + 0.98, 0], rot: [P2, 0, 0], seg: 30 }); b.tor(0.17, 0.034, BLK, matte, { at: [1.52, Y1 + 1.0, 0], rot: [P2, 0, 0], seg: 30 }); b.box(0.02, 0.05, 0.2, RED, paint, { at: [1.625, Y1 + 1.34, 0], r: 0.004 });
  b.tube([[1.52, Y1 + 1.45, 0], [1.52, Y1 + 1.6, -0.2], [1.55, Y1 + 1.5, -0.8], [1.6, Y1 + 0.8, -0.95], [1.62, Y1 - 0.5, -1.0], [1.7, Y1 - 2.2, -1.05]], 0.02, BLK, rub, { rows: 7, seg: 44, tension: 0.4 });
  // drip tray under the wash
  b.box(1.5, 0.05, 1.1, SS, steel, { at: [-0.65, Y1 - 0.42, 0], r: 0.015 }); b.tube([[-0.65, Y1 - 0.45, 0.2], [-0.65, Y1 - 0.8, 0.2], [-0.9, Y1 - 1.0, -0.4], [-1.6, Y1 - 1.05, -0.86]], 0.05, SS2, steel, { rows: 10, seg: 30, tension: 0.3 });
  // cutter portal: guide columns, servo head
  for (const z of [-0.8, 0.8]) { b.box(0.24, 0.09, 0.2, SS2, satin, { at: [CUT_X, Y1 + 0.04, z], r: 0.02 }); for (const x of [-0.07, 0.07]) b.cyl(0.034, 0.034, 1.98, SS, [0.12, 1, 0], { at: [CUT_X + x, Y1 + 1.02, z], seg: 14 }); }
  b.box(0.56, 0.2, 1.92, WHT, paint, { at: [CUT_X, Y1 + 2.06, 0], r: 0.05, seg: 2 }); b.box(0.58, 0.05, 1.94, RED, paint, { at: [CUT_X, Y1 + 1.94, 0], r: 0.02 }); b.cyl(0.13, 0.13, 0.56, SS, steel, { at: [CUT_X, Y1 + 2.44, 0] }); b.cyl(0.155, 0.155, 0.08, BLK, matte, { at: [CUT_X, Y1 + 2.2, 0] }); b.cyl(0.155, 0.155, 0.1, BLK, matte, { at: [CUT_X, Y1 + 2.74, 0] }); for (const s of [-1, 1]) b.tube([[CUT_X + 0.12, Y1 + (s > 0 ? 2.68 : 2.24), 0.06], [CUT_X + 0.34, Y1 + (s > 0 ? 2.72 : 2.3), 0.1], [CUT_X + 0.5, Y1 + 2.4, -0.4], [CUT_X + 0.5, Y1 + 2.05, -0.95]], 0.018, BLK, rub, { rows: 7, seg: 26, tension: 0.5 });
  // transfer chutes: rolled sheet with side cheeks
  for (const [x, y, k] of [[2.24, Y1, 1], [-2.24, Y2, -1]]) {
    b.push(x, y, 0, 0, k > 0 ? 0 : Math.PI, 0); const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [-0.46 + Math.cos(a) * r, -1.12 + Math.sin(a) * r * 1.12]; });
    b.sheet([...arc(1.0, 1.02, -0.62, 22), ...arc(0.972, -0.62, 1.02, 22)], 1.2, SS, steel, { at: [0, 0, -0.6] }); for (const z of [-0.6, 0.576]) b.sheet([...arc(1.0, 1.02, -0.62, 22), ...arc(0.72, -0.62, 1.02, 22)], 0.024, SS, satin, { at: [0, 0, z] }); b.box(0.06, 0.06, 1.5, SS2, satin, { at: [0.5, -0.72, 0], r: 0.012 }); b.pop();
  }
  // tunnel oven
  b.box(2.12, 1.22, 1.62, SS, satin, { at: [0, Y2 + 0.86, 0], r: 0.07, seg: 2 }); b.box(2.18, 0.07, 1.68, RED, paint, { at: [0, Y2 + 1.44, 0], r: 0.03 }); b.box(1.24, 0.46, 0.05, BLK, [0.35, 0.2, 0], { at: [-0.12, Y2 + 0.92, 0.82], r: 0.02 });
  for (const y of [0.8, 0.92, 1.04]) b.cyl(0.016, 0.016, 1.06, '#ff5a1e', [0.5, 0, 1], { at: [-0.12, Y2 + y, 0.848], rot: [0, 0, P2], seg: 10 });
  for (const x of [-1.07, 1.07]) { b.box(0.05, 0.1, 1.3, BLK, matte, { at: [x, Y2 + 0.98, 0], r: 0.02 }); for (let i = 0; i < 9; i++) b.box(0.012, 0.36, 0.13, '#2a2b2e', rub, { at: [x + Math.sign(x) * 0.012, Y2 + 0.74, -0.56 + i * 0.14], r: 0.004 }); }
  b.box(0.36, 0.5, 0.05, BLK, matte, { at: [0.8, Y2 + 0.92, 0.82], r: 0.02 }); b.box(0.24, 0.17, 0.02, '#8fd0e6', [0.1, 0, 0.5], { at: [0.8, Y2 + 1.04, 0.85], r: 0.006 }); for (const [i, c] of ['#d80012', '#e7e7e7', '#e7e7e7'].entries()) b.cyl(0.03, 0.03, 0.03, c, paint, { at: [0.71 + i * 0.09, Y2 + 0.83, 0.855], rot: [P2, 0, 0], seg: 14 });
  b.cyl(0.17, 0.17, 0.72, SS, steel, { at: [0.5, Y2 + 1.8, -0.3], seg: 26 }); b.tor(0.18, 0.02, SS2, steel, { at: [0.5, Y2 + 1.55, -0.3], rot: [P2, 0, 0] }); b.cyl(0.25, 0.25, 0.05, SS, steel, { at: [0.5, Y2 + 2.24, -0.3] }); b.cyl(0.04, 0.24, 0.13, SS, steel, { at: [0.5, Y2 + 2.33, -0.3] });
  b.box(0.5, 0.26, 0.5, SS2, satin, { at: [-0.55, Y2 + 1.6, -0.3], r: 0.03 }); for (let i = 0; i < 6; i++) b.box(0.42, 0.014, 0.01, BLK, matte, { at: [-0.55, Y2 + 1.52 + i * 0.032, -0.045], r: 0.003 });
  // mixing tank above the aseptic filler: funnel, dished vessel, sight glass, agitator, nozzle
  b.push(-PITCH, Y3, 0); b.lathe([[0.05, 1.36], [0.06, 1.44], [0.2, 1.5], [0.44, 1.58], [0.52, 1.68], [0.53, 1.74], [0.53, 2.06], [0.5, 2.12], [0.52, 2.18], [0.68, 2.44], [0.7, 2.45], [0.68, 2.47], [0.64, 2.45], [0.46, 2.14], [0.44, 2.0]], SS, steel, { seg: 40 }); b.tor(0.69, 0.026, RED, paint, { at: [0, 2.46, 0], rot: [P2, 0, 0], seg: 40 }); for (const y of [1.74, 2.06]) b.tor(0.535, 0.018, SS2, steel, { at: [0, y, 0], rot: [P2, 0, 0], seg: 36 });
  b.cyl(0.13, 0.13, 0.05, SS2, steel, { at: [0.16, 1.9, 0.505], rot: [P2, 0, 0.3], seg: 24 }); b.cyl(0.095, 0.095, 0.06, '#c23a0c', [0.08, 0, 0.12], { at: [0.163, 1.9, 0.512], rot: [P2, 0, 0.3], seg: 24 });
  b.cyl(0.075, 0.06, 0.1, BLK, matte, { at: [0, 1.4, 0] }); b.cyl(0.05, 0.035, 0.1, SS, steel, { at: [0, 1.32, 0] }); clamp3(0, 1.47, 0, 0.085); for (const [x, z] of [[-0.4, -0.86], [0.4, -0.86]]) b.box(0.09, 2.5, 0.09, SS, satin, { at: [x, 0.62, z], r: 0.016 }); b.box(0.9, 0.09, 0.5, SS, satin, { at: [0, 1.86, -0.68], r: 0.016 });
  b.cyl(0.09, 0.09, 0.28, RED, paint, { at: [-0.62, 1.62, -0.3], rot: [0, 0, P2] }); b.cyl(0.095, 0.095, 0.05, BLK, matte, { at: [-0.78, 1.62, -0.3], rot: [0, 0, P2] }); b.pop();
  // top sealer
  for (const z of [-0.8, 0.8]) b.cyl(0.055, 0.055, 1.98, SS, [0.14, 1, 0], { at: [0, Y3 + 0.98, z], seg: 16 }); b.box(0.66, 0.4, 1.94, WHT, paint, { at: [0, Y3 + 2.1, 0], r: 0.07, seg: 2 }); b.box(0.68, 0.06, 1.96, RED, paint, { at: [0, Y3 + 1.93, 0], r: 0.02 }); b.cyl(0.17, 0.17, 0.16, BLK, matte, { at: [0, Y3 + 2.36, 0] });
  // guide rails for the cartons
  for (const z of [-0.36, 0.36]) { b.tube([[-2.8, Y3 + 0.36, z], [6.3, Y3 + 0.36, z]], 0.022, SS, steel, { rows: 8, seg: 2 }); for (let x = -2.6; x < 6; x += 1.05) b.tube([[x, Y3 + 0.36, z], [x, Y3 + 0.33, z * 1.5], [x, Y3 - 0.05, z * 1.83]], 0.016, SS2, steel, { rows: 6, seg: 10, tension: 0.3 }); }
  // signal tower and cabinet
  b.cyl(0.025, 0.025, 0.7, SS2, steel, { at: [2.66, Y1 + 0.3, 0.86], seg: 10 }); for (const [i, c] of ['#2e9e4a', '#e2a300', '#d80012'].entries()) b.cyl(0.065, 0.065, 0.12, c, [0.18, 0, i === 0 ? 0.8 : 0.08], { at: [2.66, Y1 + 0.72 + i * 0.13, 0.86], seg: 20 }); b.cyl(0.07, 0.07, 0.04, BLK, matte, { at: [2.66, Y1 + 1.06, 0.86] });
  b.box(0.8, 1.2, 0.42, WHT, paint, { at: [1.9, Y2 - 1.42, -1.12], r: 0.04 }); b.box(0.02, 1.0, 0.02, BLK, matte, { at: [2.2, Y2 - 1.42, -0.9], r: 0.005 });
  return b.build();
}
// AI server cabinet, 42 rack units, front towards the viewer. Returns the solid part and the lamp positions.
export const RACK = { w: 2.5, h: 12.2, d: 2.8 };
export function rackParts() {
  const b = new Builder(), P2 = Math.PI / 2, { w, h, d } = RACK, K = '#1a1c1f', K2 = '#25282c', K3 = '#3a3e44', AL = '#b9bec4', leds = [], iw = w - 0.36, z = d / 2, blk = [0.3, 0.25, 0], fin = [0.4, 0.5, 0];
  for (const x of [-1, 1]) for (const q of [-1, 1]) b.box(0.15, h, 0.15, K, blk, { at: [x * (w / 2 - 0.075), h / 2 + 0.1, q * (z - 0.075)], r: 0.02 });
  for (const x of [-1, 1]) b.box(0.045, h - 0.05, 0.03, AL, satin, { at: [x * (w / 2 - 0.045), h / 2 + 0.1, z + 0.005], r: 0.01 }); b.box(w - 0.02, 0.05, 0.03, AL, satin, { at: [0, h + 0.03, z + 0.005], r: 0.01 }); b.box(0.09, 0.9, 0.09, AL, steel, { at: [w / 2 - 0.15, h * 0.52, z + 0.07], r: 0.03 });
  b.box(w, 0.2, d, K, blk, { at: [0, 0.2, 0], r: 0.03 }); b.box(w, 0.16, d, K, blk, { at: [0, h + 0.06, 0], r: 0.03 }); for (const x of [-1, 1]) b.box(0.04, h - 0.2, d - 0.2, K2, blk, { at: [x * (w / 2 - 0.03), h / 2 + 0.1, 0], r: 0.01 }); b.box(w - 0.2, h - 0.2, 0.04, '#0b0c0d', blk, { at: [0, h / 2 + 0.1, -z + 0.1], sharp: true });
  for (const x of [-1, 1]) for (const q of [-1, 1]) { b.cyl(0.05, 0.05, 0.12, SS2, steel, { at: [x * (w / 2 - 0.2), 0.04, q * (z - 0.2)] }); }
  b.box(w * 0.62, 0.012, d * 0.55, '#0a0a0b', rub, { at: [0, h + 0.145, 0], sharp: true }); for (let i = 0; i < 9; i++) b.box(w * 0.6, 0.02, 0.05, K3, fin, { at: [0, h + 0.15, -0.6 + i * 0.15], sharp: true });
  for (const x of [-1, 1]) b.box(0.07, h - 0.5, 0.04, SS2, satin, { at: [x * (iw / 2 + 0.03), h / 2 + 0.1, z - 0.13], sharp: true });
  let y = 0.42; const face = z - 0.1;
  const gpu = (H, lite) => { // eight-GPU node: air grille, drive bays, handles
    const F1 = lite ? '#a4aab1' : K, fm = lite ? satin : blk;
    b.box(iw, H, d - 0.4, K2, blk, { at: [0, y + H / 2, -0.12], r: 0.02 }); b.box(iw - 0.02, H - 0.05, 0.05, F1, fm, { at: [0, y + H / 2, face], r: 0.015 }); const gw = iw * 0.94, gh = H * 0.5, n = 15; b.box(gw, gh, 0.02, '#050506', rub, { at: [0, y + H * 0.66, face + 0.025], sharp: true });
    for (let i = 0; i < n; i++) b.box(gw, 0.013, 0.03, K3, fin, { at: [0, y + H * 0.66 - gh / 2 + (i + 0.5) * gh / n, face + 0.035], sharp: true }); for (let i = 0; i <= 8; i++) b.box(0.022, gh, 0.036, K3, fin, { at: [-gw / 2 + i * gw / 8, y + H * 0.66, face + 0.036], sharp: true });
    for (let i = 0; i < 8; i++) { const x = -gw / 2 + (i + 0.5) * gw / 8; b.box(gw / 8 - 0.03, H * 0.26, 0.05, lite ? '#2a2d31' : '#4a4f56', [0.4, 0.4, 0], { at: [x, y + H * 0.23, face + 0.035], r: 0.012 }); b.box(gw / 8 - 0.07, 0.022, 0.022, i % 4 === 3 ? RED : SS2, i % 4 === 3 ? paint : steel, { at: [x, y + H * 0.31, face + 0.066], r: 0.006 }); leds.push([x - 0.06, y + H * 0.145, face + 0.063, 0], [x + 0.0, y + H * 0.145, face + 0.063, 1]); }
    for (const x of [-1, 1]) b.tube([[x * (iw / 2 - 0.02), y + H * 0.3, face + 0.03], [x * (iw / 2 - 0.02), y + H * 0.34, face + 0.13], [x * (iw / 2 - 0.02), y + H * 0.66, face + 0.13], [x * (iw / 2 - 0.02), y + H * 0.7, face + 0.03]], 0.018, SS, steel, { rows: 8, seg: 18, tension: 0.2 }); leds.push([iw / 2 - 0.14, y + H * 0.945, face + 0.03, 2]); y += H + 0.035; };
  const net = (n) => { const H = 0.26; b.box(iw, H, d - 0.6, K, blk, { at: [0, y + H / 2, -0.05], r: 0.015 }); for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = -iw / 2 + 0.2 + i * 0.105; b.box(0.08, 0.075, 0.02, '#050506', rub, { at: [x, y + 0.075 + r * 0.11, face + 0.02], sharp: true }); if ((i * 7 + r * 3 + n) % 3) leds.push([x, y + 0.128 + r * 0.108, face + 0.03, 1]); }
    for (let i = 0; i < 9; i++) { const x = -iw / 2 + 0.25 + i * 0.19, e = -iw / 2 + 0.1 + (i % 2) * 0.05; b.tube([[x, y + 0.08, face + 0.03], [x, y + 0.03, face + 0.16], [(x + e) / 2, y - 0.1 - (i % 3) * 0.05, face + 0.2 + i * 0.006], [e, y - 0.02 - i * 0.03, face + 0.13], [e, y - 0.7, face + 0.08]], 0.016, i % 3 === 0 ? RED : i % 3 === 1 ? '#e8e8e8' : '#33363b', [0.5, 0, 0], { rows: 6, seg: 22, tension: 0.5 }); } y += H + 0.03; };
  gpu(1.5, 1); gpu(1.5); gpu(1.5, 1); gpu(1.5); gpu(1.5, 1); net(0); gpu(1.5); const sy = y, SH = 1.32; b.box(iw, SH, 0.5, K, blk, { at: [0, y + SH / 2, face - 0.2], r: 0.02 }); y += SH + 0.03; net(1); for (let i = 0; i < 3 && y < h - 0.36; i++) { b.box(iw, 0.24, 0.06, K3, blk, { at: [0, y + 0.12, face], r: 0.012 }); for (let k = 0; k < 14; k++) b.box(0.05, 0.15, 0.01, '#08090a', rub, { at: [-iw / 2 + 0.24 + k * 0.125, y + 0.12, face + 0.032], sharp: true }); y += 0.27; }
  // roof cable tray
  b.box(0.5, 0.05, d + 0.1, AL, satin, { at: [-0.5, h + 0.42, 0], r: 0.01 }); for (const x of [-0.75, -0.25]) b.box(0.03, 0.16, d + 0.1, AL, satin, { at: [x, h + 0.47, 0], r: 0.01 }); for (const q of [-0.9, 0.9]) b.box(0.05, 0.3, 0.05, SS2, satin, { at: [-0.5, h + 0.27, q], sharp: true }); for (let i = 0; i < 5; i++) b.tube([[-0.66 + i * 0.08, h + 0.49, d / 2 + 0.05], [-0.66 + i * 0.08, h + 0.49, -d / 2 - 0.05]], 0.035, i === 2 ? RED : i % 2 ? '#e6e6e6' : '#26282b', rub, { rows: 7, seg: 2 });
  // data cable to the line
  for (const [k, c] of ['#17181a', RED].entries()) b.tube([[-w / 2 + 0.1 - k * 0.05, 0.5, z - 0.3], [-w / 2 - 0.2, 0.14, z - 0.2 + k * 0.09], [-w / 2 - 0.9, 0.06, z + 0.3 + k * 0.1], [-w / 2 - 1.7, 0.06, z + 0.55 + k * 0.1]], 0.035, c, rub, { rows: 8, seg: 30, tension: 0.5 });
  return { geo: b.build(), leds, screen: { y: sy + SH / 2, z: face + 0.056, w: iw * 0.95, h: 1.18 } };
}
export const ROBOT = { x: 1.95, y: Y3 - 0.55, z: -1.5, L1: 1.22, L2: 1.1 };
export function robotParts() {
  const P2 = Math.PI / 2, j = (r, h, B, c = BLK) => B.cyl(r, r, h, c, matte, { at: [0, 0, 0], rot: [0, 0, P2], seg: 28 });
  const base = new Builder(); base.cyl(0.46, 0.5, 0.12, BLK, matte, { at: [0, 0.06, 0], seg: 32 }); base.cyl(0.34, 0.42, 0.36, RED, paint, { at: [0, 0.3, 0], seg: 32 }); base.box(0.74, 0.7, 0.5, SS, satin, { at: [0, -0.35, 0], r: 0.03 });
  const tur = new Builder(); tur.cyl(0.33, 0.35, 0.16, BLK, matte, { at: [0, 0.04, 0], seg: 32 }); tur.box(0.5, 0.52, 0.46, RED, paint, { at: [0, 0.34, 0], r: 0.12, seg: 3 }); tur.cyl(0.15, 0.15, 0.4, BLK, matte, { at: [-0.34, 0.5, -0.05], rot: [0, 0, P2] });
  const up = new Builder(); j(0.23, 0.52, up); up.box(0.27, 1.26, 0.3, RED, paint, { at: [0, 0.62, 0], r: 0.1, seg: 3 }); up.cyl(0.205, 0.205, 0.36, RED, paint, { at: [0, 0, 0], rot: [0, 0, P2], seg: 28 }); up.tube([[0.16, 0.1, -0.14], [0.2, 0.6, -0.2], [0.16, 1.15, -0.16]], 0.03, BLK, rub, { rows: 8, seg: 20 });
  const fo = new Builder(); j(0.19, 0.44, fo); fo.box(0.3, 0.32, 0.34, RED, paint, { at: [0, 0.06, 0], r: 0.1, seg: 3 }); fo.cyl(0.095, 0.125, 0.92, RED, paint, { at: [0, 0.62, 0], seg: 24 }); fo.tube([[0.12, 0.1, -0.14], [0.17, 0.55, -0.16], [0.08, 1.04, -0.1]], 0.024, BLK, rub, { rows: 8, seg: 20 });
  const wr = new Builder(); wr.sph(0.13, BLK, matte); wr.cyl(0.08, 0.09, 0.2, SS, steel, { at: [0, 0.14, 0] }); wr.cyl(0.13, 0.13, 0.08, SS2, steel, { at: [0, 0.27, 0], seg: 24 }); wr.cyl(0.1, 0.12, 0.12, BLK, matte, { at: [0, 0.36, 0], seg: 24 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; wr.box(0.05, 0.2, 0.05, SS2, satin, { at: [Math.cos(a) * 0.115, 0.48, Math.sin(a) * 0.115], rot: [0, -a, 0], r: 0.012 }); }
  return [base, tur, up, fo, wr].map((q) => q.build());
}
