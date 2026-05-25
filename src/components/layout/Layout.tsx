import { Outlet } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { useStore } from '../../store';
import { useEffect, useState } from 'react';
import { SessionSummaryModal } from '../SessionSummaryModal';

/**
 * Layout — root layout shell.
 * CSS world (PixelWorld.tsx) has been removed.
 * World rendering is owned entirely by WorldEngine (PixiJS) inside NeoFocusExperience.
 * FloatingPet removed — companions are rendered by CompanionRenderer in the engine.
 */
export function Layout() {
  const { finishedSession, clearFinishedSession } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <>
      <main className="relative min-h-screen overflow-hidden font-sans selection:bg-cyan-500/30">
        <div className="relative z-10 h-full w-full">
          <Outlet />
        </div>
      </main>

      <AnimatePresence>
        {mounted && finishedSession && (
          <SessionSummaryModal session={finishedSession} onClose={clearFinishedSession} />
        )}
      </AnimatePresence>
    </>
  );
}
