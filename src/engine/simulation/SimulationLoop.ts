/**
 * SimulationLoop — centralized tick that drives every engine sub-system.
 * Provides parallax camera offset so each layer can move at its own depth speed.
 */
import type { Application, Graphics, Container } from 'pixi.js';
import type { WorldState, WorldEvent, CompanionEntity } from '../../core/WorldState';
import { SkyRenderer } from '../rendering/SkyRenderer';
import { MountainRenderer } from '../rendering/MountainRenderer';
import { WarEnvironmentRenderer } from '../rendering/WarEnvironmentRenderer';
import { PeaceVillageRenderer } from '../rendering/PeaceVillageRenderer';
import { WeatherSystem } from '../weather/WeatherSystem';
import { LightingSystem } from '../lighting/LightingSystem';
import { ParticleSystem } from '../particles/ParticleSystem';
import { CameraController } from '../camera/CameraController';
import { FilterPipeline } from '../shaders/FilterPipeline';
import { desiredCompanionState, updateCompanionAI } from '../companions/CompanionAI';
import { CompanionRenderer } from '../companions/CompanionRenderer';
import { VillagerAISystem } from '../villagers/VillagerAI';
import { VillagerRenderer } from '../villagers/VillagerRenderer';
import { VehicleAI } from '../vehicles/VehicleAI';
import { VehicleRenderer } from '../vehicles/VehicleRenderer';
import { WorldBreathingSystem } from '../atmosphere/WorldBreathingSystem';
import { SCALE_CONSTANTS } from '../constants/SCALE_CONSTANTS';

export interface LayerGraphics {
  sky: Graphics;
  weather: Graphics;
  fog: Graphics;
  mountains: Graphics;
  foregroundWar: Graphics;
  foregroundPeace: Graphics;
  villagers: Graphics;
  vehicles: Graphics;
  companions: Graphics;
  particles: Container;
  leaves: Graphics;
  lighting: Graphics;
}

export class SimulationLoop {
  private sky: SkyRenderer;
  private mountains: MountainRenderer;
  private warEnv: WarEnvironmentRenderer;
  private peaceEnv: PeaceVillageRenderer;
  private weather: WeatherSystem;
  private lighting: LightingSystem;
  private particles: ParticleSystem;
  private camera: CameraController;
  private filters: FilterPipeline;
  private villagerAI: VillagerAISystem;
  private villagerRenderer: VillagerRenderer;
  private vehicles: VehicleAI;
  private vehicleRenderer: VehicleRenderer;
  private companionRenderer: CompanionRenderer;
  private breathing: WorldBreathingSystem;
  private companions: CompanionEntity[];
  private worldSeed: number;

  private wasRunning = false;
  /** Accumulated slow horizontal world drift (px) — creates "traveling through landscape" feel */
  private worldDrift = 0;

  // Cinematic Transition State
  private isTransitioning = false;
  private transitionTimer = 0;
  private transitionPhase = 0;

  constructor(
    app: Application,
    layers: LayerGraphics,
    stage: Container,
    companions: CompanionEntity[],
    worldSeed: number,
    getWorldState: () => WorldState,
    drainEvents: () => WorldEvent[],
  ) {
    this.worldSeed = worldSeed;
    this.companions = companions;

    this.sky = new SkyRenderer(layers.sky);
    this.mountains = new MountainRenderer(layers.mountains);
    this.warEnv = new WarEnvironmentRenderer(layers.foregroundWar);
    this.peaceEnv = new PeaceVillageRenderer(layers.foregroundPeace);
    this.weather = new WeatherSystem(layers.weather, worldSeed);
    this.lighting = new LightingSystem(layers.lighting);
    this.particles = new ParticleSystem(layers.particles);
    this.camera = new CameraController();
    this.filters = new FilterPipeline(stage);
    this.villagerAI = new VillagerAISystem(worldSeed);
    this.villagerRenderer = new VillagerRenderer(layers.villagers);
    this.vehicles = new VehicleAI(worldSeed);
    this.vehicleRenderer = new VehicleRenderer(layers.vehicles);
    this.companionRenderer = new CompanionRenderer(layers.companions);
    this.breathing = new WorldBreathingSystem(layers.leaves, layers.fog, worldSeed);

    app.ticker.add((ticker) => {
      const time = app.ticker.lastTime / 1000;
      const delta = Math.min(2, ticker.deltaTime);
      const ws = getWorldState();
      const events = drainEvents();

      const { width, height } = app.screen;
      // Lower horizon in War, raise in Peace for narrative composition
      const groundRatio = (ws.era === 'war' || ws.era === 'recovery')
        ? SCALE_CONSTANTS.GROUND_Y_RATIO_WAR
        : SCALE_CONSTANTS.GROUND_Y_RATIO_PEACE;
      const groundY = height * groundRatio;

      // ── Slow horizontal world drift — simulates traveling ──────────────
      const driftSpeed = ws.isInFocus ? 0.35 : ws.isInBreak ? 0.08 : 0.15;
      this.worldDrift += delta * driftSpeed;

      // Parallax base offset — combines camera movement + world drift
      const parallaxBase = this.camera.x + this.worldDrift;

      // ── Detect focus start for cinematic trigger ─────────────────────────
      if (ws.isInFocus && !this.wasRunning) {
        this.camera.triggerFocusZoom();
      }
      this.wasRunning = ws.isInFocus;

      // ── Process world events ─────────────────────────────────────────────
      for (const event of events) {
        if (event === 'SESSION_COMPLETED') {
          this.camera.triggerCelebrationZoom();
        }
        if (event === 'LEVEL_UP') {
          this.camera.triggerLevelUp();
        }
        if (event === 'TASK_COMPLETED') {
          this.camera.triggerShake(3);
        }
        if (event === 'ERA_TRANSITION') {
          this.isTransitioning = true;
          this.transitionTimer = 0;
          this.transitionPhase = 0;
        }
      }

      // ── Choreographed Cinematic Transition (20s) ─────────────────────────
      if (this.isTransitioning) {
        this.transitionTimer += delta * (1 / 60); // approx seconds

        // Phase 1 (0-6s): War Fades, camera slowly pulls back to show scale
        if (this.transitionTimer > 0 && this.transitionPhase === 0) {
          this.transitionPhase = 1;
          this.camera.triggerEraTransition();
        }
        // Phase 2 (6-12s): First signs of peace, soldiers realize
        if (this.transitionTimer > 6 && this.transitionPhase === 1) {
          this.transitionPhase = 2;
          for (const c of this.companions) {
            c.targetState = 'celebrate';
            c.transitionProgress = 0;
            c.transitionDuration = 90; // Slower realization
          }
        }
        // Phase 3 (12s+): Emotional Reunion Event
        if (this.transitionTimer > 12 && this.transitionPhase === 2) {
          this.transitionPhase = 3;
          // Trigger villagers to run in for reunion
          this.villagerAI.triggerReunionEvent();
          this.camera.triggerCelebrationZoom();
        }
        // End transition
        if (this.transitionTimer > 20) {
          this.isTransitioning = false;
        }
      }

      // ── Environment Dominance Logic ─────────────────────────────────────
      let warDominance = 1.0;
      let peaceDominance = 0.0;

      if (ws.era === 'peace') {
        warDominance = 0.0;
        peaceDominance = 1.0;
      } else if (ws.era === 'hope') {
        warDominance = 0.2; 
        peaceDominance = ws.eraProgress;
      } else if (ws.era === 'recovery') {
        warDominance = 0.8;
        peaceDominance = 0.0;
      }

      if (this.isTransitioning) {
        const t = Math.min(1, this.transitionTimer / 18); 
        warDominance = Math.max(0, 1 - t * 1.4);
        peaceDominance = Math.max(0, (t - 0.2) * 1.25);
      }

      // ── Update sub-systems ──────────────────────────────────────────────
      this.sky.update(delta, time, ws, width, height, parallaxBase, peaceDominance);
      this.weather.update(delta, time, ws, width, height);
      this.mountains.update(delta, time, ws, width, height, parallaxBase, warDominance, peaceDominance);
      
      this.warEnv.update(delta, time, ws, width, height, parallaxBase, warDominance);
      this.peaceEnv.update(delta, time, ws, width, height, parallaxBase, peaceDominance);

      this.breathing.update(delta, time, ws, width, height);
      this.particles.update(delta, time, ws, width, height, events, warDominance, peaceDominance);

      // Villager AI + render
      this.villagerAI.update(delta, time, ws);
      this.villagerRenderer.update(this.villagerAI.getVillagers(), width, groundY, parallaxBase, time);

      // Vehicle AI + render
      this.vehicles.update(delta, time, ws);
      this.vehicleRenderer.update(this.vehicles.getVehicles(), width, groundY, parallaxBase, time);

      // Companion AI + render
      const desired = desiredCompanionState(ws);
      for (const c of this.companions) {
        updateCompanionAI(c, desired, delta, time, ws, width, groundY, this.companions);
      }
      this.companionRenderer.render(this.companions, ws, time, width);

      this.lighting.update(delta, time, ws, width, height, warDominance, peaceDominance);
      this.filters.update(delta, ws);

      // ── Camera — apply to stage with breathing offset and QUANTISED PARALLAX ──
      this.camera.update(delta, ws, time);
      stage.pivot.x = width / 2;
      stage.pivot.y = height / 2;

      // Enforce integer positions to prevent sub-pixel blurring of pixel art
      stage.position.x = Math.floor(width / 2 - this.camera.x);
      stage.position.y = Math.floor(height / 2 - this.camera.y + this.breathing.breathY);
      stage.scale.set(this.camera.zoom * this.breathing.breathScale);
    });
  }

  triggerShake(intensity: number): void {
    this.camera.triggerShake(intensity);
  }

  destroy(): void {
    this.particles.destroy();
    this.filters.destroy();
  }
}
