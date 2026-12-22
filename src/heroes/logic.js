// Game rules: movement, combo, skills, enemy behaviour, waves, gate, win and loss.
// No drawing here. Everything visible or audible goes through `io` (see main.js), so the
// same rules run headless in tests/logic.test.mjs.
import { ENEMIES, SEGMENTS, HERO, COMBO, SKILLS, ULT_DUR, ULTS, ULT_SHAKE, GATE_X, END_X, ICE_SEG } from './data.js';

const sign = Math.sign, rnd = Math.random;
let uid = 0;

class Enemy {
  constructor(g, def, x, z) {
    this.id = ++uid; this.g = g; this.def = def; this.kind = def.kind; this.x = x; this.z = z; this.y = 0; this.vx = 0; this.vy = 0;
    this.face = -1; this.t = 0; this.state = 'move'; this.hopVx = 0; this.frozen = 0; this.stun = 0; this.flash = 0; this.dying = 0;
    this.dead = false; this.removed = false; this.phase = rnd() * 6.28; this.enraged = false; this.age = 0; this.aim = null;
    this.hp = this.maxHp = def.hp; this.cd = def.cd * (0.6 + rnd() * 0.6);
    if (def.flying) this.y = 2.6;
  }
  centerY() { return this.y + this.def.height * 0.5; }
  hurt(n, kb) {
    if (this.dead) return;
    this.hp -= n; this.flash = 0.09;
    if (!this.def.boss) { this.vx += kb; this.stun = Math.max(this.stun, 0.22); if (this.state === 'wind') { this.state = 'move'; this.cd = this.def.cd * 0.6; } }
    if (this.hp <= 0) { this.dead = true; this.dying = 0.001; this.state = 'dead'; }
  }
  freeze(s) { if (!this.dead) this.frozen = Math.max(this.frozen, this.def.boss ? s * 0.3 : s); }
  update(dt) {
    const g = this.g, d = this.def; this.age += dt;
    if (this.dying > 0) { this.dying += dt; if (this.dying >= (d.boss ? 1.5 : 0.55)) this.removed = true; return; }
    const dx = g.hero.x - this.x, dist = Math.abs(dx);
    if (dist > 0.05 && this.state !== 'hop') this.face = sign(dx);
    this.phase += dt; if (this.flash > 0) this.flash -= dt;
    let ice = false; if (this.frozen > 0) { this.frozen -= dt; ice = true; }
    this.x += this.vx * dt; this.vx *= Math.pow(0.02, dt); if (this.stun > 0) this.stun -= dt;
    this.walking = false;
    if (!(ice || this.stun > 0)) {
      this.cd -= dt;
      const k = this.kind;
      if (k === 'salmonella') this.hopper(dt, dx, dist); else if (k === 'mold') this.flyer(dt, dx, dist); else if (k === 'fat') this.blob(dt, dx, dist);
      else if (k === 'crystal') this.tank(dt, dx, dist); else if (d.boss) this.boss(dt, dx, dist); else this.walker(dt, dx, dist);
    }
    if (!d.flying && (this.y > 0 || this.vy > 0)) {
      this.vy -= 22 * dt; this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; if (this.state === 'hop') this.land(); }
    }
  }
  go(v) { this.x += v; this.walking = true; }
  walker(dt, dx, dist) {
    const d = this.def, g = this.g;
    if (this.state === 'wind') {
      this.t += dt;
      if (this.t > 0.28) { this.state = 'move'; if (Math.abs(g.hero.x - this.x) < d.range + 0.3) g.hurtHero(d.dmg, this.x); this.cd = d.cd; this.lunge = 1; }
      return;
    }
    if (dist > d.range * 0.85) this.go(sign(dx) * (d.speed + (this.kind === 'listeria' ? Math.sin(this.phase * 7 + this.id) * 0.8 : 0)) * dt);
    else if (this.cd <= 0 && g.heroUp) { this.state = 'wind'; this.t = 0; }
  }
  hopper(dt, dx, dist) {
    const d = this.def;
    if (this.state === 'hop') { this.x += this.hopVx * dt; return; }
    if (this.state === 'wind') { this.walker(dt, dx, dist); return; }
    if (dist < 5.2 && dist > 1.3 && this.cd <= 0 && this.g.heroUp) { this.state = 'hop'; this.vy = 8.5; this.hopVx = sign(dx) * Math.min(7.5, dist / 0.8); this.cd = d.cd; return; }
    if (dist > 1.1) this.go(sign(dx) * d.speed * dt); else if (this.cd <= 0) { this.state = 'wind'; this.t = 0; }
  }
  land() { this.state = 'move'; this.hopVx = 0; if (Math.abs(this.g.hero.x - this.x) < 1.3) this.g.hurtHero(this.def.dmg, this.x); this.g.io.land(this); }
  flyer(dt, dx, dist) {
    const g = this.g, to = g.hero.x - sign(dx || 1) * 4.5;
    this.x += Math.max(-1, Math.min(1, to - this.x)) * this.def.speed * dt;
    this.y += (2.4 + Math.sin(this.phase * 0.9) * 0.5 - this.y) * dt * 2;
    if (this.cd <= 0 && dist < 8 && g.heroUp) { this.cd = this.def.cd; this.lunge = 1; g.shootSpore(this.x, this.y + 0.3, g.hero.x, 1); }
  }
  blob(dt, dx, dist) {
    const r = this.def.range * 0.9;
    if (this.state === 'wind') { this.walker(dt, dx, dist); return; }
    if (this.y === 0 && this.vy === 0 && dist > r) this.vy = 4.2;
    if (dist > r) this.go(sign(dx) * this.def.speed * dt); else if (this.cd <= 0) { this.state = 'wind'; this.t = 0; }
  }
  tank(dt, dx, dist) {
    const d = this.def, g = this.g; if (this.state === 'wind') { this.t += dt; return; }
    if (dist > d.range * 0.8) this.go(sign(dx) * d.speed * dt);
    else if (this.cd <= 0 && g.heroUp) {
      this.state = 'wind'; this.t = 0; this.cd = d.cd; const x = this.x + this.face * 1.2; this.aim = { x, r: 1.5, delay: 0.7 };
      g.telegraph(this, x, 1.5, 0.7, 'ice', () => { if (this.dead) return; this.state = 'move'; this.lunge = 1; g.io.slam(this, x, 1.5, 'crystal'); if (Math.abs(g.hero.x - x) < 1.6) g.hurtHero(d.dmg, this.x); });
    }
  }
  boss(dt, dx, dist) {
    const d = this.def, g = this.g;
    if (!this.enraged && this.hp < this.maxHp * 0.5) { this.enraged = true; g.io.enrage(this); }
    if (this.state === 'wind') { this.t += dt; return; }
    if (dist > d.range * 0.9) this.go(sign(dx) * d.speed * (this.enraged ? 1.3 : 1) * dt);
    if (this.cd > 0 || !g.heroUp) return;
    this.cd = d.cd * (this.enraged ? 0.7 : 1);
    const r = rnd();
    if (this.kind === 'surgical') {
      if (r < 0.3 && g.alive('fat') + g.alive('blobling') < 3) { this.call = 1; g.spawn('fat', this.x - this.face * 1.5, { drop: true }); return; }
      this.slamAt(g.hero.x, 2.3, 0.85, d.dmg, 'fire');
    } else if (this.kind === 'arm') {
      if (r < 0.35 && g.alive('listeria') < 5) { this.call = 1; for (let i = 0; i < 2; i++) g.spawn('listeria', this.x - this.face * (1 + i), { drop: true }); return; }
      this.slamAt(this.x + this.face * 2.2, 3, 0.9, d.dmg, 'quake');
    } else {
      if (r < 0.25 && g.alive('crystal') + g.alive('shard') < 4) { this.call = 1; for (let i = 0; i < 2; i++) g.spawn('shard', this.x - this.face * (1.5 + i), { drop: true }); return; }
      const n = this.enraged ? 4 : 3;
      for (let i = 0; i < n; i++) { const x = g.hero.x + (i - (n - 1) / 2) * 2.4; g.after(i * 0.16, () => { if (!this.dead) this.slamAt(x, 1.4, 0.75, d.dmg * 0.75, 'ice', i === 0); }); }
    }
  }
  slamAt(x, r, delay, dmg, type, warn = true) {
    const g = this.g; this.state = 'wind'; this.t = 0; this.aim = { x, r, delay }; if (warn) g.io.warn();
    g.telegraph(this, x, r, delay, type === 'ice' ? 'ice' : 'red', () => {
      this.state = 'move'; if (this.dead) return; this.lunge = 1; g.io.slam(this, x, r, type);
      if (Math.abs(g.hero.x - x) < r) g.hurtHero(dmg, this.x);
    });
  }
}

export class Game {
  constructor(io) {
    this.io = io; this.halfW = 8.5; this.camX = 8; this.running = false; this.held = false; this.enemies = []; this.spores = []; this.heals = []; this.teles = []; this.timers = [];
    this.hero = { x: 2, face: 1, hp: HERO.hp, maxHp: HERO.hp, inv: 0, alive: true, act: null, comboIdx: 0, comboGap: 9, queued: false, moving: false, hitT: 9 };
    this.cd = { fire: 0, ice: 0, thunder: 0 }; this.input = { left: false, right: false, attack: false }; this.bag = []; this.lastUlt = null;
    this.segIdx = 0; this.waveIdx = 0; this.waveT = 0; this.segState = 'fight'; this.gateDone = false; this.meter = 0; this.time = 0; this.kills = 0; this.bestCombo = 0; this.combo = 0; this.comboT = 0; this.ults = 0; this.retries = 0; this.scale = 1; this.stop = 0; this.slow = 0; this.seen = new Set(); this.tips = []; this.boss = null; this.ultBusy = 0; this.want = null;
  }
  get heroUp() { return this.hero.alive && this.running; }
  alive(kind) { return this.enemies.filter((e) => !e.dead && (!kind || e.kind === kind)).length; }
  after(t, f) { this.timers.push({ t, f }); }
  telegraph(owner, x, r, delay, tone, fire) { const o = { owner, x, r, delay, t: 0, tone, fire }; this.teles.push(o); this.io.telegraph(o); }
  shootSpore(x, y, tx, ty) { const dx = tx - x, dy = ty - y, l = Math.hypot(dx, dy) || 1; const s = { x, y, vx: dx / l * 6.5, vy: dy / l * 6.5, t: 0 }; this.spores.push(s); this.io.spit(s); }

  spawn(kind, x, o = {}) {
    const d = ENEMIES[kind], e = new Enemy(this, d, x, d.boss ? 0.5 : (rnd() - 0.5));
    if (o.drop && !d.flying) { e.y = 5 + rnd() * 2; e.vy = -1; } if (d.flying) e.y = 5;
    this.enemies.push(e); this.io.spawn(e);
    if (!this.seen.has(kind) && d.tip) { this.seen.add(kind); this.tips.push(d.tip); this.io.tip('新敵人登場　' + d.tip); }
    if (d.boss) { this.boss = e; this.io.bossIn(e); }
    return e;
  }
  hurtHero(n, fromX) {
    const h = this.hero; if (!h.alive || h.inv > 0 || !this.running) return;
    h.hp = Math.max(0, h.hp - n); h.inv = 0.7; h.x += (sign(h.x - fromX) || -h.face) * 0.5; this.combo = 0; h.hitT = 0; this.io.heroHurt(n);
    if (h.hp <= 0) { h.alive = false; h.act = null; this.io.heroDown(); this.after(1.3, () => { this.held = true; this.io.lose(); }); }
  }
  damage(e, dmg, type, kb, heavy = false) {
    if (e.dead) return;
    const w = e.def.weak[type] ?? 1, crit = type === 'phys' && rnd() < 0.12, n = Math.round(dmg * w * (crit ? 1.6 : 1) * (0.9 + rnd() * 0.2));
    e.hurt(n, kb * (sign(e.x - this.hero.x) || this.hero.face));
    if (type !== 'ult') this.meter = Math.min(100, this.meter + n * 0.11);
    this.combo++; this.comboT = 2; this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.stop = Math.max(this.stop, heavy || crit ? 0.075 : 0.04);
    this.io.hit(e, n, type, crit ? 'crit' : w > 1.05 ? 'weak' : w < 0.95 ? 'resist' : '', heavy || crit);
    if (e.dead) this.killed(e);
  }
  killed(e) {
    this.kills++; const boss = !!e.def.boss; this.io.kill(e);
    if (e.kind === 'fat') for (let i = 0; i < 2; i++) { const b = this.spawn('blobling', e.x + (i - 0.5) * 1.2); b.vy = 5; b.vx = (i - 0.5) * 4; }
    if (e.kind === 'crystal') for (let i = 0; i < 3; i++) { const b = this.spawn('shard', e.x + (i - 1) * 0.9); b.vy = 6; b.vx = (i - 1) * 4; }
    if (boss) { this.boss = null; this.slow = 0.9; this.heals.push({ x: e.x, t: 0 }); this.io.bossDown(e, this.segIdx >= ICE_SEG); }
    else if (rnd() < 0.1) this.heals.push({ x: e.x, t: 0 });
  }
  near(x, r, air = true) { return this.enemies.filter((e) => !e.dead && Math.abs(e.x - x) < r + e.def.radius && (air || e.y < 3.4)); }

  attack() {
    const h = this.hero; if (!h.alive || !this.running || this.held) return;
    if (h.act) { if (h.act.kind === 'atk' && h.act.t > h.act.dur * 0.35) h.queued = true; return; }
    this.swing(h.comboGap < 0.45 ? (h.comboIdx + 1) % COMBO.length : 0);
  }
  // a swing goes where the thumb points. With no direction held it turns to an enemy behind when nobody stands in front.
  aim() {
    const h = this.hero, dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0); if (dir) { h.face = dir; return; }
    const gap = (f) => Math.min(...this.enemies.filter((e) => !e.dead && e.y < 3.4 && (e.x - h.x) * f > -0.3).map((e) => Math.abs(e.x - h.x) - e.def.radius), 99);
    if (gap(h.face) > 2.6 && gap(-h.face) < 2.2) h.face = -h.face;
  }
  swing(i) { this.aim(); const h = this.hero, c = COMBO[i]; h.comboIdx = i; h.queued = false; h.act = { kind: 'atk', t: 0, dur: c.dur, hitAt: c.dur * 0.42, hit: false, combo: i, anim: c.anim }; this.io.swing(i); }
  skill(k) {
    const h = this.hero; if (!h.alive || !this.running || this.held || this.cd[k] > 0.3) return false;
    if (this.cd[k] > 0 || (h.act && h.act.kind !== 'atk')) { this.want = { k, t: 0.65 }; return false; } // pressed a moment early: remember it
    this.want = null; this.aim(); const s = SKILLS[k]; h.act = { kind: k, t: 0, dur: s.dur, hitAt: s.dur * 0.38, hit: false, anim: s.anim }; this.cd[k] = s.cd; this.io.cast(k); return true;
  }
  release(k) {
    const h = this.hero, f = h.face;
    if (k === 'fire') { const x = h.x + f * 2.3; this.io.fire(x); for (const e of this.near(x, 2.8)) this.damage(e, 48, 'fire', 5, true); }
    else if (k === 'ice') { this.io.ice(h.x); for (const e of this.near(h.x, 3.8)) { this.damage(e, 30, 'ice', 3, true); e.freeze(2.2); } }
    else {
      const score = (e) => Math.abs(e.x - h.x) + ((e.x - h.x) * f < -0.5 ? 3 : 0);
      let e = this.enemies.filter((q) => !q.dead && Math.abs(q.x - h.x) < 8.5).sort((a, b) => score(a) - score(b))[0];
      const chain = [];
      while (e && chain.length < 5) { chain.push(e); const p = e; e = this.enemies.filter((q) => !q.dead && !chain.includes(q) && Math.abs(q.x - p.x) < 4.5).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; }
      this.io.thunder(h.x + f * 0.6, chain); for (const q of chain) this.damage(q, 42, 'thunder', 2, true);
    }
  }
  pickUlt() {
    if (!this.bag.length) {
      this.bag = ULTS.slice(); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      const n = this.bag.length - 1; if (this.lastUlt && this.bag[n].id === this.lastUlt.id) [this.bag[0], this.bag[n]] = [this.bag[n], this.bag[0]];
    }
    return (this.lastUlt = this.bag.pop());
  }
  ult() {
    const h = this.hero; if (!h.alive || !this.running || this.held || this.meter < 100 || this.ultBusy > 0) return;
    this.meter = 0; this.ults++; h.inv = 1.8; this.ultBusy = 1.25; h.act = { kind: 'ult', t: 0, dur: ULT_DUR, hitAt: 9, hit: true, anim: 'ult' };
    const card = this.pickUlt(); this.io.ultStart(card); this.slow = 0.55;
    this.afterReal(0.45, () => {
      const l = this.camX - this.halfW - 1.5, r = this.camX + this.halfW + 1.5, hit = this.enemies.filter((e) => !e.dead && e.x > l && e.x < r);
      this.io.ultHit(card, hit, ULT_SHAKE[card.kind]);
      for (const e of hit) { this.damage(e, e.def.boss ? 230 : 150, 'ult', 8, true); if (card.kind === 'ice_glass') e.freeze(1.5); }
    });
  }
  afterReal(t, f) { this.timers.push({ t, f, real: true }); }

  // footwork while swinging: follow the thumb, or close the last bit of distance to a target just out of reach
  step(dir) {
    const h = this.hero; let near = 99; for (const e of this.enemies) if (!e.dead && e.y < 3.4 && (e.x - h.x) * h.face > 0) near = Math.min(near, Math.abs(e.x - h.x) - e.def.radius);
    if (near > 1.5 && near < 3.4 && dir !== -h.face) return h.face * 4.2; return dir * (dir === h.face && near < 1 ? 0.4 : 1.8);
  }
  bounds() {
    const s = SEGMENTS[this.segIdx]; if (this.segState === 'fight') return [s.x0 + 0.5, s.x1 - 0.5];
    const n = SEGMENTS[this.segIdx + 1]; if (!n) return [s.x0 + 0.5, s.x1 - 0.5];
    return this.segIdx + 1 === ICE_SEG && !this.gateDone ? [s.x0 + 0.5, GATE_X - 4.5] : [s.x0 + 0.5, n.x1 - 0.5];
  }
  enter(i) { this.segIdx = i; this.waveIdx = 0; this.waveT = 0; this.segState = 'fight'; this.io.segment(i, SEGMENTS[i].label); this.wave(); }
  wave() {
    const s = SEGMENTS[this.segIdx], w = s.waves[this.waveIdx]; if (!w) return; this.waveT = 0; let k = 0;
    this.io.wave(this.waveIdx + 1, s.waves.length);
    for (const [kind, n] of w) for (let i = 0; i < n; i++) {
      const d = ENEMIES[kind], side = d.boss || k++ % 2 === 0 ? 1 : -1;
      const edge = side > 0 ? Math.min(s.x1 + 0.6, this.camX + this.halfW + 0.8) : Math.max(s.x0 - 0.6, this.camX - this.halfW - 0.8);
      const x = d.flying ? this.camX + (rnd() - 0.5) * this.halfW * 1.4 : edge + side * i * 0.9;
      this.spawn(kind, d.boss ? Math.min(s.x1 - 3, this.hero.x + 7) : x, { drop: d.boss });
    }
    this.waveIdx++;
  }
  flow(dt) {
    const s = SEGMENTS[this.segIdx];
    if (this.segState === 'fight') {
      this.waveT += dt; const small = this.enemies.filter((e) => !e.dead && !e.def.boss).length, boss = this.enemies.some((e) => !e.dead && e.def.boss);
      if (this.waveIdx < s.waves.length) { if ((s.boss ? (!boss || (this.boss && this.boss.hp < this.boss.maxHp * 0.55)) && small <= 1 : small <= 1 && this.waveT > 3) && this.waveT > 2) this.wave(); }
      else if (this.enemies.every((e) => e.dead)) { if (this.segIdx === SEGMENTS.length - 1) { this.win(); return; } this.segState = 'go'; this.io.go(true); }
    } else if (this.segState === 'go') {
      const n = SEGMENTS[this.segIdx + 1];
      if (this.segIdx + 1 === ICE_SEG && !this.gateDone) { if (this.hero.x > GATE_X - 6) this.openGate(); } else if (n && this.hero.x > n.x0 + 4) this.enter(this.segIdx + 1);
    }
  }
  openGate() {
    this.segState = 'gate'; this.gateDone = true; this.io.gate('start');
    this.afterReal(1.7, () => this.io.gate('move')); this.afterReal(2.3, () => this.io.gate('burst'));
    this.afterReal(3.9, () => { this.segState = 'go'; this.segIdx = ICE_SEG - 1; this.io.gate('done'); });
  }
  win() { this.segState = 'won'; this.io.win(); this.afterReal(2.8, () => { this.running = false; this.io.result(this.stats()); }); }
  stats() { return { time: this.time, kills: this.kills, best: this.bestCombo, ults: this.ults, retries: this.retries, hp: Math.round(this.hero.hp), tips: this.tips.slice() }; }
  clear() { for (const e of this.enemies) this.io.remove(e); this.enemies.length = 0; this.boss = null; for (const s of this.spores) this.io.removeSpore(s); this.spores.length = 0; for (const t of this.teles) this.io.removeTele(t); this.teles.length = 0; this.timers.length = 0; this.want = null; }
  start() {
    this.clear(); for (const p of this.heals) this.io.removeHeal(p); this.heals.length = 0; const h = this.hero;
    Object.assign(h, { hp: h.maxHp, alive: true, inv: 1, act: null, x: 2, face: 1, hitT: 9 }); this.meter = this.kills = this.bestCombo = this.combo = this.ults = this.retries = this.time = 0; this.ultBusy = 0;
    this.seen.clear(); this.tips.length = 0; this.cd.fire = this.cd.ice = this.cd.thunder = 0; this.gateDone = false; this.camX = 8; this.running = true; this.held = false; this.io.reset(); this.enter(0);
  }
  retry() { this.retries++; this.clear(); const h = this.hero, s = SEGMENTS[this.segIdx]; Object.assign(h, { hp: h.maxHp, alive: true, inv: 1.5, act: null, x: s.x0 + 2, hitT: 9 }); this.camX = h.x; this.held = false; this.io.retry(this.segIdx >= ICE_SEG); this.enter(this.segIdx); }

  update(real) {
    if (!this.running || this.held) return 0;
    if (this.stop > 0) { this.stop -= real; this.scale = 0.04; } else if (this.slow > 0) { this.slow -= real; this.scale = 0.12; } else this.scale = Math.min(1, this.scale + real * 6);
    const dt = real * this.scale, h = this.hero;
    if (this.segState !== 'won') this.time += real; h.inv = Math.max(0, h.inv - dt); h.comboGap += dt; h.hitT += dt; this.ultBusy = Math.max(0, this.ultBusy - real);
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= t.real ? real : dt; if (t.t <= 0) { this.timers.splice(i, 1); t.f(); } }
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0); if (this.input.attack) this.attack();
    if (this.want) { const w = this.want; w.t -= dt; if (w.t <= 0) this.want = null; else if (this.cd[w.k] <= 0 && (!h.act || h.act.kind === 'atk')) this.skill(w.k); }
    h.moving = false;
    if (h.alive) {
      if (h.act) {
        const a = h.act; a.t += dt;
        if (!a.hit && a.t >= a.hitAt) {
          a.hit = true;
          if (a.kind === 'atk') { const c = COMBO[a.combo], x = h.x + h.face; let n = 0; for (const e of this.near(x, 1.15, false)) if ((e.x - h.x) * h.face > -0.5) { this.damage(e, c.dmg, 'phys', c.kb, c.heavy); n++; } this.io.strike(a.combo, n, c.heavy); }
          else if (a.kind !== 'ult') this.release(a.kind);
        }
        if (a.kind === 'atk') h.x += this.step(dir) * dt;
        if (a.kind === 'atk' && a.hit && dir && !h.queued && !this.input.attack && a.t > a.dur * 0.7) a.t = a.dur; // walking on cuts the end of a swing
        if (a.t >= a.dur) { h.act = null; h.comboGap = 0; if (h.queued && a.kind === 'atk') this.swing((a.combo + 1) % COMBO.length); }
      } else if (this.segState !== 'gate' && dir) { h.face = dir; h.x += dir * HERO.speed * dt; h.moving = true; }
    }
    const [lo, hi] = this.bounds(); h.x = Math.max(lo, Math.min(hi, h.x));
    for (const e of this.enemies) e.update(dt);
    for (let i = 0; i < this.enemies.length; i++) for (let j = i + 1; j < this.enemies.length; j++) {
      const a = this.enemies[i], b = this.enemies[j]; if (a.dead || b.dead || a.def.flying !== b.def.flying) continue;
      const m = (a.def.radius + b.def.radius) * 0.75, d = b.x - a.x; if (Math.abs(d) < m) { const p = (m - Math.abs(d)) * 0.5 * (d >= 0 ? 1 : -1); if (!a.def.boss) a.x -= p; if (!b.def.boss) b.x += p; }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) if (this.enemies[i].removed) { this.io.remove(this.enemies[i]); this.enemies.splice(i, 1); }
    const s = SEGMENTS[this.segIdx]; if (this.segState === 'fight') for (const e of this.enemies) if (!e.dead) e.x = Math.max(s.x0 - 1, Math.min(s.x1 + 1, e.x));
    for (let i = this.teles.length - 1; i >= 0; i--) { const t = this.teles[i]; t.t += dt; if (t.t >= t.delay) { this.teles.splice(i, 1); this.io.removeTele(t); t.fire(); } }
    for (let i = this.spores.length - 1; i >= 0; i--) {
      const p = this.spores[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; let hit = false;
      if (Math.abs(p.x - h.x) < 0.5 && p.y < 2.1 && p.y > 0.1) { this.hurtHero(8, p.x); hit = true; }
      if (hit || p.t > 2.6 || p.y < 0) { this.spores.splice(i, 1); this.io.removeSpore(p, true); }
    }
    for (let i = this.heals.length - 1; i >= 0; i--) {
      const p = this.heals[i]; p.t += dt;
      if (h.alive && Math.abs(p.x - h.x) < 0.9) { h.hp = Math.min(h.maxHp, h.hp + 35); this.io.heal(35); this.heals.splice(i, 1); this.io.removeHeal(p); } else if (p.t > 14) { this.heals.splice(i, 1); this.io.removeHeal(p); }
    }
    this.flow(dt);
    const look = h.x + h.face * 1.6, [a, b] = this.segState === 'fight' ? [s.x0, s.x1] : [this.bounds()[0] - 0.5, this.bounds()[1] + 0.5], cl = a + this.halfW, cr = b - this.halfW;
    const want = this.segState === 'gate' ? GATE_X - 2 : cl > cr ? (a + b) / 2 : Math.max(cl, Math.min(cr, look)); this.camX += (want - this.camX) * Math.min(1, real * 7);
    if (this.comboT > 0) { this.comboT -= real; if (this.comboT <= 0) this.combo = 0; }
    return dt;
  }
}
export { END_X };
