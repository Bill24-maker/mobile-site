export const COMBAT = {
  player: {
    maxHp: 100,
    moveSpeed: 7.2,
    acceleration: 55,
    dashSpeed: 16,
    dashDuration: 0.21,
    dashCooldown: 1.15,
    attackInterval: 0.32,
    attackRange: 3.1,
    attackDamage: [12, 14, 20] as const,
    inputBufferMs: 130,
    radius: 0.55,
    bounds: { minX: -21, maxX: 21, minZ: -14, maxZ: 14 },
  },
  skills: {
    fire: { cooldown: 3.2, damage: 26 },
    ice: { cooldown: 4, damage: 20, slow: 0.5 },
    electric: { cooldown: 3.6, damage: 18, chain: 3 },
    ultimate: { cost: 100, damage: 90, radius: 9 },
  },
  energy: {
    max: 100,
    gainPerHit: 4,
    gainPerKill: 10,
  },
  enemy: {
    hp: 42,
    speed: 2.7,
    damage: 8,
    attackRange: 1.7,
    attackCooldown: 1.1,
  },
  boss: {
    hp: 620,
    speed: 2.1,
    damage: 18,
  },
  session: {
    normalSeconds: 240,
    shortSeconds: 90,
    bossAtSecondsNormal: 150,
    bossAtSecondsShort: 45,
  },
  quality: {
    tiers: {
      high: { renderScale: 1, particles: 1, shadows: true },
      medium: { renderScale: 0.75, particles: 0.6, shadows: false },
      low: { renderScale: 0.5, particles: 0.3, shadows: false },
    },
  },
} as const;
