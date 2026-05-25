/**
 * WarEnvironmentRenderer — Cold, devastated wartime landscape.
 * Handles trenches, smoke, battlefield props, scorched earth, and military ambience.
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { getPalette, seeded, type SkyPalette } from '../../core/constants';

export class WarEnvironmentRenderer {
  private props: { x: number; type: string; seed: number }[] = [];

  constructor(private g: Graphics) {
    // Generate war-specific props
    for (let i = 0; i < 40; i++) {
      const typeSeed = seeded(i * 17);
      let type = 'grass_burnt';
      if (typeSeed > 0.85) type = 'trench';
      else if (typeSeed > 0.70) type = 'sandbags';
      else if (typeSeed > 0.55) type = 'barbed_wire';
      else if (typeSeed > 0.40) type = 'debris';
      else if (typeSeed > 0.25) type = 'burnt_tree';

      this.props.push({
        x: seeded(i * 9) * 4.0, // Spread out
        type,
        seed: seeded(i * 13)
      });
    }
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number, pxBase: number, dominance: number): void {
    this.g.clear();
    if (dominance <= 0) return;

    const palette = getPalette(ws.timeOfDay, 'war');
    const groundY = Math.floor(height * 0.78);
    const wrapW = width * 4.0;

    // 1. Scorched Ground
    const mudColor = 0x1a0e05;
    this.g.rect(0, groundY, width, height - groundY).fill({ color: mudColor, alpha: dominance });

    // 2. Ground Texture (Craters & Debris)
    for (let x = -50; x < width + 50; x += 50) {
      const worldX = x + pxBase;
      const seed = Math.floor(worldX / 50);
      if (seeded(seed * 13) > 0.8) {
        this.g.ellipse(x, groundY + 12, 40, 8).fill({ color: 0x000000, alpha: 0.4 * dominance });
      }
    }

    // 3. Render Props
    for (const prop of this.props) {
      const x = ((prop.x * width - pxBase) % wrapW + wrapW) % wrapW - width * 0.5;
      if (x < -200 || x > width + 200) continue;

      this.drawProp(x, groundY, prop.type, prop.seed, dominance, time);
    }
  }

  private drawProp(x: number, gy: number, type: string, seed: number, alpha: number, time: number): void {
    switch (type) {
      case 'trench':
        this.g.rect(x - 40, gy, 80, 20).fill({ color: 0x0a0500, alpha });
        this.g.rect(x - 45, gy - 5, 90, 5).fill({ color: 0x2a1a10, alpha: alpha * 0.8 });
        break;
      case 'sandbags':
        for (let i = 0; i < 3; i++) {
          this.g.rect(x - 15 + i * 10, gy - 12, 12, 8).fill({ color: 0x4a3a28, alpha });
          this.g.rect(x - 10 + i * 10, gy - 20, 12, 8).fill({ color: 0x3a2a18, alpha });
        }
        break;
      case 'barbed_wire':
        const wireH = 15;
        this.g.rect(x, gy - wireH, 2, wireH).fill({ color: 0x1a1a1a, alpha });
        for (let i = 0; i < 4; i++) {
          const wx = x + Math.sin(time * 2 + i) * 10;
          this.g.circle(wx, gy - 5 - i * 3, 2).stroke({ color: 0x333333, width: 1, alpha });
        }
        break;
      case 'burnt_tree':
        const th = 40 + seed * 30;
        this.g.rect(x - 3, gy - th, 6, th).fill({ color: 0x110500, alpha });
        if (seed > 0.5) {
            this.g.rect(x - 15, gy - th * 0.6, 12, 3).fill({ color: 0x110500, alpha: alpha * 0.7 });
        }
        break;
      case 'debris':
        this.g.rect(x - 10, gy - 4, 20, 6).fill({ color: 0x2a1a10, alpha });
        break;
    }
  }
}
