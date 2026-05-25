/**
 * SkyRenderer — cinematic multi-band sky with atmospheric depth.
 * War: animated drifting smoke bands, dim red horizon glow.
 * Recovery: clearing overcast, faint horizon light.
 * Hope/Peace: warm gradient, golden horizon haze, subtle color shifts.
 * Parallax: sky is the most distant layer (minimal scroll).
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { getPalette, mixColor, mixPalette, lerp, type SkyPalette } from '../../core/constants';

const SKY_BANDS = 28;

interface SmokeBand {
  y: number;        // normalized 0–1
  speed: number;    // px/s drift
  alpha: number;
  color: number;
  height: number;   // normalized
  phase: number;    // unique offset
}

interface CloudLayer {
  y: number;
  speed: number;
  alpha: number;
  scale: number;
  phase: number;
}

export class SkyRenderer {
  private cachedPalette: SkyPalette;
  private smokeBands: SmokeBand[] = [];
  private clouds: CloudLayer[] = [];
  private horizonGlow = 0;
  private sunPhase = 0;

  constructor(private g: Graphics) {
    this.cachedPalette = getPalette('sunset', 'war');

    // Pre-generate animated smoke bands for war sky
    this.smokeBands = [
      { y: 0.06, speed: 4, alpha: 0.08, color: 0x1a0e06, height: 0.035, phase: 0 },
      { y: 0.14, speed: 6, alpha: 0.06, color: 0x2a1a0e, height: 0.025, phase: 1.2 },
      { y: 0.22, speed: 3, alpha: 0.10, color: 0x1a0c04, height: 0.040, phase: 2.8 },
      { y: 0.30, speed: 8, alpha: 0.05, color: 0x2a1810, height: 0.020, phase: 4.1 },
      { y: 0.42, speed: 5, alpha: 0.07, color: 0x1a1008, height: 0.030, phase: 5.5 },
      { y: 0.52, speed: 3, alpha: 0.06, color: 0x2a180c, height: 0.028, phase: 0.7 },
    ];

    // Pre-generate clouds for peace/hope sky
    this.clouds = [
      { y: 0.10, speed: 2.5, alpha: 0.4, scale: 1.0, phase: 0.5 },
      { y: 0.25, speed: 1.8, alpha: 0.3, scale: 0.8, phase: 2.2 },
      { y: 0.40, speed: 1.2, alpha: 0.2, scale: 0.6, phase: 5.1 },
    ];
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number, parallaxBase: number): void {
    const target = getPalette(ws.timeOfDay, ws.era);
    this.cachedPalette = mixPalette(this.cachedPalette, target, 0.006 * delta);

    // Horizon glow intensity (warm during focus, dimmer otherwise)
    const targetHorizonGlow = ws.isInFocus ? 0.08 + ws.focusEnergy * 0.06 : 0.04;
    this.horizonGlow = lerp(this.horizonGlow, targetHorizonGlow, 0.01 * delta);
    this.sunPhase += delta * 0.004;

    this.draw(this.cachedPalette, width, height, ws, time, parallaxBase);
  }

  private draw(p: SkyPalette, w: number, h: number, ws: WorldState, time: number, pxBase: number): void {
    this.g.clear();

    // ── Sky gradient bands ─────────────────────────────────────────────
    for (let i = 0; i < SKY_BANDS; i++) {
      const t = i / (SKY_BANDS - 1);
      const color = t < 0.50
        ? mixColor(p.skyTop, p.skyMid, t / 0.50)
        : mixColor(p.skyMid, p.skyBottom, (t - 0.50) / 0.50);
      const bandH = Math.ceil(h / SKY_BANDS) + 1;
      this.g.rect(0, Math.floor((h * i) / SKY_BANDS), w, bandH).fill(color);
    }

    // ── Horizon glow & Physical Sun Lighting ──────────────
    const horizonY = h * 0.62;
    const glowColor = ws.era === 'war' ? 0xff6030
      : ws.era === 'recovery' ? 0xc0a880
        : 0xf0d888;

    // Base horizon haze
    this.g.rect(0, horizonY - h * 0.06, w, h * 0.14).fill({ color: glowColor, alpha: this.horizonGlow });
    this.g.rect(0, horizonY - h * 0.02, w, h * 0.06).fill({ color: glowColor, alpha: this.horizonGlow * 0.6 });

    // Calculate Sun Position
    const sunArcProgress = (Math.sin(this.sunPhase) + 1) * 0.5;
    const sunX = w * (0.15 + sunArcProgress * 0.7);
    const sunY = h * 0.35 + Math.sin(this.sunPhase * 1.5) * h * 0.1;

    // Volumetric Radial Sun Glow (approximated via overlapping circles)
    if (!ws.isInBreak && ws.timeOfDay !== 'night') {
      const sunCoreColor = ws.era === 'war' ? 0xff4411 : 0xffeebb;
      const sunScatteringColor = ws.era === 'war' ? 0xdd2200 : 0xffbb66;
      const sunIntensity = this.horizonGlow * 2.5;

      // Outer haze
      this.g.circle(sunX, sunY, w * 0.25).fill({ color: sunScatteringColor, alpha: sunIntensity * 0.15 });
      // Mid corona
      this.g.circle(sunX, sunY, w * 0.12).fill({ color: sunScatteringColor, alpha: sunIntensity * 0.3 });
      // Inner core
      this.g.circle(sunX, sunY, w * 0.04).fill({ color: sunCoreColor, alpha: sunIntensity * 0.8 });
    }


    // ── Animated drifting smoke bands (war/recovery) ─────────────────
    const smokeIntensity = ws.era === 'war' ? 1.0
      : ws.era === 'recovery' ? 0.35 * (1 - ws.eraProgress)
        : 0;

    if (smokeIntensity > 0.01) {
      for (const band of this.smokeBands) {
        const alpha = band.alpha * smokeIntensity * (ws.isInFocus ? 0.8 : 1.2);
        if (alpha < 0.005) continue;

        const bandY = h * band.y + Math.sin(time * 0.3 + band.phase) * 4;
        const bandH = h * band.height;
        // Drift horizontally — very slow parallax (sky = distant, minimal movement)
        const driftX = ((time * band.speed + band.phase * 80 - pxBase * 0.03) % (w * 1.4)) - w * 0.2;

        // Two passes for seamless wrap
        this.g.rect(driftX, bandY, w * 0.8, bandH).fill({ color: band.color, alpha });
        this.g.rect(driftX + w * 0.8, bandY + 2, w * 0.6, bandH * 0.8).fill({ color: band.color, alpha: alpha * 0.7 });
      }

      // Distant aircraft silhouettes in war mode
      if (ws.era === 'war') {
        const planeSpeed = 15;
        const planeX = w - ((time * planeSpeed) % (w * 2));
        if (planeX > -50 && planeX < w + 50) {
          const planeY = h * 0.2 + Math.sin(time * 0.5) * 15;
          // Render tiny silhouette
          this.g.rect(planeX, planeY, 12, 2).fill({ color: 0x0a0502, alpha: 0.3 });
          this.g.poly([planeX + 4, planeY - 2, planeX + 8, planeY + 4, planeX + 2, planeY + 1]).fill({ color: 0x0a0502, alpha: 0.3 });
        }
      }
    }

    // ── Moving clouds (hope/peace) ───────────────────────────────────
    const cloudIntensity = ws.era === 'peace' ? 1.0
      : ws.era === 'hope' ? 0.6 + ws.eraProgress * 0.4
        : ws.era === 'recovery' ? 0.2 * ws.eraProgress
          : 0;

    if (cloudIntensity > 0.01) {
      for (const cloud of this.clouds) {
        const alpha = cloud.alpha * cloudIntensity;
        const cx = ((time * cloud.speed + cloud.phase * 200 - pxBase * 0.05) % (w * 1.5)) - w * 0.2;
        const cy = h * cloud.y + Math.sin(time * 0.2 + cloud.phase) * 6;

        const cw = 120 * cloud.scale;
        const ch = 24 * cloud.scale;

        // Soft pixelated cloud rendering
        this.g.ellipse(cx + cw * 0.5, cy, cw * 0.5, ch * 0.5).fill({ color: p.skyBottom, alpha: alpha * 0.4 });
        this.g.ellipse(cx + cw * 0.4, cy - ch * 0.3, cw * 0.3, ch * 0.4).fill({ color: p.skyTop, alpha: alpha * 0.3 });
        this.g.ellipse(cx + cw * 0.7, cy - ch * 0.1, cw * 0.2, ch * 0.3).fill({ color: p.skyMid, alpha: alpha * 0.5 });
      }

      // Birds in peace mode
      if (ws.era === 'peace') {
        const flockX = ((time * 25 + 500) % (w * 2)) - 100;
        if (flockX > -50 && flockX < w + 50) {
          for (let b = 0; b < 5; b++) {
            const bx = flockX + b * 15 + Math.sin(time * 2 + b) * 10;
            const by = h * 0.15 + b * 5 + Math.sin(time * 3 + b) * 12;
            const flap = Math.sin(time * 8 + b * 1.5) > 0;
            const birdAlpha = 0.25;
            this.g.rect(bx, by, 3, 1).fill({ color: 0x111111, alpha: birdAlpha });
            this.g.rect(bx - 2, by + (flap ? -1 : 1), 2, 1).fill({ color: 0x111111, alpha: birdAlpha });
            this.g.rect(bx + 3, by + (flap ? 1 : -1), 2, 1).fill({ color: 0x111111, alpha: birdAlpha });
          }
        }
      }
    }

    // ── God Rays / Volumetric Scattering ─────────────────────────────
    if (!ws.isInBreak && ws.timeOfDay !== 'night') {
      const rayIntensity = ws.era === 'peace' ? 0.06
        : ws.era === 'hope' ? 0.04
          : ws.era === 'war' ? 0.02
            : 0.03;

      for (let i = 0; i < 4; i++) {
        const rayAngle = (i - 1.5) * 0.35 + Math.sin(time * 0.08 + i) * 0.15;
        // Calculate polygon for ray expanding downwards from true sun center
        const xTop = sunX;
        const yTop = sunY;
        const xBot1 = sunX + Math.sin(rayAngle - 0.15) * w * 1.8;
        const xBot2 = sunX + Math.sin(rayAngle + 0.15) * w * 1.8;
        const yBot = h * 1.2;

        const rayColor = ws.era === 'war' ? 0xff8855 : 0xffeebb;
        // Use standard fill, but alpha is kept very low for subtle additive-like feel
        this.g.poly([xTop, yTop, xBot1, yBot, xBot2, yBot]).fill({ color: rayColor, alpha: rayIntensity });
      }
    }

    // ── Subtle focus-state sky tint ──────────────────────────────────
    if (ws.isInFocus && ws.era !== 'war') {
      // Very subtle warm overlay when focusing (concentration warmth)
      const focusTint = ws.focusEnergy * 0.015;
      this.g.rect(0, 0, w, h * 0.6).fill({ color: 0xf8d878, alpha: focusTint });
    }

    // ── Atmospheric depth gradient at bottom of sky ──────────────────
    // Fades sky into mountain layer (atmospheric perspective)
    const fadeY = h * 0.58;
    const fadeH = h * 0.12;
    this.g.rect(0, fadeY, w, fadeH).fill({ color: p.skyBottom, alpha: 0.15 });
  }
}
