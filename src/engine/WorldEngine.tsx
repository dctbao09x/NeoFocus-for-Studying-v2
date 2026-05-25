/**
 * WorldEngine — the React-facing PixiJS orchestrator.
 * Creates the PIXI app, builds all layers, initializes the SimulationLoop.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Application, Graphics, Container } from 'pixi.js';
import { SimulationLoop, type LayerGraphics } from './simulation/SimulationLoop';
import { createCompanion } from './companions/CompanionAI';
import type { WorldState, CompanionEntity } from '../core/WorldState';
import type { WorldEvent } from '../core/WorldState';

interface WorldEngineProps {
  getWorldState: () => WorldState;
  drainEvents: () => WorldEvent[];
  worldSeed: number;
}

export function WorldEngine({ getWorldState, drainEvents, worldSeed }: WorldEngineProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  const companions = useMemo<CompanionEntity[]>(() => [
    createCompanion('soldier-leader', 0.50, 0.0),
    createCompanion('soldier-medic', 0.59, 1.4),
    createCompanion('soldier-supply', 0.42, 2.6),
  ], []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let sim: SimulationLoop | null = null;
    const app = new Application();

    const setup = async () => {
      await app.init({
        resizeTo: host,
        backgroundAlpha: 0,
        antialias: false,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        powerPreference: 'high-performance',
      });

      if (disposed) {
        try { app.destroy({ removeView: true }, { children: true, texture: true }); } catch { }
        return;
      }

      host.appendChild(app.canvas);
      app.canvas.style.cssText = 'width:100%;height:100%;display:block;';

      // ── Build layers (render order = z-order) ──────────────────────────────
      const addLayer = (parent: Container) => {
        const g = new Graphics();
        parent.addChild(g);
        return g;
      };

      const stage = app.stage;
      // Offset pivot so camera adjustments work from center
      stage.position.set(app.screen.width / 2, app.screen.height / 2);
      stage.pivot.set(app.screen.width / 2, app.screen.height / 2);

      const layers: LayerGraphics = {
        sky: addLayer(stage),
        weather: addLayer(stage),
        fog: addLayer(stage),
        mountains: addLayer(stage),
        foregroundWar: addLayer(stage),
        foregroundPeace: addLayer(stage),
        villagers: addLayer(stage),
        vehicles: addLayer(stage),
        companions: addLayer(stage),
        particles: (() => { const c = new Container(); stage.addChild(c); return c; })(),
        leaves: addLayer(stage),
        lighting: addLayer(stage),
      };

      sim = new SimulationLoop(app, layers, stage, companions, worldSeed, getWorldState, drainEvents);
    };

    setup();

    return () => {
      disposed = true;
      if (sim) sim.destroy();
      try { app.destroy({ removeView: true }, { children: true, texture: true }); } catch { }
    };
    // worldSeed only changes on level/streak changes — safe dep
  }, [worldSeed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 overflow-hidden"
      aria-hidden="true"
    />
  );
}
