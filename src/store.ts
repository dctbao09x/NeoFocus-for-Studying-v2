import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, format, isSameDay } from 'date-fns';
import type { TimerMode, TimerConfig, Task, Note, SessionRecord, EventCountdown, MascotData } from './types';
import type { WorldEvent } from './core/WorldState';
import { CURRENT_SAVE_VERSION, migrateSave } from './stores/migrations';

// ─── Subject Analytics ───────────────────────────────────────────────────────

export interface SubjectStat {
  totalSeconds: number;
  sessions: number;
  lastStudied: string; // ISO date string
}

// ─── App State Interface ─────────────────────────────────────────────────────

export interface AppState {
  // ── Save versioning ──────────────────────────────────────────────────────
  saveVersion: number;

  // ── Timer State ──────────────────────────────────────────────────────────
  timeLeft: number;
  isRunning: boolean;
  mode: TimerMode;
  currentRound: number;
  config: TimerConfig;

  // ── Session Intent (required before timer starts) ─────────────────────
  currentSubject: string | null;
  sessionObjective: string | null;

  // ── Tasks & Notes ────────────────────────────────────────────────────────
  tasks: Task[];
  notes: Note[];

  // ── Break Notes ──────────────────────────────────────────────────────────
  breakNotes: string;
  breakNotesAutoOpen: boolean;
  lastBreakOpenedAt: string | null; // ISO — prevents auto-opening twice per break

  // ── Tracking ─────────────────────────────────────────────────────────────
  sessions: SessionRecord[];
  xp: number;
  level: number;
  streak: number;
  lastActive: string | null;
  finishedSession: SessionRecord | null;
  subjectStats: Record<string, SubjectStat>;

  // ── World ─────────────────────────────────────────────────────────────────
  focusMode: boolean;
  events: EventCountdown[];

  // ── World Event Queue (ephemeral — drained each engine tick) ─────────────
  eventQueue: WorldEvent[];

  // ── Settings ─────────────────────────────────────────────────────────────
  soundEnabled: boolean;
  ambientSound: string | null;
  petEnabled: boolean;
  themeColor: string;
  mascot: MascotData;

  // ── Computed helper (not persisted, recalculated) ─────────────────────────
  canStartTimer: () => boolean;

  // ── Actions ──────────────────────────────────────────────────────────────
  setTimeLeft: (t: number) => void;
  setIsRunning: (b: boolean) => void;
  setMode: (m: TimerMode) => void;
  setConfig: (c: TimerConfig) => void;
  completeSession: (duration: number, metrics?: Partial<SessionRecord>) => void;
  clearFinishedSession: () => void;

  setCurrentSubject: (s: string | null) => void;
  setSessionObjective: (o: string | null) => void;

  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'completed' | 'order'>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (tasks: Task[]) => void;

  addNote: (n: Omit<Note, 'id' | 'updatedAt'>) => void;
  updateNote: (id: string, content: string) => void;
  togglePinNote: (id: string) => void;
  deleteNote: (id: string) => void;

  setBreakNotes: (content: string) => void;
  setBreakNotesAutoOpen: (b: boolean) => void;
  markBreakNotesOpened: () => void;
  shouldAutoOpenBreakNotes: () => boolean;

  setFocusMode: (b: boolean) => void;

  addEvent: (e: Omit<EventCountdown, 'id'>) => void;
  deleteEvent: (id: string) => void;

  setSoundEnabled: (b: boolean) => void;
  setVolume: (v: number) => void;
  setAmbientSound: (s: string | null) => void;
  setPetEnabled: (b: boolean) => void;
  setThemeColor: (c: string) => void;
  feedMascot: (xp: number) => void;

  dispatchWorldEvent: (e: WorldEvent) => void;
  drainWorldEvents: () => WorldEvent[];
}

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_CONFIG: TimerConfig = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
  rounds: 4,
  autoStartBreaks: true,
  autoStartPomodoros: false,
};

// ─── Store ───────────────────────────────────────────────────────────────────

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // ── Save version ──────────────────────────────────────────────────────
      saveVersion: CURRENT_SAVE_VERSION,

      // ── Timer ─────────────────────────────────────────────────────────────
      timeLeft: DEFAULT_CONFIG.pomodoro,
      isRunning: false,
      mode: 'pomodoro',
      currentRound: 1,
      config: DEFAULT_CONFIG,

      // ── Session Intent ────────────────────────────────────────────────────
      currentSubject: null,
      sessionObjective: null,

      // ── Tasks & Notes ─────────────────────────────────────────────────────
      tasks: [],
      notes: [],

      // ── Break Notes ───────────────────────────────────────────────────────
      breakNotes: '',
      breakNotesAutoOpen: true,
      lastBreakOpenedAt: null,

      // ── Tracking ──────────────────────────────────────────────────────────
      sessions: [],
      xp: 0,
      level: 1,
      streak: 0,
      lastActive: null,
      finishedSession: null,
      subjectStats: {},

      // ── World ─────────────────────────────────────────────────────────────
      focusMode: false,
      events: [],
      eventQueue: [],

      // ── Settings ──────────────────────────────────────────────────────────
      soundEnabled: true,
      volume: 0.7,
      ambientSound: null,
      petEnabled: true,
      themeColor: '#06b6d4',
      mascot: { id: 'default', name: 'Cyber Neko', skin: 'cyber', level: 1, xp: 0 },

      // ── Computed ──────────────────────────────────────────────────────────
      canStartTimer: () => {
        const { currentSubject, sessionObjective } = get();
        return !!(currentSubject?.trim() && sessionObjective?.trim());
      },

      // ── Actions ───────────────────────────────────────────────────────────
      setTimeLeft: (t) => set({ timeLeft: t }),
      setIsRunning: (b) => set({ isRunning: b }),

      setMode: (m) => {
        const { config } = get();
        let nextTime = config.pomodoro;
        if (m === 'shortBreak') nextTime = config.shortBreak;
        if (m === 'longBreak') nextTime = config.longBreak;
        if (m === 'stopwatch') nextTime = 0;
        set({ mode: m, timeLeft: nextTime, isRunning: false });
      },

      setConfig: (c) => {
        const { isRunning, mode, timeLeft } = get();
        const newState: Partial<AppState> = { config: c };
        
        // If not running, sync timeLeft to match the new config for current mode
        if (!isRunning) {
          if (mode === 'pomodoro') newState.timeLeft = c.pomodoro;
          else if (mode === 'shortBreak') newState.timeLeft = c.shortBreak;
          else if (mode === 'longBreak') newState.timeLeft = c.longBreak;
        }
        
        set(newState);
      },

      completeSession: (duration, metrics) => {
        const now = new Date();
        const dateStr = format(now, 'yyyy-MM-dd');

        set((state) => {
          // ── Streak ──────────────────────────────────────────────────────
          let newStreak = state.streak;
          const lastActiveDate = state.lastActive ? new Date(state.lastActive) : null;
          if (!lastActiveDate) {
            newStreak = 1;
          } else {
            const prevDay = addDays(now, -1);
            if (isSameDay(lastActiveDate, prevDay)) newStreak += 1;
            else if (!isSameDay(lastActiveDate, now)) newStreak = 1;
          }
          const streakIncreased = newStreak > state.streak;

          // ── XP & Level ──────────────────────────────────────────────────
          const earnedXP = Math.floor(duration / 60) * 10 + (metrics?.focusScore ?? 0);
          const newTotalXP = state.xp + earnedXP;
          const newLevel = Math.floor(newTotalXP / 1000) + 1;
          const leveledUp = newLevel > state.level;

          // ── Subject Stats ────────────────────────────────────────────────
          const subject = state.currentSubject;
          const updatedSubjectStats = { ...state.subjectStats };
          if (subject) {
            const prev = updatedSubjectStats[subject] ?? { totalSeconds: 0, sessions: 0, lastStudied: dateStr };
            updatedSubjectStats[subject] = {
              totalSeconds: prev.totalSeconds + duration,
              sessions: prev.sessions + 1,
              lastStudied: dateStr,
            };
          }

          // ── Session Record ───────────────────────────────────────────────
          const newSession: SessionRecord = {
            id: Math.random().toString(36).slice(2, 11),
            duration,
            mode: state.mode,
            date: now.toISOString(),
            subject: subject ?? undefined,
            ...metrics,
          };

          // ── World Events ─────────────────────────────────────────────────
          const newEvents: WorldEvent[] = ['SESSION_COMPLETED'];
          if (streakIncreased) newEvents.push('STREAK_INCREASED');
          if (leveledUp) newEvents.push('LEVEL_UP');

          return {
            xp: newTotalXP,
            level: newLevel,
            streak: newStreak,
            lastActive: now.toISOString(),
            sessions: [...state.sessions, newSession],
            finishedSession: newSession,
            subjectStats: updatedSubjectStats,
            eventQueue: [...state.eventQueue, ...newEvents],
          };
        });

        // Mode progression
        const state = get();
        if (state.mode === 'pomodoro') {
          if (state.currentRound % state.config.rounds === 0) state.setMode('longBreak');
          else state.setMode('shortBreak');
        } else if (state.mode === 'shortBreak' || state.mode === 'longBreak') {
          set({ currentRound: state.currentRound + 1 });
          state.setMode('pomodoro');
        }

        // Auto-start
        const newState = get();
        if (state.mode === 'pomodoro' && state.config.autoStartBreaks) {
          setTimeout(() => set({ isRunning: true }), 1000);
        } else if ((state.mode === 'shortBreak' || state.mode === 'longBreak') && state.config.autoStartPomodoros) {
          setTimeout(() => set({ isRunning: true }), 1000);
        }
        void newState; // suppress unused warning
      },

      clearFinishedSession: () => set({ finishedSession: null }),

      setCurrentSubject: (s) => set({ currentSubject: s }),
      setSessionObjective: (o) => set({ sessionObjective: o }),

      addTask: (t) =>
        set((state) => ({
          tasks: [
            { ...t, id: Math.random().toString(36).slice(2, 11), createdAt: Date.now(), completed: false, order: state.tasks.length },
            ...state.tasks,
          ],
        })),
      toggleTask: (id) => {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
          eventQueue: [...state.eventQueue, 'TASK_COMPLETED'],
        }));
      },
      deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
      reorderTasks: (tasks) => set({ tasks }),

      addNote: (n) =>
        set((state) => ({
          notes: [{ ...n, id: Math.random().toString(36).slice(2, 11), updatedAt: Date.now() }, ...state.notes],
        })),
      updateNote: (id, content) =>
        set((state) => ({
          notes: state.notes.map((n) => (n.id === id ? { ...n, content, updatedAt: Date.now() } : n)),
        })),
      togglePinNote: (id) =>
        set((state) => ({
          notes: state.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
        })),
      deleteNote: (id) => set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),

      setBreakNotes: (content) => set({ breakNotes: content }),
      setBreakNotesAutoOpen: (b) => set({ breakNotesAutoOpen: b }),
      markBreakNotesOpened: () => set({ lastBreakOpenedAt: new Date().toISOString() }),
      shouldAutoOpenBreakNotes: () => {
        const { breakNotesAutoOpen, lastBreakOpenedAt, mode } = get();
        if (!breakNotesAutoOpen) return false;
        if (mode !== 'shortBreak' && mode !== 'longBreak') return false;
        if (!lastBreakOpenedAt) return true;
        // Only auto-open once per break (check if last open was in a different session)
        const last = new Date(lastBreakOpenedAt);
        const now = new Date();
        return (now.getTime() - last.getTime()) > 60_000; // 1 minute buffer
      },

      setFocusMode: (b) => set({ focusMode: b }),

      addEvent: (e) =>
        set((state) => ({ events: [...state.events, { ...e, id: Math.random().toString(36).slice(2, 11) }] })),
      deleteEvent: (id) => set((state) => ({ events: state.events.filter((e) => e.id !== id) })),

      setSoundEnabled: (b) => set({ soundEnabled: b }),
      setVolume: (v) => set({ volume: v }),
      setAmbientSound: (s) => set({ ambientSound: s }),
      setPetEnabled: (b) => set({ petEnabled: b }),
      setThemeColor: (c) => set({ themeColor: c }),
      feedMascot: (xp) =>
        set((state) => {
          const newXp = state.mascot.xp + xp;
          return { mascot: { ...state.mascot, xp: newXp, level: Math.floor(newXp / 500) + 1 } };
        }),

      dispatchWorldEvent: (e) => set((state) => ({ eventQueue: [...state.eventQueue, e] })),
      drainWorldEvents: () => {
        const events = get().eventQueue;
        if (events.length > 0) set({ eventQueue: [] });
        return events;
      },
    }),
    {
      name: 'neofocus-world-v2',
      partialize: (state) => {
        // Exclude ephemeral/derived values from persistence
        const { eventQueue, canStartTimer, ...persisted } = state;
        void canStartTimer;
        void eventQueue;
        return persisted;
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Apply migrations on load
          const migrated = migrateSave(state as Parameters<typeof migrateSave>[0]);
          Object.assign(state, migrated);
          // Always reset ephemeral queue on load
          state.eventQueue = [];
        }
      },
    }
  )
);
