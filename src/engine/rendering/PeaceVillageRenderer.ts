/**
 * PeaceVillageRenderer — Deeply authentic Vietnamese countryside sanctuary.
 * Handles rice fields, lotus ponds, bamboo clusters, and peaceful village life.
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { getPalette, seeded, type SkyPalette } from '../../core/constants';

export class PeaceVillageRenderer {
  private props: { x: number; type: string; seed: number }[] = [];

  constructor(private g: Graphics) {
    // Generate village-specific props
    for (let i = 0; i < 35; i++) {
      const typeSeed = seeded(i * 23);
      let type = 'grass';
      if (typeSeed > 0.88) type = 'lotus_pond';
      else if (typeSeed > 0.75) type = 'bamboo';
      else if (typeSeed > 0.60) type = 'thatched_house';
      else if (typeSeed > 0.45) type = 'paddy_stack';
      else if (typeSeed > 0.30) type = 'lantern_post';

      this.props.push({
        x: seeded(i * 11) * 4.0, // Spread out
        type,
        seed: seeded(i * 19)
      });
    }
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number, pxBase: number, dominance: number): void {
    this.g.clear();
    if (dominance <= 0.01) return;

    const palette = getPalette(ws.timeOfDay, 'peace');
    const groundY = Math.floor(height * 0.76);
    const wrapW = width * 4.0;

    // 1. Lush Green Ground (Paddy Fields)
    const paddyColor = 0x4a7a38;
    this.g.rect(0, groundY, width, height - groundY).fill({ color: paddyColor, alpha: dominance });

    // 2. Render Props
    for (const prop of this.props) {
      const x = ((prop.x * width - pxBase) % wrapW + wrapW) % wrapW - width * 0.5;
      if (x < -250 || x > width + 250) continue;

      this.drawProp(x, groundY, prop.type, prop.seed, dominance, time);
    }
  }

  private drawProp(x: number, gy: number, type: string, seed: number, alpha: number, time: number): void {
    const sAlpha = alpha * 0.8;
    switch (type) {
      case 'lotus_pond':
        this.g.ellipse(x, gy + 15, 60, 12).fill({ color: 0x2a5a6a, alpha: sAlpha });
        // Lotus flowers
        for (let i = 0; i < 3; i++) {
            const lx = x - 20 + i * 20 + Math.sin(time + i) * 5;
            this.g.circle(lx, gy + 12 + i * 2, 4).fill({ color: 0xffaacc, alpha: sAlpha });
        }
        break;
      case 'bamboo':
        const bh = 50 + seed * 40;
        for (let i = 0; i < 3; i++) {
          const bx = x - 5 + i * 5;
          const sway = Math.sin(time * 0.5 + i) * 5;
          this.g.rect(bx + sway, gy - bh, 3, bh).fill({ color: 0x2a4a1a, alpha: sAlpha });
        }
        break;
      case 'thatched_house':
        // Humble Vietnamese hut
        this.g.rect(x - 30, gy - 30, 60, 30).fill({ color: 0x8a6a4a, alpha: sAlpha }); // Walls
        this.g.poly([x - 40, gy - 30, x, gy - 55, x + 40, gy - 30]).fill({ color: 0x5a3a1a, alpha: sAlpha }); // Roof
        break;
      case 'paddy_stack':
        this.g.poly([x - 20, gy, x, gy - 25, x + 20, gy]).fill({ color: 0xbab040, alpha: sAlpha });
        break;
      case 'lantern_post':
        this.g.rect(x, gy - 40, 2, 40).fill({ color: 0x333333, alpha: sAlpha });
        const lGlow = 0.5 + Math.sin(time * 2) * 0.2;
        this.g.circle(x, gy - 40, 6).fill({ color: 0xffaa44, alpha: sAlpha * lGlow });
        break;
    }
  }
}
