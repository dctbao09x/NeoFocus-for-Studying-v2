/**
 * WorldTimeline — smooth interpolation manager for world transitions.
 * Prevents abrupt switching between states (weather, lighting, biome).
 * Each tracked value smoothly converges to its target over a set duration.
 */

import { lerp, ease } from '../../core/constants';

interface Transition {
  current: number;
  target: number;
  duration: number;  // in frames
  elapsed: number;
  startValue: number;
}

export class WorldTimeline {
  private transitions = new Map<string, Transition>();

  /** Set a new target for a tracked value. Starts interpolating immediately. */
  setTarget(key: string, target: number, durationFrames: number): void {
    const existing = this.transitions.get(key);
    const current = existing ? this.get(key) : target;
    this.transitions.set(key, {
      current,
      target,
      duration: durationFrames,
      elapsed: 0,
      startValue: current,
    });
  }

  /** Advance all transitions by one delta (in frames). */
  update(delta: number): void {
    for (const [key, t] of this.transitions) {
      t.elapsed = Math.min(t.duration, t.elapsed + delta);
      const progress = t.duration > 0 ? ease(t.elapsed / t.duration) : 1;
      t.current = lerp(t.startValue, t.target, progress);
      if (t.elapsed >= t.duration) {
        t.current = t.target;
      }
      this.transitions.set(key, t);
    }
  }

  /** Get the current interpolated value (returns target if key unknown). */
  get(key: string): number {
    return this.transitions.get(key)?.current ?? 0;
  }

  /** True when a transition has not yet completed. */
  isAnimating(key: string): boolean {
    const t = this.transitions.get(key);
    return !!t && t.elapsed < t.duration;
  }
}
