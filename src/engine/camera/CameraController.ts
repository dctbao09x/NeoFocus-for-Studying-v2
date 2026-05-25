/**
 * CameraController — cinematic camera with parallax breathing, focus zoom,
 * event-triggered shakes, and world-state-reactive motion.
 */

import { lerp, clamp } from '../../core/constants';
import { CAMERA_DAMPING, CAMERA_DRIFT_AMPLITUDE } from '../../core/constants';
import type { WorldState, WorldEvent } from '../../core/WorldState';

export class CameraController {
  x = 0;
  y = 0;
  private targetX = 0;
  private targetY = 0;
  private shakeIntensity = 0;
  private shakeDecay = 0.88;
  private driftPhase = 0;
  zoom = 1;
  private targetZoom = 1;

  // Cinematic event state
  private cinematicTimer = 0;
  private cinematicTargetZoom = 1;
  private cinematicTargetY = 0;

  update(delta: number, worldState: WorldState, time: number): void {
    this.driftPhase += delta * 0.012;
    this.cinematicTimer = Math.max(0, this.cinematicTimer - delta);

    const inCinematic = this.cinematicTimer > 0;

    if (inCinematic) {
      // Cinematic override
      this.targetX = lerp(this.targetX, 0, 0.02);
      this.targetY = lerp(this.targetY, this.cinematicTargetY, 0.025);
      this.targetZoom = lerp(this.targetZoom, this.cinematicTargetZoom, 0.02);
    } else if (worldState.isInFocusMode) {
      // Deep focus: slow dramatic drift + slight zoom in
      const breathAmp = CAMERA_DRIFT_AMPLITUDE * 1.4;
      this.targetX = (Math.sin(this.driftPhase) * 0.6 + Math.sin(this.driftPhase * 0.43) * 0.4) * breathAmp;
      this.targetY = (Math.cos(this.driftPhase * 0.7) * 0.6 + Math.cos(this.driftPhase * 0.31) * 0.4) * breathAmp * 0.8;
      this.targetZoom = 1.018;
    } else if (worldState.isInFocus) {
      // Active focus: gentle breathing drift
      const breathAmp = 1.5 + worldState.focusEnergy * 0.8;
      this.targetX = (Math.sin(this.driftPhase * 0.5) * 0.6 + Math.sin(this.driftPhase * 0.27) * 0.4) * breathAmp;
      this.targetY = (Math.cos(this.driftPhase * 0.4) * 0.6 + Math.cos(this.driftPhase * 0.19) * 0.4) * breathAmp * 0.6;
      this.targetZoom = 1.002 + worldState.focusEnergy * 0.006;
    } else if (worldState.isInBreak) {
      // Break: calm, very slow drift downward slightly
      this.targetX = (Math.sin(this.driftPhase * 0.25) * 0.6 + Math.sin(this.driftPhase * 0.11) * 0.4) * 0.8;
      this.targetY = Math.cos(this.driftPhase * 0.18) * 0.6 + 2;
      this.targetZoom = 0.998;
    } else {
      this.targetX = Math.sin(this.driftPhase * 0.2) * 0.4;
      this.targetY = 0;
      this.targetZoom = 1.0;
    }

    const damp = CAMERA_DAMPING * (inCinematic ? 0.4 : 1);
    this.x = lerp(this.x, this.targetX, damp);
    this.y = lerp(this.y, this.targetY, damp);
    this.zoom = lerp(this.zoom, this.targetZoom, CAMERA_DAMPING * 0.5);

    if (this.shakeIntensity > 0.01) {
      this.x += (Math.random() * 2 - 1) * this.shakeIntensity;
      this.y += (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeIntensity *= this.shakeDecay;
    } else {
      this.shakeIntensity = 0;
    }
  }

  triggerShake(intensity: number): void {
    this.shakeIntensity = clamp(this.shakeIntensity + intensity, 0, 28);
  }

  /** Trigger a cinematic zoom-in toward crystal (session start) */
  triggerFocusZoom(): void {
    this.cinematicTimer = 90;
    this.cinematicTargetZoom = 1.04;
    this.cinematicTargetY = -8;
  }

  /** Trigger celebration zoom-out for session complete */
  triggerCelebrationZoom(): void {
    this.cinematicTimer = 120;
    this.cinematicTargetZoom = 0.96;
    this.cinematicTargetY = 6;
    this.triggerShake(6);
  }

  /** Trigger level-up dramatic pause */
  triggerLevelUp(): void {
    this.cinematicTimer = 150;
    this.cinematicTargetZoom = 1.06;
    this.cinematicTargetY = -12;
    this.triggerShake(4);
  }

  /** Trigger cinematic zoom and hold for era transition */
  triggerEraTransition(): void {
    this.cinematicTimer = 240; // Long hold
    this.cinematicTargetZoom = 1.08;
    this.cinematicTargetY = -15;
    this.triggerShake(2);
  }
}
