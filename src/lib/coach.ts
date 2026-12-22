import { MUSCLE_GROUP, type Muscle, type MuscleGroup } from '../data/muscles';
import type {
  AppState,
  CompletedExerciseLog,
  CompletedWorkout,
  Effort,
  Exercise,
  LoggedSet,
  PlannedItem,
  ProfileId,
  SetRow,
} from '../types';
import { allExercises } from './plan';

// ===================== History lookups =====================

export interface PastLog {
  date: string;
  workoutId: string;
  log: CompletedExerciseLog;
}

type HistoryIndex = Record<ProfileId, Map<string, PastLog[]>>;
const indexCache = new WeakMap<object, HistoryIndex>();

const isWork = (s: LoggedSet) => s.completed && s.type !== 'w';

/** Every past log of every exercise, newest first. Built once per history array. */
export function historyIndex(history: CompletedWorkout[]): HistoryIndex {
  let idx = indexCache.get(history);
  if (idx) return idx;
  idx = { leighton: new Map(), kini: new Map() };
  const sorted = [...history].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  for (const w of sorted) {
    const mine = idx[w.profileId];
    if (!mine) continue;
    for (const log of w.exercises) {
      if (!log.sets.some(isWork)) continue;
      const list = mine.get(log.exerciseId);
      const entry = { date: w.date, workoutId: w.id, log };
      if (list) list.push(entry);
      else mine.set(log.exerciseId, [entry]);
    }
  }
  indexCache.set(history, idx);
  return idx;
}

export const pastLogs = (history: CompletedWorkout[], pid: ProfileId, exerciseId: string): PastLog[] =>
  historyIndex(history)[pid].get(exerciseId) ?? [];

/** Last time's sets lined up with today's rows: warm-ups with warm-ups, working sets with working sets. */
export function previousFor(past: PastLog | undefined, rows: SetRow[]): (LoggedSet | undefined)[] {
  if (!past) return rows.map(() => undefined);
  const done = past.log.sets.filter((s) => s.completed);
  const warm = done.filter((s) => s.type === 'w');
  const work = done.filter((s) => s.type !== 'w');
  let iw = 0;
  let in_ = 0;
  return rows.map((r) => (r.type === 'w' ? warm[iw++] : work[in_++]));
}

// ===================== Loads =====================

export const e1rm = (w: number, r: number): number => (r <= 0 || w <= 0 ? 0 : r === 1 ? w : w * (1 + Math.min(r, 20) / 30));

/** Nearest weight the gym actually has. */
export function roundLoad(ex: Pick<Exercise, 'inc' | 'pair'>, w: number): number {
  if (w <= 0) return 0;
  const step = ex.inc === 2.5 && w > 30 ? 5 : ex.inc || 5;
  return Math.max(step, Math.round(w / step) * step);
}

/** One step harder or easier. On assisted machines, harder means less help. */
export function stepLoad(ex: Pick<Exercise, 'inc' | 'assisted'>, w: number, dir: 1 | -1): number {
  const d = ex.assisted ? -dir : dir;
  // Dumbbells go up by 2.5 lb to 30, then by 5.
  const step = ex.inc === 2.5 && (d > 0 ? w >= 30 : w > 30) ? 5 : ex.inc || 5;
  const next = w + d * step;
  return ex.assisted ? Math.max(0, next) : Math.max(step, next);
}

/** Total pounds moved by a set, counting both dumbbells and both sides. */
export function setVolume(ex: Exercise | undefined, w: number, r: number): number {
  if (!ex || ex.type !== 'weight_reps' || ex.assisted) return 0;
  return w * r * (ex.pair ? 2 : 1) * (ex.eachSide ? 2 : 1);
}

export const usesWeight = (ex: Exercise): boolean => ex.type === 'weight_reps' || ex.type === 'weight_time';

// ===================== What to lift today =====================

export interface Suggestion {
  w: number;
  r: number;
  mi?: number;
  /** Short reason, shown under the exercise name. */
  why: string;
  trend: 'new' | 'up' | 'same' | 'down';
}

/** The weight used for most working sets (heavier wins a tie) and the average reps at that weight. */
function workingSet(sets: LoggedSet[], assisted?: boolean): { w: number; r: number; min: number } {
  const counts = new Map<number, number>();
  for (const s of sets) counts.set(s.weight, (counts.get(s.weight) ?? 0) + 1);
  let w = sets[0].weight;
  let best = 0;
  for (const [weight, n] of counts) {
    if (n > best || (n === best && (assisted ? weight < w : weight > w))) {
      w = weight;
      best = n;
    }
  }
  const at = sets.filter((s) => s.weight === w);
  return { w, r: Math.round(at.reduce((n, s) => n + s.reps, 0) / at.length), min: Math.min(...at.map((s) => s.reps)) };
}

/** How far someone has moved past the starting weights on similar lifts, so new exercises start in the right place. */
function strengthRatio(state: Pick<AppState, 'history' | 'customExercises'>, pid: ProfileId, ex: Exercise): number {
  const all = allExercises(state.customExercises);
  const group = MUSCLE_GROUP[ex.primary[0]];
  const ratios: { date: string; v: number }[] = [];
  for (const [id, logs] of historyIndex(state.history)[pid]) {
    const other = all[id];
    if (!other || other.isCustom || other.type !== 'weight_reps' || other.assisted || other.start[pid] <= 0) continue;
    if (MUSCLE_GROUP[other.primary[0]] !== group) continue;
    const sets = logs[0].log.sets.filter(isWork);
    const { w } = workingSet(sets);
    if (w > 0) ratios.push({ date: logs[0].date, v: w / other.start[pid] });
  }
  if (!ratios.length) return 1;
  const recent = ratios.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
  return Math.min(1.4, Math.max(0.75, recent.reduce((n, r) => n + r.v, 0) / recent.length));
}

export function suggest(
  state: Pick<AppState, 'history' | 'customExercises' | 'profiles'>,
  pid: ProfileId,
  ex: Exercise,
  range: [number, number]
): Suggestion {
  const [lo, hi] = range;
  const past = pastLogs(state.history, pid, ex.id)[0];

  if (ex.type === 'cardio_run' || ex.type === 'cardio_steady') {
    const s = past?.log.sets.find(isWork);
    if (!s) return { w: 0, r: lo, mi: ex.type === 'cardio_run' ? 0 : undefined, why: 'Easy pace', trend: 'new' };
    const easy = past!.log.rating === 'too_easy';
    const r = easy ? Math.min(Math.max(hi, s.reps), s.reps + 5) : s.reps;
    return { w: 0, r, mi: s.distanceMiles, why: r > s.reps ? 'Five minutes longer than last time' : 'Same as last time', trend: r > s.reps ? 'up' : 'same' };
  }

  if (!past) {
    if (!usesWeight(ex)) return { w: 0, r: lo, why: 'First time', trend: 'new' };
    const own = state.profiles[pid].customStartWeights[ex.id];
    const base = typeof own === 'number' ? own : ex.start[pid] * (ex.assisted ? 1 : strengthRatio(state, pid, ex));
    return { w: roundLoad(ex, base), r: hi, why: 'First time. Adjust after set one.', trend: 'new' };
  }

  const sets = past.log.sets.filter(isWork);
  const rating = past.log.rating;
  const last = workingSet(sets, ex.assisted);
  const timed = ex.type === 'time' || ex.type === 'weight_time';
  /** One small step up: a rep, or five seconds. */
  const bump = timed ? 5 : 1;
  const nudge = timed ? '5 more sec' : 'one more rep';

  if (!usesWeight(ex)) {
    if (rating === 'too_heavy') return { w: 0, r: Math.max(1, last.r - bump), why: 'Eased back from last time', trend: 'down' };
    if (rating === 'tough') return { w: 0, r: last.r, why: 'Same as last time', trend: 'same' };
    const twice = rating === 'too_easy';
    const why = timed ? `${twice ? 10 : 5} more sec than last time` : `${twice ? 'Two more reps' : 'One more rep'} than last time`;
    return { w: 0, r: last.r + bump * (twice ? 2 : 1), why, trend: 'up' };
  }

  // Weight was never entered last time: fall back to the starting weight.
  if (last.w <= 0 && !ex.assisted) return { w: roundLoad(ex, ex.start[pid]), r: hi, why: 'No weight logged last time', trend: 'new' };

  // Last time used a very different rep range: convert through an estimated max.
  if (ex.type === 'weight_reps' && !ex.assisted && (last.r < lo - 2 || last.r > hi + 2)) {
    const w = roundLoad(ex, (e1rm(last.w, last.r) / (1 + hi / 30)) * 0.98);
    const trend = w > last.w ? 'up' : w < last.w ? 'down' : 'same';
    return { w, r: hi, why: `Set for ${lo} to ${hi} reps`, trend };
  }

  const step = (dir: 1 | -1) => stepLoad(ex, last.w, dir);
  const by = (w: number) => `${Math.abs(w - last.w)} lb`;
  const more = ex.assisted ? 'less help' : 'up';
  const less = ex.assisted ? 'more help' : 'down';

  if (rating === 'too_heavy') {
    const w = step(-1);
    return { w, r: Math.min(hi, Math.max(lo, last.r)), why: `${by(w)} ${less}. Last time was too heavy.`, trend: 'down' };
  }
  if (rating === 'too_easy') {
    const w = step(1);
    return { w, r: lo, why: `${by(w)} ${more}. Last time was easy.`, trend: 'up' };
  }
  if (last.min >= hi) {
    if (rating === 'tough') return { w: last.w, r: hi, why: 'Same weight. Last time was hard.', trend: 'same' };
    const w = step(1);
    return { w, r: lo, why: `${by(w)} ${more}. You hit ${hi}${timed ? ' sec' : ''} on every set.`, trend: 'up' };
  }
  if (last.r < lo - 1) {
    const w = step(-1);
    return { w, r: lo, why: `${by(w)} ${less} to get back in range`, trend: 'down' };
  }
  const r = Math.min(hi, Math.max(lo, last.r + bump));
  return { w: last.w, r, why: r > last.r ? `Same weight, ${nudge}` : 'Same weight as last time', trend: r > last.r ? 'up' : 'same' };
}

/** Fresh rows for an exercise. They carry `seed` until someone touches them. */
export function seedRows(sug: Suggestion, count: number): SetRow[] {
  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    const row: SetRow = { id: String(i + 1), o: i + 1, type: 'n', w: sug.w, r: sug.r, seed: true };
    if (sug.mi !== undefined) row.mi = sug.mi;
    return row;
  });
}

// ===================== Records =====================

export type RecordKind = 'weight' | 'e1rm' | 'volume' | 'reps' | 'time';

export const RECORD_LABEL: Record<RecordKind, string> = {
  weight: 'Heaviest weight',
  e1rm: 'Estimated max',
  volume: 'Best set volume',
  reps: 'Most reps',
  time: 'Longest hold',
};

export interface Best {
  value: number;
  /** "185 lb x 5" */
  label: string;
  date: string;
}

type SimpleSet = { w: number; r: number };

function scores(ex: Exercise, s: SimpleSet): Partial<Record<RecordKind, number>> {
  switch (ex.type) {
    case 'weight_reps':
      if (s.r <= 0) return {};
      if (ex.assisted) return { reps: s.r };
      return s.w > 0 ? { weight: s.w, e1rm: e1rm(s.w, s.r), volume: setVolume(ex, s.w, s.r) } : {};
    case 'bodyweight_reps':
      return { reps: s.r };
    case 'time':
      return { time: s.r };
    case 'weight_time':
      return s.w > 0 ? { weight: s.w } : {};
    default:
      return {};
  }
}

export function formatSet(ex: Pick<Exercise, 'type' | 'assisted'>, s: { w: number; r: number; mi?: number }): string {
  switch (ex.type) {
    case 'weight_reps':
      return `${num(s.w)} lb${ex.assisted ? ' help' : ''} × ${s.r}`;
    case 'weight_time':
      return `${num(s.w)} lb × ${s.r} sec`;
    case 'time':
      return `${s.r} sec`;
    case 'cardio_run':
      return s.mi ? `${num(s.mi)} mi in ${s.r} min` : `${s.r} min`;
    case 'cardio_steady':
      return `${s.r} min`;
    default:
      return `${s.r} reps`;
  }
}

/** What a record was, in words: the lift itself, or the estimate it is based on. */
export const recordValue = (ex: Pick<Exercise, 'type' | 'assisted'>, kind: RecordKind, s: { w: number; r: number }): string =>
  kind === 'e1rm' ? `${big(e1rm(s.w, s.r))} lb` : formatSet(ex, s);

export const num = (n: number): string => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));

export const big = (n: number): string => Math.round(n).toLocaleString('en-US');

const bestCache = new WeakMap<object, Map<string, Partial<Record<RecordKind, Best>>>>();

/** Best ever per record type for one exercise. */
export function bests(history: CompletedWorkout[], pid: ProfileId, ex: Exercise): Partial<Record<RecordKind, Best>> {
  let cache = bestCache.get(history);
  if (!cache) bestCache.set(history, (cache = new Map()));
  const key = `${pid}|${ex.id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Partial<Record<RecordKind, Best>> = {};
  for (const { date, log } of pastLogs(history, pid, ex.id)) {
    for (const s of log.sets) {
      if (!isWork(s)) continue;
      const set = { w: s.weight, r: s.reps };
      for (const [k, v] of Object.entries(scores(ex, set)) as [RecordKind, number][]) {
        // Oldest wins a tie: that is when the record was set.
        if (!out[k] || v >= out[k]!.value) out[k] = { value: v, label: formatSet(ex, set), date };
      }
    }
  }
  cache.set(key, out);
  return out;
}

/** Records this set would beat. Nothing counts as a record the first time you do an exercise. */
export function recordsBeaten(history: CompletedWorkout[], pid: ProfileId, ex: Exercise, set: SimpleSet): RecordKind[] {
  const best = bests(history, pid, ex);
  if (!Object.keys(best).length) return [];
  return (Object.entries(scores(ex, set)) as [RecordKind, number][])
    .filter(([k, v]) => best[k] && v > best[k]!.value + 1e-6)
    .map(([k]) => k);
}

export interface SessionRecord {
  exerciseId: string;
  kind: RecordKind;
  label: string;
}

/** Best records from a list of logged exercises, one line per exercise. */
export function sessionRecords(
  history: CompletedWorkout[],
  pid: ProfileId,
  all: Record<string, Exercise>,
  exercises: CompletedExerciseLog[]
): SessionRecord[] {
  const order = RECORD_ORDER;
  const out: SessionRecord[] = [];
  for (const log of exercises) {
    const ex = all[log.exerciseId];
    if (!ex) continue;
    let top: { kind: RecordKind; v: number; label: string } | null = null;
    for (const s of log.sets) {
      if (!isWork(s)) continue;
      const set = { w: s.weight, r: s.reps };
      for (const kind of recordsBeaten(history, pid, ex, set)) {
        const v = scores(ex, set)[kind]!;
        if (!top || order.indexOf(kind) < order.indexOf(top.kind) || (kind === top.kind && v > top.v)) {
          top = { kind, v, label: recordValue(ex, kind, set) };
        }
      }
    }
    if (top) out.push({ exerciseId: ex.id, kind: top.kind, label: top.label });
  }
  return out;
}

/** Which of today's sets broke a record. An earlier set today raises the bar for the ones after it. */
export function liveRecords(history: CompletedWorkout[], pid: ProfileId, ex: Exercise, rows: SetRow[]): Map<string, RecordKind[]> {
  const out = new Map<string, RecordKind[]>();
  const best = bests(history, pid, ex);
  if (!Object.keys(best).length) return out;
  const top = new Map((Object.entries(best) as [RecordKind, Best][]).map(([k, b]) => [k, b.value]));
  for (const row of rows) {
    if (!row.done || row.type === 'w') continue;
    const beaten: RecordKind[] = [];
    for (const [k, v] of Object.entries(scores(ex, row)) as [RecordKind, number][]) {
      if (v > (top.get(k) ?? Infinity) + 1e-6) {
        beaten.push(k);
        top.set(k, v);
      }
    }
    if (beaten.length) out.set(row.id, beaten);
  }
  return out;
}

const RECORD_ORDER: RecordKind[] = ['weight', 'e1rm', 'reps', 'time', 'volume'];

const recordCache = new WeakMap<object, Map<string, SessionRecord[]>>();

/** Records set in every workout, as they stood on the day. One line per exercise. */
export function recordsByWorkout(history: CompletedWorkout[], all: Record<string, Exercise>): Map<string, SessionRecord[]> {
  const hit = recordCache.get(history);
  if (hit) return hit;
  const out = new Map<string, SessionRecord[]>();
  const best = new Map<string, number>();
  const oldestFirst = [...history].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  for (const w of oldestFirst) {
    const list: SessionRecord[] = [];
    for (const log of w.exercises) {
      const ex = all[log.exerciseId];
      if (!ex) continue;
      const day = new Map<RecordKind, { v: number; label: string }>();
      for (const s of log.sets) {
        if (!isWork(s)) continue;
        const set = { w: s.weight, r: s.reps };
        for (const [kind, v] of Object.entries(scores(ex, set)) as [RecordKind, number][]) {
          if (v > (day.get(kind)?.v ?? 0)) day.set(kind, { v, label: recordValue(ex, kind, set) });
        }
      }
      const key = (kind: RecordKind) => `${w.profileId}|${ex.id}|${kind}`;
      const beaten = RECORD_ORDER.find((kind) => day.has(kind) && best.has(key(kind)) && day.get(kind)!.v > best.get(key(kind))! + 1e-6);
      if (beaten) list.push({ exerciseId: ex.id, kind: beaten, label: day.get(beaten)!.label });
      for (const [kind, { v }] of day) if (v > (best.get(key(kind)) ?? 0)) best.set(key(kind), v);
    }
    out.set(w.id, list);
  }
  recordCache.set(history, out);
  return out;
}

// ===================== Workout totals =====================

export interface Totals {
  sets: number;
  volume: number;
  exercises: number;
}

export function workoutTotals(w: Pick<CompletedWorkout, 'exercises'>, all: Record<string, Exercise>): Totals {
  let sets = 0;
  let volume = 0;
  let exercises = 0;
  for (const e of w.exercises) {
    const done = e.sets.filter(isWork);
    if (!done.length) continue;
    exercises++;
    sets += done.length;
    for (const s of done) volume += setVolume(all[e.exerciseId], s.weight, s.reps);
  }
  return { sets, volume, exercises };
}

/** The best set of an exercise, the way history lists show it. */
export function bestSetLabel(ex: Exercise | undefined, log: CompletedExerciseLog): string {
  const done = log.sets.filter(isWork);
  if (!done.length) return 'Not done';
  const type = ex ?? { type: log.loggingType, assisted: false };
  const score = (s: LoggedSet) => (s.weight > 0 ? e1rm(s.weight, s.reps) : s.reps) * (ex?.assisted ? -1 : 1);
  const top = done.reduce((a, b) => (score(b) > score(a) ? b : a));
  return formatSet(type, { w: top.weight, r: top.reps, mi: top.distanceMiles });
}

export const EFFORT_LABEL: Record<Effort, string> = {
  too_easy: 'Easy',
  just_right: 'Good',
  tough: 'Hard',
  too_heavy: 'Too heavy',
};

export const repsLabel = (it: Pick<PlannedItem, 'reps'>, ex: Exercise | undefined): string => {
  const [a, b] = it.reps;
  const span = a === b ? `${a}` : `${a}-${b}`;
  if (!ex) return span;
  const side = ex.eachSide ? ' each side' : '';
  if (ex.type === 'time' || ex.type === 'weight_time') return `${span} sec${side}`;
  if (ex.type === 'cardio_run' || ex.type === 'cardio_steady') return `${span} min`;
  return `${span}${side}`;
};

export function musclesOf(exs: (Exercise | undefined)[]): { primary: Set<Muscle>; secondary: Set<Muscle> } {
  const primary = new Set<Muscle>();
  const secondary = new Set<Muscle>();
  for (const e of exs) {
    e?.primary.forEach((m) => primary.add(m));
    e?.secondary.forEach((m) => secondary.add(m));
  }
  primary.forEach((m) => secondary.delete(m));
  return { primary, secondary };
}

export type { MuscleGroup };
