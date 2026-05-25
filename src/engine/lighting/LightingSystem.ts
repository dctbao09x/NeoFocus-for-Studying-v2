/**
 * LightingSystem — volumetric lighting and atmospheric gradients.
 * Wave 3: Volumetric god rays, atmospheric scattering, ground shadow gradients,
 * fire-light interaction, and radial vignette.
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { clamp, seeded } from '../../core/constants';

export class LightingSystem {
  private rayPhase = 0;

  constructor(private g: Graphics) { }

  update(delta: number, time: number, ws: WorldState, width: number, height: number): void {
    this.g.clear();
    this.rayPhase += delta * 0.01;

    // Atmospheric scattering (gradient from horizon upward)
    this.drawAtmosphericScattering(width, height, ws);

    // Volumetric God Rays interacting with Fog
    if (ws.isInFocus && ws.era !== 'war') {
      this.drawGodRays(width, height, time, ws);
    } else if (ws.era === 'war') {
      // Harsh, dim moonlight scattering through smoke in war
      this.drawWarScattering(width, height, time, ws);
    }

    // Soft foreground framing shadows
    this.drawForegroundShadows(width, height);

    // Fire/Sunlight interaction on ground
    this.drawGroundLighting(width, height, time, ws);

    // Radial Vignette
    this.drawVignette(width, height, ws);
  }

  private drawAtmosphericScattering(w: number, h: number, ws: WorldState): void {
    // Soft overlay that blends the scene together
    const alpha = ws.era === 'war' ? 0.08 : 0.04;
    const color = ws.era === 'war' ? 0xff4411 : ws.era === 'peace' ? 0xffeebb : 0xffffff;
    const horizon = h * 0.6;

    // Bottom-up atmospheric density
    this.g.rect(0, horizon, w, h - horizon).fill({ color, alpha: alpha * 0.5 });
    this.g.rect(0, horizon - h * 0.2, w, h * 0.2).fill({ color, alpha: alpha * 0.3 });
  }

  private drawGodRays(w: number, h: number, time: number, ws: WorldState): void {
    const rayCount = 5;
    const focusEnergy = ws.focusEnergy;
    if (focusEnergy < 0.05) return;

    // Sun position (top-left ish)
    const sunX = w * 0.2;
    const sunY = -h * 0.2;

    for (let i = 0; i < rayCount; i++) {
      const angleOffset = (i - rayCount / 2) * 0.15;
      const length = h * 1.5;

      // Swing back and forth slowly
      const swing = Math.sin(this.rayPhase + i) * 0.1;
      const angle = Math.PI * 0.35 + angleOffset + swing;

      const width = w * (0.05 + seeded(i) * 0.08);
      const alpha = 0.03 * focusEnergy * (0.5 + Math.sin(time * 0.5 + i) * 0.5);

      const p1x = sunX + Math.cos(angle - width / length) * 0;
      const p1y = sunY + Math.sin(angle - width / length) * 0;

      const p2x = sunX + Math.cos(angle - width / length) * length;
      const p2y = sunY + Math.sin(angle - width / length) * length;

      const p3x = sunX + Math.cos(angle + width / length) * length;
      const p3y = sunY + Math.sin(angle + width / length) * length;

      // Draw volumetric ray polygon with soft edges
      this.g.poly([p1x, p1y, p2x, p2y, p3x, p3y]).fill({ color: 0xffeebb, alpha: alpha * 0.8 });
      // Inner core of the ray for bloom effect
      this.g.poly([p1x, p1y, sunX + Math.cos(angle - width / length * 0.5) * length, sunY + Math.sin(angle - width / length * 0.5) * length, sunX + Math.cos(angle + width / length * 0.5) * length, sunY + Math.sin(angle + width / length * 0.5) * length]).fill({ color: 0xffffff, alpha: alpha * 0.4 });
    }
  }

  private drawWarScattering(w: number, h: number, time: number, ws: WorldState): void {
    // Pale moonlight scattering through dense smoke
    const moonX = w * 0.7;
    const moonY = h * 0.2;
    const pulse = Math.sin(time * 0.5) * 0.02 + 0.05;

    // Moon glow
    this.g.circle(moonX, moonY, h * 0.4).fill({ color: 0x88aacc, alpha: pulse });

    // Smoke illumination (horizontal bands catching light)
    for (let i = 0; i < 3; i++) {
      const bandY = h * 0.3 + i * h * 0.15;
      const bandAlpha = pulse * (1 - i * 0.2);
      this.g.rect(0, bandY, w, h * 0.1).fill({ color: 0x445566, alpha: bandAlpha });
    }
  }

  private drawGroundLighting(w: number, h: number, time: number, ws: WorldState): void {
    const groundY = h * 0.76;

    // Base ground shadow gradient (darker at very bottom)
    this.g.rect(0, h - 40, w, 40).fill({ color: 0x0a0500, alpha: 0.3 });
    this.g.rect(0, h - 80, w, 40).fill({ color: 0x0a0500, alpha: 0.15 });

    // Campfire glow interaction
    if (ws.isInBreak || ws.timeOfDay === 'night' || ws.era === 'war') {
      const fireX = w * 0.5 - 120; // Fixed relative to companions
      const glowR = 120 + Math.sin(time * 6) * 10;
      const alpha = ws.isInBreak ? 0.15 : 0.08;

      // Warm light cast on the ground around the fire
      this.g.ellipse(fireX, groundY, glowR, glowR * 0.25).fill({ color: 0xff6622, alpha });
      this.g.ellipse(fireX, groundY, glowR * 0.5, glowR * 0.12).fill({ color: 0xff8844, alpha: alpha * 1.5 });
    }

    // Peace: Golden hour reflection on rice paddies
    if (ws.era === 'peace') {
      const sunX = w * 0.25;
      const glowWidth = w * 0.4;
      this.g.ellipse(sunX, groundY + 40, glowWidth, 30).fill({ color: 0xffd060, alpha: 0.08 });
      this.g.ellipse(sunX, groundY + 40, glowWidth * 0.5, 15).fill({ color: 0xffeeaa, alpha: 0.12 });
    }
  }

  private drawForegroundShadows(w: number, h: number): void {
    // Environmental Occlusion: Darken the extreme left/right edges 
    // to simulate shadows cast by the foreground framing trees/bamboo
    this.g.rect(0, 0, w * 0.15, h).fill({ color: 0x050200, alpha: 0.15 });
    this.g.rect(w * 0.85, 0, w * 0.15, h).fill({ color: 0x050200, alpha: 0.15 });
  }

  private drawVignette(w: number, h: number, ws: WorldState): void {
    const intensity = ws.era === 'war' ? 0.6
      : ws.era === 'recovery' ? 0.4
        : ws.isInFocus ? 0.25 : 0.15;

    const color = ws.era === 'war' ? 0x110500 : 0x0a0a0a;

    // Pseudo-radial vignette using overlapping rects
    // Top
    this.g.rect(0, 0, w, h * 0.1).fill({ color, alpha: intensity * 0.8 });
    this.g.rect(0, h * 0.1, w, h * 0.1).fill({ color, alpha: intensity * 0.4 });
    // Bottom
    this.g.rect(0, h * 0.9, w, h * 0.1).fill({ color, alpha: intensity * 0.9 });
    this.g.rect(0, h * 0.8, w, h * 0.1).fill({ color, alpha: intensity * 0.5 });
    // Left
    this.g.rect(0, 0, w * 0.1, h).fill({ color, alpha: intensity * 0.8 });
    this.g.rect(w * 0.1, 0, w * 0.05, h).fill({ color, alpha: intensity * 0.4 });
    // Right
    this.g.rect(w * 0.9, 0, w * 0.1, h).fill({ color, alpha: intensity * 0.8 });
    this.g.rect(w * 0.85, 0, w * 0.05, h).fill({ color, alpha: intensity * 0.4 });
  }
}
