import { COMBAT } from '../config/combat';

export type Vec2 = {
  x: number;
  z: number;
};

export type QualityTier = 'high' | 'medium' | 'low';
export type SessionPhase = 'playing' | 'boss' | 'victory' | 'defeat';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function distance2(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return dx * dx + dz * dz;
}

export function normalize2(v: Vec2): Vec2 {
  const length = Math.hypot(v.x, v.z);
  if (length < 0.0001) {
    return { x: 0, z: 0 };
  }
  return { x: v.x / length, z: v.z / length };
}

export class Cooldown {
  private _remaining: number;

  constructor(public readonly duration: number) {
    this._remaining = 0;
  }

  get remaining(): number {
    return this._remaining;
  }

  get ready(): boolean {
    return this._remaining <= 0;
  }

  trigger(): boolean {
    if (!this.ready) {
      return false;
    }
    this._remaining = this.duration;
    return true;
  }

  update(dt: number): void {
    if (this._remaining > 0) {
      this._remaining = Math.max(0, this._remaining - dt);
    }
  }
}

export class EnergyMeter {
  private _value: number;

  constructor(public readonly max: number) {
    this._value = 0;
  }

  get value(): number {
    return this._value;
  }

  get full(): boolean {
    return this._value >= this.max;
  }

  add(amount: number): number {
    if (amount <= 0) {
      return this._value;
    }
    this._value = Math.min(this.max, this._value + amount);
    return this._value;
  }

  spend(amount: number): boolean {
    if (amount < 0 || this._value < amount) {
      return false;
    }
    this._value -= amount;
    return true;
  }
}

export class ComboTracker {
  count = 0;
  best = 0;
  private timer = 0;
  readonly window: number;

  constructor(window = 2.5) {
    this.window = window;
  }

  hit(): void {
    this.count += 1;
    this.timer = this.window;
    this.best = Math.max(this.best, this.count);
  }

  update(dt: number): void {
    if (this.timer <= 0) {
      return;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.count = 0;
    }
  }

  reset(): void {
    this.count = 0;
    this.timer = 0;
  }
}

export function damageForAttack(step: number): number {
  const damageTable = COMBAT.player.attackDamage;
  const index = clamp(Math.round(step), 0, damageTable.length - 1);
  return damageTable[index];
}

export function circleOverlap(
  a: Vec2,
  ar: number,
  b: Vec2,
  br: number,
): boolean {
  const radiusSum = ar + br;
  return distance2(a, b) <= radiusSum * radiusSum;
}

export function resolveCircleBounds(
  pos: Vec2,
  radius: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
): Vec2 {
  const minX = bounds.minX + radius;
  const maxX = bounds.maxX - radius;
  const minZ = bounds.minZ + radius;
  const maxZ = bounds.maxZ - radius;

  const x =
    maxX > minX
      ? clamp(pos.x, minX, maxX)
      : (bounds.minX + bounds.maxX) / 2;
  const z =
    maxZ > minZ
      ? clamp(pos.z, minZ, maxZ)
      : (bounds.minZ + bounds.maxZ) / 2;

  return { x, z };
}

export function dashStep(
  pos: Vec2,
  dir: Vec2,
  dt: number,
  bounds = COMBAT.player.bounds,
): Vec2 {
  const normalized = normalize2(dir);
  const candidate: Vec2 = {
    x: pos.x + normalized.x * COMBAT.player.dashSpeed * dt,
    z: pos.z + normalized.z * COMBAT.player.dashSpeed * dt,
  };
  return resolveCircleBounds(candidate, COMBAT.player.radius, bounds);
}

export function qualityForFrame(
  avgFrameMs: number,
  current: QualityTier,
): QualityTier {
  const highToMedium = 22;
  const mediumToHigh = 16;
  const mediumToLow = 30;
  const lowToMedium = 24;

  if (current === 'high' && avgFrameMs > highToMedium) {
    return 'medium';
  }
  if (current === 'medium' && avgFrameMs < mediumToHigh) {
    return 'high';
  }
  if (current === 'medium' && avgFrameMs > mediumToLow) {
    return 'low';
  }
  if (current === 'low' && avgFrameMs < lowToMedium) {
    return 'medium';
  }

  if (avgFrameMs < mediumToHigh) {
    return 'high';
  }
  if (avgFrameMs > mediumToLow) {
    return 'low';
  }
  return current;
}

export class SessionClock {
  private _elapsed = 0;
  private _finished = false;
  private _win = false;

  constructor(
    public readonly duration: number,
    public readonly bossAt: number,
  ) {}

  get elapsed(): number {
    return this._elapsed;
  }

  get remaining(): number {
    return Math.max(0, this.duration - this._elapsed);
  }

  get finished(): boolean {
    return this._finished;
  }

  get phase(): SessionPhase {
    if (this._finished) {
      return this._win ? 'victory' : 'defeat';
    }
    if (this._elapsed >= this.bossAt) {
      return 'boss';
    }
    return 'playing';
  }

  update(dt: number, paused: boolean): void {
    if (paused || this._finished) {
      return;
    }
    this._elapsed = Math.min(this.duration, this._elapsed + dt);
    if (this._elapsed >= this.duration) {
      this._finished = true;
      this._win = false;
    }
  }

  finish(win: boolean): void {
    if (this._finished) {
      return;
    }
    this._finished = true;
    this._win = win;
  }
}

export function validateAssetManifest(
  items: Array<{
    id: string;
    path: string;
    license: string;
    status: string;
    usage?: string;
    notes?: string;
  }>,
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const paths = new Set<string>();

  for (const item of items) {
    const id = item.id?.trim();
    const path = item.path?.trim();

    if (!id) {
      errors.push(`Asset entry missing id.`);
      continue;
    }
    if (!path) {
      errors.push(`${id}: missing path.`);
      continue;
    }
    if (!item.license?.trim()) {
      errors.push(`${id}: missing license.`);
    }
    if (!item.status?.trim()) {
      errors.push(`${id}: missing status.`);
    }

    if (ids.has(id)) {
      errors.push(`${id}: duplicate id.`);
    }
    if (paths.has(path)) {
      errors.push(`${id}: duplicate path ${path}.`);
    }
    ids.add(id);
    paths.add(path);
  }

  return errors;
}

export function isRelativePwaPath(path: string): boolean {
  if (!path.startsWith('./')) {
    return false;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(path)) {
    return false;
  }
  if (/^\/\//.test(path)) {
    return false;
  }
  const segments = path.split('/');
  return !segments.includes('..');
}

export function frameStats(frameTimes: number[]): {
  averageFps: number;
  p95FrameMs: number;
  longFrameRatio: number;
} {
  if (frameTimes.length === 0) {
    return { averageFps: 0, p95FrameMs: 0, longFrameRatio: 0 };
  }

  const sorted = [...frameTimes].sort((a, b) => a - b);
  const sum = frameTimes.reduce((acc, value) => acc + value, 0);
  const avgFrameMs = sum / frameTimes.length;
  const averageFps = avgFrameMs > 0 ? 1000 / avgFrameMs : 0;
  const p95Index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
  const p95FrameMs = sorted[p95Index];
  const longFrameRatio =
    frameTimes.filter((ms) => ms > 33.33).length / frameTimes.length;

  return { averageFps, p95FrameMs, longFrameRatio };
}
