// Plays the whole game without a screen: node --test src/heroes/tests/
import test from 'node:test'; import assert from 'node:assert/strict';
import { Game } from '../logic.js'; import { ENEMIES, SEGMENTS, COMBO, SKILLS, HERO } from '../data.js';

function play({ seed = 1, half = 8.5, limit = 60 * 60 * 12, skill = 1 } = {}) {
  let s = seed; const old = Math.random; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const log = { seg: [], gate: [], boss: [], lose: 0, result: null, win: 0 };
  const io = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'segment') log.seg.push(a[1]); if (k === 'gate') log.gate.push(a[0]); if (k === 'bossDown') log.boss.push(a[0].kind); if (k === 'lose') { log.lose++; g.retry(); } if (k === 'win') log.win++; if (k === 'result') log.result = a[0]; } });
  const g = new Game(io); g.halfW = half; g.start(); let i = 0;
  for (; i < limit && !log.result; i++) { // a plain bot: walk to the nearest enemy, face it, attack, use what is ready
    const h = g.hero, e = g.enemies.filter((q) => !q.dead).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], inp = g.input; inp.left = inp.right = inp.attack = false;
    const danger = g.teles.find((t) => Math.abs(t.x - h.x) < t.r + 0.4); if (danger) { inp[h.x < danger.x ? 'left' : 'right'] = true; } else if (e) { const d = e.x - h.x; if (Math.abs(d) > 1.5) inp[d > 0 ? 'right' : 'left'] = true; else if (Math.sign(d) !== h.face && !h.act) inp[d > 0 ? 'right' : 'left'] = true; else inp.attack = true; if (skill && Math.abs(d) < 3) { g.skill('fire'); if (e.kind !== 'listeria') g.skill('ice'); g.skill('thunder'); g.ult(); } } else inp.right = true;
    g.update(1 / 60);
  }
  Math.random = old; return { log, g, t: i / 60 };
}
test('numbers carried over from v0.3', () => { assert.equal(HERO.hp, 220); assert.deepEqual(COMBO.map((c) => c.dmg), [15, 15, 27]); assert.deepEqual([SKILLS.fire.cd, SKILLS.ice.cd, SKILLS.thunder.cd], [4, 6, 5]); assert.equal(ENEMIES.ecoli.hp, 69); assert.equal(ENEMIES.surgical.hp, Math.round(950 * 1.25 * 1.3)); assert.equal(SEGMENTS.length, 8); });
for (const [name, o] of [['landscape phone', { seed: 7, half: 8.5 }], ['upright phone', { seed: 11, half: 3.9 }], ['desktop', { seed: 23, half: 8.5 }]]) test('start to result, ' + name, () => { const { log } = play(o); assert.ok(log.result, 'reached the result'); assert.equal(new Set(log.seg).size, 8); assert.deepEqual(log.gate, ['start', 'move', 'burst', 'done']); assert.deepEqual(log.boss, ['surgical', 'arm', 'fourarm']); assert.equal(log.win, 1); assert.ok(log.result.kills > 80); console.log(name, JSON.stringify({ ...log.result, tips: log.result.tips.length, lost: log.lose })); });
test('losing and retrying keeps the meter and refills health', () => { const { g } = play({ limit: 60 }); g.meter = 50; g.hero.inv = 0; g.hurtHero(999, g.hero.x + 1); assert.equal(g.hero.alive, false); g.retry(); assert.equal(g.hero.hp, 220); assert.equal(g.meter, 50); });
