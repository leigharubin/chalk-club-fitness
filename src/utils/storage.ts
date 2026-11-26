import { INITIAL_PROFILES } from '../data/workouts';
import { AppState } from '../types';

const STORAGE_KEY = 'chalk_club_williamsburg_v1';

export function getDefaultAppState(): AppState {
  return {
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
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = getDefaultAppState();
    return {
      ...defaults,
      ...parsed,
      profiles: {
        leighton: {
          ...defaults.profiles.leighton,
          ...(parsed.profiles?.leighton || {}),
          customStartWeights: {
            ...(parsed.profiles?.leighton?.customStartWeights || {}),
          },
        },
        kini: {
          ...defaults.profiles.kini,
          ...(parsed.profiles?.kini || {}),
          customStartWeights: {
            ...(parsed.profiles?.kini?.customStartWeights || {}),
          },
        },
      },
      disabledEquipmentIds: Array.isArray(parsed.disabledEquipmentIds)
        ? parsed.disabledEquipmentIds
        : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      activeSession: parsed.activeSession ?? null,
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
      app: 'Chalk Club Williamsburg',
      version: 1,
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
      profiles: {
        leighton: { ...defaults.profiles.leighton, ...(candidate.profiles.leighton || {}) },
        kini: { ...defaults.profiles.kini, ...(candidate.profiles.kini || {}) },
      },
    };
  } catch {
    return null;
  }
}
