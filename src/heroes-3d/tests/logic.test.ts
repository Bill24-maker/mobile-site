import { describe, it, expect } from 'vitest';
import {
  clamp,
  lerp,
  distance2,
  normalize2,
  Cooldown,
  EnergyMeter,
  ComboTracker,
  damageForAttack,
  circleOverlap,
  resolveCircleBounds,
  dashStep,
  qualityForFrame,
  SessionClock,
  validateAssetManifest,
  isRelativePwaPath,
  frameStats,
} from '../src/game/logic';
import { COMBAT } from '../src/config/combat';

describe('clamp and lerp', () => {
  it('clamps a value inside or outside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it('lerps between two numbers', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(1, 5, 0)).toBe(1);
    expect(lerp(1, 5, 1)).toBe(5);
  });
});

describe('distance2 and normalize2', () => {
  it('returns squared distance', () => {
    expect(distance2({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(25);
  });

  it('normalizes vectors', () => {
    const normalized = normalize2({ x: 3, z: 4 });
    expect(normalized.x).toBeCloseTo(0.6);
    expect(normalized.z).toBeCloseTo(0.8);
  });

  it('returns zero for zero vector', () => {
    expect(normalize2({ x: 0, z: 0 })).toEqual({ x: 0, z: 0 });
  });
});

describe('Cooldown', () => {
  it('starts ready and trigger sets it to cooldown', () => {
    const cooldown = new Cooldown(1.5);
    expect(cooldown.ready).toBe(true);
    expect(cooldown.trigger()).toBe(true);
    expect(cooldown.ready).toBe(false);
    expect(cooldown.remaining).toBeCloseTo(1.5);
  });

  it('cannot trigger while not ready and update decrements', () => {
    const cooldown = new Cooldown(1);
    cooldown.trigger();
    expect(cooldown.trigger()).toBe(false);
    cooldown.update(0.6);
    expect(cooldown.remaining).toBeCloseTo(0.4);
    cooldown.update(0.4);
    expect(cooldown.ready).toBe(true);
  });
});

describe('EnergyMeter', () => {
  it('adds energy and caps at max', () => {
    const energy = new EnergyMeter(100);
    energy.add(70);
    expect(energy.value).toBe(70);
    energy.add(50);
    expect(energy.value).toBe(100);
  });

  it('spends only when enough energy', () => {
    const energy = new EnergyMeter(100);
    energy.add(50);
    expect(energy.spend(30)).toBe(true);
    expect(energy.value).toBe(20);
    expect(energy.spend(21)).toBe(false);
    expect(energy.full).toBe(false);
  });
});

describe('ComboTracker', () => {
  it('increments count and tracks best', () => {
    const combo = new ComboTracker(1);
    combo.hit();
    combo.hit();
    combo.hit();
    expect(combo.count).toBe(3);
    expect(combo.best).toBe(3);
  });

  it('expires after window', () => {
    const combo = new ComboTracker(0.5);
    combo.hit();
    combo.update(0.26);
    expect(combo.count).toBe(1);
    combo.update(0.25);
    expect(combo.count).toBe(0);
  });
});

describe('damageForAttack', () => {
  it('returns correct damage steps', () => {
    expect(damageForAttack(0)).toBe(COMBAT.player.attackDamage[0]);
    expect(damageForAttack(1)).toBe(COMBAT.player.attackDamage[1]);
    expect(damageForAttack(2)).toBe(COMBAT.player.attackDamage[2]);
  });

  it('clamps out-of-range steps', () => {
    expect(damageForAttack(-3)).toBe(COMBAT.player.attackDamage[0]);
    expect(damageForAttack(9)).toBe(COMBAT.player.attackDamage[2]);
  });
});

describe('circleOverlap and bounds', () => {
  it('detects overlapping circles', () => {
    expect(
      circleOverlap({ x: 0, z: 0 }, 1, { x: 1.5, z: 0 }, 1),
    ).toBe(true);
    expect(
      circleOverlap({ x: 0, z: 0 }, 1, { x: 2.5, z: 0 }, 1),
    ).toBe(false);
  });

  it('resolves circle bounds', () => {
    const pos = resolveCircleBounds({ x: 100, z: -100 }, 1, {
      minX: -5,
      maxX: 5,
      minZ: -5,
      maxZ: 5,
    });
    expect(pos.x).toBe(4);
    expect(pos.z).toBe(-4);
  });

  it('dash step cannot cross bounds', () => {
    const pos = dashStep(
      { x: 20, z: 0 },
      { x: 1, z: 0 },
      1,
      COMBAT.player.bounds,
    );
    expect(pos.x).toBeLessThanOrEqual(COMBAT.player.bounds.maxX - COMBAT.player.radius);
  });
});

describe('qualityForFrame', () => {
  it('medium moves to high when fast', () => {
    expect(qualityForFrame(15, 'medium')).toBe('high');
  });

  it('medium moves to low when slow', () => {
    expect(qualityForFrame(35, 'medium')).toBe('low');
  });

  it('applies hysteresis for high to medium', () => {
    expect(qualityForFrame(24, 'high')).toBe('medium');
    expect(qualityForFrame(20, 'high')).toBe('high');
  });

  it('applies hysteresis for low to medium', () => {
    expect(qualityForFrame(23, 'low')).toBe('medium');
    expect(qualityForFrame(28, 'low')).toBe('low');
  });
});

describe('SessionClock', () => {
  it('starts in playing phase and moves to boss', () => {
    const clock = new SessionClock(240, 150);
    expect(clock.phase).toBe('playing');
    clock.update(149, false);
    expect(clock.phase).toBe('playing');
    clock.update(1, false);
    expect(clock.phase).toBe('boss');
  });

  it('does not update while paused', () => {
    const clock = new SessionClock(100, 50);
    clock.update(10, true);
    expect(clock.elapsed).toBe(0);
  });

  it('finish victory sets phase', () => {
    const clock = new SessionClock(100, 50);
    clock.finish(true);
    expect(clock.phase).toBe('victory');
    expect(clock.finished).toBe(true);
  });

  it('ends in defeat when duration is reached', () => {
    const clock = new SessionClock(10, 5);
    clock.update(10, false);
    expect(clock.phase).toBe('defeat');
  });
});

describe('validateAssetManifest', () => {
  it('detects duplicate ids and paths', () => {
    const errors = validateAssetManifest([
      {
        id: 'A',
        path: './a.webp',
        license: 'x',
        status: 'use',
      },
      {
        id: 'A',
        path: './a.webp',
        license: 'x',
        status: 'use',
      },
    ]);
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });

  it('detects missing license and status', () => {
    const errors = validateAssetManifest([
      { id: 'B', path: './b.webp', license: '', status: '' },
    ]);
    expect(errors.join()).toContain('missing license');
    expect(errors.join()).toContain('missing status');
  });
});

describe('isRelativePwaPath', () => {
  it('accepts safe ./ paths', () => {
    expect(isRelativePwaPath('./index.html')).toBe(true);
    expect(isRelativePwaPath('./icon.svg')).toBe(true);
  });

  it('rejects absolute, remote and escaping paths', () => {
    expect(isRelativePwaPath('/assets/a.js')).toBe(false);
    expect(isRelativePwaPath('https://cdn/a.js')).toBe(false);
    expect(isRelativePwaPath('./../escape.js')).toBe(false);
    expect(isRelativePwaPath('../escape.js')).toBe(false);
  });
});

describe('frameStats', () => {
  it('computes average fps and p95', () => {
    const stats = frameStats([16.7, 16.7, 50, 50]);
    expect(stats.averageFps).toBeCloseTo(1000 / 33.35, 1);
    expect(stats.p95FrameMs).toBe(50);
    expect(stats.longFrameRatio).toBe(0.5);
  });

  it('handles empty input', () => {
    const stats = frameStats([]);
    expect(stats.averageFps).toBe(0);
    expect(stats.p95FrameMs).toBe(0);
    expect(stats.longFrameRatio).toBe(0);
  });
});
