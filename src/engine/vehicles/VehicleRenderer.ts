import { Graphics } from 'pixi.js';
import { Vehicle } from './VehicleAI';

export class VehicleRenderer {
  constructor(private g: Graphics) {}

  update(vehicles: Vehicle[], w: number, gy: number, pxOffset: number, time: number): void {
    this.g.clear();
    const wrapW = w * 2.0;
    
    for (const v of vehicles) {
      if (v.alpha < 0.01) continue;
      
      const x = ((v.x * wrapW - pxOffset) % wrapW + wrapW) % wrapW - w * 0.5;
      if (x < -200 || x > w + 200) continue;
      
      this.drawTank(x, gy, v.alpha, time);
    }
  }

  private drawTank(x: number, gy: number, alpha: number, time: number): void {
    const olive = 0x3a4a28;
    const oliveDark = 0x2a3a18;
    const metal = 0x1a1a1a;
    const s = 2.4; // MUCH LARGER scale

    // Hull (Lower)
    this.g.rect(x, gy - 12 * s, 80 * s, 14 * s).fill({ color: oliveDark, alpha });
    
    // Tracks
    this.g.rect(x - 4 * s, gy - 6 * s, 88 * s, 8 * s).fill({ color: metal, alpha });
    for(let i=0; i<6; i++) {
      const wheelBounce = Math.sin(time * 10 + i) * 0.5;
      this.g.circle(x + 8 * s + i * 14 * s, gy - 2 * s + wheelBounce, 5 * s).fill({ color: 0x000000, alpha: alpha * 0.8 });
    }

    // Hull (Upper)
    this.g.poly([
      x + 4 * s, gy - 12 * s,
      x + 76 * s, gy - 12 * s,
      x + 70 * s, gy - 22 * s,
      x + 10 * s, gy - 22 * s
    ]).fill({ color: olive, alpha });

    // Turret
    const tx = x + 40 * s;
    const ty = gy - 22 * s;
    this.g.ellipse(tx, ty, 22 * s, 11 * s).fill({ color: olive, alpha });
    this.g.rect(tx - 20 * s, ty - 4 * s, 40 * s, 8 * s).fill({ color: olive, alpha });
    
    // Hatch
    this.g.rect(tx - 6 * s, ty - 14 * s, 12 * s, 5 * s).fill({ color: oliveDark, alpha });

    // Main Gun
    const barrelLen = 55 * s;
    this.g.rect(tx + 18 * s, ty - 2 * s, barrelLen, 5 * s).fill({ color: oliveDark, alpha });
    this.g.rect(tx + 18 * s + barrelLen, ty - 3.5 * s, 5 * s, 8 * s).fill({ color: metal, alpha });

    // Red Star (detailed)
    this.g.poly([
      tx - 3 * s, ty - 3 * s,
      tx, ty - 9 * s,
      tx + 3 * s, ty - 3 * s,
      tx + 9 * s, ty,
      tx + 3 * s, ty + 3 * s,
      tx, ty + 9 * s,
      tx - 3 * s, ty + 3 * s,
      tx - 9 * s, ty
    ]).fill({ color: 0xdd2222, alpha: alpha * 0.9 });
    
    // Tank numbering (White)
    this.g.rect(x + 15 * s, gy - 10 * s, 2 * s, 4 * s).fill({ color: 0xffffff, alpha: alpha * 0.5 });
    this.g.rect(x + 19 * s, gy - 10 * s, 2 * s, 4 * s).fill({ color: 0xffffff, alpha: alpha * 0.5 });
  }
}
