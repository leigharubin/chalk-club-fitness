import {
  PROFILE_IDS,
  type AppState,
  type CompletedWorkout,
  type Effort,
  type Exercise,
  type PlannedDay,
  type PlannedItem,
  type ProfileId,
  type ProfileSettings,
  type RecurringDay,
  type SavedWorkout,
  type SetRow,
  type WeekPlan,
  type WorkoutLog,
} from '../../types';
import { normalizeExercise, normalizeWorkout } from '../normalize';

/*
 * The shared part of the app state, cut into small documents so two phones only ever conflict when
 * they change the very same thing. Keys look like paths:
 *
 *   p:<person>:f:<field>            name, accent, figure
 *   p:<person>:m:<field>:<key>      starting weights, likes and dislikes
 *   st:<field>                      shared settings
 *   eq:<id>                         equipment switched off
 *   cx:<id>  sv:<id>  rx:<id>       custom exercises, saved workouts, repeating extras
 *   wk:<week>:<day>:m               a planned day
 *   wk:<week>:<day>:i:<item>        one exercise in it
 *   lg:<week>:<day>:<person>:m      someone started this day
 *   lg:<week>:<day>:<person>:s:<item>:<set>   one set
 *   lg:<week>:<day>:<person>:n|e:<item>       note, effort
 *   h:<id>                          a finished workout
 *
 * Values are JSON with sorted keys, so equal values are equal strings.
 */

export type DocValues = Map<string, string>;

const STATE_KINDS = new Set(['p', 'st', 'eq', 'cx', 'sv', 'rx', 'wk', 'lg', 'h']);
export const kindOf = (key: string): string => key.slice(0, key.indexOf(':'));
export const isStateKey = (key: string): boolean => STATE_KINDS.has(kindOf(key));

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function stable(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? 'null' : stable(v))).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const parts: string[] = [];
  for (const k of Object.keys(obj).sort()) if (obj[k] !== undefined) parts.push(`${JSON.stringify(k)}:${stable(obj[k])}`);
  return `{${parts.join(',')}}`;
}

// State objects are never mutated, so each one is only turned into a string once.
const strCache = new WeakMap<object, string>();
function str(obj: object): string {
  let s = strCache.get(obj);
  if (s === undefined) strCache.set(obj, (s = stable(obj)));
  return s;
}

const metaCache = new WeakMap<object, string>();
function dayMeta(day: PlannedDay): string {
  let s = metaCache.get(day);
  if (s === undefined) {
    const { items: _items, id: _id, ...meta } = day;
    metaCache.set(day, (s = stable(meta)));
  }
  return s;
}

/** Key segments may not contain . $ # [ ] / (Firebase) or : (our separator). */
const seg = (s: string | number): string => encodeURIComponent(String(s)).replace(/\./g, '%2E');
export const docKey = (...parts: (string | number)[]): string => parts.map(seg).join(':');
export function splitKey(key: string): string[] {
  return key.split(':').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
}

/** Suggested values nobody has touched. They always lose to a person's edit, whichever came first. */
export const isSeed = (json: string): boolean => json.includes('"seed":true');

export function flattenState(state: AppState): DocValues {
  const out: DocValues = new Map();
  for (const pid of PROFILE_IDS) {
    const prof = state.profiles[pid];
    for (const [field, v] of Object.entries(prof)) {
      if (v === undefined || field === 'id') continue;
      if (isObj(v)) for (const [k, sub] of Object.entries(v)) out.set(docKey('p', pid, 'm', field, k), stable(sub));
      else out.set(docKey('p', pid, 'f', field), stable(v));
    }
  }
  for (const [k, v] of Object.entries(state.settings)) out.set(docKey('st', k), stable(v));
  for (const id of state.disabledEquipmentIds) out.set(docKey('eq', id), 'true');
  for (const [id, ex] of Object.entries(state.customExercises)) out.set(docKey('cx', id), str(ex));
  for (const [id, w] of Object.entries(state.saved)) out.set(docKey('sv', id), str(w));
  for (const [id, r] of Object.entries(state.recurring)) out.set(docKey('rx', id), str(r));
  for (const [week, plan] of Object.entries(state.weeks)) {
    for (const day of Object.values(plan.days)) {
      const base = docKey('wk', week, day.id);
      out.set(`${base}:m`, dayMeta(day));
      for (const it of Object.values(day.items)) out.set(`${base}:i:${seg(it.k)}`, str(it));
    }
  }
  for (const [key, log] of Object.entries(state.logs)) {
    const base = docKey('lg', ...key.split('/'));
    out.set(`${base}:m`, stable({ startedAt: log.startedAt, seed: true }));
    for (const [k, rows] of Object.entries(log.sets)) for (const r of rows) out.set(`${base}:s:${seg(k)}:${seg(r.id)}`, str(r));
    for (const [k, n] of Object.entries(log.notes)) out.set(`${base}:n:${seg(k)}`, stable(n));
    for (const [k, e] of Object.entries(log.effort)) out.set(`${base}:e:${seg(k)}`, stable(e));
  }
  for (const w of state.history) if (w?.id) out.set(docKey('h', w.id), str(w));
  return out;
}

function parse<T>(raw: string): T | undefined {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

/** Rebuild the state from documents. Unchanged objects are reused from `prev` so React can skip them. */
export function unflattenState(docs: DocValues, prev: AppState, defaults: AppState, prevDocs: DocValues): AppState {
  const profiles = {} as Record<ProfileId, ProfileSettings>;
  for (const pid of PROFILE_IDS) profiles[pid] = { ...defaults.profiles[pid], customStartWeights: {}, exercisePreferences: {} };
  const settings = { ...defaults.settings } as Record<string, unknown>;
  const equipment = new Set<string>();
  const customExercises: Record<string, Exercise> = {};
  const saved: Record<string, SavedWorkout> = {};
  const recurring: Record<string, RecurringDay> = {};
  const weeks: Record<string, WeekPlan> = {};
  const items = new Map<string, Record<string, PlannedItem>>();
  const logs: Record<string, WorkoutLog> = {};
  const parts = new Map<string, { sets: Record<string, SetRow[]>; notes: Record<string, string>; effort: Record<string, Effort> }>();
  const history: CompletedWorkout[] = [];
  const prevHistory = new Map(prev.history.map((w) => [w.id, w]));

  const logParts = (key: string) => {
    let p = parts.get(key);
    if (!p) parts.set(key, (p = { sets: {}, notes: {}, effort: {} }));
    return p;
  };

  for (const [key, raw] of docs) {
    const k = splitKey(key);
    const same = prevDocs.get(key) === raw;
    switch (k[0]) {
      case 'p': {
        const prof = profiles[k[1] as ProfileId] as unknown as Record<string, unknown> | undefined;
        if (!prof) break;
        const v = parse(raw);
        if (k[2] === 'f' && k[3] in prof) prof[k[3]] = v;
        else if (k[2] === 'm' && isObj(prof[k[3]])) (prof[k[3]] as Record<string, unknown>)[k[4]] = v;
        break;
      }
      case 'st':
        settings[k[1]] = parse(raw);
        break;
      case 'eq':
        equipment.add(k[1]);
        break;
      case 'cx': {
        const ex = same ? prev.customExercises[k[1]] : normalizeExercise(parse(raw));
        if (ex) customExercises[k[1]] = ex;
        break;
      }
      case 'sv': {
        const w = same ? prev.saved[k[1]] : parse<SavedWorkout>(raw);
        if (w?.id && Array.isArray(w.items)) saved[k[1]] = w;
        break;
      }
      case 'rx': {
        const r = same ? prev.recurring[k[1]] : parse<RecurringDay>(raw);
        if (r?.id) recurring[k[1]] = r;
        break;
      }
      case 'wk': {
        const [, week, dayId, part, item] = k;
        if (part === 'm') {
          const meta = parse<Omit<PlannedDay, 'items' | 'id'>>(raw);
          if (!meta) break;
          (weeks[week] ??= { days: {} }).days[dayId] = { ...meta, id: dayId, items: {} };
        } else if (part === 'i') {
          const it = same ? prev.weeks[week]?.days[dayId]?.items[item] : parse<PlannedItem>(raw);
          if (!it?.ids) break;
          const at = `${week}/${dayId}`;
          let map = items.get(at);
          if (!map) items.set(at, (map = {}));
          map[item] = it;
        }
        break;
      }
      case 'lg': {
        const [, week, dayId, pid, part, item, setId] = k;
        const at = `${week}/${dayId}/${pid}`;
        if (part === 'm') {
          const meta = parse<{ startedAt: string }>(raw);
          if (meta?.startedAt) logs[at] = { startedAt: meta.startedAt, sets: {}, notes: {}, effort: {} };
        } else if (part === 's') {
          const row = (same ? prev.logs[at]?.sets[item]?.find((r) => r.id === setId) : undefined) ?? parse<SetRow>(raw);
          if (row) (logParts(at).sets[item] ??= []).push(row);
        } else if (part === 'n') logParts(at).notes[item] = parse<string>(raw) ?? '';
        else if (part === 'e') logParts(at).effort[item] = parse<Effort>(raw) as Effort;
        break;
      }
      case 'h': {
        const w = same ? prevHistory.get(k[1]) : normalizeWorkout(parse(raw));
        if (w) {
          if (!strCache.has(w)) strCache.set(w, raw);
          history.push(w);
        }
        break;
      }
      default:
        break;
    }
  }

  for (const [at, map] of items) {
    const [week, dayId] = at.split('/');
    const day = weeks[week]?.days[dayId];
    if (day) day.items = map;
  }
  // Keep the same day object when nothing in it changed.
  for (const [week, plan] of Object.entries(weeks)) {
    const before = prev.weeks[week];
    let sameWeek = Boolean(before) && Object.keys(before!.days).length === Object.keys(plan.days).length;
    for (const [id, day] of Object.entries(plan.days)) {
      const old = before?.days[id];
      if (old && dayMeta(old) === dayMeta(day) && sameItems(old.items, day.items)) plan.days[id] = old;
      else sameWeek = false;
    }
    if (sameWeek) weeks[week] = before!;
  }
  for (const [at, p] of parts) {
    const log = logs[at];
    if (!log) continue;
    for (const rows of Object.values(p.sets)) rows.sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1));
    Object.assign(log, p);
  }

  history.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? -1 : 1));
  const sameHistory = history.length === prev.history.length && history.every((w, i) => w === prev.history[i]);
  const prevEq = prev.disabledEquipmentIds;
  return {
    schemaVersion: prev.schemaVersion,
    activeProfile: prev.activeProfile,
    theme: prev.theme,
    settings: settings as unknown as AppState['settings'],
    profiles,
    disabledEquipmentIds: [...prevEq.filter((id) => equipment.has(id)), ...[...equipment].filter((id) => !prevEq.includes(id)).sort()],
    customExercises: sameMap(prev.customExercises, customExercises) ? prev.customExercises : customExercises,
    saved,
    recurring,
    weeks,
    logs,
    history: sameHistory ? prev.history : history,
  };
}

function sameItems(a: Record<string, PlannedItem>, b: Record<string, PlannedItem>): boolean {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => b[k] && (a[k] === b[k] || str(a[k]) === str(b[k])));
}

function sameMap<T>(a: Record<string, T>, b: Record<string, T>): boolean {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}
