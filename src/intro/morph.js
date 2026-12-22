// Three photographs of one drone, turned into a surface that can move from one view to the next.
// Every picture carries the same 26 landmarks. A thin-plate spline bends each picture towards the
// landmarks of its neighbour, so a cross-fade between two views looks like the drone turning.

// percent of the cut-out: u from the left, v from the top. Order: front left, front right, rear left, rear right, then the body
const NAMES = ['motor', 'shaft', 'foot', 'band', 'shoulder'];
const P = {
  d2: { size: [2102, 1195], m: [[7.7, 29], [90.5, 77], [29, 6.5], [95.5, 45.5]], s: [[8.7, 21], [92.3, 69.5], [29.6, 1], [96.8, 39.5]], f: [[3, 44], [92.5, 97], [27, 20], [96.5, 60]], b: [[29, 45], [69, 67.5], [40.5, 30.5], [76, 51]], h: [[37, 40], [66, 56], [46, 29], [69.5, 42.5]], body: [[45, 64.5], [47.8, 50], [53, 40], [58.5, 28], [57, 23.5], [48, 78], [42, 41], [60, 51]] },
  d1: { size: [2137, 765], m: [[6.5, 62], [93.5, 62], [15.7, 13.5], [84.2, 13.5]], s: [[6.2, 48], [93.7, 48], [15.5, 2], [84.3, 2]], f: [[4, 90], [96.5, 90], [15.5, 33], [84.5, 33]], b: [[29, 68], [71, 68], [31.5, 37], [68.5, 37]], h: [[35, 51], [65, 51], [37.5, 29], [62.5, 29]], body: [[50, 81], [50, 58], [50, 38.5], [50, 17], [50, 11], [50, 97], [41, 47], [59, 47]] },
  d3: { size: [1254, 480], m: [[7, 66.5], [93, 66.5], [25.8, 11.5], [74.2, 11.5]], s: [[5.3, 52], [94.7, 52], [25.5, 2.5], [74.5, 2.5]], f: [[4, 93], [96, 93], [25, 24], [75, 24]], b: [[31.5, 59], [68.5, 59], [36, 27.5], [64, 27.5]], h: [[37.5, 45], [62.5, 45], [40, 22.5], [60, 22.5]], body: [[50, 77], [50, 56], [50, 36], [50, 14.5], [50, 9.5], [50, 91], [42, 42], [58, 42]] },
};
// how far each landmark stands towards the viewer
const Z = [0.24, 0.24, -0.46, -0.46, 0.24, 0.24, -0.46, -0.46, 0.24, 0.24, -0.46, -0.46, 0.12, 0.12, -0.26, -0.26, 0.05, 0.05, -0.12, -0.12, 0.34, 0.3, 0.02, -0.24, -0.34, 0.24, 0.08, 0.08];

// picture width = 2 units, origin on the body between the four arms
const toXY = (p, [w, h]) => [(p[0] / 50 - 1), -(p[1] / 100 - 0.56) * 2 * h / w];
export const MARKS = {}; for (const k in P) MARKS[k] = [...P[k].m, ...P[k].s, ...P[k].f, ...P[k].b, ...P[k].h, ...P[k].body].map((p) => toXY(p, P[k].size));

const U = (r2) => (r2 < 1e-9 ? 0 : r2 * Math.log(r2) * 0.5);
function solve(A, B) { // gauss with pivoting, several right-hand sides
  const n = A.length, m = B[0].length;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; for (let k = 0; k < m; k++) B[r][k] -= f * B[c][k]; }
  }
  for (let c = n - 1; c >= 0; c--) for (let k = 0; k < m; k++) { let v = B[c][k]; for (let j = c + 1; j < n; j++) v -= A[c][j] * B[j][k]; B[c][k] = v / A[c][c]; }
  return B;
}
export function spline(src, val, soft = 0.0015) { // val: one row of outputs for each landmark
  const n = src.length, d = val[0].length, A = [], B = [];
  for (let i = 0; i < n; i++) { const r = src.map((q) => U((src[i][0] - q[0]) ** 2 + (src[i][1] - q[1]) ** 2)); r[i] += soft; A.push([...r, 1, ...src[i]]); B.push([...val[i]]); }
  for (let k = 0; k < 3; k++) { A.push([...src.map((q) => (k ? q[k - 1] : 1)), 0, 0, 0]); B.push(Array(d).fill(0)); }
  const w = solve(A, B);
  return (x, y) => { const o = w[n].map((v, k) => v + w[n + 1][k] * x + w[n + 2][k] * y); for (let i = 0; i < n; i++) { const u = U((x - src[i][0]) ** 2 + (y - src[i][1]) ** 2); for (let k = 0; k < d; k++) o[k] += w[i][k] * u; } return o; };
}

// grid for one picture: place, depth, and the shift towards the previous and the next view
export function sheet(T, key, prev, next, nx = 30, ny = 16) {
  const src = MARKS[key], [w, h] = P[key].size, none = src.map(() => [0, 0]), diff = (o) => (o ? MARKS[o].map((q, i) => [q[0] - src[i][0], q[1] - src[i][1]]) : none);
  const a = diff(prev), b = diff(next), f = spline(src, src.map((_, i) => [Z[i], ...a[i], ...b[i]]));
  const pos = [], uv = [], dp = [], dn = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, [x, y] = toXY([u * 100, v * 100], [w, h]), o = f(x, y); pos.push(x, y, Math.max(-0.5, Math.min(0.4, o[0]))); uv.push(u, 1 - v); dp.push(o[1], o[2]); dn.push(o[3], o[4]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aPrev', new T.Float32BufferAttribute(dp, 2)); g.setAttribute('aNext', new T.Float32BufferAttribute(dn, 2)); g.setIndex(idx); return g;
}

// where the four propellers sit for a view between two pictures. q: 0 = d2, 1 = d1, 2 = d3
export function hubs(q) {
  const [A, B, k] = q < 1 ? ['d2', 'd1', q] : ['d1', 'd3', q - 1], out = [];
  for (let i = 0; i < 4; i++) { const at = (n) => { const m = MARKS[n][i], s = MARKS[n][i + 4]; return [m[0] * 0.35 + s[0] * 0.65, m[1] * 0.35 + s[1] * 0.65]; }, a = at(A), b = at(B); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Z[i]]); }
  return out;
}
export { NAMES };
