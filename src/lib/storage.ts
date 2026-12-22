import { CORE_ORDER } from '../data/days';
import { EXERCISES } from '../data/exercises';
import { ACCENTS, type AppState, type CompletedExerciseLog, type CompletedWorkout, type LoggedSet, type ProfileId, type ProfileSettings, type ThemeMode } from '../types';
import { discardLog, ensureWeek, finishLogs, parseLogKey, pruneWeeks } from './actions';
import { addWeeks, weekKeyOf } from './dates';
import { nameOf, normalizeExercise, normalizeWorkout } from './normalize';

const STATE_KEY = 'gym_club_state_v3';
/** Written by versions before the weekly plan. Read once, then left alone as a backup. */
const OLD_KEY = 'gym_club_state_v1';
export const SCHEMA = 3;
export const DEFAULT_WEEKDAY_SETS = 16;

const profile = (id: ProfileId, name: string, accent: ProfileSettings['accent'], figure: ProfileSettings['figure']): ProfileSettings => ({
  id,
  name,
  accent,
  figure,
  customStartWeights: {},
  exercisePreferences: {},
});

export function getDefaultAppState(): AppState {
  return {
    schemaVersion: SCHEMA,
    activeProfile: 'leighton',
    theme: 'dark',
    settings: { weekdaySets: DEFAULT_WEEKDAY_SETS },
    profiles: { leighton: profile('leighton', 'Leighton', 'blue', 'a'), kini: profile('kini', 'Kini', 'pink', 'b') },
    disabledEquipmentIds: [],
    customExercises: {},
    saved: {},
    recurring: {},
    weeks: {},
    logs: {},
    history: [],
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown): Record<string, unknown> => (isObj(v) ? v : {});
const theme = (v: unknown): ThemeMode => (v === 'light' || v === 'system' ? v : 'dark');

/** Sets someone logged in a workout that was still open when the app was upgraded. */
function rescueOpenWorkout(raw: unknown): CompletedWorkout[] {
  const s = obj(raw);
  if (typeof s.id !== 'string' || !Array.isArray(s.exercises)) return [];
  const out: CompletedWorkout[] = [];
  for (const pid of ['leighton', 'kini'] as const) {
    const exercises: CompletedExerciseLog[] = [];
    for (const e of s.exercises as Record<string, unknown>[]) {
      const sets = (obj(e.setsByProfile)[pid] as LoggedSet[] | undefined)?.filter((x) => x?.completed) ?? [];
      const id = (obj(e.exerciseIdByProfile)[pid] as string | undefined) ?? (e.exerciseId as string);
      if (sets.length) exercises.push({ exerciseId: id, exerciseName: nameOf(id, id, {}), category: 'strength', loggingType: EXERCISES[id]?.type ?? 'weight_reps', sets });
    }
    if (!exercises.length) continue;
    out.push({
      // Same id the old version would have used, so nothing is saved twice.
      id: `workout-${pid}-${s.id}`,
      profileId: pid,
      templateId: String(s.templateId ?? ''),
      templateTitle: String(s.templateTitle ?? 'Workout'),
      focusTag: String(s.focusTag ?? 'Strength'),
      date: String(s.startedAt ?? new Date().toISOString()),
      durationMinutes: 45,
      wasPartnerMode: Boolean(s.isPartnerMode),
      exercises,
    });
  }
  return out;
}

/** Read a saved state or backup from any version. */
export function readState(raw: unknown): AppState | null {
  if (!isObj(raw) || !isObj(raw.profiles)) return null;
  const d = getDefaultAppState();
  const profiles = { ...d.profiles };
  for (const pid of ['leighton', 'kini'] as const) {
    const p = obj(raw.profiles[pid]);
    profiles[pid] = {
      ...d.profiles[pid],
      ...(typeof p.name === 'string' && p.name ? { name: p.name } : {}),
      ...(ACCENTS.some((a) => a === p.accent) ? { accent: p.accent as ProfileSettings['accent'] } : {}),
      ...(p.figure === 'a' || p.figure === 'b' ? { figure: p.figure } : {}),
      customStartWeights: obj(p.customStartWeights) as Record<string, number>,
      exercisePreferences: obj(p.exercisePreferences) as ProfileSettings['exercisePreferences'],
    };
  }
  const history = (Array.isArray(raw.history) ? raw.history : []).map(normalizeWorkout).filter((w): w is CompletedWorkout => Boolean(w));
  const ids = new Set(history.map((w) => w.id));
  const customExercises: AppState['customExercises'] = {};
  for (const [id, ex] of Object.entries(obj(raw.customExercises))) {
    const n = normalizeExercise(ex);
    if (n) customExercises[id] = n;
  }
  return {
    ...d,
    activeProfile: raw.activeProfile === 'kini' ? 'kini' : 'leighton',
    theme: theme(raw.theme),
    settings: { ...d.settings, ...(obj(raw.settings) as Partial<AppState['settings']>) },
    profiles,
    disabledEquipmentIds: Array.isArray(raw.disabledEquipmentIds) ? raw.disabledEquipmentIds.map(String) : [],
    customExercises,
    saved: obj(raw.saved) as AppState['saved'],
    recurring: obj(raw.recurring) as AppState['recurring'],
    weeks: obj(raw.weeks) as AppState['weeks'],
    logs: obj(raw.logs) as AppState['logs'],
    history: [...rescueOpenWorkout(raw.activeSession).filter((w) => !ids.has(w.id)), ...history],
  };
}

export function loadAppState(): AppState {
  for (const key of [STATE_KEY, OLD_KEY]) {
    try {
      const raw = window.localStorage.getItem(key);
      const state = raw ? readState(JSON.parse(raw)) : null;
      if (state) return state;
    } catch {
      // Unreadable: try the older copy, then start fresh and let sync fill it in.
    }
  }
  return getDefaultAppState();
}

/** False only on a phone that has never opened the app. */
export function hasSavedState(): boolean {
  try {
    return [STATE_KEY, OLD_KEY].some((k) => window.localStorage.getItem(k) !== null);
  } catch {
    return true;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Storage is full. The shared copy still has everything.
  }
}

/** Hours after which an open workout is closed for you. */
const STALE_LOG_MS = 14 * 3_600_000;

/**
 * Housekeeping that runs on start, on wake and at midnight: build this week's plan, drop plans older
 * than eight weeks, and close workouts nobody finished (saved if anything was logged).
 */
export function upkeep(state: AppState, now: Date = new Date()): { state: AppState; closed: CompletedWorkout[] } {
  const week = weekKeyOf(now);
  let s = ensureCoreDays(ensureWeek(state, week), week);
  s = pruneWeeks(s, addWeeks(week, -8));
  const stale = Object.entries(s.logs).filter(([, log]) => now.getTime() - new Date(log.startedAt).getTime() > STALE_LOG_MS);
  let closed: CompletedWorkout[] = [];
  for (const [key, log] of stale) {
    const done = Object.values(log.sets).some((rows) => rows.some((r) => r.done));
    if (done && s.weeks[parseLogKey(key).weekKey]) {
      const res = finishLogs(s, [key], now);
      s = res.state;
      closed = [...closed, ...res.saved];
    } else s = discardLog(s, key);
  }
  return { state: s, closed };
}

/** A week always has push, pull and legs, even if it first arrived half-written from the other phone. */
function ensureCoreDays(state: AppState, weekKey: string): AppState {
  const days = state.weeks[weekKey]?.days ?? {};
  if (CORE_ORDER.every((k) => days[k] && Object.keys(days[k].items).length)) return state;
  const { [weekKey]: _old, ...others } = state.weeks;
  const fresh = ensureWeek({ ...state, weeks: others }, weekKey).weeks[weekKey];
  const merged = { ...days };
  for (const k of CORE_ORDER) if (!merged[k] || !Object.keys(merged[k].items).length) merged[k] = fresh.days[k];
  return { ...state, weeks: { ...state.weeks, [weekKey]: { days: merged } } };
}

// ---------- Backup files ----------

export function exportBackup(state: AppState): string {
  return JSON.stringify({ app: 'Gym Club', version: SCHEMA, exportedAt: new Date().toISOString(), state }, null, 2);
}

export function parseBackup(text: string): AppState | null {
  try {
    const raw = JSON.parse(text) as unknown;
    return readState(isObj(raw) && isObj(raw.state) ? raw.state : raw);
  } catch {
    return null;
  }
}
