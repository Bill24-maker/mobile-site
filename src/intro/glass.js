// The pane: rays and rings from the point of impact, every cell a solid piece of glass with its own thickness.
export function shatter(T, { x0, x1, y0, y1, cx, cy, rnd }) {
  const N = 17, R = [0.05, 0.17, 0.32, 0.5, 0.74, 1.05, 1.5, 2.2, 3.4], ang = Array.from({ length: N }, (_, i) => (i + (rnd() - 0.5) * 0.62) / N * Math.PI * 2);
  const pts = R.map((r, j) => ang.map((a, i) => { const k = r * (1 + (rnd() - 0.5) * (j ? 0.34 : 0.5)), b = a + (rnd() - 0.5) * 0.07 * (j > 5 ? 0.4 : 1); return [cx + Math.cos(b) * k, cy + Math.sin(b) * k]; }));
  const cells = [];
  for (let i = 0; i < N; i++) cells.push([[cx, cy], pts[0][i], pts[0][(i + 1) % N]]);
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) {
    const n = (i + 1) % N, a = pts[j][i], b = pts[j + 1][i], c = pts[j + 1][n], d = pts[j][n];
    if (j > 0 && rnd() < 0.42) { if (rnd() < 0.5) cells.push([a, b, c], [a, c, d]); else cells.push([a, b, d], [b, c, d]); }
    else if (j > 2 && rnd() < 0.6) { const k = 0.35 + rnd() * 0.3, l = 0.35 + rnd() * 0.3, e = [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k], f = [a[0] + (d[0] - a[0]) * l, a[1] + (d[1] - a[1]) * l]; cells.push([a, b, e, f], [f, e, c, d]); }
    else cells.push([a, b, c, d]);
  }
  const cut = (poly, ax, lim, s) => { const o = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = (p[ax] - lim) * s <= 0, b = (q[ax] - lim) * s <= 0; if (a) o.push(p); if (a !== b) { const t = (lim - p[ax]) / (q[ax] - p[ax]); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
  const pos = [], nor = [], edge = [], cen = [], axis = [], vel = [], idx = []; let count = 0;
  for (let c of cells) {
    c = cut(cut(cut(cut(c, 0, x1, 1), 0, x0, -1), 1, y1, 1), 1, y0, -1); if (c.length < 3) continue;
    let ar = 0; for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; ar += p[0] * q[1] - q[0] * p[1]; } if (Math.abs(ar) < 2e-4) continue; if (ar < 0) c.reverse();
    const m = c.reduce((s, p) => [s[0] + p[0] / c.length, s[1] + p[1] / c.length], [0, 0]), dx = m[0] - cx, dy = m[1] - cy, r = Math.hypot(dx, dy) + 1e-4, size = Math.sqrt(Math.abs(ar) / 2), h = 0.016 + rnd() * 0.012;
    const near = Math.exp(-r * 1.35), sp = 0.5 + rnd() * 0.8, v = [dx / r * (0.35 + near * 1.5) * sp + (rnd() - 0.5) * 0.25, dy / r * (0.35 + near * 1.5) * sp + (rnd() - 0.4) * 0.3, (0.5 + near * 3.4 * (0.5 + rnd())) * (0.75 + 0.1 / (size + 0.1))];
    let ax = [rnd() - 0.5 + dy / r, rnd() - 0.5 - dx / r, (rnd() - 0.5) * 0.7]; const l = Math.hypot(...ax); ax = ax.map((q) => q / l); const w = (1.3 + rnd() * 3.4) * (0.55 + 0.12 / (size + 0.12)), wait = r * 0.085 + rnd() * 0.02;
    const put = (x, y, z, n, e) => { pos.push(x - m[0], y - m[1], z); nor.push(...n); edge.push(e); cen.push(m[0], m[1], wait); axis.push(...ax, w); vel.push(...v, rnd()); return count++; };
    const b = Math.min(0.32, 0.018 / size), inn = c.map((p) => [p[0] + (m[0] - p[0]) * b, p[1] + (m[1] - p[1]) * b]);
    for (const s of [1, -1]) { // face with a bevelled rim, the rim is what catches the light
      const out = c.map((p) => put(p[0], p[1], s * h * 0.55, [(p[0] - m[0]) * 0.5 / size, (p[1] - m[1]) * 0.5 / size, s], 1)), ins = inn.map((p) => put(p[0], p[1], s * h, [0, 0, s], 0)), k0 = put(m[0], m[1], s * h, [0, 0, s], 0);
      for (let i = 0; i < c.length; i++) { const n = (i + 1) % c.length; if (s > 0) idx.push(out[i], out[n], ins[i], ins[i], out[n], ins[n], ins[i], ins[n], k0); else idx.push(out[n], out[i], ins[i], out[n], ins[i], ins[n], ins[n], ins[i], k0); }
    }
    for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length], ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey) || 1, n = [ey / el, -ex / el, 0], a = put(p[0], p[1], h * 0.55, n, 2), b2 = put(q[0], q[1], h * 0.55, n, 2), c2 = put(q[0], q[1], -h * 0.55, n, 2), d = put(p[0], p[1], -h * 0.55, n, 2); idx.push(a, d, b2, b2, d, c2); }
  }
  const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); F('position', pos, 3); F('normal', nor, 3); F('aEdge', edge, 1); F('aCen', cen, 3); F('aAxis', axis, 4); F('aVel', vel, 4); g.setIndex(count > 65535 ? new T.Uint32BufferAttribute(idx, 1) : idx); return g;
}
