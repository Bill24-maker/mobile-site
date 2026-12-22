// Single bubble in a sound field, Keller-Miksis equation with a van der Waals gas core.
// Keller & Miksis (1980) J. Acoust. Soc. Am. 68, 628. Water at 20 degC, bubble of 5 um at rest.
export const WATER = { rho: 998, c: 1482, sigma: 0.0725, mu: 1.0e-3, P0: 101325, Pv: 2330, T0: 293.15 };
export const GAS = { R0: 5e-6, kappa: 1.4, core: 8.54 }; // air, hard core radius = R0 / 8.54

// Teaching assumption: the observed bubble sits where the pressure amplitude is 0.09 bar x sqrt(W).
export const pressureOf = (watt) => 0.09e5 * Math.sqrt(watt);
export const blake = (R0 = GAS.R0) => { const s = 2 * WATER.sigma / (WATER.P0 * R0); return WATER.P0 * (1 + Math.sqrt(4 / 27 * s ** 3 / (1 + s))); };
export const resonance = (f) => Math.sqrt(3 * GAS.kappa * WATER.P0 / WATER.rho) / (2 * Math.PI * f); // Minnaert radius

export function simulate(f, Pa, cycles = 1.25) {
  const { rho, c, sigma, mu, P0, Pv, T0 } = WATER, { R0, kappa: k } = GAS, h3 = (R0 / GAS.core) ** 3, w = 2 * Math.PI * f, pg0 = P0 + 2 * sigma / R0 - Pv, V0 = R0 ** 3 - h3;
  const acc = (t, R, U) => {
    const R3 = R ** 3 - h3, pg = pg0 * (V0 / R3) ** k, dpg = -3 * k * pg * R * R * U / R3, pac = -Pa * Math.sin(w * t), dpac = -Pa * w * Math.cos(w * t);
    const pB = pg + Pv - 2 * sigma / R - 4 * mu * U / R, dpB = dpg + 2 * sigma * U / (R * R) + 4 * mu * U * U / (R * R); // without the acceleration part
    const rhs = (1 + U / c) * (pB - P0 - pac) / rho + R / (rho * c) * (dpB - dpac) - 1.5 * U * U * (1 - U / (3 * c));
    return rhs / ((1 - U / c) * R + 4 * mu / (rho * c));
  };
  // Dormand-Prince 5(4), step limited so the collapse is resolved
  const A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]], C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1], B4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];
  const end = cycles / f, T = [0], RR = [R0], UU = [0]; let t = 0, R = R0, U = 0, dt = 1e-10, n = 0;
  while (t < end && n++ < 60000) {
    const kr = [], ku = []; let bad = false;
    for (let i = 0; i < 7; i++) { let r = R, u = U; for (let j = 0; j < i; j++) { r += dt * A[i][j] * kr[j]; u += dt * A[i][j] * ku[j]; } if (!(r > R0 / GAS.core * 1.0001)) { bad = true; break; } kr.push(u); ku.push(acc(t + C[i] * dt, r, u)); }
    if (bad) { dt *= 0.25; continue; }
    let r5 = R, u5 = U, r4 = R, u4 = U; for (let i = 0; i < 6; i++) { r5 += dt * A[6][i] * kr[i]; u5 += dt * A[6][i] * ku[i]; } for (let i = 0; i < 7; i++) { r4 += dt * B4[i] * kr[i]; u4 += dt * B4[i] * ku[i]; }
    const e = Math.max(Math.abs(r5 - r4) / (1e-6 * Math.max(R, r5)), Math.abs(u5 - u4) / (1e-6 * (Math.abs(U) + 10))); if (e <= 1 || dt < 1e-17) { t += dt; R = r5; U = u5; T.push(t); RR.push(R); UU.push(U); } dt = Math.min(dt * Math.min(4, Math.max(0.2, 0.9 * Math.pow(Math.max(e, 1e-10), -0.2))), 0.004 / f);
  }
  // largest radius, first main collapse after it
  let im = 0; for (let i = 1; i < RR.length && T[i] < 1 / f; i++) if (RR[i] > RR[im]) im = i; let ic = im; while (ic < RR.length - 1 && RR[ic + 1] <= RR[ic]) ic++;
  const Rmin = RR[ic], Rmax = RR[im], pg = pg0 * (V0 / (Rmin ** 3 - h3)) ** k, Tmax = T0 * (V0 / (Rmin ** 3 - h3)) ** (k - 1); let Umax = 0; for (let i = im; i <= ic; i++) Umax = Math.max(Umax, -UU[i]);
  return { t: T, R: RR, f, Pa, Rmax, Rmin, tMax: T[im], tMin: T[ic], pMax: pg, Tmax, Umax, inertial: Rmax / R0 > 2 && Pa > blake(), end: T[T.length - 1] };
}
export function at(s, t) { let a = 0, b = s.t.length - 1; if (t <= 0) return s.R[0]; if (t >= s.t[b]) return s.R[b]; while (b - a > 1) { const m = (a + b) >> 1; if (s.t[m] > t) b = m; else a = m; } const k = (t - s.t[a]) / (s.t[b] - s.t[a]); return s.R[a] + (s.R[b] - s.R[a]) * k; }

// Teaching link between the bubble and the survival curve: potential energy of the largest bubble times
// the number of collapses per second, relative to 20 kHz and 300 W. Shape 0.9, scale 2.5 min at the reference.
export const WEIBULL = { beta: 0.9, alphaRef: 2.5, f: 20e3, watt: 300 };
let ref = 0; const power = (s) => (s.inertial ? s.Rmax ** 3 * s.f : 0);
export function lethality(s, minutes) { ref ||= power(simulate(WEIBULL.f, pressureOf(WEIBULL.watt))); const j = power(s) / ref; if (j <= 0) return { j: 0, alpha: Infinity, log: 0 }; const alpha = WEIBULL.alphaRef / Math.sqrt(j); return { j, alpha, log: Math.min(8, Math.pow(minutes / alpha, WEIBULL.beta)) }; }
