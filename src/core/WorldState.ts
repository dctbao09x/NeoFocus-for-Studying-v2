/**
 * WorldState — the single source of truth for the living pixel world.
 * Vietnamese wartime-to-peace narrative.
 * All rendering systems, audio, companions, and UI react to this.
 * WorldState itself is DERIVED from the store — it is never persisted directly.
 */

export type WorldTimeOfDay = 'morning' | 'day' | 'sunset' | 'night';
export type WorldWeather = 'clear' | 'rain' | 'wind' | 'stars' | 'ember' | 'smoke' | 'ash';
export type BiomeId = 'war-front' | 'recovery-front' | 'hope-village' | 'peace-village';
export type CompanionState = 'idle' | 'focus' | 'break' | 'celebrate' | 'tired' | 'sleeping';

/** 4-stage narrative era */
export type Era = 'war' | 'recovery' | 'hope' | 'peace';

export interface WorldState {
  // Environment
  timeOfDay: WorldTimeOfDay;
  weather: WorldWeather;
  biome: BiomeId;

  // Narrative
  era: Era;
  eraProgress: number;         // 0–1 smooth transition within current era
  totalEraProgress: number;    // 0–1 across all 4 stages (0=war start, 1=full peace)
  completedFocusSessions: number; // Total pomodoro sessions completed today

  // Derived energy values (computed by selectors, never persisted)
  focusEnergy: number;    // 0–1: rises during active focus session
  worldMood: number;      // 0–1: emotional warmth (streak + completion)
  streakLevel: number;    // Raw streak count

  // Session state
  isInFocus: boolean;
  isInBreak: boolean;
  isInFocusMode: boolean; // Deep focus / cinematic mode
  sessionProgress: number; // 0–1 within current timer cycle

  // World richness (drives visual complexity)
  level: number;
  xp: number;

  // Break notes open
  breakNotesOpen: boolean;
}

/**
 * World events — consumed by the simulation loop each tick.
 * The engine drains these and fires cinematic reactions.
 * Events are NEVER stored long-term; they are ephemeral per-frame signals.
 */
export type WorldEvent =
  | 'FOCUS_STARTED'
  | 'FOCUS_PAUSED'
  | 'BREAK_STARTED'
  | 'SESSION_COMPLETED'
  | 'STREAK_INCREASED'
  | 'LEVEL_UP'
  | 'WEATHER_CHANGED'
  | 'COMPANION_SLEEP'
  | 'COMPANION_WAKE'
  | 'OBJECTIVE_SET'
  | 'BIOME_UNLOCKED'
  | 'TASK_COMPLETED'
  | 'BREAK_NOTES_OPENED'
  | 'BREAK_NOTES_CLOSED'
  | 'ERA_TRANSITION'
  | 'STINGER_FOCUS_COMPLETE'
  | 'STINGER_BREAK_COMPLETE';

/**
 * Entity types for the world simulation.
 * Used for soldiers, birds, smoke particles — any autonomous world object.
 */
export interface Vector2 {
  x: number;
  y: number;
}

export interface WorldEntity {
  id: string;
  position: Vector2;
  velocity: Vector2;
  animationState: string;
  phase: number;      // Animation phase accumulator
  alive: boolean;
}

export interface CompanionEntity extends WorldEntity {
  species: 'soldier-leader' | 'soldier-medic' | 'soldier-supply';
  homeX: number;      // Normalized 0–1
  state: CompanionState;
  targetState: CompanionState;
  transitionProgress: number; // 0→1 with easing
  transitionDuration: number; // frames to complete transition
}

export interface ParticleEntity extends WorldEntity {
  size: number;
  color: number;
  alpha: number;
  lifetime: number;
  maxLifetime: number;
}
