/**
 * CompanionRenderer — draws pixel-art Vietnamese soldiers.
 * Wave 2: Organic rendering with independent limb phases, breathing scaling,
 * ground shadows, idle variety, and emotional body language.
 */
import { Graphics } from 'pixi.js';
import type { CompanionEntity, CompanionState, WorldState } from '../../core/WorldState';
import { getCompanionBrain } from './CompanionAI';
import { SCALE_CONSTANTS } from '../constants/SCALE_CONSTANTS';

export class CompanionRenderer {
  constructor(private g: Graphics) {}

  render(companions: CompanionEntity[], ws: WorldState, time: number, screenWidth = 1280): void {
    this.g.clear();
    const baseScale = Math.max(0.72, Math.min(1.12, screenWidth / 1280));
    const scale = baseScale * SCALE_CONSTANTS.SOLDIER;
    
    // 1. Draw shadows first (under all companions)
    for (const c of companions) {
      const state = c.transitionProgress < 1 ? c.state : c.targetState;
      this.drawShadow(c, state, scale);
    }
    
    // 2. Draw companions (sort by Y if we had variable depth, but they're mostly same Y)
    for (const c of companions) {
      const state: CompanionState = c.transitionProgress < 1 ? c.state : c.targetState;
      this.drawCompanion(c, state, scale, time, ws);
    }
  }

  private drawShadow(c: CompanionEntity, state: CompanionState, scale: number): void {
    const s = scale;
    const ox = Math.round(c.position.x);
    // Base Y before bounce
    const oy = Math.round(c.position.y);
    
    // Shadow gets wider when sitting
    let shadowW = 24 * s;
    if (state === 'break' || state === 'sleeping' || c.animationState === 'sit') {
      shadowW = 34 * s;
    }
    
    this.g.ellipse(ox, oy, shadowW, 4 * s).fill({ color: 0x0a0604, alpha: 0.4 });
  }

  private drawCompanion(c: CompanionEntity, state: CompanionState, scale: number, time: number, ws: WorldState): void {
    const brain = getCompanionBrain(c.id);
    if (!brain) return;
    
    const sleepiness = brain.sleepiness;
    const happiness = brain.happiness;
    const idleAnim = brain.idleAnim;

    // Organic breathing: Slow vertical scale stretch
    const breathScale = 1 + Math.sin(brain.animPhase.breath) * 0.03;

    // Bounce from leg phase (marching) or standard phase
    let bounce = 0;
    if (state === 'focus') {
      bounce = Math.abs(Math.sin(brain.animPhase.legs)) * -6;
    } else if (state === 'celebrate') {
      bounce = Math.sin(c.phase * 8) * -10;
    } else if (state === 'break' || state === 'sleeping') {
      bounce = 10;
    } else if (state === 'idle' && idleAnim === 'sit') {
      bounce = 14;
    } else if (state === 'idle' && idleAnim === 'stretch') {
      bounce = Math.sin(c.phase * 4) * -3 - 1;
    } else {
      // Gentle shifting
      bounce = Math.sin(c.phase * 1.5) * 1.5;
    }

    const sleepyBob = sleepiness > 0.5 ? Math.sin(c.phase * 1.2) * 2 * sleepiness : 0;

    const s = scale;
    const px = (v: number) => Math.round(v * s);
    const ox = Math.round(c.position.x);
    const oy = Math.round(c.position.y + bounce + sleepyBob);

    const isPeace = ws.era === 'peace' || ws.era === 'hope';

    // Apply breathing scale transform vertically
    // We simulate this by adjusting the Y rendering offsets where needed, 
    // or just scaling the whole container if we were using containers.
    // For pure graphics, we'll bake the breath into the height calculations.
    const bh = (v: number) => Math.round(v * s * breathScale);

    switch (c.species) {
      case 'soldier-leader': 
        this.drawSoldierLeader(ox, oy, px, bh, state, brain, time, ws, isPeace); 
        break;
      case 'soldier-medic':  
        this.drawSoldierMedic(ox, oy, px, bh, state, brain, time, ws, isPeace); 
        break;
      case 'soldier-supply': 
        this.drawSoldierSupply(ox, oy, px, bh, state, brain, time, ws, isPeace); 
        break;
    }

    // Footstep dust during march
    if (state === 'focus' && brain.footstepTimer > 10) {
      this.drawFootstepDust(ox, oy, px, brain.animPhase.legs);
    }

    if (happiness > 0.7 && (state === 'idle' || state === 'celebrate')) {
      this.drawHopeSparkles(ox, oy, px, c.phase, happiness, time);
    }

    if (sleepiness > 0.55 && state !== 'break' && state !== 'sleeping') {
      this.drawZzz(ox, oy, px, c.phase, sleepiness, time);
    }
  }

  // ── Soldier Leader ──────────────────────────────────────────────────────────
  private drawSoldierLeader(
    ox: number, oy: number, px: (v: number) => number, bh: (v: number) => number,
    state: CompanionState, brain: any, time: number, ws: WorldState, isPeace: boolean
  ): void {
    const g = this.g;
    const skin = 0xe8c8a0;
    const uniform = isPeace ? 0x6a7a58 : 0x4a5a28;
    const helmet = isPeace ? 0x7a6a48 : 0x5a5a38;
    const blink = state === 'sleeping' || state === 'break' ||
      (Math.sin(brain.animPhase.head * 2.1) > 0.94 && state === 'idle');

    const headTilt = brain.idleAnim === 'look_left' ? -4 :
      brain.idleAnim === 'look_right' ? 4 : 0;
      
    // Head bob matches steps
    const headBob = state === 'focus' ? Math.sin(brain.animPhase.head) * 2 : 0;

    // Pith helmet
    g.rect(ox - px(14) + headTilt, oy - bh(76) + headBob, px(30), px(8)).fill(helmet);
    g.rect(ox - px(10) + headTilt, oy - bh(78) + headBob, px(22), px(6)).fill(helmet);
    g.rect(ox - px(16) + headTilt, oy - bh(68) + headBob, px(34), px(4)).fill({ color: helmet, alpha: 0.9 });

    // Face
    g.rect(ox - px(10) + headTilt, oy - bh(66) + headBob, px(22), px(22)).fill(skin);
    g.rect(ox - px(5) + headTilt, oy - bh(56) + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);
    g.rect(ox + px(6) + headTilt, oy - bh(56) + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);

    // Body
    const bodySquat = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    g.rect(ox - px(12), oy - bh(44) + bodySquat, px(26), bh(28) - bodySquat).fill(uniform);
    g.rect(ox - px(12), oy - bh(20) + bodySquat, px(26), px(3)).fill(0x3a2a18);

    // Arms
    const isWartimeCarrying = ws.era === 'war' && !isPeace;
    const armSwing = state === 'focus' ? Math.sin(brain.animPhase.arms) * 8 :
      state === 'celebrate' ? -10 :
      brain.idleAnim === 'stretch' ? -12 : 
      brain.idleAnim === 'adjust_gear' ? -6 : 0;
      
    const rightArmSwing = state === 'focus' ? -Math.sin(brain.animPhase.arms) * 8 : -armSwing;

    if (isWartimeCarrying) {
      // Tactical Carry Posture
      const rx = ox - px(18);
      const ry = oy - bh(34) + armSwing;
      
      // Right Hand (Back - holding grip/stock)
      g.rect(ox + px(10), oy - bh(40), px(12), px(6)).fill(uniform); // shoulder to grip
      g.rect(rx + px(2), ry + px(2), px(8), px(6)).fill(skin); // hand on grip
      
      // Left Hand (Front - holding handguard)
      g.rect(ox - px(15), oy - bh(40) + armSwing, px(18), px(6)).fill(uniform); // shoulder reaching forward
      g.rect(rx + px(20), ry + px(2), px(8), px(6)).fill(skin); // hand on handguard
    } else {
      // Normal / Peace Posture
      g.rect(ox - px(20), oy - bh(42) + armSwing, px(7), bh(22)).fill(uniform);
      g.rect(ox - px(20), oy - bh(20) + armSwing, px(7), px(6)).fill(skin);
      
      g.rect(ox + px(15), oy - bh(42) + rightArmSwing, px(7), bh(22)).fill(uniform);
      g.rect(ox + px(15), oy - bh(20) + rightArmSwing, px(7), px(6)).fill(skin);
    }

    // Gear
    if (ws.era === 'war' || ws.era === 'recovery') {
      g.rect(ox + px(10), oy - bh(60), px(3), bh(34)).fill({ color: 0x4a3a28, alpha: 0.6 });
    }

    if (state === 'focus') {
      g.rect(ox - px(16), oy - bh(28), px(14), px(10)).fill({ color: 0xffe9aa, alpha: 0.7 });
    }

    // Legs
    const legL = state === 'focus' ? Math.sin(brain.animPhase.legs) * 8 : 0;
    const legR = state === 'focus' ? -Math.sin(brain.animPhase.legs) * 8 : 0;
    const legSit = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    
    g.rect(ox - px(10), oy - px(16) + legSit, px(7), px(16) + (legL > 0 ? 0 : legL)).fill(uniform);
    g.rect(ox + px(5), oy - px(16) + legSit, px(7), px(16) + (legR > 0 ? 0 : legR)).fill(uniform);
    
    g.rect(ox - px(11), oy - px(2) + legSit + (legL < 0 ? 0 : -legL), px(9), px(5)).fill(0x2a1c12);
    g.rect(ox + px(4), oy - px(2) + legSit + (legR < 0 ? 0 : -legR), px(9), px(5)).fill(0x2a1c12);

    if (!isPeace) {
      g.rect(ox - px(2) + headTilt, oy - bh(75) + headBob, px(6), px(4)).fill({ color: 0xffdd00, alpha: 0.6 });
      
      // Equip AK-47 in War Mode
      if (ws.era === 'war') {
        this.drawAK47(ox, oy, px, bh, state, brain, armSwing);
      }
    }
  }

  private drawAK47(
    ox: number, oy: number, px: (v: number) => number, bh: (v: number) => number,
    state: CompanionState, brain: any, armSwing: number
  ): void {
    const g = this.g;
    const metal = 0x2a2a2a;
    const wood = 0x6a3a1a;
    
    // Rifle position relative to body/arms
    const rx = ox - px(18);
    const ry = oy - bh(34) + armSwing;
    const isFocus = state === 'focus';
    
    // Barrel & Receiver
    g.rect(rx, ry, px(32), px(3)).fill(metal);
    g.rect(rx + px(8), ry - px(1), px(12), px(5)).fill(metal);
    
    // Stock (Wood)
    g.rect(rx - px(8), ry - px(1), px(8), px(6)).fill(wood);
    
    // Handguard (Wood)
    g.rect(rx + px(20), ry + px(1), px(6), px(3)).fill(wood);
    
    // Banana Magazine (Metal, curved)
    const magX = rx + px(12);
    const magY = ry + px(4);
    g.poly([
      magX, magY,
      magX + px(4), magY,
      magX + px(2), magY + px(8),
      magX - px(2), magY + px(6)
    ]).fill(metal);
  }

  // ── Soldier Medic ───────────────────────────────────────────────────────────
  private drawSoldierMedic(
    ox: number, oy: number, px: (v: number) => number, bh: (v: number) => number,
    state: CompanionState, brain: any, time: number, ws: WorldState, isPeace: boolean
  ): void {
    const g = this.g;
    const skin = 0xe8c8a0;
    const uniform = isPeace ? 0x6a7a58 : 0x4a5a28;
    const helmet = isPeace ? 0x7a6a48 : 0x5a5a38;
    const blink = state === 'sleeping' || state === 'break' ||
      (Math.sin(brain.animPhase.head * 2.1) > 0.94);

    const headTilt = brain.idleAnim === 'look_left' ? -4 : brain.idleAnim === 'look_right' ? 4 : 0;
    const headBob = state === 'focus' ? Math.sin(brain.animPhase.head) * 2 : 0;

    g.rect(ox - px(12) + headTilt, oy - bh(74) + headBob, px(26), px(10)).fill(helmet);
    g.rect(ox - px(14) + headTilt, oy - bh(66) + headBob, px(30), px(4)).fill({ color: helmet, alpha: 0.9 });

    g.rect(ox - px(10) + headTilt, oy - bh(64) + headBob, px(22), bh(20)).fill(skin);
    g.rect(ox - px(5) + headTilt, oy - bh(54) + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);
    g.rect(ox + px(6) + headTilt, oy - bh(54) + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);

    const bodySquat = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    g.rect(ox - px(12), oy - bh(44) + bodySquat, px(26), bh(28) - bodySquat).fill(uniform);

    // Left arm
    const armSwing = state === 'focus' ? Math.sin(brain.animPhase.arms) * 7 : 0;
    const rightArmSwing = state === 'focus' ? -Math.sin(brain.animPhase.arms) * 7 : 0;

    g.rect(ox - px(20), oy - bh(42) + armSwing, px(7), bh(22)).fill(uniform);
    g.rect(ox - px(21), oy - bh(36) + armSwing, px(9), px(6)).fill(0xffffff);
    g.rect(ox - px(19), oy - bh(35) + armSwing, px(5), px(1)).fill(0xcc2222);
    g.rect(ox - px(18), oy - bh(36) + armSwing, px(3), px(4)).fill(0xcc2222);
    g.rect(ox - px(20), oy - bh(20) + armSwing, px(7), px(6)).fill(skin);

    // Right arm
    // In break, writing a letter animation
    let writeOffset = 0;
    if (state === 'break' && brain.idleAnim !== 'look_left') {
      writeOffset = Math.sin(time * 8) * 2; // Hand moving
      g.rect(ox + px(4), oy - bh(24) + bodySquat, px(12), px(10)).fill({ color: 0xe8e0d0, alpha: 0.8 }); // Paper
      g.rect(ox + px(15), oy - bh(42) - 4, px(7), bh(22)).fill(uniform);
      g.rect(ox + px(15) - writeOffset, oy - bh(20) - 4, px(7), px(6)).fill(skin); // Writing hand
    } else {
      g.rect(ox + px(15), oy - bh(42) + rightArmSwing, px(7), bh(22)).fill(uniform);
      g.rect(ox + px(15), oy - bh(20) + rightArmSwing, px(7), px(6)).fill(skin);
    }

    // Medical bag
    const bagSway = state === 'focus' ? -armSwing * 0.5 : 0; // Sway opposing the arm
    g.rect(ox + px(10) + bagSway, oy - bh(38) + bodySquat, px(12), px(10)).fill({ color: 0xffffff, alpha: 0.6 });
    g.rect(ox + px(13) + bagSway, oy - bh(36) + bodySquat, px(6), px(2)).fill(0xcc2222);
    g.rect(ox + px(14) + bagSway, oy - bh(37) + bodySquat, px(4), px(6)).fill(0xcc2222);

    // Legs
    const legL = state === 'focus' ? Math.sin(brain.animPhase.legs) * 8 : 0;
    const legR = state === 'focus' ? -Math.sin(brain.animPhase.legs) * 8 : 0;
    const legSit = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    
    g.rect(ox - px(10), oy - px(16) + legSit, px(7), px(16) + (legL > 0 ? 0 : legL)).fill(uniform);
    g.rect(ox + px(5), oy - px(16) + legSit, px(7), px(16) + (legR > 0 ? 0 : legR)).fill(uniform);
    
    g.rect(ox - px(11), oy - px(2) + legSit + (legL < 0 ? 0 : -legL), px(9), px(5)).fill(0x2a1c12);
    g.rect(ox + px(4), oy - px(2) + legSit + (legR < 0 ? 0 : -legR), px(9), px(5)).fill(0x2a1c12);
  }

  // ── Soldier Supply ──────────────────────────────────────────────────────────
  private drawSoldierSupply(
    ox: number, oy: number, px: (v: number) => number, bh: (v: number) => number,
    state: CompanionState, brain: any, time: number, ws: WorldState, isPeace: boolean
  ): void {
    const g = this.g;
    const skin = 0xe8c8a0;
    const uniform = isPeace ? 0x6a7a58 : 0x4a5a28;
    const helmet = isPeace ? 0x7a6a48 : 0x5a5a38;
    const blink = state === 'sleeping' || state === 'break' ||
      (Math.sin(brain.animPhase.head * 2.1) > 0.94);

    const headTilt = brain.idleAnim === 'look_left' ? -4 : brain.idleAnim === 'look_right' ? 4 : 0;
    const headBob = state === 'focus' ? Math.sin(brain.animPhase.head) * 2 : 0;

    g.rect(ox - px(12) + headTilt, oy - bh(72) + headBob, px(26), px(10)).fill(helmet);
    g.rect(ox - px(14) + headTilt, oy - bh(64) + headBob, px(30), px(4)).fill({ color: helmet, alpha: 0.9 });

    const hunch = state === 'focus' ? px(6) : 0; 
    g.rect(ox - px(10) + headTilt, oy - bh(62) + hunch + headBob, px(22), bh(20)).fill(skin);
    g.rect(ox - px(5) + headTilt, oy - bh(52) + hunch + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);
    g.rect(ox + px(6) + headTilt, oy - bh(52) + hunch + headBob, px(3), blink ? px(1) : px(4)).fill(0x1a1a1a);

    const bodySquat = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    g.rect(ox - px(12), oy - bh(42) + bodySquat, px(26), bh(26) - bodySquat).fill(uniform);

    // Large backpack — delayed momentum in focus
    const bpSway = state === 'focus' ? Math.sin(brain.animPhase.legs - 0.8) * 4 : 0;
    const bpAlpha = (state === 'break' || state === 'sleeping') ? 0.5 : 0.85; 
    const bpX = (state === 'break' || state === 'sleeping') ? ox + px(24) : ox - px(18) + bpSway; 
    const bpY = (state === 'break' || state === 'sleeping') ? oy - px(12) : oy - bh(50) + hunch;
    
    g.rect(bpX, bpY, px(20), bh(26)).fill({ color: 0x4a5a30, alpha: bpAlpha });
    g.rect(bpX + px(2), bpY + px(3), px(16), px(4)).fill({ color: 0x3a4a20, alpha: bpAlpha });
    
    if (state !== 'break' && state !== 'sleeping') {
      g.rect(ox - px(4), oy - bh(44), px(3), bh(18)).fill({ color: 0x3a3a28, alpha: 0.6 });
    }

    const armSwing = state === 'focus' ? Math.sin(brain.animPhase.arms) * 6 : 0;
    const rightArmSwing = state === 'focus' ? -Math.sin(brain.animPhase.arms) * 6 : 0;

    g.rect(ox - px(20), oy - bh(40) + armSwing + hunch, px(7), bh(20)).fill(uniform);
    g.rect(ox - px(20), oy - bh(20) + armSwing + hunch, px(7), px(6)).fill(skin);
    
    // Eating animation in break
    let eatOffset = 0;
    if (state === 'break') {
      eatOffset = Math.sin(time * 5) > 0 ? 6 : 0;
      g.rect(ox + px(15), oy - bh(40) - eatOffset, px(7), bh(20)).fill(uniform);
      g.rect(ox + px(15), oy - bh(20) - eatOffset, px(7), px(6)).fill(skin);
      // Food/Canteen
      g.rect(ox + px(13), oy - bh(22) - eatOffset, px(10), px(8)).fill(0x3a4a28);
    } else {
      g.rect(ox + px(15), oy - bh(40) + rightArmSwing, px(7), bh(20)).fill(uniform);
      g.rect(ox + px(15), oy - bh(20) + rightArmSwing, px(7), px(6)).fill(skin);
    }

    // Legs
    const legL = state === 'focus' ? Math.sin(brain.animPhase.legs) * 8 : 0;
    const legR = state === 'focus' ? -Math.sin(brain.animPhase.legs) * 8 : 0;
    const legSit = (brain.idleAnim === 'sit' || state === 'break' || state === 'sleeping') ? px(8) : 0;
    
    g.rect(ox - px(10), oy - px(16) + legSit, px(7), px(16) + (legL > 0 ? 0 : legL)).fill(uniform);
    g.rect(ox + px(5), oy - px(16) + legSit, px(7), px(16) + (legR > 0 ? 0 : legR)).fill(uniform);
    
    g.rect(ox - px(11), oy - px(2) + legSit + (legL < 0 ? 0 : -legL), px(9), px(5)).fill(0x2a1c12);
    g.rect(ox + px(4), oy - px(2) + legSit + (legR < 0 ? 0 : -legR), px(9), px(5)).fill(0x2a1c12);
  }

  private drawFootstepDust(ox: number, oy: number, px: (v: number) => number, phase: number): void {
    // Quick burst of dust at feet
    this.g.ellipse(ox - px(10), oy + px(2), px(8), px(3)).fill({ color: 0x4a3a28, alpha: 0.4 });
  }

  // ── Hope Sparkles (warm gold, subtle) ───────────────────────────────────
  private drawHopeSparkles(ox: number, oy: number, px: (v: number) => number, phase: number, happiness: number, time: number): void {
    const g = this.g;
    const count = Math.floor(1 + happiness * 2);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + time * 1.8 + phase;
      const r = px(18) + Math.sin(time * 2.5 + i) * px(5);
      const sx = ox + Math.cos(angle) * r;
      const sy = oy - px(80) + Math.sin(angle * 0.7) * px(8);
      const flicker = (Math.sin(time * 6 + i * 2.3) + 1) * 0.5;
      g.rect(Math.round(sx), Math.round(sy), px(2), px(2)).fill({ color: 0xf8d878, alpha: 0.4 * flicker * happiness });
    }
  }

  // ── Fatigue ZZZ ─────────────────────────────────────────────────────────
  private drawZzz(ox: number, oy: number, px: (v: number) => number, phase: number, sleepiness: number, time: number): void {
    const g = this.g;
    for (let i = 0; i < 2; i++) {
      const sz = px(3 + i * 2);
      const rise = ((time * 15 + i * 30) % 60);
      const sx = ox + px(18) + i * px(4);
      const sy = oy - px(80) - rise;
      const alpha = Math.max(0, sleepiness * (1 - rise / 60)) * 0.6;
      g.rect(sx, sy, sz, px(2)).fill({ color: 0xc4b5fd, alpha });
      g.rect(sx, sy + px(2), px(2), px(2)).fill({ color: 0xc4b5fd, alpha });
      g.rect(sx, sy + px(4), sz, px(2)).fill({ color: 0xc4b5fd, alpha });
    }
  }
}
