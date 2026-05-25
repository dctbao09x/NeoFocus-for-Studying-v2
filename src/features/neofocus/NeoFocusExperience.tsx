import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Volume2, VolumeX, Maximize2, Minimize2, Pause, Play,
  BookOpen, Users, FileText, Star, Home, BarChart3, Settings2,
} from 'lucide-react';

import { useStore } from '@/store';
import type { TimerMode } from '@/types';
import { TimerService } from '@/components/TimerService';
import { WorldEngine } from '@/engine/WorldEngine';
import { EnergyCore } from '@/features/timer/EnergyCore';
import { SessionSetupModal } from '@/features/session/SessionSetupModal';
import { QuestBoard } from '@/features/quests/QuestBoard';
import { HologramAnalytics } from '@/features/analytics/HologramAnalytics';
import { BreakNotesPanel } from '@/features/break/BreakNotesPanel';
import { PixelAudioSystem } from '@/features/audio/PixelAudioSystem';
import { deriveWorldState } from '@/selectors/deriveWorldState';
import { getBiomeForSessions, BIOMES, PEACE_SESSION_THRESHOLD } from '@/core/constants';
import { getContextualQuote, getDailyQuote, type VietnameseQuote } from '@/core/quotes';
import { useFirstLaunch } from '@/hooks/useFirstLaunch';
import { FirstLaunchOverlay } from './FirstLaunchOverlay';
import { ArchiveLayout } from '@/features/archive/ArchiveLayout';

// ─── Types ────────────────────────────────────────────────────────────────────

type DockKey = 'quests' | 'companions' | 'documents' | 'start' | 'village' | 'analytics' | 'settings';

const DOCK_ITEMS: { key: DockKey; label: string; Icon: React.ElementType; hero?: boolean }[] = [
  { key: 'quests', label: 'Nhiệm Vụ', Icon: BookOpen },
  { key: 'companions', label: 'Đồng Đội', Icon: Users },
  { key: 'documents', label: 'Tư Liệu', Icon: FileText },
  { key: 'start', label: 'Bắt Đầu', Icon: Star, hero: true },
  { key: 'village', label: 'Làng Quê', Icon: Home },
  { key: 'analytics', label: 'Thống Kê', Icon: BarChart3 },
  { key: 'settings', label: 'Cài Đặt', Icon: Settings2 },
];

const ERA_LABELS = {
  war: 'Mặt Trận',
  recovery: 'Phục Hồi',
  hope: 'Hy Vọng',
  peace: 'Hòa Bình',
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(v: number) {
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
}
function getModeDuration(mode: TimerMode, cfg: { pomodoro: number; shortBreak: number; longBreak: number }) {
  if (mode === 'shortBreak') return cfg.shortBreak;
  if (mode === 'longBreak') return cfg.longBreak;
  return cfg.pomodoro;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function NeoFocusExperience() {
  const store = useStore();
  const {
    timeLeft, isRunning, mode, config, currentRound,
    tasks, sessions, xp, level, streak, focusMode, soundEnabled, volume,
    themeColor, subjectStats,
    setTimeLeft, setIsRunning, setMode, setConfig,
    addTask, toggleTask, deleteTask,
    setFocusMode, setSoundEnabled,
    shouldAutoOpenBreakNotes, markBreakNotesOpened, drainWorldEvents,
    currentSubject, sessionObjective, setSessionObjective,
    dispatchWorldEvent,
  } = store;

  const [activeDock, setActiveDock] = useState<DockKey>('quests');
  const [newQuest, setNewQuest] = useState('');
  const [impactFrame, setImpactFrame] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [breakNotesOpen, setBreakNotesOpen] = useState(false);
  const { shouldShow: showIntro, dismiss: dismissIntro, hidePermanently, initialized: introInitialized } = useFirstLaunch();
  const breakAutoOpenedRef = useRef(false);
  const prevRunningRef = useRef(false);
  const audioRef = useRef<any>(null);

  const triggerImpact = useCallback(() => {
    setImpactFrame(true);
    setTimeout(() => setImpactFrame(false), 140);
  }, []);


  const maxTime = getModeDuration(mode, config);
  const progress = maxTime > 0 ? 1 - timeLeft / maxTime : 0;
  const displayTime = formatTime(timeLeft);
  const activeTasks = tasks.filter((t) => !t.completed);
  const isBreak = mode === 'shortBreak' || mode === 'longBreak';

  // --- Intercepted World Event Drain ---
  const interceptedDrainEvents = useCallback(() => {
    const events = drainWorldEvents();
    if (events.length > 0) {
      events.forEach(event => {
        if (event === 'STINGER_FOCUS_COMPLETE') {
          audioRef.current?.triggerFocusComplete();
          triggerImpact();
        } else if (event === 'STINGER_BREAK_COMPLETE') {
          audioRef.current?.triggerBreakComplete();
          triggerImpact();
        }
      });
    }
    return events;
  }, [drainWorldEvents, triggerImpact]);

  const worldState = useMemo(
    () => deriveWorldState({ ...store } as Parameters<typeof deriveWorldState>[0]),
    [timeLeft, isRunning, mode, config, tasks, sessions, xp, level, streak, focusMode, subjectStats],
  );
  const worldStateRef = useRef(worldState);
  worldStateRef.current = worldState;
  const worldSeed = useMemo(() => Math.max(1, level * 13 + streak * 7), [level, streak]);

  const biome = getBiomeForSessions(worldState.completedFocusSessions);
  const era = worldState.era;

  // --- QUOTE SYSTEM ---
  const [currentQuote, setCurrentQuote] = useState<VietnameseQuote>(getDailyQuote());

  // Update quote contextually when mode or era changes
  useEffect(() => {
    let context: 'war' | 'focus' | 'break' | 'achievement' = 'focus';
    if (era === 'war' && mode === 'pomodoro') context = 'war';
    else if (mode === 'pomodoro') context = 'focus';
    else if (isBreak) context = 'break';

    setCurrentQuote(getContextualQuote(context));
  }, [mode, era, isBreak]);

  // Periodic rotation (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      let context: 'war' | 'focus' | 'break' | 'achievement' = 'focus';
      if (era === 'war' && mode === 'pomodoro') context = 'war';
      else if (mode === 'pomodoro') context = 'focus';
      else if (isBreak) context = 'break';

      setCurrentQuote(getContextualQuote(context));
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [mode, era, isBreak]);

  const peaceStars = Math.min(PEACE_SESSION_THRESHOLD, worldState.completedFocusSessions);
  const completedToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return sessions.filter((s) => s.date.startsWith(today) && s.mode === 'pomodoro').length;
  }, [sessions]);

  useEffect(() => {
    if (isRunning && !prevRunningRef.current && mode === 'pomodoro') dispatchWorldEvent('FOCUS_STARTED');
    if (!isRunning && prevRunningRef.current) dispatchWorldEvent('FOCUS_PAUSED');
    prevRunningRef.current = isRunning;
  }, [isRunning, mode, dispatchWorldEvent]);

  useEffect(() => {
    if (isBreak && isRunning && !breakAutoOpenedRef.current && shouldAutoOpenBreakNotes()) {
      const t = setTimeout(() => { setBreakNotesOpen(true); markBreakNotesOpened(); breakAutoOpenedRef.current = true; }, 2000);
      return () => clearTimeout(t);
    } else if (!isBreak) { breakAutoOpenedRef.current = false; }
  }, [isBreak, isRunning, shouldAutoOpenBreakNotes, markBreakNotesOpened]);

  useEffect(() => { if (!isBreak) setBreakNotesOpen(false); }, [isBreak]);

  useEffect(() => { if (!isBreak) setBreakNotesOpen(false); }, [isBreak]);


  const addQuest = () => {
    const title = newQuest.trim();
    if (!title) return;
    addTask({ title, priority: activeTasks.length > 3 ? 'high' : 'medium', subject: currentSubject ?? undefined });
    setNewQuest('');
    triggerImpact();
  };

  const changeMode = (m: TimerMode) => { setMode(m); setIsRunning(false); triggerImpact(); };
  const toggleRunning = () => { setIsRunning(!isRunning); triggerImpact(); };
  const resetTimer = () => { setIsRunning(false); setTimeLeft(maxTime); triggerImpact(); };
  const skipTimer = () => { setTimeLeft(0); setIsRunning(true); triggerImpact(); };

  const audioWeather = useMemo(() => {
    if (era === 'war') return isRunning ? 'smoke' as const : 'ember' as const;
    if (era === 'recovery') return 'rain' as const;
    if (isBreak) return 'stars' as const;
    return 'clear' as const;
  }, [era, isBreak, isRunning]);
  const worldEnergy = Math.min(1, xp / Math.max(level * 1000, 1));

  const handleDockClick = (key: DockKey) => {
    if (key === 'start') {
      if (!isRunning && !store.canStartTimer() && mode === 'pomodoro') {
        setSessionModalOpen(true);
      } else {
        toggleRunning();
        triggerImpact();
      }
      return;
    }
    setActiveDock(key);
  };

  const closeArchive = () => setActiveDock('quests');

  // ─── RENDER ─────────────────────────────────────────────────────────────────

  return (
    <main
      className={`relative h-screen w-screen overflow-hidden ${focusMode ? 'focus-camera' : ''}`}
      style={{ background: 'var(--mahogany)', color: 'var(--gold)', fontFamily: 'VT323, monospace' }}
    >
      <TimerService />
      <WorldEngine getWorldState={() => worldStateRef.current} drainEvents={interceptedDrainEvents} worldSeed={worldSeed} />
      <PixelAudioSystem ref={audioRef} enabled={soundEnabled} volume={volume} focusMode={focusMode} isRunning={isRunning} mode={mode} weather={audioWeather} worldEnergy={worldEnergy} era={era} />

      {/* Cinematic Introduction Overlay */}
      <AnimatePresence>
        {introInitialized && showIntro && (
          <FirstLaunchOverlay
            onStart={(dontShowAgain) => {
              if (dontShowAgain) hidePermanently();
              else dismissIntro();
            }}
            onDismiss={dismissIntro}
          />
        )}
      </AnimatePresence>

      {/* Cinematic Archive System Overlay */}
      <AnimatePresence>
        {activeDock === 'documents' && (
          <ArchiveLayout
            isOpen={true}
            onClose={closeArchive}
            era={era}
          />
        )}
      </AnimatePresence>

      {/* Impact flash */}
      <AnimatePresence>
        {impactFrame && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[70]"
            style={{ border: '6px solid rgba(200,80,20,0.35)' }}
            initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.14 }}
          />
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════
          FOCUS MODE — stripped UI
          ═══════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {focusMode && (
          <motion.div
            className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <button
              className="cmd-icon-btn absolute top-4 right-4"
              onClick={() => setFocusMode(false)}
              aria-label="Thoát tập trung"
            >
              <Minimize2 size={16} />
            </button>
            <EnergyCore
              currentRound={currentRound} displayTime={displayTime} focusMode={true}
              isRunning={isRunning} canStart={store.canStartTimer()} maxTime={maxTime}
              mode={mode} progress={progress} themeColor={themeColor} totalRounds={config.rounds}
              onMode={changeMode} onReset={resetTimer} onSkip={skipTimer}
              onToggle={toggleRunning} onRequestStart={() => setSessionModalOpen(true)}
              onUpdateConfig={setConfig} config={config}
            />
            <div
              className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-6"
              style={{
                background: 'linear-gradient(135deg, rgba(28,16,5,0.96), rgba(16,8,3,0.98))',
                border: '1px solid var(--bronze)',
                padding: '8px 24px',
                clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
                boxShadow: '0 4px 24px rgba(0,0,0,0.8), inset 0 1px 0 rgba(200,134,42,0.15)',
              }}
            >
              {currentSubject && (
                <span className="font-pixel" style={{ fontSize: 8, color: 'rgba(212,168,71,0.6)', letterSpacing: '0.2em' }}>
                  {currentSubject}
                </span>
              )}
              <button
                className="flex items-center gap-2 font-pixel"
                style={{ fontSize: 8, color: 'var(--gold)', letterSpacing: '0.2em' }}
                onClick={toggleRunning}
              >
                {isRunning ? <Pause size={14} /> : <Play size={14} />}
                {displayTime}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* ═══════════════════════════════════════════════════════════════
          NORMAL MODE — Hybrid Command Interface
          ═══════════════════════════════════════════════════════════════ */}
      {!focusMode && (
        <div className="absolute inset-0 z-10 pointer-events-none cmd-grid-layout">

          {/* ── TOP ROW: HUD & Controls ── */}
          <div className="pointer-events-auto flex items-start justify-between col-span-3" style={{ zIndex: 20 }}>
            {/* Left HUD */}
            <motion.div
              className="cmd-hud"
              initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            >
              <div className="flex items-center gap-2 mb-1">
                <span style={{ color: 'var(--ember)', fontSize: 14 }}>★</span>
                <span className="font-pixel" style={{ fontSize: 10, letterSpacing: '0.22em', color: 'var(--gold)' }}>
                  TỔ QUỐC GHI CÔNG
                </span>
              </div>
              <div className="font-pixel" style={{ fontSize: 7, color: 'rgba(212,168,71,0.45)', letterSpacing: '0.18em' }}>
                FOCUS · KỶ LUẬT · CHIẾN THẮNG
              </div>
              <div className="cmd-divider" style={{ margin: '5px 0' }} />
              <div className="flex gap-4 font-pixel" style={{ fontSize: 7, color: 'rgba(212,168,71,0.5)', letterSpacing: '0.12em' }}>
                <span>★ {ERA_LABELS[era]} — {biome.labelVi}</span>
                <span>⚡ {streak}d</span>
                <span>☀ {completedToday}h</span>
              </div>
            </motion.div>

            {/* Right controls */}
            <motion.div
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            >
              <button className="cmd-icon-btn" onClick={() => setSoundEnabled(!soundEnabled)} aria-label="Âm thanh">
                {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
              <div
                className="cmd-icon-btn"
                style={{
                  width: 'auto', padding: '4px 10px',
                  fontSize: 14, fontFamily: 'VT323', color: 'var(--gold)',
                  gap: 4, display: 'flex', alignItems: 'center',
                }}
              >
                <span className="font-pixel" style={{ fontSize: 7, color: 'rgba(212,168,71,0.45)' }}>ÂM THANH</span>
                <span style={{ color: soundEnabled ? 'var(--gold)' : 'rgba(212,168,71,0.3)' }}>
                  {soundEnabled ? 'BẬT' : 'TẮT'}
                </span>
                {soundEnabled && <span style={{ color: 'var(--ember)', fontSize: 12 }}>★</span>}
              </div>
              <button className="cmd-icon-btn" onClick={() => setFocusMode(true)} aria-label="Tập trung sâu">
                <Maximize2 size={15} />
              </button>
              <button className="cmd-icon-btn" aria-label="Cài đặt" onClick={() => setActiveDock('settings')}>
                <Settings2 size={15} />
              </button>
            </motion.div>
          </div>

          {/* ── MIDDLE ROW: LEFT SIDEBAR + CENTER + RIGHT SIDEBAR ── */}

          {/* LEFT SIDEBAR (Anchored Mission Summary) */}
          <motion.div
            className="pointer-events-auto flex flex-col gap-3 overflow-y-auto cmd-scroll col-start-1"
            initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 26 }}
          >
            {/* Thông Tin Chiến Dịch Panel */}
            <div className="cmd-panel" style={{ padding: 14 }}>
              <div className="cmd-section-label">◈ Thông Tin Chiến Dịch</div>
              <CampaignInfoRows era={era} level={level} xp={xp} sessions={sessions.length} streak={streak} isRunning={isRunning} currentSubject={currentSubject} />
            </div>

            {/* Nhiệm Vụ Panel */}
            <div className="cmd-panel cmd-panel-breathe" style={{ padding: 14 }}>
              <QuestBoard
                tasks={tasks}
                currentSubject={currentSubject}
                sessionObjective={sessionObjective}
                newQuest={newQuest}
                setNewQuest={setNewQuest}
                addQuest={addQuest}
                toggleTask={(id) => { toggleTask(id); triggerImpact(); }}
                deleteTask={deleteTask}
              />
            </div>

            {/* Quote Panel */}
            <div
              className="cmd-panel"
              style={{
                padding: 14,
                background: 'linear-gradient(160deg, rgba(10,6,2,0.97), rgba(16,9,3,0.98))',
              }}
            >
              <div
                className="font-serif text-center"
                style={{ fontSize: 15, color: 'rgba(212,168,71,0.7)', lineHeight: 1.6, fontStyle: 'italic' }}
              >
                "{currentQuote.text}"
              </div>
              <div className="text-center font-pixel mt-2" style={{ fontSize: 8, color: 'var(--bronze-mid)', letterSpacing: '0.18em' }}>
                — {currentQuote.author}
              </div>
            </div>

            {/* National Identity Banner — Massive Vertical Banner */}
            <div className="mt-auto pt-6 opacity-80 hover:opacity-100 transition-all duration-1000">
              <div
                style={{
                  width: '100%', height: 180,
                  background: 'linear-gradient(180deg, #ee2222, #991111)',
                  position: 'relative',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.15)',
                  border: '3px solid var(--bronze)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
                }}
              >
                <span style={{ color: '#ffdd00', fontSize: 72, textShadow: '0 0 24px rgba(255,221,0,0.9)', lineHeight: 1 }}>★</span>
                <div className="font-pixel mt-4" style={{ fontSize: 10, color: 'rgba(255,221,0,0.8)', letterSpacing: '0.6em' }}>
                  VIỆT NAM
                </div>
                <div className="font-pixel mt-1" style={{ fontSize: 6, color: 'rgba(255,221,0,0.4)', letterSpacing: '0.3em' }}>
                  ĐỘC LẬP — TỰ DO — HẠNH PHÚC
                </div>
              </div>
            </div>
          </motion.div>

          {/* CENTER — World + Timer */}
          <div className="flex flex-col items-center justify-center relative col-start-2 pointer-events-auto">
            <EnergyCore
              currentRound={currentRound} displayTime={displayTime} focusMode={false}
              isRunning={isRunning} canStart={store.canStartTimer()} maxTime={maxTime}
              mode={mode} progress={progress} themeColor={themeColor} totalRounds={config.rounds}
              onMode={changeMode} onReset={resetTimer} onSkip={skipTimer}
              onToggle={toggleRunning} onRequestStart={() => setSessionModalOpen(true)}
              onUpdateConfig={setConfig} config={config}
            />

            {/* Break notes float button */}
            <AnimatePresence>
              {isBreak && !breakNotesOpen && (
                <motion.button
                  className="cmd-icon-btn absolute bottom-4 right-4"
                  style={{ width: 'auto', padding: '6px 12px', gap: 6, display: 'flex', alignItems: 'center' }}
                  initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => setBreakNotesOpen(true)}
                >
                  <BookOpen size={14} />
                  <span className="font-pixel" style={{ fontSize: 8 }}>Ghi Chú</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT SIDEBAR (Dynamic Panels) */}
          <motion.div
            key={activeDock === 'settings' ? 'settings' : 'analytics'}
            className="pointer-events-auto flex flex-col gap-3 overflow-y-auto cmd-scroll col-start-3"
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 26 }}
          >
            {activeDock === 'settings' ? (
              <CommandSettings
                config={config}
                soundEnabled={soundEnabled}
                volume={volume}
                focusMode={focusMode}
                onUpdateConfig={setConfig}
                onUpdateVolume={store.setVolume}
                onToggleSound={() => setSoundEnabled(!soundEnabled)}
                onToggleFocus={() => setFocusMode(!focusMode)}
              />
            ) : (
              <>
                {/* Analytics Panel */}
                <div className="cmd-panel cmd-panel-breathe" style={{ padding: 14 }}>
                  <HologramAnalytics sessions={sessions} tasks={tasks} xp={xp} level={level} subjectStats={subjectStats} />
                </div>

                {/* Giai Đoạn Hiện Tại Panel */}
                <div className="cmd-panel" style={{ padding: 14 }}>
                  <PhasePanel
                    era={era}
                    completedFocusSessions={worldState.completedFocusSessions}
                    peaceStars={peaceStars}
                  />
                </div>
              </>
            )}

            {/* Author Signature */}
            <div className="mt-auto pt-4 pb-4 text-center opacity-30 hover:opacity-100 transition-opacity">
              <div className="font-pixel text-[7px] text-gold-dim tracking-[0.3em] uppercase mb-1">Tác giả & Phát triển</div>
              <div className="font-pixel text-[11px] text-gold tracking-[0.2em] mb-1">TRÍ BẢO</div>
              <a
                href="https://github.com/dctbao09x/NeoFocus-for-Studying-v2"
                target="_blank"
                rel="noopener noreferrer"
                className="font-pixel text-[6px] text-gold-dim hover:text-gold transition-colors tracking-[0.1em] block opacity-60 hover:opacity-100"
              >
                GITHUB.COM/DCTBAO09X/NEOFOCUS-V2
              </a>
              <div className="mt-3 flex justify-center gap-2">
                <span className="w-1 h-1 bg-bronze rounded-full" />
                <span className="w-1 h-1 bg-gold rounded-full" />
                <span className="w-1 h-1 bg-bronze rounded-full" />
              </div>
            </div>
          </motion.div>

          {/* ── BOTTOM DOCK ── */}
          <div className="col-span-3 pointer-events-none flex justify-center items-end" style={{ marginBottom: -16 }}>
            <CinematicDock
              activeDock={activeDock}
              isRunning={isRunning}
              onDockClick={handleDockClick}
            />
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <SessionSetupModal isOpen={sessionModalOpen} onClose={() => setSessionModalOpen(false)} onStart={() => { setIsRunning(true); triggerImpact(); }} />
      <BreakNotesPanel isOpen={breakNotesOpen} onClose={() => setBreakNotesOpen(false)} />
    </main>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function CampaignInfoRows({ era, level, xp, sessions, streak, isRunning, currentSubject }: {
  era: string; level: number; xp: number; sessions: number; streak: number;
  isRunning: boolean; currentSubject: string | null;
}) {
  const rows = [
    ['Chiến Dịch', currentSubject ?? '—'],
    ['Cấp Bậc', 'Chiến Sĩ'],
    ['Cấp Độ', `${level}`],
    ['EXP', `${xp.toLocaleString()}`],
    ['Chuỗi Ngày', `${streak} ngày`],
    ['Quyết Tâm', isRunning ? '⚡ Đang tác chiến' : '○ Sẵn sàng'],
  ];
  return (
    <div>
      {rows.map(([label, value]) => (
        <div key={label} className="cmd-stat-row">
          <span className="cmd-stat-label">{label}</span>
          <span className="cmd-stat-value" style={{ fontSize: 18 }}>{value}</span>
        </div>
      ))}
    </div>
  );
}

function PhasePanel({ era, completedFocusSessions, peaceStars }: {
  era: string; completedFocusSessions: number; peaceStars: number;
}) {
  const eraLabel = ERA_LABELS[era as keyof typeof ERA_LABELS] ?? era;
  const nextPhaseNeeded = Math.max(0, PEACE_SESSION_THRESHOLD - completedFocusSessions);

  return (
    <>
      <div className="cmd-section-label">◈ Giai Đoạn Hiện Tại</div>
      <div style={{ textAlign: 'center', marginBottom: 10 }}>
        <div className="font-pixel" style={{ fontSize: 8, color: 'rgba(212,168,71,0.4)', letterSpacing: '0.2em', marginBottom: 4 }}>
          GIAI ĐOẠN HIỆN TẠI
        </div>
        <div
          style={{
            fontFamily: 'VT323', fontSize: 32, color: 'var(--gold-bright)',
            textShadow: '0 0 20px rgba(200,134,42,0.5)',
            letterSpacing: '0.06em',
          }}
        >
          {eraLabel.toUpperCase()}
        </div>
      </div>

      <div className="cmd-divider" />

      {nextPhaseNeeded > 0 && (
        <div style={{ textAlign: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 15, color: 'rgba(200,100,20,0.7)', lineHeight: 1.4 }}>
            Hoàn thành thêm
            <span style={{ color: 'var(--ember-bright)', fontFamily: 'VT323', fontSize: 22 }}> {nextPhaseNeeded} </span>
            phiên {Math.floor((PEACE_SESSION_THRESHOLD > 0 ? 25 : 25))}p để chuyển sang Hòa Bình
          </div>
        </div>
      )}

      {/* Phase stars */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center' }}>
        {BIOMES.map((b, i) => {
          const unlocked = completedFocusSessions >= b.requiredSessions;
          return (
            <span key={b.id} style={{
              fontSize: unlocked ? 22 : 16,
              color: unlocked ? 'var(--bronze-bright)' : 'rgba(107,76,26,0.3)',
              textShadow: unlocked ? '0 0 10px rgba(200,134,42,0.6)' : 'none',
              transition: 'all 0.4s ease',
            }}>★</span>
          );
        })}
      </div>
      <div className="font-pixel text-center mt-1" style={{ fontSize: 7, color: 'rgba(212,168,71,0.3)', letterSpacing: '0.12em' }}>
        {completedFocusSessions}/{PEACE_SESSION_THRESHOLD} PHIÊN
      </div>
    </>
  );
}

function CommandSettings({ config, soundEnabled, volume, focusMode, onUpdateConfig, onUpdateVolume, onToggleSound, onToggleFocus }: {
  config: any; soundEnabled: boolean; volume: number; focusMode: boolean;
  onUpdateConfig: (c: any) => void; onUpdateVolume: (v: number) => void;
  onToggleSound: () => void; onToggleFocus: () => void;
}) {
  const updateDuration = (key: string, val: number) => {
    if (val > 0 && config) {
      onUpdateConfig({ ...config, [key]: val * 60 });
    }
  };

  if (!config) return <div className="cmd-panel p-4 font-pixel text-[8px]">ĐANG TẢI CẤU HÌNH...</div>;

  const presets = [20, 25, 45, 50, 120];

  return (
    <div className="cmd-panel" style={{ padding: 16 }}>
      <div className="cmd-section-label">⚙ Cấu Hình Hệ Thống</div>

      <div className="flex flex-col gap-5 mt-4">
        {/* Timer Config */}
        <div className="flex flex-col gap-4">
          <div className="font-pixel text-[8px] text-gold-dim tracking-widest uppercase">Thời Lượng (Phút)</div>

          {/* Focus Presets */}
          <div className="flex flex-wrap gap-2 mb-1">
            {presets.map(p => (
              <button
                key={p}
                onClick={() => updateDuration('pomodoro', p)}
                className={`px-2 py-1 font-pixel text-[7px] border transition-all ${Math.floor(config.pomodoro / 60) === p ? 'bg-gold text-ink border-gold' : 'border-bronze text-gold-dim hover:border-gold hover:text-gold'}`}
              >
                {p}P
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {[
              { label: 'Tập Trung', key: 'pomodoro' },
              { label: 'Giải Lao Ngắn', key: 'shortBreak' },
              { label: 'Giải Lao Dài', key: 'longBreak' },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <span className="font-pixel text-[8px] text-gold">{item.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    className="bg-ink border border-bronze text-gold font-pixel text-[10px] w-14 px-2 py-1 outline-none focus:border-gold transition-colors text-right"
                    value={Math.floor(config[item.key] / 60)}
                    onChange={(e) => updateDuration(item.key, parseInt(e.target.value, 10) || 0)}
                  />
                  <span className="font-pixel text-[6px] text-gold-dim">P</span>
                </div>
              </div>
            ))}
          </div>

          <div className="cmd-divider" />

          {/* Auto-start Toggles */}
          <div className="flex flex-col gap-3">
            <div className="font-pixel text-[8px] text-gold-dim tracking-widest uppercase">Tự Động Chuyển</div>
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[8px] text-gold">Tự Động Nghỉ</span>
              <button
                className={`cmd-icon-btn ${config.autoStartBreaks ? 'active' : ''}`}
                onClick={() => onUpdateConfig({ ...config, autoStartBreaks: !config.autoStartBreaks })}
                style={{ width: 44, height: 24, fontSize: 8, color: config.autoStartBreaks ? 'var(--gold-bright)' : 'var(--gold-dim)' }}
              >
                {config.autoStartBreaks ? 'BẬT' : 'TẮT'}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[8px] text-gold">Tự Động Tập Trung</span>
              <button
                className={`cmd-icon-btn ${config.autoStartPomodoros ? 'active' : ''}`}
                onClick={() => onUpdateConfig({ ...config, autoStartPomodoros: !config.autoStartPomodoros })}
                style={{ width: 44, height: 24, fontSize: 8, color: config.autoStartPomodoros ? 'var(--gold-bright)' : 'var(--gold-dim)' }}
              >
                {config.autoStartPomodoros ? 'BẬT' : 'TẮT'}
              </button>
            </div>
          </div>
        </div>


        <div className="cmd-divider" />

        {/* Audio Toggle & Volume */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-pixel text-[8px] text-gold">Âm Thanh</span>
              <span className="font-pixel text-[6px] text-gold-dim">Hiệu ứng & Nhạc nền</span>
            </div>
            <button
              className={`cmd-icon-btn ${soundEnabled ? 'active' : ''}`}
              onClick={onToggleSound}
              style={{ width: 44, height: 24, fontSize: 8, color: soundEnabled ? 'var(--gold-bright)' : 'var(--gold-dim)' }}
            >
              {soundEnabled ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          {soundEnabled && (
            <div className="flex flex-col gap-1 px-1">
              <div className="flex justify-between items-center mb-1">
                <span className="font-pixel text-[6px] text-gold-dim uppercase tracking-tighter">Âm lượng</span>
                <span className="font-pixel text-[7px] text-gold">{Math.round(volume * 100)}%</span>
              </div>
              <input
                type="range" min="0" max="1" step="0.01"
                value={volume}
                onChange={(e) => onUpdateVolume(parseFloat(e.target.value))}
                style={{
                  WebkitAppearance: 'none',
                  background: 'rgba(107,76,26,0.3)',
                  height: '3px',
                  borderRadius: '0px'
                }}
                className="w-full cursor-pointer accent-gold-bright"
              />
            </div>
          )}
        </div>

        {/* Focus Mode Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-pixel text-[8px] text-gold">Chế Độ Tập Trung</span>
            <span className="font-pixel text-[6px] text-gold-dim">Tối giản giao diện</span>
          </div>
          <button
            className={`cmd-icon-btn ${focusMode ? 'active' : ''}`}
            onClick={onToggleFocus}
            style={{ width: 44, height: 24, fontSize: 8, color: focusMode ? 'var(--gold-bright)' : 'var(--gold-dim)' }}
          >
            {focusMode ? 'BẬT' : 'TẮT'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CinematicDock({ activeDock, isRunning, onDockClick }: {
  activeDock: DockKey;
  isRunning: boolean;
  onDockClick: (key: DockKey) => void;
}) {
  return (
    <motion.nav
      className="pointer-events-auto cmd-dock"
      style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 0, padding: '0 16px 4px' }}
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 160, damping: 26, delay: 0.1 }}
    >
      {DOCK_ITEMS.map(({ key, label, Icon, hero }) => {
        const active = activeDock === key;
        if (hero) {
          return (
            <motion.button
              key={key}
              className={`cmd-dock-hero ${isRunning ? 'running' : ''}`}
              onClick={() => onDockClick(key)}
              aria-label={label}
              whileHover={{ scale: 1.06, y: -4 }}
              whileTap={{ scale: 0.95, y: 4 }}
            >
              <Icon size={isRunning ? 20 : 22} />
              <span className="font-pixel" style={{ fontSize: 6, letterSpacing: '0.1em', marginTop: 1 }}>
                {isRunning ? 'ĐANG CHẠY' : label.toUpperCase()}
              </span>
            </motion.button>
          );
        }
        return (
          <motion.button
            key={key}
            className={`cmd-dock-btn ${active ? 'active' : ''}`}
            style={{ minWidth: 64, flex: 1, maxWidth: 96 }}
            onClick={() => onDockClick(key)}
            aria-label={label}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
          >
            <Icon size={18} />
            <span>{label}</span>
          </motion.button>
        );
      })}
    </motion.nav>
  );
}

