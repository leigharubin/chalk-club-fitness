import type { ProfileId } from '../types';

/*
 * The one countdown docked at the bottom of a workout: a rest between sets, or a timed set such as a
 * plank. End times are absolute, so the countdown stays right after the phone has slept.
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
  /** Set while counting down a timed set instead of a rest. */
  hold?: Hold;
}

/** Time to turn over between sides. */
const SWITCH = 5;

export const restTimer = (seconds: number, label: string, from: number = Date.now()): Timer => ({ endsAt: from + seconds * 1000, total: seconds, label });

export const holdTimer = (hold: Omit<Hold, 'did'>, from: number = Date.now()): Timer => ({
  ...restTimer(hold.seconds, hold.sides > 1 ? 'First side' : 'Hold', from),
  hold,
});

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
