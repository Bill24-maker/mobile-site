// Bakes how much open air every point around the machine sees into a small 3D texture.
// Usage: node src/home/tools/bake-ao.mjs   ->  assets/img/line-ao.bin
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import * as T from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { frameParts, Y1 } from '../machine.js';
const g = frameParts(), bvh = new MeshBVH(g), lo = [-3.4, -1.5, -1.75], hi = [6.6, 9.6, 1.45], h = 0.14, n = lo.map((v, i) => Math.round((hi[i] - v) / h)), out = Buffer.alloc(24 + 6 + n[0] * n[1] * n[2]);
const dirs = Array.from({ length: 56 }, (_, i) => { const y = 1 - (i + 0.5) / 56 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
[...lo, ...hi].forEach((v, i) => out.writeFloatLE(v, i * 4)); n.forEach((v, i) => out.writeUInt16LE(v, 24 + i * 2)); const ray = new T.Ray(); let o = 30; const t0 = Date.now();
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
  ray.origin.set(lo[0] + (i + 0.5) * h, lo[1] + (j + 0.5) * h, lo[2] + (k + 0.5) * h); let s = 0;
  for (const d of dirs) { ray.direction.copy(d); const hit = bvh.raycastFirst(ray, T.DoubleSide), w = 1 + Math.max(0, d.y) * 0.8; s += (hit ? Math.min(1, hit.distance / 2.6) ** 1.1 * 0.8 : d.y < -0.2 ? 0.8 : 1) * w; }
  out[o++] = Math.round(255 * s / dirs.reduce((a, d) => a + 1 + Math.max(0, d.y) * 0.8, 0));
}
const f = fileURLToPath(new URL('../../../assets/img/line-ao.bin', import.meta.url)); writeFileSync(f, out); console.log(n, out.length, (Date.now() - t0) / 1000 + ' s', g.attributes.position.count, 'verts', g.index.count / 3, 'tris');
