// Rules only, no drawing: when cones appear, how fast they run, what a tap is worth.
import { CONES, RULE } from './data.js';
export class Line {
  constructor(io = {}, rnd = Math.random) { this.io = io; this.rnd = rnd; this.W = 4.4; this.bags = {}; this.reset(); }
  reset() { Object.assign(this, { phase: 'idle', timeLeft: RULE.time, score: 0, combo: 0, maxCombo: 0, caught: 0, missed: 0, wrong: 0, shipped: 0, defects: 0, items: [], spawnIn: 0.5, id: 0 }); }
  get progress() { return 1 - this.timeLeft / RULE.time; }
  get x0() { return -this.W / 2 - 0.75; }
  get x1() { return this.W / 2 + 0.35; }
  pick(kind) { const b = this.bags[kind] ||= []; if (!b.length) { b.push(...CONES.filter((c) => c.kind === kind)); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } return b.pop(); }
  free(l) { return !this.items.some((q) => q.lane === l && q.x < this.x0 + 1.5); }
  spawn() {
    let lane = this.rnd() < 0.5 ? 0 : 1; if (!this.free(lane)) { lane = 1 - lane; if (!this.free(lane)) return null; }
    let kind = 'good'; if (this.rnd() < RULE.defect) { const r = this.rnd(); kind = RULE.share.find((s) => r < s[1])[0]; this.defects++; }
    const cross = 4.9 - 2.0 * this.progress, it = { id: ++this.id, lane, kind, cone: this.pick(kind), x: this.x0, speed: (this.x1 - this.x0) / cross * (0.92 + this.rnd() * 0.16), done: false }; this.items.push(it); this.io.spawn?.(it); return it;
  }
  drop(it) { const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); }
  judge(it) {
    if (this.phase !== 'run' || it.done) return null; it.done = true; this.drop(it);
    if (it.kind === 'good') { this.wrong++; this.combo = 0; this.score = Math.max(0, this.score - RULE.wrong); this.io.wrong?.(it); return -RULE.wrong; }
    this.caught++; this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo); const gain = RULE.hit + Math.min(this.combo - 1, RULE.cap) * RULE.step; this.score += gain; this.io.caught?.(it, gain); return gain;
  }
  leave(it) { this.drop(it); it.done = true; if (it.kind === 'good') { this.shipped++; this.score += RULE.ship; this.io.ship?.(it); } else { this.missed++; this.combo = 0; this.score = Math.max(0, this.score - RULE.miss); this.io.miss?.(it); } }
  update(dt) {
    if (this.phase !== 'run') return; const s0 = Math.ceil(this.timeLeft); this.timeLeft -= dt; if (this.timeLeft <= 0) { this.timeLeft = 0; this.phase = 'end'; this.io.end?.(); return; }
    const s = Math.ceil(this.timeLeft); if (s !== s0) this.io.second?.(s);
    this.spawnIn -= dt; if (this.spawnIn <= 0) { this.spawn(); this.spawnIn = (1.3 - 0.5 * this.progress) * (0.8 + this.rnd() * 0.45); }
    for (const it of [...this.items]) { it.x += it.speed * dt; if (it.x > this.x1) this.leave(it); }
  }
  rank() { const rate = this.defects > 0 ? this.caught / this.defects : 1; return this.caught >= 12 && rate >= 0.9 && this.wrong === 0 ? 0 : rate >= 0.8 && this.wrong <= 2 ? 1 : rate >= 0.55 ? 2 : 3; }
}
