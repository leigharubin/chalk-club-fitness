import { PROFILE_IDS, type ProfileId } from '../types';

/*
 * One countdown per person docked at the bottom of a workout: a rest between sets, or a timed set
 * such as a plank. End times are absolute, so countdowns stay right after the phone has slept.
 */

export interface Hold {
  week: string;
  day: string;
  pid: ProfileId;
  k: string;
  id: string;
  /** Planned seconds, for each side. */
  seconds: number;
  /** Sides still to do, counting this one. */
  sides: number;
  /** Shortest side so far, when one was stopped early. */
  did?: number;
  /** Rest after the set, in seconds. */
  rest: number;
}

export interface Timer {
  endsAt: number;
  /** Seconds, for the bar. */
  total: number;
  label: string;
  /** The rest has run out. Stays on screen for a moment, so a glance tells you to go. */
  over?: true;
  /** When the rest ran out, ms, so each person's "over" notice clears on its own schedule. */
  overAt?: number;
  /** Set while counting down a timed set instead of a rest. */
  hold?: Hold;
}

export type Timers = Record<ProfileId, Timer | null>;

export const EMPTY_TIMERS: Timers = { leighton: null, kini: null };
export const OVER_MS = 8000;
export const LATE_MS = 3000;

/** Time to turn over between sides. */
const SWITCH = 5;

export const restTimer = (seconds: number, label: string, from: number = Date.now()): Timer => ({ endsAt: from + seconds * 1000, total: seconds, label });

export const holdTimer = (hold: Omit<Hold, 'did'>, from: number = Date.now()): Timer => ({
  ...restTimer(hold.seconds, hold.sides > 1 ? 'First side' : 'Hold', from),
  hold,
});

const isTimer = (v: unknown): v is Timer =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as Timer).endsAt === 'number' &&
  typeof (v as Timer).total === 'number' &&
  typeof (v as Timer).label === 'string';

const keepStored = (v: unknown, now: number): Timer | null => (isTimer(v) && !v.over && (v.hold || v.endsAt > now) ? v : null);

/** Read saved timers from localStorage, migrating an older single-timer entry to `fallbackPid`. */
export function loadTimers(raw: unknown, fallbackPid: ProfileId, now: number = Date.now()): Timers {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_TIMERS };
  if (isTimer(raw)) {
    const t = keepStored(raw, now);
    const pid = t?.hold?.pid ?? fallbackPid;
    return setPersonTimer(EMPTY_TIMERS, pid, t);
  }
  const map = raw as Partial<Record<ProfileId, unknown>>;
  return {
    leighton: keepStored(map.leighton, now),
    kini: keepStored(map.kini, now),
  };
}

/** What to save to localStorage: active countdowns only, or null when both are idle. */
export function persistTimers(timers: Timers): Timers | null {
  const leighton = timers.leighton && !timers.leighton.over ? timers.leighton : null;
  const kini = timers.kini && !timers.kini.over ? timers.kini : null;
  return leighton || kini ? { leighton, kini } : null;
}

export function setPersonTimer(timers: Timers, pid: ProfileId, timer: Timer | null): Timers {
  return timers[pid] === timer ? timers : { ...timers, [pid]: timer };
}

export function hasAnyTimer(timers: Timers, people: readonly ProfileId[] = PROFILE_IDS): boolean {
  return people.some((p) => Boolean(timers[p]));
}

/** Next timestamp (ms) when any person's timer finishes or clears its "over" banner. */
export function nextDeadline(timers: Timers, now: number = Date.now()): number | null {
  let soonest = Infinity;
  for (const p of PROFILE_IDS) {
    const t = timers[p];
    if (!t) continue;
    const at = t.over ? (t.overAt ?? now) + OVER_MS : t.endsAt + 30;
    if (at < soonest) soonest = at;
  }
  return Number.isFinite(soonest) ? soonest : null;
}

/**
 * What follows a timed set that ended at `at`, by itself or because someone stopped it early: the other
 * side, or the seconds to log and the rest after it.
 */
export function afterHold(t: Timer, at: number): { next: Timer | null; did?: number } {
  const h = t.hold!;
  const held = Math.max(1, Math.round(h.seconds - Math.max(0, t.endsAt - at) / 1000));
  const did = Math.min(h.did ?? h.seconds, held);
  if (h.sides > 1) return { next: { ...restTimer(h.seconds + SWITCH, 'Other side', at), hold: { ...h, sides: h.sides - 1, did } } };
  return { next: h.rest > 0 ? restTimer(h.rest, t.label, at) : null, did };
}
