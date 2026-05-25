/**
 * Shared constants for the NeoFocus world rendering pipeline.
 * Vietnamese wartime-to-peace palettes, biome definitions, quotes.
 */

import type { BiomeId, WorldTimeOfDay, WorldWeather, Era } from './WorldState';

// ─── Colour Palettes ─────────────────────────────────────────────────────────

export interface SkyPalette {
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  mountainFar: number;
  mountainNear: number;
  forestFar: number;
  forestNear: number;
  grass: number;
  grassDark: number;
  glow: number;
}

// ── War Palettes — smoky, ashy, emotionally heavy but with warm undertones ──

export const PALETTE_WAR: SkyPalette = {
  skyTop: 0x1a0e08,  // dark smoky brown-black
  skyMid: 0x4a2210,  // deep burnt orange
  skyBottom: 0x8b3a12,  // amber-orange haze
  mountainFar: 0x2a1a12,  // charcoal ridges
  mountainNear: 0x3b2418,  // dark scorched hills
  forestFar: 0x1a1208,  // burnt treeline
  forestNear: 0x241a0c,  // dead forest
  grass: 0x3a2a18,  // muddy earth
  grassDark: 0x2a1c10,  // scorched road
  glow: 0xff8a3a,  // ember glow (warm hope)
};

export const PALETTE_WAR_NIGHT: SkyPalette = {
  skyTop: 0x0a0608,  // near-black sky
  skyMid: 0x1a0e0a,  // dark smoky
  skyBottom: 0x2a1610,  // faint orange horizon
  mountainFar: 0x151010,  // dark silhouettes
  mountainNear: 0x1a1210,  // darker hills
  forestFar: 0x0e0a06,  // black treeline
  forestNear: 0x120c08,  // dark forest
  grass: 0x1a1410,  // dark ground
  grassDark: 0x120e0a,  // shadow ground
  glow: 0xd4773a,  // campfire warm
};

// ── Recovery Palette — rain washing away, fading smoke, partial vegetation ──

export const PALETTE_RECOVERY: SkyPalette = {
  skyTop: 0x2a3040,  // overcast gray-blue
  skyMid: 0x506070,  // clearing gray
  skyBottom: 0x8a7a60,  // pale amber horizon
  mountainFar: 0x3a4a50,  // misted ridges
  mountainNear: 0x4a5a58,  // recovering hills
  forestFar: 0x2a3a28,  // partial green returning
  forestNear: 0x1e2e1c,  // sparse vegetation
  grass: 0x4a5438,  // patchy grass/mud
  grassDark: 0x343c28,  // earth recovering
  glow: 0xa8c8a0,  // gentle green hope
};

// ── Hope Palette — warmer, healthier, life returning ──

export const PALETTE_HOPE: SkyPalette = {
  skyTop: 0x4a6890,  // clearing blue sky
  skyMid: 0x88a8c0,  // soft sky
  skyBottom: 0xd8b880,  // warm horizon
  mountainFar: 0x5a7868,  // green hills returning
  mountainNear: 0x4a6858,  // healthy mountains
  forestFar: 0x3a6848,  // lush forest
  forestNear: 0x2a5438,  // thick vegetation
  grass: 0x5a8a48,  // green grass
  grassDark: 0x3a6830,  // rich earth
  glow: 0xe8c870,  // warm sunlight
};

// ── Peace Palettes — warm gold, green rice fields, calm sunset ──

export const PALETTE_PEACE: SkyPalette = {
  skyTop: 0x5a88b8,  // serene blue
  skyMid: 0xa8c8e0,  // soft light blue
  skyBottom: 0xe8c888,  // golden horizon
  mountainFar: 0x6a9878,  // gentle green hills
  mountainNear: 0x5a8868,  // soft mountains
  forestFar: 0x4a8858,  // lush bamboo
  forestNear: 0x3a7848,  // deep green
  grass: 0x78aa58,  // rice field green
  grassDark: 0x5a8a3a,  // rich paddy
  glow: 0xf0d888,  // warm peaceful gold
};

export const PALETTE_PEACE_SUNSET: SkyPalette = {
  skyTop: 0x4a3868,  // twilight purple
  skyMid: 0xc07858,  // warm sunset
  skyBottom: 0xe8a858,  // golden orange
  mountainFar: 0x5a5a68,  // soft purple hills
  mountainNear: 0x4a4a58,  // evening mountains
  forestFar: 0x3a5a48,  // dusk forest
  forestNear: 0x2a4a38,  // evening trees
  grass: 0x5a7a48,  // warm green
  grassDark: 0x3a5a30,  // shadow grass
  glow: 0xf8a848,  // golden glow
};

/** Get palette based on era and time of day */
export function getPalette(timeOfDay: WorldTimeOfDay, era?: Era): SkyPalette {
  if (!era || era === 'war') {
    return timeOfDay === 'night' ? PALETTE_WAR_NIGHT : PALETTE_WAR;
  }
  if (era === 'recovery') return PALETTE_RECOVERY;
  if (era === 'hope') return PALETTE_HOPE;
  // peace
  return timeOfDay === 'sunset' ? PALETTE_PEACE_SUNSET : PALETTE_PEACE;
}

// ─── Biome Definitions ───────────────────────────────────────────────────────

export interface BiomeDef {
  id: BiomeId;
  label: string;
  labelVi: string;
  requiredSessions: number;
  era: Era;
  timeOfDay: WorldTimeOfDay;
  defaultWeather: WorldWeather;
}

export const BIOMES: BiomeDef[] = [
  {
    id: 'war-front',
    label: 'War Front',
    labelVi: 'Mặt Trận',
    requiredSessions: 0,
    era: 'war',
    timeOfDay: 'sunset',
    defaultWeather: 'smoke',
  },
  {
    id: 'war-camp',
    label: 'Assembly Area',
    labelVi: 'Tập Kết',
    requiredSessions: 1,
    era: 'war',
    timeOfDay: 'night',
    defaultWeather: 'smoke',
  },
  {
    id: 'recovery-front',
    label: 'Recovery Front',
    labelVi: 'Phục Hồi',
    requiredSessions: 2,
    era: 'recovery',
    timeOfDay: 'day',
    defaultWeather: 'rain',
  },
  {
    id: 'hope-village',
    label: 'Hope Village',
    labelVi: 'Làng Hy Vọng',
    requiredSessions: 3,
    era: 'hope',
    timeOfDay: 'day',
    defaultWeather: 'clear',
  },
  {
    id: 'peace-village',
    label: 'Peace Village',
    labelVi: 'Làng Hòa Bình',
    requiredSessions: 5,
    era: 'peace',
    timeOfDay: 'sunset',
    defaultWeather: 'clear',
  },
];

/** Get the biome for a given number of completed focus sessions */
export function getBiomeForSessions(completedSessions: number): BiomeDef {
  const unlocked = BIOMES.filter((b) => completedSessions >= b.requiredSessions);
  return unlocked[unlocked.length - 1] ?? BIOMES[0];
}

/** Legacy compatibility wrapper */
export function getBiomeForLevel(level: number): BiomeDef {
  return BIOMES[0]; // Driven by sessions now, not level
}



// ─── Simulation Constants ────────────────────────────────────────────────────

export const COMPANION_TRANSITION_FRAMES = 90; // 1.5s at 60fps
export const PARTICLE_POOL_SIZE = 256;
export const CLOUD_COUNT = 7;
export const STAR_COUNT_BASE = 36;
export const STAR_COUNT_BONUS_PER_STREAK = 5;
export const STAR_COUNT_MAX = 80;
export const WORLD_GROUND_Y_RATIO = 0.76;      // Ground line at 76% screen height
export const CAMERA_DAMPING = 0.06;
export const CAMERA_DRIFT_AMPLITUDE = 3;        // px in focus mode
export const PEACE_SESSION_THRESHOLD = 5;       // Sessions to reach full peace

// ─── Audio ───────────────────────────────────────────────────────────────────

export const AUDIO_FILES = {
  rain: '/audio/rain-ambient.mp3',
  lofi: '/audio/lofi-beats.mp3',
  forest: '/audio/forest-ambient.mp3',
  night: '/audio/night-ambient.mp3',
} as const;

// ─── Color Math Utilities ────────────────────────────────────────────────────

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

export function mixColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(lerp(ar, br, t)) << 16) | (Math.round(lerp(ag, bg, t)) << 8) | Math.round(lerp(ab, bb, t));
}

export function mixPalette(a: SkyPalette, b: SkyPalette, t: number): SkyPalette {
  const m = (ka: number, kb: number) => mixColor(ka, kb, t);
  return {
    skyTop: m(a.skyTop, b.skyTop),
    skyMid: m(a.skyMid, b.skyMid),
    skyBottom: m(a.skyBottom, b.skyBottom),
    mountainFar: m(a.mountainFar, b.mountainFar),
    mountainNear: m(a.mountainNear, b.mountainNear),
    forestFar: m(a.forestFar, b.forestFar),
    forestNear: m(a.forestNear, b.forestNear),
    grass: m(a.grass, b.grass),
    grassDark: m(a.grassDark, b.grassDark),
    glow: m(a.glow, b.glow),
  };
}

export function seeded(seed: number): number {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
}
