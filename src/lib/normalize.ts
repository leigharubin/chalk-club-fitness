import { EXERCISES } from '../data/exercises';
import type { Muscle } from '../data/muscles';
import type { CompletedWorkout, Exercise, LoggingType, ProfileId } from '../types';

/* Readers for data written by earlier versions of the app. */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Free text like "Chest · Shoulders · Triceps" to muscles, in the order they are named. */
const MUSCLE_WORDS: [RegExp, Muscle][] = [
  [/rear (delt|shoulder)/, 'rear-delts'],
  [/side (delt|shoulder)/, 'side-delts'],
  [/front (delt|shoulder)|shoulder/, 'front-delts'],
  [/chest|pec/, 'chest'],
  [/lat(s|\b)/, 'lats'],
  [/lower back|posterior/, 'lower-back'],
  [/trap/, 'traps'],
  [/back|row/, 'upper-back'],
  [/tricep/, 'triceps'],
  [/bicep|arms?\b/, 'biceps'],
  [/forearm|grip/, 'forearms'],
  [/oblique|rotation|golf/, 'obliques'],
  [/ab(s|\b)|core/, 'abs'],
  [/glute|hip/, 'glutes'],
  [/quad|leg|lower body/, 'quads'],
  [/ham/, 'hamstrings'],
  [/inner thigh|adductor/, 'adductors'],
  [/calf|calves/, 'calves'],
];

export function musclesFromText(text: string): Muscle[] {
  const found: Muscle[] = [];
  for (const part of text.toLowerCase().split(/[·,/&]| and /)) {
    const hit = MUSCLE_WORDS.find(([re]) => re.test(part));
    if (hit && !found.includes(hit[1])) found.push(hit[1]);
  }
  return found;
}

const TYPES: LoggingType[] = ['weight_reps', 'bodyweight_reps', 'weight_time', 'time', 'cardio_run', 'cardio_steady'];

/** A custom exercise in the current shape, whichever version saved it. */
export function normalizeExercise(raw: unknown): Exercise | undefined {
  if (!isObj(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string') return undefined;
  if (Array.isArray(raw.primary)) return raw as unknown as Exercise;
  const muscles = musclesFromText(String(raw.muscleGroup ?? ''));
  const base = isObj(raw.baseWeight) ? raw.baseWeight : {};
  const type = TYPES.includes(raw.loggingType as LoggingType) ? (raw.loggingType as LoggingType) : 'weight_reps';
  const weight = (p: ProfileId) => (typeof base[p] === 'number' ? (base[p] as number) : 0);
  return {
    id: raw.id,
    name: raw.name,
    equipmentId: typeof raw.equipmentId === 'string' ? raw.equipmentId : 'dumbbells',
    primary: muscles.length ? muscles.slice(0, 1) : ['abs'],
    secondary: muscles.slice(1),
    type,
    rest: typeof raw.defaultRestSeconds === 'number' ? raw.defaultRestSeconds : 60,
    inc: typeof raw.incrementLbs === 'number' ? raw.incrementLbs : 5,
    start: { leighton: weight('leighton'), kini: weight('kini') },
    cues: Array.isArray(raw.setupTips) ? raw.setupTips.map(String) : [],
    ...(/per dumbbell/i.test(String(raw.weightUnitNote ?? '')) ? { pair: true } : {}),
    isCustom: true,
  };
}

/** A history entry worth keeping. Sample data from the old demo mode is dropped. */
export function normalizeWorkout(raw: unknown): CompletedWorkout | undefined {
  if (!isObj(raw) || typeof raw.id !== 'string' || raw.isSample) return undefined;
  if (!Array.isArray(raw.exercises) || typeof raw.date !== 'string') return undefined;
  if (raw.profileId !== 'leighton' && raw.profileId !== 'kini') return undefined;
  return raw as unknown as CompletedWorkout;
}

export const nameOf = (id: string, fallback: string, custom: Record<string, Exercise>): string =>
  EXERCISES[id]?.name ?? custom[id]?.name ?? fallback;
