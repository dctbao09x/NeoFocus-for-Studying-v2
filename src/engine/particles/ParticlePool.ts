/**
 * ParticlePool — pre-allocated pool of PIXI Graphics objects.
 * Avoids runtime allocation; particles are recycled rather than created/destroyed.
 */

import { Graphics } from 'pixi.js';
import type { ParticleEntity } from '../../core/WorldState';
import { PARTICLE_POOL_SIZE } from '../../core/constants';

let _uid = 0;

export class ParticlePool {
  private pool: ParticleEntity[] = [];
  private graphics: Graphics[] = [];
  private active: Set<string> = new Set();

  constructor(private container: Graphics) {
    this.allocate();
  }

  private allocate(): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const g = new Graphics();
      g.visible = false;
      this.container.addChild(g);
      this.graphics.push(g);

      this.pool.push({
        id: `p_${_uid++}`,
        position: { x: 0, y: 0 },
        velocity: { x: 0, y: 0 },
        animationState: 'idle',
        phase: 0,
        alive: false,
        size: 3,
        color: 0xffffff,
        alpha: 1,
        lifetime: 0,
        maxLifetime: 60,
      });
    }
  }

  /** Acquire an available particle from the pool. Returns null if pool exhausted. */
  acquire(): { entity: ParticleEntity; gfx: Graphics } | null {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].alive) {
        this.pool[i].alive = true;
        this.pool[i].lifetime = 0;
        this.graphics[i].visible = true;
        this.active.add(this.pool[i].id);
        return { entity: this.pool[i], gfx: this.graphics[i] };
      }
    }
    return null; // Pool exhausted — silently skip
  }

  /** Return a particle to the pool. */
  release(id: string): void {
    const idx = this.pool.findIndex((p) => p.id === id);
    if (idx === -1) return;
    this.pool[idx].alive = false;
    this.graphics[idx].visible = false;
    this.graphics[idx].clear();
    this.active.delete(id);
  }

  get activeEntities(): ParticleEntity[] {
    return this.pool.filter((p) => p.alive);
  }

  getGraphics(id: string): Graphics | undefined {
    const idx = this.pool.findIndex((p) => p.id === id);
    return idx !== -1 ? this.graphics[idx] : undefined;
  }

  /** Release all active particles (e.g. on weather change). */
  releaseAll(): void {
    for (const p of this.pool) {
      if (p.alive) this.release(p.id);
    }
  }

  destroy(): void {
    for (const g of this.graphics) {
      g.destroy();
    }
    this.pool = [];
    this.graphics = [];
    this.active.clear();
  }
}
