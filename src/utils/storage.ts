import { INITIAL_PROFILES, PROGRAM_START_DATE } from '../data/workouts';
import { AppState } from '../types';

const STORAGE_KEY = 'gym_club_state_v1';
const CURRENT_SCHEMA_VERSION = 2;

export function getDefaultAppState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    programStartDate: PROGRAM_START_DATE,
    activeProfile: 'leighton',
    theme: 'dark',
    profiles: INITIAL_PROFILES,
    disabledEquipmentIds: [],
    history: [],
    activeSession: null,
    hasSampleData: false,
  };
}

export function loadAppState(): AppState {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyKey = Object.keys(window.localStorage).find((k) =>
        k.endsWith('_club_williamsburg_v1')
      );
      if (legacyKey) {
        raw = window.localStorage.getItem(legacyKey);
      }
    }
    if (!raw) return getDefaultAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = getDefaultAppState();
    const isOldSchema = (parsed.schemaVersion ?? 1) < CURRENT_SCHEMA_VERSION;

    const mergedLeighton = {
      ...defaults.profiles.leighton,
      ...(parsed.profiles?.leighton || {}),
      customStartWeights: {
        ...(parsed.profiles?.leighton?.customStartWeights || {}),
      },
    };
    const mergedKini = {
      ...defaults.profiles.kini,
      ...(parsed.profiles?.kini || {}),
      customStartWeights: {
        ...(parsed.profiles?.kini?.customStartWeights || {}),
      },
    };

    // On first load after syncing Days 1-5 for Day 1 kickoff today, reset rotation to Day 1
    // and drop any old pre-sync draft session while keeping any real logged history intact.
    if (isOldSchema) {
      mergedLeighton.nextRotationIndex = 0;
      mergedKini.nextRotationIndex = 0;
    }

    return {
      ...defaults,
      ...parsed,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      programStartDate: isOldSchema ? PROGRAM_START_DATE : parsed.programStartDate || PROGRAM_START_DATE,
      profiles: {
        leighton: mergedLeighton,
        kini: mergedKini,
      },
      disabledEquipmentIds: Array.isArray(parsed.disabledEquipmentIds)
        ? parsed.disabledEquipmentIds
        : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      activeSession: isOldSchema ? null : parsed.activeSession ?? null,
    };
  } catch {
    return getDefaultAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Gym Club',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseBackupJson(raw: string): AppState | null {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.state || parsed;
    if (!candidate || !candidate.profiles || !Array.isArray(candidate.history)) {
      return null;
    }
    const defaults = getDefaultAppState();
    return {
      ...defaults,
      ...candidate,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      profiles: {
        leighton: { ...defaults.profiles.leighton, ...(candidate.profiles.leighton || {}) },
        kini: { ...defaults.profiles.kini, ...(candidate.profiles.kini || {}) },
      },
    };
  } catch {
    return null;
  }
}
