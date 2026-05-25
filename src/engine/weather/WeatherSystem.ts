/**
 * WeatherSystem — era-aware weather transitions.
 * Wave 3: Progressive smoke density, smooth cloud transitions.
 * War: heavy smoke clouds. Recovery: rain, fading smoke.
 * Hope/Peace: gentle white clouds, clear skies.
 */

import { Graphics } from 'pixi.js';
import { WorldTimeline } from '../timeline/WorldTimeline';
import type { WorldState, WorldWeather } from '../../core/WorldState';
import { seeded, lerp } from '../../core/constants';

const WEATHER_TRANSITION_FRAMES = 180;
const CLOUD_COUNT = 7;

interface Cloud {
  seedOffset: number;
  lane: number;
  scale: number;
  speed: number;
}

export class WeatherSystem {
  private timeline = new WorldTimeline();
  private clouds: Cloud[] = [];
  private lastWeather: WorldWeather | null = null;
  private rainPhase = 0;
  private birdPhase = 0;

  constructor(private g: Graphics, private worldSeed: number) {
    for (let i = 0; i < CLOUD_COUNT; i++) {
      this.clouds.push({
        seedOffset: i,
        lane: 0.08 + seeded(i + 2) * 0.28,
        scale: 0.72 + seeded(i + 5) * 0.8,
        speed: 9 + seeded(i + 8) * 20,
      });
    }
  }

  update(delta: number, time: number, worldState: WorldState, width: number, height: number): void {
    this.timeline.update(delta);
    this.rainPhase += delta;

    if (worldState.weather !== this.lastWeather) {
      const target = worldState.weather === 'rain' ? 1 : 0;
      this.timeline.setTarget('rainOpacity', target, WEATHER_TRANSITION_FRAMES);
      this.timeline.setTarget('cloudDensity', worldState.weather === 'clear' ? 0.68 : 0.54, WEATHER_TRANSITION_FRAMES);
      this.lastWeather = worldState.weather;
    }

    const speedBoost = worldState.isInFocus ? 1.8 : 1;
    this.g.clear();

    // Weather is progressive based on totalEraProgress
    const smokeRatio = worldState.era === 'war' ? 1.0 : 
      worldState.era === 'recovery' ? 1 - worldState.eraProgress : 0;
      
    const rainRatio = worldState.era === 'recovery' ? Math.sin(worldState.eraProgress * Math.PI) : 0;

    // Draw clouds (mixed smoke and white clouds based on era)
    for (const cloud of this.clouds) {
      this.drawCloudMixed(cloud, time, worldState, width, height, speedBoost, smokeRatio);
    }

    // Draw rain
    if (rainRatio > 0) {
      this.drawRainDrops(time, worldState, width, height, rainRatio);
    }

    // Birds returning in Hope/Peace
    if (worldState.era === 'hope' || worldState.era === 'peace') {
      this.drawBirds(delta, time, worldState, width, height);
    }

    this.drawStars(time, worldState, width, height);
  }

  private drawCloudMixed(cloud: Cloud, time: number, ws: WorldState, width: number, height: number, speedBoost: number, smokeRatio: number): void {
    const speed = cloud.speed * speedBoost * lerp(1, 0.6, smokeRatio); 
    const x = ((seeded(cloud.seedOffset + this.worldSeed) * width * 1.7 - time * speed) % (width + 260)) - 160;
    
    // Lower in sky for smoke, higher for white clouds
    const laneY = lerp(height * cloud.lane, height * cloud.lane * 0.8, smokeRatio);
    
    const alpha = ws.isInFocus ? 0.4 : 0.6;
    
    // Smoothly transition cloud color from smoke to white
    // smoke = 0x3a2a18, white = 0xf6fbff
    if (smokeRatio > 0.05) {
      this.drawPixelCloud(x, laneY, cloud.scale, alpha * smokeRatio, 0x3a2a18, 0x1a1008);
    }
    if (smokeRatio < 0.95) {
      this.drawPixelCloud(x, laneY, cloud.scale, alpha * (1 - smokeRatio), 0xf6fbff, 0xb7d7ee);
    }
  }

  private drawPixelCloud(x: number, y: number, scale: number, alpha: number, mainColor: number, shadowColor: number): void {
    const s = 12 * scale;
    this.g.rect(x, y + s, s * 9, s * 2).fill({ color: mainColor, alpha });
    this.g.rect(x + s * 1.5, y, s * 3, s * 2).fill({ color: mainColor, alpha });
    this.g.rect(x + s * 4.5, y + s * 0.5, s * 4, s * 2.5).fill({ color: mainColor, alpha });
    this.g.rect(x + s * 8, y + s * 1.5, s * 2, s * 1.5).fill({ color: mainColor, alpha });
    this.g.rect(x + s, y + s * 3, s * 7, s).fill({ color: shadowColor, alpha: alpha * 0.4 });
  }

  private drawRainDrops(time: number, ws: WorldState, width: number, height: number, rainRatio: number): void {
    const baseCount = ws.isInFocus ? 60 : 35;
    const count = Math.floor(baseCount * rainRatio);
    const alpha = (ws.isInFocus ? 0.25 : 0.15) * rainRatio;
    
    for (let i = 0; i < count; i++) {
      const x = ((seeded(i + 100) * width + time * 40) % width);
      const y = ((seeded(i * 3 + 100) * height + time * 120) % height);
      this.g.rect(Math.floor(x), Math.floor(y), 1, 6).fill({ color: 0xa8c8e0, alpha });
    }
  }

  private drawStars(time: number, ws: WorldState, width: number, height: number): void {
    const targetAlpha = ws.weather === 'stars' || ws.isInBreak || ws.timeOfDay === 'night' ? 0.8 : ws.isInFocus ? 0.08 : 0.18;
    const starCount = Math.min(80, 36 + ws.streakLevel * 5);
    
    // Hide stars during heavy smoke or rain
    const visibility = ws.era === 'war' ? 0.2 : ws.era === 'recovery' ? 0.5 : 1.0;
    const finalAlpha = targetAlpha * visibility;
    
    if (finalAlpha < 0.05) return;

    for (let i = 0; i < starCount; i++) {
      const x = seeded(i + this.worldSeed) * width;
      const y = seeded(i * 3 + this.worldSeed) * height * 0.52;
      const twinkle = 0.2 + ((Math.sin(time * (1.3 + seeded(i) * 2) + i) + 1) / 2) * 0.8;
      const size = seeded(i * 9) > 0.84 ? 3 : 2;
      this.g.rect(Math.floor(x), Math.floor(y), size, size).fill({ color: 0xf8fbff, alpha: finalAlpha * twinkle });
    }
  }

  private drawBirds(delta: number, time: number, ws: WorldState, w: number, h: number): void {
    const intensity = ws.era === 'peace' ? 1.0 : ws.eraProgress;
    if (intensity < 0.1 || ws.timeOfDay === 'night') return;

    this.birdPhase += delta * 0.05;

    const baseCount = 15 * intensity;
    const alpha = 0.4 * intensity;

    for (let i = 0; i < baseCount; i++) {
      const seed = seeded(i + 400);
      
      // Birds fly across the screen
      const speedX = 2 + seed * 2;
      const speedY = Math.sin(time * 0.5 + i) * 0.5;
      
      const x = ((seed * w * 2 + this.birdPhase * speedX * 20) % (w * 1.5)) - w * 0.2;
      const y = h * 0.15 + seed * h * 0.3 + Math.sin(x * 0.01 + i) * 20 + speedY * 10;
      
      // Wing flap
      const flapSpeed = 15 + seed * 5;
      const flap = Math.sin(time * flapSpeed + i);
      
      if (flap > 0) {
        // Wings up
        this.g.poly([x, y, x + 3, y - 2, x + 6, y]).fill({ color: 0x1a1a1a, alpha });
      } else {
        // Wings down
        this.g.poly([x, y, x + 3, y + 1, x + 6, y]).fill({ color: 0x1a1a1a, alpha });
      }
    }
  }
}
