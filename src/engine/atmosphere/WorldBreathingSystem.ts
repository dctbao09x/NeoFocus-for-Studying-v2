/**
 * WorldBreathingSystem — organic atmospheric layers.
 * Wave 3: Multi-depth fog that breaks around mountains, ground dust,
 * heat shimmer, and organic camera breathing offset.
 */
import { Graphics } from 'pixi.js';
import type { WorldState } from '../../core/WorldState';
import { seeded } from '../../core/constants';

interface FogLayer {
  y: number;
  height: number;
  speed: number;
  alpha: number;
  phase: number;
  parallax: number; // For breaking around depth layers
}

interface DustMote {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  alpha: number;
  phase: number;
}

export class WorldBreathingSystem {
  public breathY = 0;
  public breathScale = 1;

  private breathPhase = 0;
  private fogLayers: FogLayer[] = [];
  private dustMotes: DustMote[] = [];

  constructor(private leavesGfx: Graphics, private fogGfx: Graphics, private worldSeed: number) {
    // 3 fog layers at different depths
    this.fogLayers = [
      { y: 0.62, height: 0.15, speed: 2, alpha: 0.12, phase: 0, parallax: 0.2 },
      { y: 0.68, height: 0.10, speed: 4, alpha: 0.15, phase: 1.5, parallax: 0.4 },
      { y: 0.74, height: 0.08, speed: 6, alpha: 0.20, phase: 3.2, parallax: 0.8 },
    ];

    for (let i = 0; i < 40; i++) {
      this.dustMotes.push({
        x: seeded(i * 3),
        y: seeded(i * 7),
        speedX: (seeded(i * 11) - 0.5) * 20 + 10,
        speedY: (seeded(i * 13) - 0.5) * 5 - 2,
        size: seeded(i * 17) * 2 + 1,
        alpha: seeded(i * 19) * 0.4 + 0.1,
        phase: seeded(i * 23) * Math.PI * 2,
      });
    }
  }

  update(delta: number, time: number, ws: WorldState, width: number, height: number): void {
    // 1. Camera Breathing
    const breathSpeed = ws.isInFocus ? 0.8 : ws.isInBreak ? 0.4 : 1.2;
    const breathAmp = ws.isInFocus ? 3 : ws.isInBreak ? 1 : 5;
    this.breathPhase += delta * 0.016 * breathSpeed;

    this.breathY = Math.sin(this.breathPhase) * breathAmp;
    this.breathScale = 1 + Math.cos(this.breathPhase * 0.5) * (breathAmp * 0.001);

    // 2. Multi-depth Fog
    this.drawFog(time, ws, width, height);

    // 3. Ground Dust / Leaves
    this.drawDust(delta, time, ws, width, height);
  }

  private drawFog(time: number, ws: WorldState, w: number, h: number): void {
    this.fogGfx.clear();
    
    // Smoke intensity decreases as era progresses towards peace
    const fogIntensity = ws.era === 'war' ? 1.0 
      : ws.era === 'recovery' ? (1 - ws.eraProgress) * 0.8
      : ws.era === 'hope' ? 0.2 // Morning mist
      : 0.1; // Faint peace mist

    if (fogIntensity < 0.01) return;

    const color = ws.era === 'war' ? 0x2a1a10 
      : ws.era === 'recovery' ? 0x6a7a80 
      : 0xaabbcc;

    for (const layer of this.fogLayers) {
      const alpha = layer.alpha * fogIntensity * (ws.isInFocus ? 0.7 : 1.0);
      const y = h * layer.y;
      const layerH = h * layer.height;
      
      // Fog rolls horizontally
      const drift = ((time * layer.speed + layer.phase * 50) % (w * 1.5)) - w * 0.2;
      
      // Vertical wave makes fog break around mountains
      const wave = Math.sin(time * 0.5 + layer.phase) * layerH * 0.3;

      this.fogGfx.rect(drift, y + wave, w * 0.6, layerH).fill({ color, alpha });
      this.fogGfx.rect(drift + w * 0.5, y + wave * 0.5 + 4, w * 0.5, layerH * 0.8).fill({ color, alpha: alpha * 0.8 });
    }

    // Heat shimmer over campfire
    if (ws.era !== 'peace' || ws.timeOfDay === 'night') {
      const fireX = w * 0.5 - 120;
      const groundY = h * 0.76;
      const shimmerR = 40 + Math.sin(time * 8) * 5;
      // Soft translucent ripple above fire
      this.fogGfx.circle(fireX, groundY - 60, shimmerR).fill({ color: 0xffffff, alpha: 0.02 });
      this.fogGfx.circle(fireX, groundY - 80, shimmerR * 0.7).fill({ color: 0xffffff, alpha: 0.015 });
    }
  }

  private drawDust(delta: number, time: number, ws: WorldState, w: number, h: number): void {
    this.leavesGfx.clear();

    const isWar = ws.era === 'war';
    const color = isWar ? 0x1a0e06 : 0x5a6a38; // Ash/soot vs leaves
    const groundY = h * 0.76;
    
    // Wind stronger in focus
    const windBoost = ws.isInFocus ? 2.5 : 1.0;
    const dustCount = isWar ? this.dustMotes.length : this.dustMotes.length / 2;

    for (let i = 0; i < dustCount; i++) {
      const mote = this.dustMotes[i];
      
      // Move motes
      mote.x += (mote.speedX * windBoost * delta) / w;
      mote.y += (mote.speedY * delta) / h;
      
      // Wrap
      if (mote.x > 1.1) mote.x = -0.1;
      if (mote.x < -0.1) mote.x = 1.1;
      if (mote.y > 1) mote.y = 0.5; // Respawn mid-screen
      if (mote.y < 0.5) mote.y = 1;

      const px = mote.x * w;
      let py = mote.y * h;

      // Ground constraint — dust rolls along the earth
      if (isWar && py > groundY) {
        py = groundY - Math.sin(mote.phase + time * 5) * 5; // Bounce along ground
      }

      // Flutter
      const flutter = Math.sin(time * 4 + mote.phase) * 3;
      const alpha = mote.alpha * (Math.sin(time * 2 + mote.phase) * 0.5 + 0.5);

      this.leavesGfx.rect(px, py + flutter, mote.size, mote.size).fill({ color, alpha });
      
      // Motion blur trail
      if (windBoost > 1.5) {
        this.leavesGfx.rect(px - mote.speedX * 0.1, py + flutter, mote.speedX * 0.15, 1).fill({ color, alpha: alpha * 0.3 });
      }
    }
  }
}
