import { circleOverlap } from './logic';
import { COMBAT } from '../config/combat';

export interface PhysicsBody {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  active: boolean;
}

export interface PhysicsAdapter {
  readonly name: string;
  addBody(body: PhysicsBody): void;
  removeBody(id: string): void;
  step(dt: number): void;
  bodies(): PhysicsBody[];
}

export class SimplePhysicsAdapter implements PhysicsAdapter {
  readonly name = 'simple-fixed-step';
  private readonly fixedDelta = 1 / 60;
  private readonly maxSubsteps = 4;
  private accumulator = 0;
  private readonly bodyMap = new Map<string, PhysicsBody>();
  private readonly bodyList: PhysicsBody[] = [];

  addBody(body: PhysicsBody): void {
    if (this.bodyMap.has(body.id)) {
      return;
    }
    this.bodyMap.set(body.id, body);
    this.bodyList.push(body);
  }

  removeBody(id: string): void {
    if (!this.bodyMap.has(id)) {
      return;
    }
    this.bodyMap.delete(id);
    const index = this.bodyList.findIndex((body) => body.id === id);
    if (index >= 0) {
      this.bodyList.splice(index, 1);
    }
  }

  bodies(): PhysicsBody[] {
    return [...this.bodyList];
  }

  step(dt: number): void {
    this.accumulator += Math.min(dt, 0.25);

    let substeps = 0;
    while (this.accumulator >= this.fixedDelta && substeps < this.maxSubsteps) {
      this.substep(this.fixedDelta);
      this.accumulator -= this.fixedDelta;
      substeps += 1;
    }

    if (this.accumulator > this.fixedDelta) {
      this.accumulator = this.fixedDelta;
    }
  }

  private substep(dt: number): void {
    const bounds = COMBAT.player.bounds;
    const friction = Math.max(0, 1 - 6 * dt);

    for (const body of this.bodyList) {
      if (!body.active) {
        continue;
      }
      body.vx *= friction;
      body.vz *= friction;

      body.x += body.vx * dt;
      body.z += body.vz * dt;

      const minX = bounds.minX + body.radius;
      const maxX = bounds.maxX - body.radius;
      const minZ = bounds.minZ + body.radius;
      const maxZ = bounds.maxZ - body.radius;

      if (body.x < minX) {
        body.x = minX;
        body.vx *= -0.35;
      } else if (body.x > maxX) {
        body.x = maxX;
        body.vx *= -0.35;
      }

      if (body.z < minZ) {
        body.z = minZ;
        body.vz *= -0.35;
      } else if (body.z > maxZ) {
        body.z = maxZ;
        body.vz *= -0.35;
      }
    }

    const activeCount = this.bodyList.length;
    const separationLimit = activeCount > 400 ? 0 : activeCount;

    for (let i = 0; i < separationLimit; i += 1) {
      const a = this.bodyList[i];
      if (!a.active) {
        continue;
      }
      for (let j = i + 1; j < separationLimit; j += 1) {
        const b = this.bodyList[j];
        if (!b.active) {
          continue;
        }

        if (!circleOverlap(a, a.radius, b, b.radius)) {
          continue;
        }

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        const radiusSum = a.radius + b.radius;

        if (distance > 0.0001) {
          const push = (radiusSum - distance) * 0.5;
          const nx = dx / distance;
          const nz = dz / distance;

          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        } else {
          a.x -= 0.01;
          b.x += 0.01;
        }
      }
    }
  }
}

export class FragmentPool {
  private readonly pool: PhysicsBody[] = [];
  private nextId = 1;

  constructor(
    private readonly adapter: PhysicsAdapter,
    private readonly max = 80,
  ) {}

  spawn(x: number, z: number, count: number, speed: number): void {
    const created = Math.min(count, this.max - this.activeCount());
    for (let i = 0; i < created; i += 1) {
      const body = this.obtain(`fragment-${this.nextId++}`);
      const angle = Math.random() * Math.PI * 2;
      body.x = x;
      body.z = z;
      body.vx = Math.cos(angle) * speed;
      body.vz = Math.sin(angle) * speed;
      body.radius = 0.15;
      body.active = true;
      this.adapter.addBody(body);
    }
  }

  update(dt: number): void {
    this.adapter.step(dt);

    for (const body of this.pool) {
      if (!body.active) {
        continue;
      }
      if (Math.hypot(body.vx, body.vz) < 0.015) {
        body.active = false;
        this.adapter.removeBody(body.id);
      }
    }
  }

  private activeCount(): number {
    return this.pool.filter((body) => body.active).length;
  }

  private obtain(id: string): PhysicsBody {
    const inactive = this.pool.find((body) => !body.active);
    if (inactive) {
      inactive.id = id;
      return inactive;
    }
    const body: PhysicsBody = {
      id,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      radius: 0.15,
      active: true,
    };
    this.pool.push(body);
    return body;
  }
}
