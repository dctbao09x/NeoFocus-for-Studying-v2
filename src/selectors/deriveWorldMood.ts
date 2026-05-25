/**
 * deriveWorldMood — emotional warmth of the world (0–1).
 * Driven by streak + completed tasks + recent sessions.
 * Used to modulate particle density, ambient brightness, companion happiness.
 */
import type { AppState } from '../store';

export function deriveWorldMood(s: AppState): number {
  const streakScore = Math.min(1, s.streak / 14);           // Full mood at 2-week streak
  const sessionScore = Math.min(1, s.sessions.length / 50); // Rich world after 50 sessions
  const completionScore = (() => {
    const total = s.tasks.length;
    if (total === 0) return 0;
    const done = s.tasks.filter((t) => t.completed).length;
    return done / total;
  })();
  const energyBoost = s.isRunning ? 0.12 : 0;

  return Math.min(1, streakScore * 0.4 + sessionScore * 0.3 + completionScore * 0.2 + energyBoost);
}
