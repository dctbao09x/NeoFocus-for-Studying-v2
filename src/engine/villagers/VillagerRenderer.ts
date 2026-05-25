/**
 * VillagerRenderer — renders ambient villager actors.
 * Handles lightweight sine-based pixel animations (no spritesheets).
 */
import { Graphics } from 'pixi.js';
import type { Villager } from './VillagerAI';
import { SCALE_CONSTANTS } from '../constants/SCALE_CONSTANTS';

export class VillagerRenderer {
  constructor(private g: Graphics) { }

  update(villagers: Villager[], w: number, gy: number, pxOffset: number, time: number): void {
    this.g.clear();
    const wrapW = w * 2.0; // Villagers roam over a wider area

    for (const v of villagers) {
      if (v.alpha < 0.01) continue;

      const x = ((v.x * wrapW - pxOffset) % wrapW + wrapW) % wrapW - w * 0.5;
      if (x < -50 || x > w + 50) continue;

      const baseScale = Math.max(0.72, Math.min(1.12, w / 1280));
      const y = gy + v.yOffset;
      this.drawVillager(v, x, y, time, baseScale);
    }
  }

  private drawVillager(v: Villager, x: number, y: number, time: number, baseScale: number): void {
    const dir = v.direction;
    const isWalking = v.state === 'walking';
    const isWorking = v.state === 'working';
    const isReunion = v.state === 'reunion';

    // Scale based on type (Baseline from SCALE_CONSTANTS)
    let typeScale = SCALE_CONSTANTS.HUMAN_BASELINE;
    if (v.type === 'child') typeScale = SCALE_CONSTANTS.CHILD;
    if (v.type === 'farmer') typeScale = SCALE_CONSTANTS.FARMER;
    if (v.type === 'elder') typeScale = SCALE_CONSTANTS.ELDER;

    const scale = baseScale * typeScale;
    const hScale = scale * (1 + Math.sin(v.breathePhase) * 0.02); // Breathing

    // Colors based on type
    const shirtColor = v.type === 'farmer' ? 0x5a4a38 : (v.type === 'child' ? 0x8a3a28 : 0x4a4a48);
    const skinColor = 0xc89870;
    const hatColor = 0xc8c080; // Nón lá (conical hat) color

    // Body offset for walk bounce
    const bounce = isWalking ? Math.abs(Math.sin(v.walkPhase * 2)) * 3 * scale : 0;

    // Shadow
    this.g.ellipse(x, y + 2, 8 * scale, 3 * scale).fill({ color: 0x0a0502, alpha: 0.3 * v.alpha });

    // Legs
    const legLength = 10 * scale;
    if (isWalking) {
      const stride = Math.sin(v.walkPhase) * 8 * scale;
      this.g.rect(x - 2 * scale + stride, y - legLength - bounce, 3 * scale, legLength).fill({ color: 0x2a1a10, alpha: v.alpha });
      this.g.rect(x + 1 * scale - stride, y - legLength - bounce, 3 * scale, legLength).fill({ color: 0x1a0a05, alpha: v.alpha });
    } else if (isWorking) {
      // Bending down legs spread
      this.g.rect(x - 4 * scale, y - legLength * 0.8, 3 * scale, legLength * 0.8).fill({ color: 0x2a1a10, alpha: v.alpha });
      this.g.rect(x + 2 * scale, y - legLength * 0.8, 3 * scale, legLength * 0.8).fill({ color: 0x1a0a05, alpha: v.alpha });
    } else {
      // Idle standing
      this.g.rect(x - 2 * scale, y - legLength, 3 * scale, legLength).fill({ color: 0x2a1a10, alpha: v.alpha });
      this.g.rect(x + 1 * scale, y - legLength, 3 * scale, legLength).fill({ color: 0x1a0a05, alpha: v.alpha });
    }

    // Torso
    const torsoY = y - legLength - 14 * hScale - bounce;
    if (isWorking) {
      // Bent over
      const workBob = Math.sin(v.workPhase) * 2;
      this.g.rect(x - 6 * scale * dir, torsoY + 4 + workBob, 12 * scale, 10 * scale).fill({ color: shirtColor, alpha: v.alpha });
      // Head looking down
      this.g.rect(x - 10 * scale * dir, torsoY + 6 + workBob, 8 * scale, 8 * scale).fill({ color: skinColor, alpha: v.alpha });
      // Nón lá (conical hat) tilted forward
      this.g.poly([
        x - 4 * scale * dir, torsoY + 4 + workBob,
        x - 14 * scale * dir, torsoY + 12 + workBob,
        x - 10 * scale * dir, torsoY + 2 + workBob
      ]).fill({ color: hatColor, alpha: v.alpha });
    } else {
      // Upright torso
      this.g.rect(x - 5 * scale, torsoY, 10 * scale, 14 * hScale).fill({ color: shirtColor, alpha: v.alpha });

      // Arms
      if (isWalking) {
        const armSwing = Math.sin(v.walkPhase) * 6 * scale;
        this.g.rect(x - 2 * scale - armSwing, torsoY + 2 * scale, 4 * scale, 10 * scale).fill({ color: shirtColor, alpha: v.alpha });

        // Elder carrying flowers
        if (v.type === 'elder') {
          this.g.rect(x + 2 * scale, torsoY + 6 * scale, 6 * scale, 4 * scale).fill({ color: 0x52d97a, alpha: v.alpha });
          this.g.rect(x + 4 * scale, torsoY + 4 * scale, 3 * scale, 3 * scale).fill({ color: 0xff8fab, alpha: v.alpha });
          this.g.rect(x + 6 * scale, torsoY + 6 * scale, 3 * scale, 3 * scale).fill({ color: 0xffd166, alpha: v.alpha });
        }
      } else if (isReunion) {
        // Waving and Cheering
        const wave = Math.sin(time * 12) * 4 * scale;
        this.g.rect(x + 4 * scale * dir, torsoY - 8 * scale + wave, 4 * scale, 10 * scale).fill({ color: skinColor, alpha: v.alpha });

        // Child waving flag
        if (v.type === 'child') {
          const flagX = x + 8 * scale * dir;
          const flagY = torsoY - 12 * scale + wave;
          // Pole
          this.g.rect(flagX, flagY, 1 * scale, 10 * scale).fill({ color: 0x3a2a18, alpha: v.alpha });
          // Flag
          const flagWave = Math.sin(time * 20) * 2;
          this.g.poly([
            flagX, flagY,
            flagX + 8 * scale * dir, flagY + flagWave,
            flagX + 8 * scale * dir, flagY + 5 * scale + flagWave,
            flagX, flagY + 5 * scale
          ]).fill({ color: 0xdd2222, alpha: v.alpha });
          this.g.rect(flagX + 2 * scale * dir, flagY + 2 * scale + flagWave * 0.5, 2 * scale, 2 * scale).fill({ color: 0xffdd00, alpha: v.alpha });
        }

        // Elder offering flowers
        if (v.type === 'elder') {
          this.g.rect(x + 8 * scale * dir, torsoY - 2 * scale + wave * 0.5, 6 * scale, 4 * scale).fill({ color: 0x52d97a, alpha: v.alpha });
          this.g.rect(x + 10 * scale * dir, torsoY - 4 * scale + wave * 0.5, 3 * scale, 3 * scale).fill({ color: 0xff8fab, alpha: v.alpha });
        }

        this.g.rect(x - 2 * scale, torsoY + 2 * scale, 4 * scale, 10 * scale).fill({ color: shirtColor, alpha: v.alpha });
      } else {
        // Idle arms
        this.g.rect(x - 2 * scale, torsoY + 2 * scale, 4 * scale, 10 * scale).fill({ color: shirtColor, alpha: v.alpha });
      }

      // Head
      this.g.rect(x - 4 * scale + (isWalking ? dir * 1 : 0), torsoY - 8 * scale, 8 * scale, 8 * scale).fill({ color: skinColor, alpha: v.alpha });

      // Nón lá (conical hat) on top
      if (v.type === 'farmer') {
        this.g.poly([
          x, torsoY - 12 * scale,
          x - 8 * scale, torsoY - 6 * scale,
          x + 8 * scale, torsoY - 6 * scale
        ]).fill({ color: hatColor, alpha: v.alpha });
      } else if (v.type === 'elder') {
        // Simple hair / bare head
        this.g.rect(x - 4 * scale, torsoY - 9 * scale, 8 * scale, 2 * scale).fill({ color: 0x888888, alpha: v.alpha });
      }
    }
  }
}
