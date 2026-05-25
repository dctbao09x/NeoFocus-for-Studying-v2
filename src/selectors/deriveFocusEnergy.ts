/**
 * deriveFocusEnergy — how "charged" the world currently is (0–1).
 * Rises during active focus sessions, decays on break/idle.
 * Drives glow intensity, particle brightness, companion energy.
 */
import type { AppState } from '../store';

export function deriveFocusEnergy(s: AppState, sessionProgress: number): number {
  if (!s.isRunning) return Math.min(0.18, sessionProgress * 0.18); // Residual glow
  if (s.mode === 'shortBreak' || s.mode === 'longBreak') return 0.05;
  // Ramps from 0.22 at session start to 1.0 near session end
  return Math.min(1, 0.22 + sessionProgress * 0.78);
}
