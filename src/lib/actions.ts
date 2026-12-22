import {
  partnerOf,
  PROFILE_IDS,
  type AppState,
  type CompletedExerciseLog,
  type CompletedWorkout,
  type DayKind,
  type Effort,
  type Exercise,
  type ExercisePreference,
  type ExtraDay,
  type LoggedSet,
  type LogKey,
  type PlannedDay,
  type PlannedItem,
  type ProfileId,
  type ProfileSettings,
  type SavedWorkout,
  type SetRow,
  type SetType,
  type Who,
  type WorkoutLog,
} from '../types';
import { seedRows, suggest } from './coach';
import { weekKeyOf } from './dates';
import {
  allExercises,
  alternatives,
  buildWeek,
  dayItems,
  idsOf,
  itemsFor,
  makeDay,
  rangeFor,
  setCounts,
  shuffled,
  weekList,
} from './plan';
import { warmupSets } from './plates';

/* Pure state changes. Each returns a new state, or the same one if nothing changed. */

export const logKey = (weekKey: string, dayId: string, pid: ProfileId): LogKey => `${weekKey}/${dayId}/${pid}`;

export function parseLogKey(key: LogKey): { weekKey: string; dayId: string; pid: ProfileId } {
  const [weekKey, dayId, pid] = key.split('/');
  return { weekKey, dayId, pid: pid as ProfileId };
}

let counter = 0;
/** Short unique id, safe to create on two phones at once. */
export const newId = (prefix = ''): string =>
  `${prefix}${Date.now().toString(36)}${(counter++ % 36).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const touched = <T extends { seed?: true }>(x: T): T => {
  if (!x.seed) return x;
  const { seed: _seed, ...rest } = x;
  return rest as T;
};

// ===================== Plan =====================

/** Make sure a week exists. Safe to call on every render: returns the same state when it does. */
export function ensureWeek(state: AppState, weekKey: string): AppState {
  if (state.weeks[weekKey]) return state;
  return { ...state, weeks: { ...state.weeks, [weekKey]: buildWeek(state, weekKey) } };
}

function updateDay(state: AppState, weekKey: string, dayId: string, fn: (d: PlannedDay) => PlannedDay | null): AppState {
  const week = state.weeks[weekKey];
  const day = week?.days[dayId];
  if (!week || !day) return state;
  const next = fn(day);
  if (next === day) return state;
  const days = { ...week.days };
  if (next) days[dayId] = next;
  else delete days[dayId];
  return { ...state, weeks: { ...state.weeks, [weekKey]: { ...week, days } } };
}

function updateItem(state: AppState, weekKey: string, dayId: string, k: string, fn: (it: PlannedItem) => PlannedItem | null): AppState {
  return updateDay(state, weekKey, dayId, (day) => {
    const it = day.items[k];
    if (!it) return day;
    const next = fn(it);
    if (next === it) return day;
    const items = { ...day.items };
    if (next) items[k] = next;
    else delete items[k];
    return { ...day, items };
  });
}

/** Someone has checked off sets in this day, or on one exercise in it. */
export function hasSets(state: AppState, weekKey: string, dayId: string, pid: ProfileId, k?: string): boolean {
  const log = state.logs[logKey(weekKey, dayId, pid)];
  if (!log) return false;
  return (k === undefined ? Object.values(log.sets) : [log.sets[k] ?? []]).some((rows) => rows.some((r) => r.done));
}

/** Item keys in a day that someone has already logged sets for. */
export function lockedItems(state: AppState, weekKey: string, dayId: string): Set<string> {
  const keys = Object.keys(state.weeks[weekKey]?.days[dayId]?.items ?? {});
  return new Set(keys.filter((k) => PROFILE_IDS.some((p) => hasSets(state, weekKey, dayId, p, k))));
}

/**
 * Who a change to the plan really applies to. A change one person makes for both never takes away sets the
 * other one has already checked off, so that person is left as they are.
 */
const affected = (state: AppState, weekKey: string, dayId: string, k: string, who: Who, by: ProfileId): ProfileId[] =>
  PROFILE_IDS.filter((p) => (who === 'both' || who === p) && (p === by || !hasSets(state, weekKey, dayId, p, k)));

export function shuffleDay(state: AppState, weekKey: string, dayId: string): AppState {
  const day = state.weeks[weekKey]?.days[dayId];
  if (!day) return state;
  const next = shuffled(state, weekKey, day, lockedItems(state, weekKey, dayId));
  const s = updateDay(state, weekKey, dayId, () => next);
  return reseedLogs(s, weekKey, dayId, state);
}

/**
 * Put a day, or one exercise in it, back the way it was. Sets logged on other exercises since then stay,
 * on both phones.
 */
export function undoDay(state: AppState, before: AppState, weekKey: string, dayId: string, k?: string): AppState {
  const was = before.weeks[weekKey]?.days[dayId];
  const week = state.weeks[weekKey];
  if (!was || !week) return state;
  const cur = week.days[dayId];
  const keys = k ? [k] : Object.keys({ ...was.items, ...cur?.items });
  const items = { ...cur?.items };
  for (const x of keys) {
    if (was.items[x]) items[x] = was.items[x];
    else delete items[x];
  }
  const day: PlannedDay = k && cur ? { ...cur, items } : { ...was, items };
  const logs = { ...state.logs };
  for (const pid of PROFILE_IDS) {
    const key = logKey(weekKey, dayId, pid);
    const old = before.logs[key];
    const log = logs[key];
    if (!old) continue;
    if (!log) {
      if (!cur) logs[key] = old; // the whole day had been removed
      continue;
    }
    const next: WorkoutLog = { ...log, sets: { ...log.sets }, notes: { ...log.notes }, effort: { ...log.effort } };
    for (const x of keys) {
      if (log.sets[x] && cur?.items[x]?.ids[pid] === was.items[x]?.ids[pid]) continue;
      if (old.sets[x]) next.sets[x] = old.sets[x];
      else delete next.sets[x];
      if (old.notes[x]) next.notes[x] = old.notes[x];
      if (old.effort[x]) next.effort[x] = old.effort[x];
    }
    logs[key] = next;
  }
  return { ...state, logs, weeks: { ...state.weeks, [weekKey]: { ...week, days: { ...week.days, [dayId]: day } } } };
}

const nextOrder = (state: AppState, weekKey: string) =>
  Math.max(0, ...weekList(state.weeks[weekKey]).map((d) => d.o)) + 10;

export function addPreset(state: AppState, weekKey: string, kind: Exclude<ExtraDay, 'custom'>, who: Who, everyWeek = false): { state: AppState; dayId: string } {
  let s = ensureWeek(state, weekKey);
  let every: string | undefined;
  if (everyWeek) {
    every = newId();
    s = { ...s, recurring: { ...s.recurring, [every]: { id: every, kind, who } } };
  }
  const dayId = every ? `every-${every}` : `x-${newId()}`;
  const day = touched(makeDay(s, weekKey, kind, { id: dayId, o: nextOrder(s, weekKey), who, every }));
  day.items = Object.fromEntries(Object.entries(day.items).map(([k, it]) => [k, touched(it)]));
  s = { ...s, weeks: { ...s.weeks, [weekKey]: { days: { ...s.weeks[weekKey].days, [dayId]: day } } } };
  return { state: s, dayId };
}

export function addCustom(state: AppState, weekKey: string, title: string, items: Omit<PlannedItem, 'seed'>[], who: Who): { state: AppState; dayId: string } {
  const s = ensureWeek(state, weekKey);
  const dayId = `x-${newId()}`;
  const day: PlannedDay = {
    id: dayId,
    kind: 'custom',
    title: title.trim() || 'Custom workout',
    o: nextOrder(s, weekKey),
    who,
    items: Object.fromEntries(items.map((it) => [it.k, it])),
  };
  return { state: { ...s, weeks: { ...s.weeks, [weekKey]: { days: { ...s.weeks[weekKey].days, [dayId]: day } } } }, dayId };
}

/** Limit an exercise to the people doing the day, or give it to someone the saved version left out. */
function itemForWho(it: Omit<PlannedItem, 'seed'>, who: Who): Omit<PlannedItem, 'seed'> | null {
  const ids: PlannedItem['ids'] = {};
  if (who === 'both') return it;
  const id = it.ids[who];
  if (!id) return null;
  ids[who] = id;
  return { ...it, ids };
}

/** Put a saved workout in this week, and in every week after it if asked. */
export function addSaved(state: AppState, weekKey: string, saved: SavedWorkout, who: Who, everyWeek = false): { state: AppState; dayId: string } {
  const items = saved.items.map((it) => itemForWho(it, who)).filter((it): it is Omit<PlannedItem, 'seed'> => it !== null);
  if (!everyWeek) return addCustom(state, weekKey, saved.title, items, who);
  const every = newId();
  const dayId = `every-${every}`;
  const s = ensureWeek({ ...state, recurring: { ...state.recurring, [every]: { id: every, kind: 'custom', who, savedId: saved.id } } }, weekKey);
  const day: PlannedDay = {
    id: dayId,
    kind: 'custom',
    title: saved.title,
    o: nextOrder(s, weekKey),
    who,
    every,
    items: Object.fromEntries(items.map((it) => [it.k, it])),
  };
  return { state: { ...s, weeks: { ...s.weeks, [weekKey]: { days: { ...s.weeks[weekKey].days, [dayId]: day } } } }, dayId };
}

/** Take a day out of the week. If the other person has sets in it, it stays for them. */
export function removeDay(state: AppState, weekKey: string, dayId: string, by: ProfileId): AppState {
  if (!state.weeks[weekKey]?.days[dayId]) return state;
  const other = partnerOf(by);
  if (!hasSets(state, weekKey, dayId, other)) {
    const s = updateDay(state, weekKey, dayId, () => null);
    return PROFILE_IDS.reduce((acc, p) => discardLog(acc, logKey(weekKey, dayId, p)), s);
  }
  const s = updateDay(state, weekKey, dayId, (day) => ({
    ...touched(day),
    who: other,
    items: Object.fromEntries(
      Object.entries(day.items)
        .filter(([, it]) => it.ids[other])
        .map(([k, it]) => [k, touched({ ...it, ids: { [other]: it.ids[other] } })])
    ),
  }));
  return discardLog(s, logKey(weekKey, dayId, by));
}

export function stopRepeating(state: AppState, recurringId: string): AppState {
  if (!state.recurring[recurringId]) return state;
  const recurring = { ...state.recurring };
  delete recurring[recurringId];
  return { ...state, recurring };
}

export const renameDay = (state: AppState, weekKey: string, dayId: string, title: string): AppState =>
  updateDay(state, weekKey, dayId, (d) => (d.title === title ? d : touched({ ...d, title })));

export function moveDay(state: AppState, weekKey: string, dayId: string, dir: 1 | -1): AppState {
  const list = weekList(state.weeks[weekKey]);
  const i = list.findIndex((d) => d.id === dayId);
  const other = list[i + dir];
  if (i < 0 || !other) return state;
  const a = list[i];
  let s = updateDay(state, weekKey, a.id, (d) => touched({ ...d, o: other.o }));
  s = updateDay(s, weekKey, other.id, (d) => touched({ ...d, o: a.o === other.o ? other.o - dir : a.o }));
  return s;
}

/** Build a plan item for an exercise added by hand. */
export function itemFor(all: Record<string, Exercise>, exerciseId: string, o: number, who: Who, prev?: Partial<PlannedItem>): Omit<PlannedItem, 'seed'> {
  const ex = all[exerciseId];
  const reps = rangeFor(ex, [8, 12]);
  const ids: PlannedItem['ids'] = {};
  if (who !== 'kini') ids.leighton = exerciseId;
  if (who !== 'leighton') ids.kini = exerciseId;
  const cardio = ex?.type === 'cardio_run' || ex?.type === 'cardio_steady';
  return { k: prev?.k ?? newId('a'), o, ids, sets: prev?.sets ?? (cardio ? 1 : 3), reps, rest: ex?.rest ?? 60 };
}

export function addExercise(state: AppState, weekKey: string, dayId: string, exerciseId: string, who?: Who): AppState {
  const all = allExercises(state.customExercises);
  const s = updateDay(state, weekKey, dayId, (day) => {
    const o = Math.max(0, ...dayItems(day).map((it) => it.o)) + 10;
    const it = itemFor(all, exerciseId, o, who ?? day.who);
    return { ...day, items: { ...day.items, [it.k]: it } };
  });
  return reseedLogs(s, weekKey, dayId, state);
}

/** Take an exercise out, for one person or for both. */
export function removeExercise(state: AppState, weekKey: string, dayId: string, k: string, who: Who, by: ProfileId): AppState {
  const people = affected(state, weekKey, dayId, k, who, by);
  let s = updateItem(state, weekKey, dayId, k, (it) => {
    const ids = { ...it.ids };
    people.forEach((p) => delete ids[p]);
    return Object.keys(ids).length ? touched({ ...it, ids }) : null;
  });
  for (const pid of people) {
    s = updateLog(s, logKey(weekKey, dayId, pid), (log) => {
      if (!log.sets[k]) return log;
      const { [k]: _s, ...sets } = log.sets;
      const { [k]: _n, ...notes } = log.notes;
      const { [k]: _e, ...effort } = log.effort;
      return { ...log, sets, notes, effort };
    });
  }
  return s;
}

/** Replace an exercise, for one person or for both. What `by` had logged on it is cleared. */
export function swapExercise(state: AppState, weekKey: string, dayId: string, k: string, who: Who, exerciseId: string, by: ProfileId): AppState {
  const all = allExercises(state.customExercises);
  const ex = all[exerciseId];
  if (!ex) return state;
  const s = updateItem(state, weekKey, dayId, k, (it) => {
    const ids = { ...it.ids };
    for (const pid of affected(state, weekKey, dayId, k, who, by)) if (it.ids[pid] || who === pid) ids[pid] = exerciseId;
    const everyone = new Set(Object.values(ids)).size === 1;
    const slotRange: [number, number] = it.reps[0] >= 20 ? [8, 12] : it.reps;
    return touched({ ...it, ids, reps: everyone ? rangeFor(ex, slotRange) : it.reps, rest: everyone ? ex.rest : it.rest });
  });
  return reseedLogs(s, weekKey, dayId, state);
}

export function moveExercise(state: AppState, weekKey: string, dayId: string, k: string, dir: 1 | -1, pid?: ProfileId): AppState {
  const day = state.weeks[weekKey]?.days[dayId];
  if (!day) return state;
  const list = pid ? itemsFor(day, pid) : dayItems(day);
  const i = list.findIndex((it) => it.k === k);
  const other = list[i + dir];
  if (i < 0 || !other) return state;
  const a = list[i];
  let s = updateItem(state, weekKey, dayId, a.k, (it) => touched({ ...it, o: other.o }));
  s = updateItem(s, weekKey, dayId, other.k, (it) => touched({ ...it, o: a.o === other.o ? other.o - dir : a.o }));
  return s;
}

/** Join an exercise with the next one as a superset, or split it back out. */
export function toggleSuperset(state: AppState, weekKey: string, dayId: string, k: string): AppState {
  const day = state.weeks[weekKey]?.days[dayId];
  if (!day) return state;
  const list = dayItems(day);
  const i = list.findIndex((it) => it.k === k);
  if (i < 0) return state;
  const it = list[i];
  if (it.ss) {
    const group = list.filter((x) => x.ss === it.ss);
    let s = updateItem(state, weekKey, dayId, k, (x) => {
      const { ss: _ss, ...rest } = touched(x);
      return rest;
    });
    if (group.length === 2) {
      const last = group.find((x) => x.k !== k)!;
      s = updateItem(s, weekKey, dayId, last.k, (x) => {
        const { ss: _ss, ...rest } = touched(x);
        return rest;
      });
    }
    return s;
  }
  const next = list[i + 1];
  if (!next) return state;
  const used = new Set(list.map((x) => x.ss));
  const letter = next.ss ?? ['A', 'B', 'C', 'D', 'E', 'F'].find((l) => !used.has(l)) ?? 'A';
  let s = updateItem(state, weekKey, dayId, k, (x) => touched({ ...x, ss: letter }));
  s = updateItem(s, weekKey, dayId, next.k, (x) => touched({ ...x, ss: letter }));
  return s;
}

export const setRest = (state: AppState, weekKey: string, dayId: string, k: string, rest: number): AppState =>
  updateItem(state, weekKey, dayId, k, (it) => (it.rest === rest ? it : touched({ ...it, rest })));

export function setPlannedSets(state: AppState, weekKey: string, dayId: string, k: string, sets: number): AppState {
  const n = Math.min(10, Math.max(1, sets));
  return updateItem(state, weekKey, dayId, k, (it) => (it.sets === n ? it : touched({ ...it, sets: n })));
}

// ===================== Logging =====================

function updateLog(state: AppState, key: LogKey, fn: (log: WorkoutLog) => WorkoutLog): AppState {
  const log = state.logs[key];
  if (!log) return state;
  const next = fn(log);
  return next === log ? state : { ...state, logs: { ...state.logs, [key]: next } };
}

function freshRows(state: AppState, day: PlannedDay, pid: ProfileId, it: PlannedItem, count: number): SetRow[] {
  const ex = allExercises(state.customExercises)[it.ids[pid]!];
  if (!ex) return [];
  return seedRows(suggest(state, pid, ex, rangeFor(ex, it.reps)), count);
}

/** What someone's table looks like before they have logged anything. */
export function previewLog(state: AppState, weekKey: string, dayId: string, pid: ProfileId, now: Date = new Date()): WorkoutLog | null {
  const day = state.weeks[weekKey]?.days[dayId];
  if (!day) return null;
  const counts = setCounts(day, pid, now, state.settings.weekdaySets);
  const sets: Record<string, SetRow[]> = {};
  for (const it of itemsFor(day, pid)) sets[it.k] = freshRows(state, day, pid, it, counts.get(it.k) ?? it.sets);
  return { startedAt: now.toISOString(), sets, notes: {}, effort: {} };
}

/**
 * Someone's table as it should look right now: what they have logged, plus suggestions for anything the
 * log does not cover yet, such as an exercise the other phone just added.
 */
export function viewLog(state: AppState, weekKey: string, dayId: string, pid: ProfileId, now: Date = new Date()): WorkoutLog | null {
  const day = state.weeks[weekKey]?.days[dayId];
  if (!day) return null;
  const log = state.logs[logKey(weekKey, dayId, pid)];
  const gaps = itemsFor(day, pid).filter((it) => !log?.sets[it.k]?.length);
  if (log && !gaps.length) return log;
  const fresh = previewLog(state, weekKey, dayId, pid, now)!;
  if (!log) return fresh;
  return { ...log, sets: { ...log.sets, ...Object.fromEntries(gaps.map((it) => [it.k, fresh.sets[it.k]])) } };
}

/** Start logging for one person, or carry on if they already have. */
export function startLog(state: AppState, weekKey: string, dayId: string, pid: ProfileId, now: Date = new Date()): AppState {
  const key = logKey(weekKey, dayId, pid);
  const log = viewLog(state, weekKey, dayId, pid, now);
  return log && log !== state.logs[key] ? { ...state, logs: { ...state.logs, [key]: log } } : state;
}

/** Start a workout, dropping any other one this person opened but never logged a set in. */
export function beginWorkout(state: AppState, weekKey: string, dayId: string, pid: ProfileId, now: Date = new Date()): AppState {
  const key = logKey(weekKey, dayId, pid);
  const empty = Object.entries(state.logs).filter(([k, log]) => k !== key && parseLogKey(k).pid === pid && !Object.values(log.sets).some((rows) => rows.some((r) => r.done)));
  return startLog(empty.reduce((s, [k]) => discardLog(s, k), state), weekKey, dayId, pid, now);
}

/**
 * After the plan changes mid-workout, rebuild the rows of exercises that changed and add rows for new
 * ones. Exercises that did not change keep everything.
 */
function reseedLogs(state: AppState, weekKey: string, dayId: string, before: AppState): AppState {
  let s = state;
  const day = s.weeks[weekKey]?.days[dayId];
  const old = before.weeks[weekKey]?.days[dayId];
  if (!day) return s;
  for (const pid of PROFILE_IDS) {
    s = updateLog(s, logKey(weekKey, dayId, pid), (log) => {
      const sets: Record<string, SetRow[]> = {};
      const notes: Record<string, string> = {};
      const effort: Record<string, Effort> = {};
      for (const it of itemsFor(day, pid)) {
        const same = old?.items[it.k]?.ids[pid] === it.ids[pid];
        if (same && log.sets[it.k]) {
          sets[it.k] = log.sets[it.k];
          if (log.notes[it.k]) notes[it.k] = log.notes[it.k];
          if (log.effort[it.k]) effort[it.k] = log.effort[it.k];
        } else {
          const count = log.sets[it.k]?.filter((r) => r.type !== 'w').length || it.sets;
          // New row ids, so rows of the old exercise on the other phone cannot come back.
          const tag = newId('r');
          sets[it.k] = freshRows(s, day, pid, it, count).map((r) => ({ ...r, id: `${tag}-${r.id}` }));
        }
      }
      return { ...log, sets, notes, effort };
    });
  }
  return s;
}

function updateRows(state: AppState, key: LogKey, k: string, fn: (rows: SetRow[]) => SetRow[]): AppState {
  return updateLog(state, key, (log) => {
    const rows = log.sets[k] ?? [];
    const next = fn(rows);
    return next === rows ? log : { ...log, sets: { ...log.sets, [k]: next } };
  });
}

export const sortRows = (rows: SetRow[]): SetRow[] =>
  [...rows].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/**
 * Change a value in a set. The new weight or reps also flow into later sets that are still open and
 * still match the old value, so typing once fills the rest.
 */
export function editSet(state: AppState, key: LogKey, k: string, setId: string, patch: Partial<Pick<SetRow, 'w' | 'r' | 'mi' | 'note'>>): AppState {
  return updateRows(state, key, k, (rows) => {
    const sorted = sortRows(rows);
    const at = sorted.findIndex((r) => r.id === setId);
    if (at < 0) return rows;
    const old = sorted[at];
    if ((Object.keys(patch) as (keyof typeof patch)[]).every((f) => old[f] === patch[f])) return rows;
    return sorted.map((r, i) => {
      if (i === at) return touched({ ...r, ...patch });
      if (i < at || r.done || r.type !== old.type) return r;
      const next = { ...r };
      let hit = false;
      if (patch.w !== undefined && r.w === old.w && patch.w !== old.w) {
        next.w = patch.w;
        hit = true;
      }
      if (patch.r !== undefined && r.r === old.r && patch.r !== old.r) {
        next.r = patch.r;
        hit = true;
      }
      return hit ? touched(next) : r;
    });
  });
}

export function toggleSet(state: AppState, key: LogKey, k: string, setId: string, done: boolean): AppState {
  return updateRows(state, key, k, (rows) =>
    rows.map((r) => {
      if (r.id !== setId || Boolean(r.done) === done) return r;
      const next = touched({ ...r });
      if (done) next.done = true;
      else delete next.done;
      return next;
    })
  );
}

/** Check off a timed set with the seconds it was really held. Sets after it keep their target. */
export const logHold = (state: AppState, key: LogKey, k: string, setId: string, seconds: number): AppState =>
  updateRows(state, key, k, (rows) => rows.map((r) => (r.id === setId ? touched({ ...r, r: seconds, done: true }) : r)));

export const setSetType = (state: AppState, key: LogKey, k: string, setId: string, type: SetType): AppState =>
  updateRows(state, key, k, (rows) => rows.map((r) => (r.id === setId && r.type !== type ? touched({ ...r, type }) : r)));

export function addSet(state: AppState, key: LogKey, k: string): AppState {
  return updateRows(state, key, k, (rows) => {
    const last = sortRows(rows)[rows.length - 1];
    const row: SetRow = { id: newId('s'), o: (last?.o ?? 0) + 1, type: 'n', w: last?.w ?? 0, r: last?.r ?? 8 };
    if (last?.mi !== undefined) row.mi = last.mi;
    return [...rows, row];
  });
}

export const removeSet = (state: AppState, key: LogKey, k: string, setId: string): AppState =>
  updateRows(state, key, k, (rows) => (rows.length > 1 ? rows.filter((r) => r.id !== setId) : rows));

export const restoreSet = (state: AppState, key: LogKey, k: string, row: SetRow): AppState =>
  updateRows(state, key, k, (rows) => (rows.some((r) => r.id === row.id) ? rows : sortRows([...rows, touched(row)])));

/** Put ramp-up sets in front of the first working set. */
export function addWarmups(state: AppState, key: LogKey, k: string, ex: Exercise): AppState {
  return updateRows(state, key, k, (rows) => {
    const sorted = sortRows(rows).filter((r) => r.type !== 'w' || r.done);
    const work = sorted.find((r) => r.type !== 'w');
    if (!work) return rows;
    const ramp = warmupSets(ex, work.w);
    if (!ramp.length) return rows;
    const first = sorted[0].o;
    return [
      ...ramp.map((s, i): SetRow => ({ id: newId('w'), o: first - ramp.length + i, type: 'w', w: s.w, r: s.r })),
      ...sorted,
    ];
  });
}

export const setNote = (state: AppState, key: LogKey, k: string, note: string): AppState =>
  updateLog(state, key, (log) => {
    if ((log.notes[k] ?? '') === note) return log;
    const notes = { ...log.notes };
    if (note) notes[k] = note;
    else delete notes[k];
    return { ...log, notes };
  });

export const setEffort = (state: AppState, key: LogKey, k: string, effort: Effort | undefined): AppState =>
  updateLog(state, key, (log) => {
    if (log.effort[k] === effort) return log;
    const next = { ...log.effort };
    if (effort) next[k] = effort;
    else delete next[k];
    return { ...log, effort: next };
  });

export function discardLog(state: AppState, key: LogKey): AppState {
  if (!state.logs[key]) return state;
  const logs = { ...state.logs };
  delete logs[key];
  return { ...state, logs };
}

// ===================== Finishing =====================

const FOCUS_TAG: Partial<Record<DayKind, string>> = { run: 'Cardio & Run', cardio: 'Cardio & Run', golf: 'Golf & Power', circuit: 'Cross-Training' };

/** Turn a log into a history entry. The id comes from who and when it started, so finishing twice cannot duplicate it. */
export function toWorkout(state: AppState, key: LogKey, now: Date, note?: string): CompletedWorkout | null {
  const log = state.logs[key];
  const { weekKey, dayId, pid } = parseLogKey(key);
  const day = state.weeks[weekKey]?.days[dayId];
  if (!log || !day) return null;
  const all = allExercises(state.customExercises);
  const exercises: CompletedExerciseLog[] = [];
  for (const it of itemsFor(day, pid)) {
    const rows = sortRows(log.sets[it.k] ?? []).filter((r) => r.done);
    if (!rows.length) continue;
    const ex = all[it.ids[pid]!];
    if (!ex) continue;
    const entry: CompletedExerciseLog = {
      exerciseId: ex.id,
      exerciseName: ex.name,
      category: ex.type.startsWith('cardio') ? 'cardio' : ex.primary.some((m) => m === 'abs' || m === 'obliques') ? 'core' : 'strength',
      loggingType: ex.type,
      sets: rows.map((r): LoggedSet => {
        const s: LoggedSet = { id: r.id, weight: r.w, reps: r.r, completed: true };
        if (r.type !== 'n') s.type = r.type;
        if (r.mi) s.distanceMiles = r.mi;
        if (r.note) s.paceNote = r.note;
        return s;
      }),
    };
    if (log.effort[it.k]) entry.rating = log.effort[it.k];
    if (log.notes[it.k]) entry.note = log.notes[it.k];
    exercises.push(entry);
  }
  if (!exercises.length) return null;
  const other = partnerOf(pid);
  const started = new Date(log.startedAt);
  const theirs = state.logs[logKey(weekKey, dayId, other)];
  const together =
    Boolean(theirs && Object.values(theirs.sets).some((rows) => rows.some((r) => r.done))) ||
    state.history.some(
      (w) => w.profileId === other && w.weekKey === weekKey && w.dayId === dayId && Math.abs(now.getTime() - new Date(w.date).getTime()) < 3 * 3600_000
    );
  // A log left open overnight should not count as a 14 hour workout.
  const minutes = Math.round((now.getTime() - started.getTime()) / 60_000);
  const workout: CompletedWorkout = {
    id: `w-${pid}-${started.getTime().toString(36)}-${dayId}`,
    profileId: pid,
    templateId: day.id,
    templateTitle: day.title,
    focusTag: FOCUS_TAG[day.kind] ?? 'Strength',
    date: (minutes > 240 ? new Date(started.getTime() + 3600_000) : now).toISOString(),
    durationMinutes: minutes > 240 ? 60 : Math.max(1, minutes),
    wasPartnerMode: together,
    exercises,
    kind: day.kind,
    weekKey,
    dayId,
  };
  if (together) workout.partnerName = state.profiles[other].name;
  if (note?.trim()) workout.sessionNote = note.trim();
  return workout;
}

/** Save one or more people's logs to history and close them. */
export function finishLogs(state: AppState, keys: LogKey[], now: Date = new Date(), note?: string): { state: AppState; saved: CompletedWorkout[] } {
  const saved = keys.map((k) => toWorkout(state, k, now, note)).filter((w): w is CompletedWorkout => w !== null);
  const ids = new Set(saved.map((w) => w.id));
  const logs = { ...state.logs };
  keys.forEach((k) => delete logs[k]);
  return { state: { ...state, logs, history: [...saved, ...state.history.filter((w) => !ids.has(w.id))] }, saved };
}

export function deleteWorkout(state: AppState, id: string): AppState {
  const history = state.history.filter((w) => w.id !== id);
  return history.length === state.history.length ? state : { ...state, history };
}

/** Plan the same exercises again as an extra day this week. */
export function repeatWorkout(state: AppState, w: CompletedWorkout, weekKey: string): { state: AppState; dayId: string } {
  const all = allExercises(state.customExercises);
  const items = w.exercises
    .filter((e) => all[e.exerciseId])
    .map((e, i) => itemFor(all, e.exerciseId, (i + 1) * 10, 'both', { sets: Math.max(1, e.sets.filter((s) => s.completed && s.type !== 'w').length) }));
  return addCustom(state, weekKey, w.templateTitle, items, 'both');
}

// ===================== Library and settings =====================

export function setPreference(state: AppState, pid: ProfileId, exerciseId: string, pref: ExercisePreference | undefined): AppState {
  const cur = state.profiles[pid].exercisePreferences;
  if (cur[exerciseId] === pref) return state;
  const prefs = { ...cur };
  if (pref) prefs[exerciseId] = pref;
  else delete prefs[exerciseId];
  const s: AppState = { ...state, profiles: { ...state.profiles, [pid]: { ...state.profiles[pid], exercisePreferences: prefs } } };
  return pref === 'disliked' ? replaceUnwanted(s) : s;
}

export function toggleEquipment(state: AppState, equipmentId: string): AppState {
  const off = state.disabledEquipmentIds.includes(equipmentId);
  const s: AppState = {
    ...state,
    disabledEquipmentIds: off ? state.disabledEquipmentIds.filter((e) => e !== equipmentId) : [...state.disabledEquipmentIds, equipmentId],
  };
  return off ? s : replaceUnwanted(s);
}

/** Swap out exercises that are no longer possible or wanted, in days nobody has started this week. */
function replaceUnwanted(state: AppState): AppState {
  const weekKey = weekKeyOf();
  const all = allExercises(state.customExercises);
  let s = state;
  for (const day of weekList(state.weeks[weekKey])) {
    if (day.kind === 'custom') continue;
    const busy = PROFILE_IDS.some(
      (p) => s.logs[logKey(weekKey, day.id, p)] || s.history.some((w) => w.weekKey === weekKey && w.dayId === day.id && w.profileId === p)
    );
    if (busy) continue;
    for (const it of dayItems(day)) {
      for (const pid of PROFILE_IDS) {
        const id = s.weeks[weekKey].days[day.id].items[it.k]?.ids[pid];
        if (!id) continue;
        const bad = s.disabledEquipmentIds.includes(all[id]?.equipmentId) || s.profiles[pid].exercisePreferences[id] === 'disliked';
        if (!bad) continue;
        const cur = s.weeks[weekKey].days[day.id];
        const alt = alternatives(s, weekKey, cur, cur.items[it.k], pid)[0];
        if (alt) s = swapExercise(s, weekKey, day.id, it.k, pid, alt.id, pid);
      }
    }
  }
  return s;
}

export const updateProfile = (state: AppState, pid: ProfileId, patch: Partial<Pick<ProfileSettings, 'name' | 'accent' | 'figure'>>): AppState => ({
  ...state,
  profiles: { ...state.profiles, [pid]: { ...state.profiles[pid], ...patch } },
});

export const setWeekdaySets = (state: AppState, weekdaySets: number): AppState =>
  state.settings.weekdaySets === weekdaySets ? state : { ...state, settings: { ...state.settings, weekdaySets } };

export const saveExercise = (state: AppState, ex: Exercise): AppState => ({
  ...state,
  customExercises: { ...state.customExercises, [ex.id]: { ...ex, isCustom: true } },
});

export function deleteExercise(state: AppState, id: string): AppState {
  if (!state.customExercises[id]) return state;
  const customExercises = { ...state.customExercises };
  delete customExercises[id];
  return { ...state, customExercises };
}

export const saveWorkout = (state: AppState, saved: SavedWorkout): AppState => ({ ...state, saved: { ...state.saved, [saved.id]: saved } });

export function deleteSaved(state: AppState, id: string): AppState {
  if (!state.saved[id]) return state;
  const saved = { ...state.saved };
  delete saved[id];
  const recurring = Object.fromEntries(Object.entries(state.recurring).filter(([, r]) => r.savedId !== id));
  return { ...state, saved, recurring };
}

/** Old weeks are dropped from the shared plan. What was done lives in history. */
export function pruneWeeks(state: AppState, keepFrom: string): AppState {
  const old = Object.keys(state.weeks).filter((k) => k < keepFrom && !Object.keys(state.logs).some((l) => l.startsWith(`${k}/`)));
  if (!old.length) return state;
  const weeks = { ...state.weeks };
  old.forEach((k) => delete weeks[k]);
  return { ...state, weeks };
}

export const nameOf = (state: AppState, exerciseId: string): string => allExercises(state.customExercises)[exerciseId]?.name ?? 'Exercise';

export { idsOf };
