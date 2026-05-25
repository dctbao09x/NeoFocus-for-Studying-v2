/**
 * ParticleSystem — era-aware ambient particle effects.
 * War: drifting smoke wisps, ember glow particles.
 * Recovery: gentle rain mist, fading smoke.
 * Hope: fireflies, gentle light motes.
 * Peace: flower petals, celebration confetti, fireflies.
 */
import { Graphics } from 'pixi.js';
import type { WorldState, ParticleEntity, WorldEvent } from '../../core/WorldState';
import { ParticlePool } from './ParticlePool';
import { seeded, clamp } from '../../core/constants';

export class ParticleSystem {
  private pool: ParticlePool;
  private emitTimer = 0;
  private celebrationTimer = 0;
  private lastEra: string = '';

  constructor(container: Graphics) {
    this.pool = new ParticlePool(container);
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number, events: WorldEvent[]): void {
    // Handle events
    for (const ev of events) {
      if (ev === 'SESSION_COMPLETED' || ev === 'ERA_TRANSITION') {
        this.celebrationTimer = 120; // 2 seconds
      }
    }

    // Celebration burst
    if (this.celebrationTimer > 0) {
      this.celebrationTimer -= delta;
      if (this.celebrationTimer % 4 < delta) {
        this.emitCelebration(width, height, ws);
      }
    }

    // Ambient emission
    this.emitTimer += delta;
    const emitRate = this.getEmitRate(ws);
    if (this.emitTimer >= emitRate) {
      this.emitTimer = 0;
      this.emitAmbient(ws, width, height, time);
    }

    // Update active particles
    const groundY = height * 0.76;
    for (const p of this.pool.activeEntities) {
      p.lifetime += delta;
      if (p.lifetime >= p.maxLifetime || p.position.y > height + 10 || p.position.y < -20) {
        this.pool.release(p.id);
        continue;
      }

      p.position.x += p.velocity.x * delta;
      p.position.y += p.velocity.y * delta;
      p.phase += delta * 0.1;

      // Fade in/out
      const lifeRatio = p.lifetime / p.maxLifetime;
      const fadeIn = Math.min(1, lifeRatio * 6);
      const fadeOut = lifeRatio > 0.6 ? Math.max(0, 1 - (lifeRatio - 0.6) / 0.4) : 1;
      p.alpha = fadeIn * fadeOut;

      // Wind drift
      p.velocity.x += Math.sin(time * 0.5 + p.phase) * 0.005;

      // Render
      const gfx = this.pool.getGraphics(p.id);
      if (!gfx) continue;
      gfx.clear();

      if (p.alpha < 0.02) continue;

      // Ember-like particles flutter
      if (p.animationState === 'ember') {
        const flutter = Math.sin(p.phase * 3) * 2;
        gfx.rect(Math.round(p.position.x + flutter), Math.round(p.position.y), p.size, p.size)
          .fill({ color: p.color, alpha: p.alpha * 0.7 });
      } else if (p.animationState === 'smoke') {
        const sz = p.size + p.lifetime * 0.03;
        gfx.rect(Math.round(p.position.x), Math.round(p.position.y), sz, sz)
          .fill({ color: p.color, alpha: p.alpha * 0.3 });
      } else if (p.animationState === 'petal') {
        const tilt = Math.sin(p.phase * 2) > 0 ? 1 : -1;
        gfx.rect(Math.round(p.position.x), Math.round(p.position.y), p.size, p.size)
          .fill({ color: p.color, alpha: p.alpha * 0.6 });
        gfx.rect(Math.round(p.position.x + tilt * p.size), Math.round(p.position.y + p.size), p.size, p.size)
          .fill({ color: p.color, alpha: p.alpha * 0.4 });
      } else if (p.animationState === 'firefly') {
        const pulse = (Math.sin(time * 4 + p.phase * 3) + 1) * 0.5;
        gfx.rect(Math.round(p.position.x), Math.round(p.position.y), p.size, p.size)
          .fill({ color: p.color, alpha: p.alpha * pulse * 0.7 });
      } else {
        gfx.rect(Math.round(p.position.x), Math.round(p.position.y), p.size, p.size)
          .fill({ color: p.color, alpha: p.alpha * 0.5 });
      }
    }
  }

  private getEmitRate(ws: WorldState): number {
    if (ws.era === 'war') return ws.isInFocus ? 6 : 12;
    if (ws.era === 'recovery') return 18;
    if (ws.era === 'hope') return ws.isInBreak ? 20 : 14;
    return ws.isInBreak ? 22 : 16;
  }

  private emitAmbient(ws: WorldState, width: number, height: number, time: number): void {
    const slot = this.pool.acquire();
    if (!slot) return;
    const { entity: p } = slot;

    if (ws.era === 'war') {
      if (Math.random() < 0.6) {
        // Ember
        p.position.x = Math.random() * width;
        p.position.y = height * 0.7 + Math.random() * height * 0.15;
        p.velocity.x = (Math.random() - 0.5) * 0.5;
        p.velocity.y = -(0.3 + Math.random() * 0.5);
        p.color = Math.random() < 0.5 ? 0xff6030 : 0xff8a3a;
        p.size = 2 + Math.floor(Math.random() * 2);
        p.maxLifetime = 80 + Math.floor(Math.random() * 60);
        p.animationState = 'ember';
      } else {
        // Smoke wisp
        p.position.x = Math.random() * width;
        p.position.y = height * 0.5 + Math.random() * height * 0.3;
        p.velocity.x = (Math.random() - 0.3) * 0.3;
        p.velocity.y = -(0.1 + Math.random() * 0.2);
        p.color = 0x5a4a38;
        p.size = 4 + Math.floor(Math.random() * 4);
        p.maxLifetime = 120 + Math.floor(Math.random() * 80);
        p.animationState = 'smoke';
      }
    } else if (ws.era === 'recovery') {
      // Light mist particles
      p.position.x = Math.random() * width;
      p.position.y = Math.random() * height * 0.7;
      p.velocity.x = (Math.random() - 0.5) * 0.2;
      p.velocity.y = -(0.05 + Math.random() * 0.1);
      p.color = 0xa8c8e0;
      p.size = 2;
      p.maxLifetime = 100 + Math.floor(Math.random() * 60);
      p.animationState = 'idle';
    } else {
      // Hope/Peace: fireflies and petals
      if (Math.random() < 0.4) {
        // Firefly
        p.position.x = Math.random() * width;
        p.position.y = height * 0.3 + Math.random() * height * 0.4;
        p.velocity.x = (Math.random() - 0.5) * 0.3;
        p.velocity.y = (Math.random() - 0.5) * 0.2;
        p.color = ws.era === 'peace' ? 0xf8d878 : 0xa8e8a0;
        p.size = 2;
        p.maxLifetime = 150 + Math.floor(Math.random() * 100);
        p.animationState = 'firefly';
      } else {
        // Petal
        const petalColors = [0xff8fab, 0xffd166, 0xf9a8d4, 0x86efac];
        p.position.x = Math.random() * width;
        p.position.y = -5;
        p.velocity.x = (Math.random() - 0.5) * 0.4;
        p.velocity.y = 0.2 + Math.random() * 0.3;
        p.color = petalColors[Math.floor(Math.random() * petalColors.length)];
        p.size = 2 + Math.floor(Math.random() * 2);
        p.maxLifetime = 180 + Math.floor(Math.random() * 120);
        p.animationState = 'petal';
      }
    }

    p.phase = Math.random() * Math.PI * 2;
    p.lifetime = 0;
    p.alpha = 0;
  }

  private emitCelebration(width: number, height: number, ws: WorldState): void {
    for (let i = 0; i < 3; i++) {
      const slot = this.pool.acquire();
      if (!slot) break;
      const { entity: p } = slot;

      p.position.x = width * 0.3 + Math.random() * width * 0.4;
      p.position.y = height * 0.5 + Math.random() * height * 0.2;
      p.velocity.x = (Math.random() - 0.5) * 1.5;
      p.velocity.y = -(1 + Math.random() * 1.5);

      if (ws.era === 'peace' || ws.era === 'hope') {
        // Warm celebration
        const colors = [0xffdd00, 0xcc2222, 0xf8d878, 0xff8fab];
        p.color = colors[Math.floor(Math.random() * colors.length)];
      } else {
        // Ember celebration
        p.color = Math.random() < 0.5 ? 0xffd166 : 0xff8a3a;
      }

      p.size = 3 + Math.floor(Math.random() * 3);
      p.maxLifetime = 60 + Math.floor(Math.random() * 40);
      p.phase = Math.random() * Math.PI * 2;
      p.lifetime = 0;
      p.alpha = 0;
      p.animationState = 'ember';
    }
  }

  destroy(): void {
    this.pool.destroy();
  }
}
