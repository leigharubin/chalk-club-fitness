import { GROUPS, MUSCLE_GROUP, type MuscleGroup } from '../data/muscles';
import { CORE_ORDER } from '../data/days';
import type { AppState, CompletedWorkout, CoreDay, Exercise, ProfileId, SetRow, WorkoutLog } from '../types';
import { addDays, addWeeks, dateKey, DAY_MS, fromKey, weekKeyOf } from './dates';
import { e1rm, historyIndex, pastLogs, setVolume, workoutTotals } from './coach';
import { addSets, allExercises, emptyGroups } from './plan';

export const byNewest = (a: CompletedWorkout, b: CompletedWorkout): number =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1;

export const workoutsOf = (history: CompletedWorkout[], pid: ProfileId): CompletedWorkout[] =>
  history.filter((w) => w.profileId === pid);

/** This person's finished workout for a planned day, if any. */
export function finishedDay(history: CompletedWorkout[], weekKey: string, dayId: string, pid: ProfileId): CompletedWorkout | undefined {
  return history.find((w) => w.profileId === pid && w.weekKey === weekKey && w.dayId === dayId);
}

export function inWeek(history: CompletedWorkout[], weekKey: string): CompletedWorkout[] {
  const from = fromKey(weekKey).getTime() - DAY_MS / 2;
  const to = fromKey(addDays(weekKey, 7)).getTime() - DAY_MS / 2;
  return history.filter((w) => {
    const t = new Date(w.date).getTime();
    return t >= from && t < to;
  });
}

export interface WeekSummary {
  workouts: number;
  minutes: number;
  sets: number;
  volume: number;
  groups: Record<MuscleGroup, number>;
}

export function weekSummary(state: Pick<AppState, 'history' | 'customExercises'>, weekKey: string, pid: ProfileId): WeekSummary {
  const all = allExercises(state.customExercises);
  const list = inWeek(workoutsOf(state.history, pid), weekKey);
  const out: WeekSummary = { workouts: list.length, minutes: 0, sets: 0, volume: 0, groups: emptyGroups() };
  for (const w of list) {
    const t = workoutTotals(w, all);
    out.minutes += w.durationMinutes;
    out.sets += t.sets;
    out.volume += t.volume;
    for (const e of w.exercises) {
      const n = e.sets.filter((s) => s.completed && s.type !== 'w').length;
      if (n) addSets(out.groups, all[e.exerciseId], n);
    }
  }
  return out;
}

/** Weeks in a row with push, pull and legs all done. The current week counts once it is complete. */
export function fullWeekStreak(history: CompletedWorkout[], pid: ProfileId, today: Date = new Date()): number {
  const mine = workoutsOf(history, pid);
  const full = (weekKey: string) => {
    const done = new Set(mine.filter((w) => w.weekKey === weekKey).map((w) => w.kind));
    if (CORE_ORDER.every((k) => done.has(k))) return true;
    // Weeks from before the push, pull, legs plan count with three workouts.
    const list = inWeek(mine, weekKey);
    return list.length >= 3 && list.every((w) => !w.kind);
  };
  let key = weekKeyOf(today);
  let n = 0;
  if (full(key)) n++;
  for (key = addWeeks(key, -1); full(key); key = addWeeks(key, -1)) n++;
  return n;
}

export function coreDone(history: CompletedWorkout[], weekKey: string, pid: ProfileId): Record<CoreDay, boolean> {
  const done = new Set(history.filter((w) => w.profileId === pid && w.weekKey === weekKey).map((w) => w.dayId));
  return { push: done.has('push'), pull: done.has('pull'), legs: done.has('legs') };
}

/**
 * Estimated recovery per muscle group, 0 to 100. Every working set adds fatigue that halves each day,
 * so a hard ten-set session is back above 90% in about three days.
 */
export function recovery(state: Pick<AppState, 'history' | 'customExercises'>, pid: ProfileId, now: number = Date.now()): Record<MuscleGroup, number> {
  const all = allExercises(state.customExercises);
  const load = emptyGroups();
  for (const w of state.history) {
    if (w.profileId !== pid) continue;
    const age = now - new Date(w.date).getTime();
    if (age < -DAY_MS || age > 6 * DAY_MS) continue;
    const session = emptyGroups();
    for (const e of w.exercises) {
      addSets(session, all[e.exerciseId], e.sets.filter((s) => s.completed && s.type !== 'w').length);
    }
    const decay = 2 ** (-Math.max(0, age) / DAY_MS);
    GROUPS.forEach((g) => (load[g] += session[g] * decay));
  }
  return Object.fromEntries(GROUPS.map((g) => [g, Math.max(0, Math.round(100 - load[g] * 8))])) as Record<MuscleGroup, number>;
}

/** Working sets per muscle group over the last `days` days. */
export function recentGroups(state: Pick<AppState, 'history' | 'customExercises'>, pid: ProfileId, days: number, now: number = Date.now()): Record<MuscleGroup, number> {
  const all = allExercises(state.customExercises);
  const out = emptyGroups();
  for (const w of state.history) {
    if (w.profileId !== pid) continue;
    const age = now - new Date(w.date).getTime();
    if (age < -DAY_MS || age > days * DAY_MS) continue;
    for (const e of w.exercises) addSets(out, all[e.exerciseId], e.sets.filter((s) => s.completed && s.type !== 'w').length);
  }
  return out;
}

// ---------- Charts ----------

export type Metric = 'weight' | 'e1rm' | 'volume' | 'reps' | 'time' | 'miles' | 'minutes';

export const METRIC_LABEL: Record<Metric, string> = {
  weight: 'Heaviest weight',
  e1rm: 'Estimated max',
  volume: 'Total volume',
  reps: 'Most reps',
  time: 'Longest hold',
  miles: 'Distance',
  minutes: 'Minutes',
};

export const METRIC_UNIT: Record<Metric, string> = {
  weight: 'lb',
  e1rm: 'lb',
  volume: 'lb',
  reps: 'reps',
  time: 'sec',
  miles: 'mi',
  minutes: 'min',
};

export function metricsFor(ex: Exercise): Metric[] {
  switch (ex.type) {
    case 'weight_reps':
      return ex.assisted ? ['reps'] : ['e1rm', 'weight', 'volume'];
    case 'weight_time':
      return ['weight', 'time'];
    case 'time':
      return ['time'];
    case 'cardio_run':
      return ['miles', 'minutes'];
    case 'cardio_steady':
      return ['minutes'];
    default:
      return ['reps'];
  }
}

export interface Point {
  date: string;
  value: number;
}

export function series(history: CompletedWorkout[], pid: ProfileId, ex: Exercise, metric: Metric): Point[] {
  return pastLogs(history, pid, ex.id)
    .map(({ date, log }) => {
      const done = log.sets.filter((s) => s.completed && s.type !== 'w');
      const max = (f: (s: (typeof done)[number]) => number) => Math.max(0, ...done.map(f));
      const value =
        metric === 'weight'
          ? max((s) => s.weight)
          : metric === 'e1rm'
            ? max((s) => e1rm(s.weight, s.reps))
            : metric === 'volume'
              ? done.reduce((n, s) => n + setVolume(ex, s.weight, s.reps), 0)
              : metric === 'miles'
                ? done.reduce((n, s) => n + (s.distanceMiles ?? 0), 0)
                : max((s) => s.reps);
      return { date, value: Math.round(value * 10) / 10 };
    })
    .filter((p) => p.value > 0)
    .reverse();
}

/** Weekly totals for the last `n` weeks, oldest first. */
export function weekHistory(state: Pick<AppState, 'history' | 'customExercises'>, pid: ProfileId, weekKey: string, n: number): { weekKey: string; sum: WeekSummary }[] {
  return Array.from({ length: n }, (_, i) => addWeeks(weekKey, i - n + 1)).map((k) => ({ weekKey: k, sum: weekSummary(state, k, pid) }));
}

export interface LiftTrend {
  ex: Exercise;
  /** Best estimated one-rep max in the last eight weeks it was trained. */
  now: number;
  /** Change since before that, or null when there is nothing earlier. */
  change: number | null;
  date: string;
}

/** Estimated max for the big weighted lifts someone actually does, most recent first. */
export function liftTrends(state: Pick<AppState, 'history' | 'customExercises'>, pid: ProfileId, max: number, now: number = Date.now()): LiftTrend[] {
  const all = allExercises(state.customExercises);
  const out: (LiftTrend & { load: number })[] = [];
  for (const [id, logs] of historyIndex(state.history)[pid]) {
    const ex = all[id];
    if (!ex || ex.type !== 'weight_reps' || ex.assisted) continue;
    const top = (from: number, to: number) => {
      let best = 0;
      for (const { date, log } of logs) {
        const t = new Date(date).getTime();
        if (t >= from && t < to) for (const s of log.sets) if (s.completed && s.type !== 'w') best = Math.max(best, e1rm(s.weight, s.reps));
      }
      return best;
    };
    const recent = top(now - 56 * DAY_MS, Infinity);
    if (!recent) continue;
    const before = top(0, now - 56 * DAY_MS);
    out.push({ ex, now: recent, change: before ? recent - before : null, date: logs[0].date, load: recent * (ex.pair ? 2 : 1) });
  }
  return out.sort((a, b) => b.load - a.load).slice(0, max);
}

// ---------- Live session ----------

export interface LiveTotals {
  done: number;
  total: number;
  volume: number;
}

export function liveTotals(log: WorkoutLog | undefined, exOf: (itemKey: string) => Exercise | undefined, keys: string[]): LiveTotals {
  const out: LiveTotals = { done: 0, total: 0, volume: 0 };
  if (!log) return out;
  for (const k of keys) {
    const ex = exOf(k);
    for (const s of log.sets[k] ?? []) {
      if (s.type === 'w') continue;
      out.total++;
      if (!s.done) continue;
      out.done++;
      out.volume += setVolume(ex, s.w, s.r);
    }
  }
  return out;
}

export const hasDone = (rows: SetRow[] | undefined): boolean => Boolean(rows?.some((r) => r.done));

/** Month grid for the calendar, Monday first, padded with nulls. */
export function monthGrid(year: number, monthIdx: number): (string | null)[] {
  const first = new Date(year, monthIdx, 1, 12);
  const pad = (first.getDay() + 6) % 7;
  const count = new Date(year, monthIdx + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: pad }, () => null);
  for (let d = 1; d <= count; d++) cells.push(dateKey(new Date(year, monthIdx, d, 12)));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export const groupOf = (ex: Exercise): MuscleGroup => MUSCLE_GROUP[ex.primary[0]];
