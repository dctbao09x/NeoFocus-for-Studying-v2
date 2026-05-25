/**
 * CompanionAI — Vietnamese soldier companion simulation.
 * Three soldiers: leader, medic, supply carrier.
 * Wave 2: Advanced organic animations, multi-phase cycles, weight/momentum,
 * asynchronous behavior to prevent robotic looping.
 */
import type { CompanionEntity, CompanionState, WorldState } from '../../core/WorldState';
import { clamp, seeded } from '../../core/constants';
import { COMPANION_TRANSITION_FRAMES } from '../../core/constants';

export interface CompanionBrain {
  // Motion & Wandering
  wanderTimer: number;
  wanderTarget: number;
  wanderSpeed: number;
  isWandering: boolean;
  curiosityX: number;
  curiosityTimer: number;
  isCurious: boolean;
  
  // States & Emotions
  sleepiness: number;       // 0–1 (fatigue from long march)
  sleepAccumTimer: number;
  happiness: number;        // 0–1 (morale/hope)
  happinessDecayTimer: number;
  emotionalState: 'calm' | 'determined' | 'relieved' | 'joyful';
  
  // Animation Triggers
  idleAnim: 'stand' | 'sit' | 'look_left' | 'look_right' | 'stretch' | 'adjust_gear';
  idleAnimTimer: number;
  animPhase: {
    legs: number;
    arms: number;
    head: number;
    breath: number;
  };
  footstepTimer: number;
  
  // Companionship
  celebrationDelay: number;
  celebrationTimer: number;
  affectionTarget: string | null;
  affectionTimer: number;
  personality: number; // 0-1 trait seed
}

const brains = new Map<string, CompanionBrain>();

// Cubic easing for smoother transitions
function cubicEaseInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createCompanion(
  species: CompanionEntity['species'],
  homeX: number,
  phaseOffset: number,
): CompanionEntity {
  const entity: CompanionEntity = {
    id: `companion_${species}`,
    species,
    homeX,
    position: { x: homeX, y: 0 },
    velocity: { x: 0, y: 0 },
    animationState: 'idle',
    phase: phaseOffset,
    alive: true,
    state: 'idle',
    targetState: 'idle',
    transitionProgress: 1,
    transitionDuration: COMPANION_TRANSITION_FRAMES,
  };

  const personality = seeded(species.charCodeAt(0) * 7 + phaseOffset);
  
  brains.set(entity.id, {
    wanderTimer: Math.floor(120 + personality * 240),
    wanderTarget: homeX,
    wanderSpeed: 0.4 + personality * 0.3,
    isWandering: false,
    curiosityX: homeX,
    curiosityTimer: 0,
    isCurious: false,
    
    sleepiness: 0,
    sleepAccumTimer: 0,
    happiness: 0.3,
    happinessDecayTimer: 0,
    emotionalState: 'calm',
    
    idleAnim: 'stand',
    idleAnimTimer: Math.floor(180 + personality * 300),
    animPhase: { legs: phaseOffset, arms: phaseOffset - 0.2, head: phaseOffset * 1.5, breath: phaseOffset * 0.8 },
    footstepTimer: 0,
    
    celebrationDelay: Math.floor(personality * 90),
    celebrationTimer: 0,
    affectionTarget: null,
    affectionTimer: 0,
    personality,
  });

  return entity;
}

export function desiredCompanionState(ws: WorldState): CompanionState {
  if (ws.sessionProgress > 0.985 && ws.isInFocus) return 'celebrate';
  if (ws.isInBreak) return ws.breakNotesOpen ? 'sleeping' : 'break';
  if (ws.isInFocus) return 'focus';
  if (ws.sessionProgress > 0.72) return 'tired';
  return 'idle';
}

export function updateCompanionAI(
  companion: CompanionEntity,
  desired: CompanionState,
  delta: number,
  time: number,
  ws: WorldState,
  width: number,
  groundY: number,
  allCompanions: CompanionEntity[],
): void {
  const brain = brains.get(companion.id);
  if (!brain) return;

  // ── State transition ──────────────────────────────────────────────────────
  if (companion.targetState !== desired) {
    if (desired === 'celebrate') {
      brain.celebrationDelay = Math.floor(brain.personality * 60);
      brain.celebrationTimer = brain.celebrationDelay;
    }
    companion.targetState = desired;
    companion.transitionProgress = 0;

    if (desired === 'focus') {
      brain.isCurious = true;
      brain.curiosityX = width * (0.42 + brain.personality * 0.16);
      brain.curiosityTimer = 240 + Math.floor(brain.personality * 180);
      brain.emotionalState = 'determined';
    }

    if (desired === 'celebrate') {
      brain.happiness = Math.min(1, brain.happiness + 0.35);
      brain.happinessDecayTimer = 300;
      brain.emotionalState = 'joyful';
    }
    
    if (desired === 'break') {
      brain.emotionalState = 'relieved';
    }
  }

  // Handle celebration delay
  if (companion.targetState === 'celebrate' && brain.celebrationTimer > 0) {
    brain.celebrationTimer -= delta;
    if (brain.celebrationTimer > 0) {
      companion.transitionProgress = Math.min(0.8, companion.transitionProgress + delta * (1 / companion.transitionDuration));
      _updatePosition(companion, brain, delta, time, width, groundY, ws);
      _updateAnimationPhases(companion, brain, delta, ws);
      return;
    }
  }

  // Advance transition
  const transitionSpeed = 1 / companion.transitionDuration;
  companion.transitionProgress = clamp(companion.transitionProgress + delta * transitionSpeed, 0, 1);
  if (companion.transitionProgress >= 1) {
    companion.state = companion.targetState;
  }

  companion.phase += delta * 0.08;
  _updateAnimationPhases(companion, brain, delta, ws);

  // ── Fatigue & Morale ──────────────────────────────────────────────────
  if (ws.isInFocus) {
    brain.sleepAccumTimer += delta;
    if (brain.sleepAccumTimer > 300) {
      brain.sleepiness = Math.min(1, brain.sleepiness + 0.012 * brain.personality);
      brain.sleepAccumTimer = 0;
    }
  } else if (ws.isInBreak) {
    brain.sleepiness = Math.max(0, brain.sleepiness - 0.005 * delta);
  }

  if (brain.happinessDecayTimer > 0) {
    brain.happinessDecayTimer -= delta;
  } else {
    brain.happiness = Math.max(0, brain.happiness - 0.0004 * delta);
  }

  if (ws.era === 'hope' || ws.era === 'peace') {
    brain.happiness = Math.min(1, brain.happiness + 0.001 * delta);
    if (brain.happiness > 0.8) brain.emotionalState = 'joyful';
  }

  // ── Idle animation variations ───────────────────────────────────────
  const currentState = companion.transitionProgress < 1 ? companion.state : companion.targetState;
  if (currentState === 'idle') {
    brain.idleAnimTimer -= delta;
    if (brain.idleAnimTimer <= 0) {
      const r = Math.random();
      // If highly fatigued, much higher chance to sit or rest
      if (brain.sleepiness > 0.6 && r < 0.5) {
        brain.idleAnim = 'sit';
      } else if (r < 0.25) {
        brain.idleAnim = 'sit';
      } else if (r < 0.45) {
        brain.idleAnim = 'look_left';
      } else if (r < 0.65) {
        brain.idleAnim = 'look_right';
      } else if (r < 0.75) {
        brain.idleAnim = 'stretch';
      } else if (r < 0.85) {
        brain.idleAnim = 'adjust_gear';
      } else {
        brain.idleAnim = 'stand';
      }
      
      // Keep idle animations running for irregular amounts of time
      brain.idleAnimTimer = 80 + Math.floor(Math.random() * 200) + (brain.personality * 100);
    }
  } else {
    brain.idleAnim = 'stand';
  }

  // ── Companionship (Affection/Formation) ─────────────────────────────
  brain.affectionTimer -= delta;
  if (brain.affectionTimer <= 0 && currentState === 'idle') {
    if (Math.random() < 0.15) {
      const others = allCompanions.filter((c) => c.id !== companion.id);
      if (others.length > 0) {
        brain.affectionTarget = others[Math.floor(Math.random() * others.length)].id;
        brain.affectionTimer = 180 + Math.floor(Math.random() * 360);
      }
    } else {
      brain.affectionTarget = null;
      brain.affectionTimer = 120 + Math.floor(Math.random() * 240);
    }
  }

  _updatePosition(companion, brain, delta, time, width, groundY, ws);

  const transitionEase = cubicEaseInOut(companion.transitionProgress);
  const inTransition = companion.transitionProgress < 1;
  const anticipation = inTransition && companion.transitionProgress < 0.22
    ? Math.sin((companion.transitionProgress / 0.22) * Math.PI) * -6
    : 0;

  companion.position.y = groundY - 10 + anticipation + (1 - transitionEase) * 3;
  companion.animationState = brain.idleAnim;
  
  // Send data to renderer through velocity vector (hack to avoid interface changes)
  companion.velocity.x = brain.sleepiness;
  companion.velocity.y = brain.happiness;
}

function _updateAnimationPhases(companion: CompanionEntity, brain: CompanionBrain, delta: number, ws: WorldState): void {
  const currentState = companion.transitionProgress < 1 ? companion.state : companion.targetState;
  
  // Independent breathing cycle (~0.8Hz but variable)
  const breathSpeed = currentState === 'focus' ? 0.08 : (currentState === 'sleeping' ? 0.03 : 0.05);
  brain.animPhase.breath += delta * breathSpeed;
  
  if (currentState === 'focus') {
    // Marching phases (arms slightly delayed from legs)
    const marchSpeed = 0.12 + brain.personality * 0.02;
    brain.animPhase.legs += delta * marchSpeed;
    brain.animPhase.arms = brain.animPhase.legs - 0.4; // Delay arms
    brain.animPhase.head = brain.animPhase.legs; // Head bob syncs with steps
    
    // Footstep dust triggers (roughly every half cycle)
    const cycle = (brain.animPhase.legs / Math.PI) % 2;
    if (cycle > 0.9 && cycle < 1.1 && brain.footstepTimer <= 0) {
      brain.footstepTimer = 15; // Cooldown
    }
    if (brain.footstepTimer > 0) brain.footstepTimer -= delta;
  } else {
    // Return arms/legs to neutral gradually
    brain.animPhase.legs += (0 - brain.animPhase.legs) * 0.1;
    brain.animPhase.arms += (0 - brain.animPhase.arms) * 0.1;
    brain.animPhase.head += delta * 0.03; // Slow looking around
  }
}

function _updatePosition(
  companion: CompanionEntity,
  brain: CompanionBrain,
  delta: number,
  time: number,
  width: number,
  groundY: number,
  ws: WorldState,
): void {
  const currentState = companion.transitionProgress < 1 ? companion.state : companion.targetState;
  let targetX = companion.homeX * width;

  if (currentState === 'focus') {
    // Fatigue slows down the march speed substantially
    const fatigueSlowdown = (1 - brain.sleepiness * 0.4);
    const marchSpeed = (0.8 + brain.personality * 0.2) * fatigueSlowdown;
    const marchSway = Math.sin(time * marchSpeed + companion.phase) * 20 * fatigueSlowdown;
    if (brain.isCurious) {
      brain.curiosityTimer -= delta;
      if (brain.curiosityTimer <= 0) brain.isCurious = false;
      else targetX = brain.curiosityX + marchSway;
    } else {
      targetX = companion.homeX * width + Math.sin(time * 0.6 + companion.phase) * 24 * fatigueSlowdown + marchSway * 0.5;
    }

  } else if (currentState === 'idle') {
    brain.wanderTimer -= delta;
    if (brain.wanderTimer <= 0) {
      const spread = 0.15;
      brain.wanderTarget = clamp(
        companion.homeX + (Math.random() - 0.5) * spread,
        0.1, 0.9,
      ) * width;
      brain.isWandering = Math.random() > 0.35;
      brain.wanderTimer = 100 + Math.floor(Math.random() * 240) + (brain.personality * 120);
    }

    if (brain.isWandering) {
      targetX = brain.wanderTarget;
    } else {
      // Very slow natural sway
      targetX = companion.homeX * width + Math.sin(time * 0.2 + companion.phase) * 8;
    }

    if (brain.affectionTarget) {
      // Move closer to friend
      targetX = clamp(brain.curiosityX + (Math.random() - 0.5) * 20, width * 0.1, width * 0.9);
    }

  } else if (currentState === 'sleeping' || currentState === 'break') {
    // Gather closely around campfire (campfire is at 0.5 width offset by 120px)
    targetX = width * 0.5 - 120 + (companion.homeX - 0.5) * width * 0.3;

  } else if (currentState === 'tired') {
    targetX = companion.homeX * width + Math.sin(time * 0.1 + companion.phase) * 4;

  } else if (currentState === 'celebrate') {
    if (ws.era === 'peace' || ws.era === 'hope') {
      targetX = width * 0.5 + Math.sin(time * 1.5 + companion.phase) * 30;
    } else {
      targetX = companion.homeX * width + Math.sin(time * 2.5 + companion.phase) * 30;
    }
  }

  // Momentum-based steering
  const steeringSpeed = currentState === 'focus' ? 0.03 * (1 - brain.sleepiness * 0.3) :
    currentState === 'celebrate' ? 0.1 :
    brain.isWandering ? 0.012 : 0.025;

  const diff = targetX - companion.position.x;
  companion.velocity.x += (diff * steeringSpeed - companion.velocity.x) * 0.1 * delta;

  // Max velocity also reduced by fatigue
  const fatigueMax = (1 - brain.sleepiness * 0.3);
  const maxVel = (brain.isWandering ? 0.6 : 2.0) * fatigueMax;
  companion.velocity.x = clamp(companion.velocity.x, -maxVel, maxVel);
  companion.position.x += companion.velocity.x * delta;
}

export function getCompanionBrain(id: string): CompanionBrain | undefined {
  return brains.get(id);
}
