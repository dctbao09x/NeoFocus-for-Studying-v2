/**
 * Save versioning and migration system.
 * Called during Zustand persist hydration to upgrade old saves.
 * Add a new migration step whenever the persisted schema changes.
 */

import type { AppState } from '../store';

export const CURRENT_SAVE_VERSION = 2;

type PartialSave = Partial<AppState> & { saveVersion?: number };

export function migrateSave(persisted: PartialSave): PartialSave {
  let state = { ...persisted };
  const version = state.saveVersion ?? 1;

  // ── Version 1 → 2 ─────────────────────────────────────────────────────────
  // Added: sessionObjective, breakNotes, subjectStats, breakNotesAutoOpen,
  //        eventQueue, saveVersion
  if (version < 2) {
    state = {
      ...state,
      sessionObjective: state.sessionObjective ?? null,
      breakNotes: state.breakNotes ?? '',
      subjectStats: state.subjectStats ?? {},
      breakNotesAutoOpen: state.breakNotesAutoOpen ?? true,
      eventQueue: [],
      saveVersion: 2,
    };
    console.info('[NeoFocus] Migrated save from v1 → v2');
  }

  // ── Future migrations go here ──────────────────────────────────────────────
  // if (version < 3) { ... state.saveVersion = 3; }

  return state;
}
