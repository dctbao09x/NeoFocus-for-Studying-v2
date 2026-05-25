/**
 * VillagerAI — Lightweight cinematic behavioral system for ambient NPC actors.
 * Handles small loops, randomized timing, and event-triggered emotional actions.
 * No pathfinding; localized roaming zones only.
 */
import type { WorldState } from '../../core/WorldState';
import { seeded, lerp } from '../../core/constants';

export type VillagerType = 'farmer' | 'child' | 'elder';
export type VillagerState = 'idle' | 'walking' | 'working' | 'reunion';

export interface Villager {
  id: number;
  type: VillagerType;
  x: number; // Normalized world X (0-1.5 to allow wrapping off-screen)
  yOffset: number; // Local Y offset from ground
  state: VillagerState;
  stateTimer: number;
  seed: number;

  // Animation phases (sine-based, no loops)
  walkPhase: number;
  workPhase: number;
  breathePhase: number;

  targetX: number;
  direction: 1 | -1;
  alpha: number;
}

export class VillagerAISystem {
  private villagers: Villager[] = [];

  constructor(private worldSeed: number) {
    // Pre-allocate villagers, but keep them invisible (alpha=0) during War
    for (let i = 0; i < 5; i++) {
      const vType = i === 0 ? 'elder' : (i < 3 ? 'farmer' : 'child');
      this.villagers.push({
        id: i,
        type: vType,
        x: seeded(i * 7 + worldSeed) * 1.5,
        yOffset: seeded(i * 11) * 10 - 5, // Slight depth offset
        state: 'idle',
        stateTimer: seeded(i * 13) * 5,
        seed: seeded(i * 17),
        walkPhase: seeded(i * 19) * Math.PI * 2,
        workPhase: seeded(i * 23) * Math.PI * 2,
        breathePhase: seeded(i * 29) * Math.PI * 2,
        targetX: 0,
        direction: 1,
        alpha: 0
      });
    }
  }

  getVillagers(): Villager[] {
    return this.villagers;
  }

  triggerReunionEvent(): void {
    // Force all villagers to run towards the center and trigger reunion celebration
    for (const v of this.villagers) {
      v.state = 'walking';
      v.targetX = 0.5 + (v.seed - 0.5) * 0.2; // Move near center
      v.direction = v.targetX > v.x ? 1 : -1;
      v.stateTimer = 5; // Run for 5 seconds
    }
  }

  update(delta: number, time: number, ws: WorldState): void {
    const isPeace = ws.era === 'peace';
    const isHope = ws.era === 'hope';

    // Determine target population density based on era
    const targetDensity = isPeace ? 1.0 : (isHope ? ws.eraProgress * 0.6 : 0);

    for (let i = 0; i < this.villagers.length; i++) {
      const v = this.villagers[i];

      // Smoothly fade villagers in/out based on era progression
      const activeThreshold = i / this.villagers.length;
      const targetAlpha = targetDensity > activeThreshold ? 1 : 0;
      v.alpha = lerp(v.alpha, targetAlpha, delta * 0.01);

      if (v.alpha < 0.01) continue; // Skip updates for hidden villagers

      v.breathePhase += delta * (0.02 + v.seed * 0.01);
      v.stateTimer -= delta * 0.016;

      // State transitions
      if (v.stateTimer <= 0) {
        this.pickNewState(v, ws);
      }

      // Execute current state
      if (v.state === 'walking') {
        v.walkPhase += delta * (v.type === 'child' ? 0.15 : 0.06);
        const speed = (v.type === 'child' ? 0.002 : 0.0008) * delta;
        v.x += speed * v.direction;

        // Wrap world X
        if (v.x > 1.5) v.x = -0.5;
        if (v.x < -0.5) v.x = 1.5;

        // Stop walking when reaching target roughly
        if (Math.abs(v.x - v.targetX) < 0.05) {
          // If they were triggered by reunion, they cheer when they arrive
          if (ws.era === 'peace' || ws.eraProgress > 0.8) {
            v.state = 'reunion';
            v.stateTimer = 10 + v.seed * 5;
            v.direction = v.x > 0.5 ? -1 : 1; // Face center
          } else {
            v.state = 'idle';
            v.stateTimer = 2 + v.seed * 3;
          }
        }
      } else if (v.state === 'working') {
        // Farmers work the fields
        v.workPhase += delta * 0.08;
      }

      // Milestone Reuion Micro-event
      // If session just ended successfully and era is peace/hope, villagers might wave
      if (ws.isInBreak && v.state !== 'reunion' && v.seed > 0.5) {
        if (Math.random() < 0.005 * delta) {
          v.state = 'reunion';
          v.stateTimer = 4;
          // Face the campfire (roughly center)
          v.direction = v.x > 0.5 ? -1 : 1;
        }
      }
    }
  }

  private pickNewState(v: Villager, ws: WorldState): void {
    const r = Math.random();

    if (v.type === 'farmer') {
      if (r < 0.6) {
        v.state = 'working';
        v.stateTimer = 5 + v.seed * 10;
      } else if (r < 0.8) {
        v.state = 'walking';
        v.targetX = v.x + (v.seed > 0.5 ? 0.3 : -0.3);
        v.direction = v.targetX > v.x ? 1 : -1;
        v.stateTimer = 10; // Failsafe
      } else {
        v.state = 'idle';
        v.stateTimer = 3 + v.seed * 4;
      }
    } else if (v.type === 'child') {
      // Children run around a lot
      if (r < 0.7) {
        v.state = 'walking';
        // Children stay near farmers ideally, but we'll just keep them roaming
        v.targetX = v.x + (v.seed > 0.5 ? 0.4 : -0.4);
        v.direction = v.targetX > v.x ? 1 : -1;
        v.stateTimer = 5;
      } else {
        v.state = 'idle';
        v.stateTimer = 1 + v.seed * 2;
      }
    } else {
      // Elder stays idle mostly
      if (r < 0.2) {
        v.state = 'walking';
        v.targetX = v.x + (v.seed > 0.5 ? 0.1 : -0.1);
        v.direction = v.targetX > v.x ? 1 : -1;
        v.stateTimer = 15;
      } else {
        v.state = 'idle';
        v.stateTimer = 8 + v.seed * 10;
      }
    }
  }
}
