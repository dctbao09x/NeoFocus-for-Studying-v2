/**
 * MountainRenderer — cinematic parallax mountains with atmospheric perspective.
 * 3 depth layers: far ridges (0.15× parallax), near mountains (0.35×), forest (0.55×).
 * War: scorched, distant fires, smoke columns. Recovery: misted, fading smoke.
 * Hope/Peace: lush green, birds, warm sunlight. Each layer scrolls independently.
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { getPalette, mixPalette, seeded, mixColor, lerp, type SkyPalette } from '../../core/constants';

export class MountainRenderer {
  private cachedPalette: SkyPalette;
  private sunPhase = 0;
  private mistPhase = 0;

  constructor(private g: Graphics) {
    this.cachedPalette = getPalette('sunset', 'war');
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number, parallaxBase: number): void {
    const target = getPalette(ws.timeOfDay, ws.era);
    this.cachedPalette = mixPalette(this.cachedPalette, target, 0.006 * delta);
    this.sunPhase += delta * 0.004;
    this.mistPhase += delta * 0.012;

    const palette = this.cachedPalette;
    this.g.clear();

    // ── Render layers back-to-front ──────────────────────────────────
    this.drawSunOrMoon(ws, width, height);
    this.drawFarMountains(palette, time, width, height, ws, parallaxBase);
    this.drawAtmosphericHaze(palette, width, height, ws);
    this.drawNearMountains(palette, time, width, height, parallaxBase);
    this.drawMidMist(palette, width, height, ws, time);
    this.drawForest(palette, time, ws, width, height, parallaxBase);

    // War: distant fire glow on horizon
    if (ws.era === 'war' || (ws.era === 'recovery' && ws.eraProgress < 0.5)) {
      this.drawDistantFires(width, height, time, ws);
    }
    // War: smoke columns rising from behind mountains
    if (ws.era === 'war') {
      this.drawSmokeColumns(width, height, time, ws, parallaxBase);
    }
    // Peace: birds
    if (ws.era === 'hope' || ws.era === 'peace') {
      this.drawBirds(width, height, time, ws);
    }
  }

  private drawSunOrMoon(ws: WorldState, w: number, h: number): void {
    const isNight = ws.isInBreak || ws.timeOfDay === 'night';
    const arcProgress = (Math.sin(this.sunPhase) + 1) * 0.5;
    const sunX = w * (0.15 + arcProgress * 0.7);
    const sunY = h * (0.38 - Math.sin(arcProgress * Math.PI) * 0.26);

    if (isNight) {
      this.g.circle(sunX, sunY, 22).fill({ color: 0xe2e8f0, alpha: 0.65 });
      this.g.circle(sunX + 7, sunY - 3, 15).fill({ color: 0x16224b, alpha: 0.70 });
      this.g.circle(sunX, sunY, 44).fill({ color: 0xa5b4fc, alpha: 0.04 });
      this.g.circle(sunX, sunY, 80).fill({ color: 0x8888cc, alpha: 0.015 }); // Outer halo
    } else if (ws.era === 'war') {
      const glowR = 14 + Math.sin(this.sunPhase * 3) * 2;
      this.g.circle(sunX, sunY, glowR + 30).fill({ color: 0x8b3a12, alpha: 0.06 });
      this.g.circle(sunX, sunY, glowR + 14).fill({ color: 0xff5020, alpha: 0.08 });
      this.g.circle(sunX, sunY, glowR).fill({ color: 0xff6030, alpha: 0.45 });
      this.g.circle(sunX, sunY, glowR - 4).fill({ color: 0xff8855, alpha: 0.25 });
    } else {
      const glowR = 18 + Math.sin(this.sunPhase * 3) * 2;
      const sunColor = ws.era === 'peace' ? 0xf8d878 : 0xfef08a;
      this.g.circle(sunX, sunY, glowR + 40).fill({ color: sunColor, alpha: 0.04 }); // Very wide halo
      this.g.circle(sunX, sunY, glowR + 18).fill({ color: sunColor, alpha: 0.10 });
      this.g.circle(sunX, sunY, glowR).fill({ color: sunColor, alpha: 0.80 });
      this.g.circle(sunX, sunY, glowR - 4).fill({ color: 0xffffff, alpha: 0.35 });
    }
  }

  private drawFarMountains(p: SkyPalette, time: number, w: number, h: number, ws: WorldState, pxBase: number): void {
    const baseY = h * 0.64;
    // Parallax: 0.15× — very slow, most distant
    const parallaxOffset = pxBase * 0.15;
    const breathX = Math.sin(time * 0.08) * 1.5;

    for (let i = -2; i < 8; i++) {
      const segW = w * 0.28;
      const x = i * segW - ((parallaxOffset + time * 1.2) % segW) + breathX;
      const peakH = h * (0.16 + (i % 3) * 0.05 + seeded(i + 7) * 0.04);
      const peak = baseY - peakH;

      // Atmospheric perspective: far mountains have reduced alpha (depth fade)
      const depthAlpha = 0.55 + seeded(i + 3) * 0.15;
      this.g.poly([x, baseY, x + segW * 0.45, peak, x + segW * 1.1, baseY])
        .fill({ color: p.mountainFar, alpha: depthAlpha });

      // War: faint orange fire glow behind peaks
      if (ws.era === 'war') {
        this.g.poly([x + segW * 0.35, peak + peakH * 0.25, x + segW * 0.45, peak, x + segW * 0.55, peak + peakH * 0.25])
          .fill({ color: 0xff5520, alpha: 0.04 + Math.sin(time * 1.5 + i) * 0.015 });
      }
      // Hope/Peace: highlight on peaks
      if (ws.era === 'hope' || ws.era === 'peace') {
        this.g.poly([x + segW * 0.45, peak, x + segW * 0.65, baseY * 0.92, x + segW * 1.1, baseY])
          .fill({ color: 0xffffff, alpha: 0.035 });
      }
    }
  }

  /** Translucent haze between far and near mountains — atmospheric perspective */
  private drawAtmosphericHaze(p: SkyPalette, w: number, h: number, ws: WorldState): void {
    const hazeY = h * 0.60;
    const hazeH = h * 0.10;
    const hazeAlpha = ws.era === 'war' ? 0.14 : ws.era === 'recovery' ? 0.12 : 0.08;
    const hazeColor = ws.era === 'war' ? mixColor(p.skyBottom, 0x1a0e06, 0.5) : p.skyBottom;

    this.g.rect(0, hazeY, w, hazeH).fill({ color: hazeColor, alpha: hazeAlpha });
    // Softer top edge
    this.g.rect(0, hazeY - h * 0.02, w, h * 0.03).fill({ color: hazeColor, alpha: hazeAlpha * 0.4 });
  }

  private drawNearMountains(p: SkyPalette, time: number, w: number, h: number, pxBase: number): void {
    const nearY = h * 0.71;
    // Parallax: 0.35× — mid-depth
    const parallaxOffset = pxBase * 0.35;

    for (let i = -2; i < 7; i++) {
      const segW = w * 0.36;
      const x = i * segW - ((parallaxOffset + time * 2.5) % segW);
      const peakH = h * (0.20 + seeded(i + 13) * 0.06);
      this.g.poly([x, nearY, x + segW * 0.4, nearY - peakH, x + segW * 1.2, nearY])
        .fill({ color: p.mountainNear, alpha: 0.92 });
    }
  }

  /** Mist layer between near mountains and forest */
  private drawMidMist(p: SkyPalette, w: number, h: number, ws: WorldState, time: number): void {
    const mistAlpha = ws.era === 'war' ? 0.10
      : ws.era === 'recovery' ? 0.12 + Math.sin(this.mistPhase) * 0.02
        : 0.05;
    if (mistAlpha < 0.01) return;

    const mistY = h * 0.68;
    const mistColor = ws.era === 'war' ? 0x2a1a10 : ws.era === 'recovery' ? 0x8a9ab0 : p.skyBottom;

    // Two overlapping mist bands with different drift speeds for depth
    const drift1 = (time * 3 + this.mistPhase * 40) % (w * 1.5);
    const drift2 = (time * 5 + this.mistPhase * 70) % (w * 1.5);

    this.g.rect(drift1 - w * 0.3, mistY, w * 0.7, h * 0.05).fill({ color: mistColor, alpha: mistAlpha * 0.5 });
    this.g.rect(drift2 - w * 0.2, mistY + h * 0.02, w * 0.6, h * 0.04).fill({ color: mistColor, alpha: mistAlpha * 0.7 });
    // Full-width soft band
    this.g.rect(0, mistY - h * 0.01, w, h * 0.06).fill({ color: mistColor, alpha: mistAlpha * 0.35 });
  }

  private drawForest(p: SkyPalette, time: number, ws: WorldState, w: number, h: number, pxBase: number): void {
    const treeCount = Math.ceil(w / 48) + 10;
    // Parallax: 0.55× — closer than mountains, farther than foreground
    const parallaxOffset = pxBase * 0.55;
    const focusSpeed = ws.isInFocus ? 12 : 4;
    const sway = Math.sin(time * 1.5) * (ws.isInFocus ? 2.5 : 1.2);

    for (let i = -5; i < treeCount; i++) {
      const x = i * 48 - ((parallaxOffset + time * focusSpeed) % 48);
      const base = h * 0.74 + (i % 3) * 6;
      const treeSway = sway * (0.6 + seeded(i + 50) * 0.4);

      if (ws.era === 'war') {
        // Dead/burnt trees — barren trunks, broken, some tilted
        const th = 28 + seeded(i + 20) * 18;
        const tilt = seeded(i + 30) > 0.7 ? 5 : seeded(i + 30) < 0.3 ? -3 : 0;
        this.g.rect(x + 22 + treeSway * 0.08 + tilt, base - th, 5, th).fill({ color: 0x1a1208, alpha: 0.80 });
        // Broken branch stubs
        if (seeded(i + 40) > 0.5) {
          const branchY = base - th * (0.4 + seeded(i + 45) * 0.3);
          this.g.rect(x + 17 + treeSway * 0.06, branchY, 9, 3).fill({ color: 0x1a1208, alpha: 0.65 });
        }
        if (seeded(i + 60) > 0.7) {
          const branchY = base - th * 0.6;
          this.g.rect(x + 27 + treeSway * 0.06, branchY, 7, 2).fill({ color: 0x1a1208, alpha: 0.55 });
        }
      } else if (ws.era === 'recovery') {
        // Sparse recovery — thin trees with small leaf clusters
        const th = 36 + seeded(i + 20) * 14;
        this.g.rect(x + 20 + treeSway * 0.12, base - 20, 7, 26).fill({ color: 0x3a2a18, alpha: 0.80 });
        // Only some trees have small leaf clusters (returning vegetation)
        if (seeded(i + 35) > 0.3) {
          const leafAlpha = 0.4 + ws.eraProgress * 0.3; // More leaves as recovery progresses
          this.g.poly([x + treeSway, base - th * 0.55, x - 6 + treeSway, base - 8, x + 36 + treeSway, base - 8])
            .fill({ color: seeded(i) > 0.5 ? p.forestFar : p.forestNear, alpha: leafAlpha });
        }
      } else {
        // Healthy trees (hope/peace)
        const th = 52 + seeded(i + 20) * 16;
        this.g.rect(x + 20 + treeSway * 0.15, base - 26, 9, 32).fill({ color: 0x5a341d, alpha: 0.85 });
        // Full canopy
        this.g.poly([x + treeSway, base - th, x - 16 + treeSway, base - 10, x + 48 + treeSway, base - 10])
          .fill({ color: seeded(i) > 0.5 ? p.forestFar : p.forestNear, alpha: 0.92 });
        // Light highlight on canopy
        this.g.poly([x + 14 + treeSway, base - th + 12, x - 4 + treeSway, base - 10, x + 48 + treeSway, base - 10])
          .fill({ color: 0xffffff, alpha: 0.025 });
      }
    }
  }

  private drawDistantFires(w: number, h: number, time: number, ws: WorldState): void {
    const horizon = h * 0.64;
    const intensity = ws.era === 'war' ? 1.0 : (1 - ws.eraProgress) * 0.5;
    if (intensity < 0.02) return;

    for (let i = 0; i < 4; i++) {
      const fx = w * (0.10 + i * 0.25) + Math.sin(time * 0.2 + i * 1.3) * 15;
      const flicker = (0.025 + Math.sin(time * 3.5 + i * 2.1) * 0.012) * intensity;
      const r = 35 + i * 8 + Math.sin(time * 2 + i) * 5;
      this.g.circle(fx, horizon, r).fill({ color: 0xff4420, alpha: flicker });
      // Smaller brighter core
      this.g.circle(fx, horizon - 4, r * 0.4).fill({ color: 0xff8844, alpha: flicker * 1.2 });
    }
  }

  /** Smoke columns rising from behind mountains (war era) */
  private drawSmokeColumns(w: number, h: number, time: number, ws: WorldState, pxBase: number): void {
    const colParallax = pxBase * 0.2; // Between far and near mountain depth
    const columns = [
      { x: 0.22, h: 0.12, speed: 0.4, phase: 0 },
      { x: 0.55, h: 0.08, speed: 0.6, phase: 1.5 },
      { x: 0.80, h: 0.10, speed: 0.35, phase: 3.2 },
    ];

    for (const col of columns) {
      const baseX = w * col.x - (colParallax % w) * 0.2;
      const baseY = h * 0.58;
      const colH = h * col.h;
      const drift = Math.sin(time * col.speed + col.phase) * 8;
      const widthFactor = 1 + Math.sin(time * 0.8 + col.phase) * 0.15;

      // Tapered smoke column
      for (let j = 0; j < 5; j++) {
        const t = j / 4;
        const y = baseY - colH * t;
        const segW = (12 + t * 20) * widthFactor;
        const segDrift = drift * (1 + t * 0.5);
        const alpha = 0.06 * (1 - t * 0.5); // Fades upward
        this.g.rect(baseX + segDrift - segW / 2, y, segW, colH * 0.25).fill({ color: 0x2a1a10, alpha });
      }
    }
  }

  private drawBirds(w: number, h: number, time: number, ws: WorldState): void {
    const count = ws.era === 'peace' ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const x = ((seeded(i + 42) * w + time * (15 + i * 4)) % (w + 80)) - 40;
      const y = h * (0.12 + seeded(i + 22) * 0.18);
      const flap = Math.sin(time * 7 + i * 1.4);
      const wingUp = flap > 0;
      const birdAlpha = ws.era === 'peace' ? 0.55 : 0.4;
      // Body
      this.g.rect(x, y, 5, 2).fill({ color: 0x2a2a2a, alpha: birdAlpha });
      // Wings
      this.g.rect(x - 4, y + (wingUp ? -2 : 2), 4, 2).fill({ color: 0x2a2a2a, alpha: birdAlpha });
      this.g.rect(x + 5, y + (wingUp ? 2 : -2), 4, 2).fill({ color: 0x2a2a2a, alpha: birdAlpha });
    }
  }
}
