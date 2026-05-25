/**
 * deriveWorldState — computes the full WorldState from the Zustand store.
 * 4-stage Vietnamese wartime-to-peace progression.
 * This is the ONLY place where raw store values are translated into WorldState.
 */

import type { AppState } from '../store';
import type { WorldState, WorldWeather, BiomeId, WorldTimeOfDay, Era } from '../core/WorldState';
import { getBiomeForSessions, PEACE_SESSION_THRESHOLD } from '../core/constants';
import { deriveFocusEnergy } from './deriveFocusEnergy';
import { deriveWorldMood } from './deriveWorldMood';

export function deriveWorldState(s: AppState): WorldState {
  const isBreak = s.mode === 'shortBreak' || s.mode === 'longBreak';
  const isPomodoro = s.mode === 'pomodoro';

  const maxTime = isBreak
    ? (s.mode === 'shortBreak' ? s.config.shortBreak : s.config.longBreak)
    : s.config.pomodoro;
  const sessionProgress = maxTime > 0 ? Math.max(0, 1 - s.timeLeft / maxTime) : 0;

  const focusEnergy = deriveFocusEnergy(s, sessionProgress);
  const worldMood = deriveWorldMood(s);

  // ── 4-Stage Narrative Progression ────────────────────────────────────────
  // Count completed pomodoro sessions (today only for daily journey reset)
  const today = new Date().toISOString().slice(0, 10);
  const completedFocusSessions = s.sessions.filter(
    sess => sess.mode === 'pomodoro' && sess.date.startsWith(today)
  ).length;

  // Determine era from session count
  // 0 sessions → war, 2 → recovery, 4 → hope, 5+ → peace
  let era: Era;
  if (completedFocusSessions >= 5) era = 'peace';
  else if (completedFocusSessions >= 4) era = 'hope';
  else if (completedFocusSessions >= 2) era = 'recovery';
  else era = 'war';

  // Smooth total progress across all eras (0 = war start, 1 = full peace)
  const partialProgress = isPomodoro ? sessionProgress * 0.5 : 0; // Current session contributes partial progress
  const totalEraProgress = Math.min(1, (completedFocusSessions + partialProgress) / PEACE_SESSION_THRESHOLD);

  // eraProgress = progress WITHIN current era (0→1)
  let eraProgress: number;
  if (era === 'war') eraProgress = Math.min(1, (completedFocusSessions + partialProgress) / 2);
  else if (era === 'recovery') eraProgress = Math.min(1, (completedFocusSessions - 2 + partialProgress) / 2);
  else if (era === 'hope') eraProgress = Math.min(1, (completedFocusSessions - 4 + partialProgress) / 1);
  else eraProgress = 1;

  const biome = getBiomeForSessions(completedFocusSessions);
  const biomeId: BiomeId = biome.id;

  // ── Time of Day ──────────────────────────────────────────────────────────
  let timeOfDay: WorldTimeOfDay;
  if (era === 'war') {
    timeOfDay = isBreak ? 'night' : 'sunset'; // War always feels like fiery sunset
  } else if (era === 'recovery') {
    timeOfDay = isBreak ? 'night' : 'day'; // Overcast day
  } else if (era === 'hope') {
    timeOfDay = isBreak ? 'sunset' : 'morning'; // Hopeful morning
  } else {
    timeOfDay = isBreak ? 'sunset' : 'day'; // Peaceful golden day
  }

  // ── Weather ───────────────────────────────────────────────────────────────
  let weather: WorldWeather;
  if (era === 'war') {
    if (isBreak) weather = 'ember';
    else if (s.isRunning) weather = focusEnergy > 0.5 ? 'ash' : 'smoke';
    else weather = 'smoke';
  } else if (era === 'recovery') {
    weather = isBreak ? 'stars' : 'rain'; // Cleansing rain
  } else if (era === 'hope') {
    weather = isBreak ? 'stars' : 'clear';
  } else {
    weather = isBreak ? 'stars' : 'clear';
  }

  // ── Break notes ───────────────────────────────────────────────────────────
  const breakNotesOpen = isBreak && (s.breakNotes.length > 0 || false);

  return {
    era,
    eraProgress,
    totalEraProgress,
    completedFocusSessions,
    timeOfDay,
    weather,
    biome: biomeId,
    focusEnergy,
    worldMood,
    streakLevel: s.streak,
    isInFocus: isPomodoro && s.isRunning,
    isInBreak: isBreak,
    isInFocusMode: s.focusMode,
    sessionProgress,
    level: s.level,
    xp: s.xp,
    breakNotesOpen,
  };
}
