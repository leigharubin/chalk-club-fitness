import { EXERCISES, isMobility } from '../data/exercises';
import { CORE_ORDER, dayDef, EXTRA_DAYS, EXTRA_ORDER, type SlotDef } from '../data/days';
import { MUSCLE_GROUP, type MuscleGroup } from '../data/muscles';
import {
  PROFILE_IDS,
  type AppState,
  type DayKind,
  type Exercise,
  type ExtraDay,
  type PlannedDay,
  type PlannedItem,
  type ProfileId,
  type WeekPlan,
  type Who,
} from '../types';
import { isWeekday, weekIndex, weekKeyOf } from './dates';

/*
 * The weekly plan.
 *
 * Every week gets one push, one pull and one leg day. Each day is a list of slots ("main press",
 * "triceps", ...) and each slot has a pool of exercises. A slot always takes the exercise that has
 * gone unused the longest, so next week is never the same as this week, and an exercise only comes
 * back once the rest of its pool has had a turn. Ties are broken by a hash of the week, not by
 * chance, so both phones build the same week without talking to each other.
 */

const customCache = new WeakMap<object, Record<string, Exercise>>();

/** Built-in plus custom exercises. */
export function allExercises(custom: Record<string, Exercise>): Record<string, Exercise> {
  let all = customCache.get(custom);
  if (!all) {
    all = Object.keys(custom).length ? { ...EXERCISES, ...custom } : (EXERCISES as Record<string, Exercise>);
    customCache.set(custom, all);
  }
  return all;
}

/** FNV-1a, scaled to 0..1. */
export function hash01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 0x1_0000_0000;
}

export const idsOf = (item: Pick<PlannedItem, 'ids'>): string[] => [
  ...new Set(PROFILE_IDS.map((p) => item.ids[p]).filter((x): x is string => Boolean(x))),
];

export const dayItems = (day: PlannedDay): PlannedItem[] =>
  Object.values(day.items).sort((a, b) => a.o - b.o || (a.k < b.k ? -1 : 1));

export const itemsFor = (day: PlannedDay, pid: ProfileId): PlannedItem[] =>
  dayItems(day).filter((it) => it.ids[pid]);

/** Where an exercise sits in its superset, such as "Superset, 1 of 2". Three or more make a circuit. */
export function groupLabel(items: PlannedItem[], it: PlannedItem): { text: string; last: boolean } | null {
  const group = it.ss ? items.filter((x) => x.ss === it.ss) : [];
  if (group.length < 2) return null;
  const at = group.findIndex((x) => x.k === it.k) + 1;
  return { text: `${group.length > 2 ? 'Circuit' : 'Superset'}, ${at} of ${group.length}`, last: at === group.length };
}

export const weekList = (week: WeekPlan | undefined): PlannedDay[] =>
  Object.values(week?.days ?? {}).sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1));

type PlanState = Pick<
  AppState,
  'weeks' | 'history' | 'customExercises' | 'disabledEquipmentIds' | 'profiles' | 'recurring' | 'saved'
>;

/** Exercise id -> index of the last week (before `week`) it was planned or done. */
function lastUsed(state: PlanState, weekKey: string): Map<string, number> {
  const week = weekIndex(weekKey);
  const last = new Map<string, number>();
  const mark = (id: string, w: number) => {
    if (w < week && w > (last.get(id) ?? -Infinity)) last.set(id, w);
  };
  for (const [key, plan] of Object.entries(state.weeks)) {
    const w = weekIndex(key);
    for (const day of Object.values(plan.days)) for (const it of Object.values(day.items)) idsOf(it).forEach((id) => mark(id, w));
  }
  for (const h of state.history) {
    const w = weekIndex(weekKeyOf(new Date(h.date)));
    if (week - w > 26) continue;
    for (const e of h.exercises) mark(e.exerciseId, w);
  }
  return last;
}

function usedInWeek(plan: WeekPlan | undefined, exceptDay?: string): Set<string> {
  const used = new Set<string>();
  for (const day of Object.values(plan?.days ?? {})) {
    if (day.id !== exceptDay) for (const it of Object.values(day.items)) idsOf(it).forEach((id) => used.add(id));
  }
  return used;
}

interface FillContext {
  state: PlanState;
  all: Record<string, Exercise>;
  weekKey: string;
  last: Map<string, number>;
  usedThisWeek: Set<string>;
}

const disliked = (state: PlanState, pid: ProfileId, id: string) =>
  state.profiles[pid].exercisePreferences[id] === 'disliked';
const liked = (state: PlanState, pid: ProfileId, id: string) => state.profiles[pid].exercisePreferences[id] === 'liked';

function usable(ctx: FillContext, id: string): boolean {
  const ex = ctx.all[id];
  if (!ex || ctx.state.disabledEquipmentIds.includes(ex.equipmentId)) return false;
  return !PROFILE_IDS.every((p) => disliked(ctx.state, p, id));
}

/** Pool in the order the planner would pick it for this week, best first. */
function rankPool(ctx: FillContext, slot: Pick<SlotDef, 'slot' | 'pool' | 'custom'>): string[] {
  const pool = new Set(slot.pool);
  if (slot.custom) {
    for (const ex of Object.values(ctx.state.customExercises)) {
      if (ex.primary.some((m) => slot.custom!.includes(m))) pool.add(ex.id);
    }
  }
  const week = weekIndex(ctx.weekKey);
  const score = (id: string) => {
    // Count the version each person would really do: a barbell lift is not new for someone who did its
    // dumbbell version last week.
    const versions = [id, ...Object.values(ctx.all[id].alt ?? {}).filter((x): x is string => Boolean(x) && usable(ctx, x!))];
    const age = Math.min(...versions.map((x) => (ctx.last.has(x) ? week - ctx.last.get(x)! : Infinity)));
    let s = Math.min(age, 12);
    if (age <= 1) s -= 20; // did it last week
    if (versions.some((x) => ctx.usedThisWeek.has(x))) s -= 50; // already in another day this week
    if (age > 1 && PROFILE_IDS.some((p) => liked(ctx.state, p, id))) s += 2;
    if (PROFILE_IDS.some((p) => disliked(ctx.state, p, id))) s -= 3;
    return s + hash01(`${ctx.weekKey}|${slot.slot}|${id}`) * 0.9;
  };
  return [...pool]
    .filter((id) => usable(ctx, id))
    .map((id) => [id, score(id)] as const)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

/** The version of an exercise each person does: shared station, unless the bar would need re-racking or someone dislikes it. */
function idsForBoth(ctx: FillContext, id: string, ranked: string[], who: Who): PlannedItem['ids'] {
  const ids: PlannedItem['ids'] = {};
  for (const pid of PROFILE_IDS) {
    if (who !== 'both' && who !== pid) continue;
    const alt = who === 'both' ? ctx.all[id]?.alt?.[pid] : undefined;
    if (alt && usable(ctx, alt) && !disliked(ctx.state, pid, alt)) ids[pid] = alt;
    else if (!disliked(ctx.state, pid, id)) ids[pid] = id;
    else ids[pid] = ranked.find((r) => r !== id && !disliked(ctx.state, pid, r)) ?? id;
  }
  return ids;
}

export function rangeFor(ex: Exercise | undefined, fallback: [number, number]): [number, number] {
  if (!ex) return fallback;
  if (ex.range) return ex.range;
  if (ex.type === 'time' || ex.type === 'weight_time') return fallback[0] >= 20 ? fallback : [30, 45];
  if (ex.type === 'cardio_run' || ex.type === 'cardio_steady') return fallback[0] >= 10 ? fallback : [20, 30];
  return fallback;
}

/** Fill a day's slots. `keep` holds items that must not change (already logged). */
function fillSlots(ctx: FillContext, slots: SlotDef[], who: Who, rolls: number, keep: Record<string, PlannedItem> = {}): Record<string, PlannedItem> {
  const items: Record<string, PlannedItem> = {};
  const families = new Set<string>();
  const taken = new Set<string>();
  const claim = (it: PlannedItem) =>
    idsOf(it).forEach((id) => {
      taken.add(id);
      const f = ctx.all[id]?.family;
      if (f) families.add(f);
    });
  Object.values(keep).forEach(claim);

  slots.forEach((slot, i) => {
    if (keep[slot.slot]) {
      items[slot.slot] = keep[slot.slot];
      return;
    }
    const ranked = rankPool(ctx, slot);
    if (!ranked.length) return;
    const options = ranked.map((id) => ({ id, ids: idsForBoth(ctx, id, ranked, who) }));
    const free = options.filter((o) => idsOf(o).every((id) => !taken.has(id)));
    const fresh = free.filter((o) => idsOf(o).every((id) => !families.has(ctx.all[id]?.family ?? id)));
    const list = fresh.length ? fresh : free.length ? free : options;
    const pick = list[rolls % list.length];
    const exs = idsOf(pick).map((id) => ctx.all[id]);
    const item: PlannedItem = {
      k: slot.slot,
      o: (i + 1) * 10,
      ids: pick.ids,
      sets: slot.sets,
      reps: rangeFor(ctx.all[pick.id], slot.reps),
      rest: slot.rest ?? Math.max(...exs.map((e) => e.rest)),
      seed: true,
    };
    if (slot.main) item.main = true;
    if (slot.ss) item.ss = slot.ss;
    items[slot.slot] = item;
    claim(item);
  });
  return items;
}

function context(state: PlanState, weekKey: string, usedThisWeek: Set<string>): FillContext {
  return { state, all: allExercises(state.customExercises), weekKey, last: lastUsed(state, weekKey), usedThisWeek };
}

/** A generated day (core or preset extra) for a week. */
export function makeDay(
  state: PlanState,
  weekKey: string,
  kind: Exclude<DayKind, 'custom'>,
  opts: { id: string; o: number; who?: Who; rolls?: number; every?: string; plan?: WeekPlan; keep?: Record<string, PlannedItem> }
): PlannedDay {
  const def = dayDef(kind)!;
  const who = opts.who ?? 'both';
  const ctx = context(state, weekKey, usedInWeek(opts.plan ?? state.weeks[weekKey], opts.id));
  const day: PlannedDay = {
    id: opts.id,
    kind,
    title: def.title,
    o: opts.o,
    who,
    seed: true,
    items: fillSlots(ctx, def.slots, who, opts.rolls ?? 0, opts.keep),
  };
  if (opts.rolls) day.rolls = opts.rolls;
  if (opts.every) day.every = opts.every;
  return day;
}

/** The standard week: push, pull, legs, plus any extras set to repeat. */
export function buildWeek(state: PlanState, weekKey: string): WeekPlan {
  const plan: WeekPlan = { days: {} };
  CORE_ORDER.forEach((kind, i) => {
    plan.days[kind] = makeDay(state, weekKey, kind, { id: kind, o: (i + 1) * 10, plan });
  });
  Object.values(state.recurring)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .forEach((rx, i) => {
      const id = `every-${rx.id}`;
      const o = 100 + i * 10;
      if (rx.kind === 'custom') {
        const saved = rx.savedId ? state.saved[rx.savedId] : undefined;
        if (!saved) return;
        plan.days[id] = {
          id,
          kind: 'custom',
          title: saved.title,
          o,
          who: rx.who,
          every: rx.id,
          seed: true,
          items: Object.fromEntries(saved.items.map((it) => [it.k, { ...it, seed: true as const }])),
        };
      } else {
        plan.days[id] = makeDay(state, weekKey, rx.kind, { id, o, who: rx.who, every: rx.id, plan });
      }
    });
  return plan;
}

/** New exercises for a day, keeping anything already logged. */
export function shuffled(state: PlanState, weekKey: string, day: PlannedDay, lockedKeys: Set<string>): PlannedDay {
  if (day.kind === 'custom') return day;
  const keep = Object.fromEntries(Object.entries(day.items).filter(([k]) => lockedKeys.has(k)));
  const rolls = (day.rolls ?? 0) + 1;
  const next = makeDay(state, weekKey, day.kind, { id: day.id, o: day.o, who: day.who, rolls, every: day.every, keep });
  // Exercises someone added by hand stay.
  for (const [k, it] of Object.entries(day.items)) if (!next.items[k] && !dayDef(day.kind)!.slots.some((s) => s.slot === k)) next.items[k] = it;
  const strong = Object.fromEntries(
    Object.entries(next.items).map(([k, it]) => {
      const { seed: _seed, ...rest } = it;
      return [k, rest as PlannedItem];
    })
  );
  const { seed: _s, ...meta } = next;
  return { ...meta, title: day.title, items: strong };
}

/** Replacement ideas for one exercise, best first: same slot, then same main muscle. */
export function alternatives(state: PlanState, weekKey: string, day: PlannedDay, item: PlannedItem, pid: ProfileId): Exercise[] {
  const ctx = context(state, weekKey, usedInWeek(state.weeks[weekKey]));
  const current = ctx.all[item.ids[pid] ?? idsOf(item)[0]];
  if (!current) return [];
  const slot = dayDef(day.kind)?.slots.find((s) => s.slot === item.k);
  const inDay = new Set(Object.values(day.items).flatMap(idsOf));
  const ok = (id: string) => !inDay.has(id) && !disliked(state, pid, id);
  const fromSlot = slot ? rankPool(ctx, slot).filter(ok) : [];
  const samePool = Object.values(ctx.all)
    .filter((e) => e.id !== current.id && e.type === current.type && e.primary[0] === current.primary[0] && !fromSlot.includes(e.id))
    .map((e) => e.id);
  const rest = rankPool(ctx, { slot: 'swap', pool: samePool }).filter(ok);
  return [...fromSlot, ...rest].map((id) => ctx.all[id]);
}

// ---------- Session length ----------

/** Sets per exercise for one person on a given date. Weekday sessions are shortened to the set limit. */
export function setCounts(day: PlannedDay, pid: ProfileId, date: Date, weekdayLimit: number): Map<string, number> {
  const items = itemsFor(day, pid);
  const counts = new Map(items.map((it) => [it.k, it.sets]));
  if (!weekdayLimit || !isWeekday(date) || day.kind === 'custom') return counts;
  let total = items.reduce((n, it) => n + it.sets, 0);
  const trim = (list: PlannedItem[], floor: number) => {
    let changed = true;
    while (total > weekdayLimit && changed) {
      changed = false;
      for (const it of list) {
        if (total <= weekdayLimit) break;
        const n = counts.get(it.k)!;
        if (n > floor) {
          counts.set(it.k, n - 1);
          total--;
          changed = true;
        }
      }
    }
  };
  const fromEnd = [...items].reverse();
  trim(fromEnd.filter((it) => !it.main), 2);
  trim(fromEnd.filter((it) => it.main), 3);
  return counts;
}

/** Rough minutes for a session: work, rest and five minutes to warm up. */
export function estimateMinutes(day: PlannedDay, pid: ProfileId, counts: Map<string, number>, all: Record<string, Exercise>): number {
  let seconds = 0;
  for (const it of itemsFor(day, pid)) {
    const ex = all[it.ids[pid]!];
    const n = counts.get(it.k) ?? it.sets;
    if (!ex) continue;
    const mid = (it.reps[0] + it.reps[1]) / 2;
    const sides = ex.eachSide ? 2 : 1;
    if (ex.type === 'cardio_run' || ex.type === 'cardio_steady') seconds += n * mid * 60;
    else if (ex.type === 'time' || ex.type === 'weight_time') seconds += n * (mid * sides + 10 + it.rest);
    else seconds += n * (mid * 3.5 * (sides === 2 ? 1.6 : 1) + 10 + it.rest * 0.85);
  }
  const warm = day.kind === 'mobility' || day.kind === 'run' || day.kind === 'cardio' ? 0 : 300;
  return Math.max(5, Math.round((seconds + warm) / 300) * 5);
}

// ---------- Suggested extra days ----------

const EXTRA_FOCUS: Partial<Record<ExtraDay, MuscleGroup[]>> = {
  arms: ['biceps', 'triceps', 'shoulders'],
  glutes: ['glutes', 'hamstrings'],
  core: ['core'],
  upper: ['chest', 'back'],
  lower: ['quads', 'hamstrings'],
};

/** Preset extras for this week, most useful first, with the reason for the top ones. */
export function suggestExtras(
  state: PlanState,
  weekKey: string,
  setsThisWeek: Record<MuscleGroup, number>
): { kind: Exclude<ExtraDay, 'custom'>; reason?: string }[] {
  const present = new Set(Object.values(state.weeks[weekKey]?.days ?? {}).map((d) => d.kind));
  const scored = EXTRA_ORDER.filter((k) => !present.has(k)).map((kind) => {
    const focus = EXTRA_FOCUS[kind];
    if (focus) {
      const low = focus.reduce((a, g) => (setsThisWeek[g] < setsThisWeek[a] ? g : a), focus[0]);
      const n = Math.round(setsThisWeek[low]);
      const gap = 10 - n;
      return { kind, score: gap, reason: gap > 2 ? `Only ${n} ${n === 1 ? 'set' : 'sets'} for ${low} this week` : undefined };
    }
    const cardio = kind === 'run' || kind === 'cardio';
    if (cardio) {
      const has = present.has('run') || present.has('cardio');
      return { kind, score: has ? -2 : kind === 'run' ? 6 : 2, reason: has ? undefined : 'No cardio planned this week' };
    }
    if (kind === 'mobility') return { kind, score: 4, reason: undefined };
    return { kind, score: 1, reason: undefined };
  });
  scored.sort((a, b) => b.score - a.score || EXTRA_ORDER.indexOf(a.kind) - EXTRA_ORDER.indexOf(b.kind));
  return scored.map(({ kind, reason }, i) => ({ kind, reason: i < 3 ? reason : undefined }));
}

/** Planned sets per muscle group for a week (half credit for helping muscles). */
export function plannedSets(state: PlanState, weekKey: string, pid: ProfileId): Record<MuscleGroup, number> {
  const out = emptyGroups();
  const all = allExercises(state.customExercises);
  for (const day of Object.values(state.weeks[weekKey]?.days ?? {})) {
    for (const it of itemsFor(day, pid)) addSets(out, all[it.ids[pid]!], it.sets);
  }
  return out;
}

export function emptyGroups(): Record<MuscleGroup, number> {
  return { chest: 0, back: 0, shoulders: 0, biceps: 0, triceps: 0, core: 0, glutes: 0, quads: 0, hamstrings: 0, calves: 0 };
}

export function addSets(out: Record<MuscleGroup, number>, ex: Exercise | undefined, sets: number): void {
  if (!ex || isMobility(ex) || ex.type === 'cardio_run' || ex.type === 'cardio_steady') return;
  const primary = new Set(ex.primary.map((m) => MUSCLE_GROUP[m]));
  const secondary = new Set(ex.secondary.map((m) => MUSCLE_GROUP[m]));
  primary.forEach((g) => (out[g] += sets));
  secondary.forEach((g) => {
    if (!primary.has(g)) out[g] += sets / 2;
  });
}

export const extraTitle = (kind: ExtraDay): string => (kind === 'custom' ? 'Custom workout' : EXTRA_DAYS[kind].title);
