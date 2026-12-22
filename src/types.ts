import type { Muscle } from './data/muscles';

export type ProfileId = 'leighton' | 'kini';
export const PROFILE_IDS: readonly ProfileId[] = ['leighton', 'kini'];
export const partnerOf = (id: ProfileId): ProfileId => (id === 'leighton' ? 'kini' : 'leighton');

export type ThemeMode = 'system' | 'dark' | 'light';
export const ACCENTS = ['blue', 'pink', 'orange', 'purple'] as const;
export type AccentId = (typeof ACCENTS)[number];
export type FigureId = 'a' | 'b';
export type ExercisePreference = 'liked' | 'disliked';
export type Effort = 'too_easy' | 'just_right' | 'tough' | 'too_heavy';

export type LoggingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'weight_time' // loaded carries: weight + seconds
  | 'time' // holds and stretches: seconds
  | 'cardio_run' // minutes + miles
  | 'cardio_steady'; // minutes

export interface GymEquipment {
  id: string;
  name: string;
  detail: string;
}

export interface Exercise {
  id: string;
  name: string;
  equipmentId: string;
  primary: Muscle[];
  secondary: Muscle[];
  type: LoggingType;
  /** Default rest between sets, seconds. */
  rest: number;
  /** Smallest sensible weight jump, lb. */
  inc: number;
  /** First-time working weight per person, lb. */
  start: Record<ProfileId, number>;
  cues: string[];
  /** Rep (or second, or minute) range that suits this exercise, whatever slot it fills. */
  range?: [number, number];
  /** Movement family; the planner never puts two from one family in the same day. */
  family?: string;
  /** Two dumbbells: total load is twice the number entered. */
  pair?: boolean;
  /** Reps are counted for each side. */
  eachSide?: boolean;
  /** Loading style, for the plate calculator. */
  load?: 'barbell' | 'smith' | 'sled';
  /** Assisted machine: the number is help, so lower is harder. */
  assisted?: boolean;
  /** Same station, different version for one person (avoids re-racking a shared bar). */
  alt?: Partial<Record<ProfileId, string>>;
  isCustom?: boolean;
}

export interface ProfileSettings {
  id: ProfileId;
  name: string;
  accent: AccentId;
  figure: FigureId;
  customStartWeights: Record<string, number>;
  exercisePreferences: Record<string, ExercisePreference>;
}

// ---------- Weekly plan ----------

export type CoreDay = 'push' | 'pull' | 'legs';
export type ExtraDay =
  | 'full'
  | 'upper'
  | 'lower'
  | 'arms'
  | 'glutes'
  | 'core'
  | 'golf'
  | 'circuit'
  | 'cardio'
  | 'run'
  | 'mobility'
  | 'custom';
export type DayKind = CoreDay | ExtraDay;
export type Who = 'both' | ProfileId;

export interface PlannedItem {
  /** Stable key inside the day (slot name, or a random id for added exercises). */
  k: string;
  /** Position in the day. */
  o: number;
  /** Exercise per person. A missing person skips this one. */
  ids: Partial<Record<ProfileId, string>>;
  sets: number;
  reps: [number, number];
  rest: number;
  /** Main lift of the day: keeps its sets when a weekday session is shortened. */
  main?: boolean;
  /** Superset letter shared by neighbouring exercises. */
  ss?: string;
  /** Written by the planner and not touched since. Never overwrites a person's edit. */
  seed?: true;
}

export interface PlannedDay {
  id: string;
  kind: DayKind;
  title: string;
  o: number;
  who: Who;
  /** Times this day has been shuffled. */
  rolls?: number;
  /** Added automatically every week from this recurring extra. */
  every?: string;
  seed?: true;
  items: Record<string, PlannedItem>;
}

export interface WeekPlan {
  days: Record<string, PlannedDay>;
}

/** A saved custom workout, reusable from "Add a day". */
export interface SavedWorkout {
  id: string;
  title: string;
  items: Omit<PlannedItem, 'seed'>[];
}

/** An extra day that is added to every new week. */
export interface RecurringDay {
  id: string;
  kind: ExtraDay;
  who: Who;
  savedId?: string;
}

// ---------- Logging ----------

export type SetType = 'n' | 'w' | 'd' | 'f'; // normal, warm-up, drop, failure

export interface SetRow {
  id: string;
  o: number;
  type: SetType;
  w: number;
  /** Reps, or seconds, or minutes, depending on the exercise. */
  r: number;
  /** Miles, for runs. */
  mi?: number;
  note?: string;
  done?: boolean;
  /** Suggested by the app and not touched yet. */
  seed?: true;
}

/** One person's in-progress log of one planned day. Removed when finished or discarded. */
export interface WorkoutLog {
  startedAt: string;
  sets: Record<string, SetRow[]>; // by item key
  notes: Record<string, string>;
  effort: Record<string, Effort>;
}

/** `${weekKey}/${dayId}/${profileId}` */
export type LogKey = string;

export interface LoggedSet {
  id: string;
  weight: number;
  reps: number;
  distanceMiles?: number;
  paceNote?: string;
  completed: boolean;
  type?: SetType;
}

export interface CompletedExerciseLog {
  exerciseId: string;
  exerciseName: string;
  category: string;
  loggingType: LoggingType;
  sets: LoggedSet[];
  rating?: Effort;
  note?: string;
}

/** Shape is a superset of what earlier versions stored, so old and new phones read each other's history. */
export interface CompletedWorkout {
  id: string;
  profileId: ProfileId;
  templateId: string;
  templateTitle: string;
  focusTag: string;
  date: string; // finished at, ISO
  durationMinutes: number;
  wasPartnerMode: boolean;
  partnerName?: string;
  exercises: CompletedExerciseLog[];
  sessionNote?: string;
  runLocation?: string;
  isSample?: boolean;
  kind?: DayKind;
  weekKey?: string;
  dayId?: string;
}

export interface SharedSettings {
  /** Max working sets Monday to Friday, or 0 for no limit. */
  weekdaySets: number;
}

export interface AppState {
  schemaVersion: number;
  // This phone only
  activeProfile: ProfileId;
  theme: ThemeMode;
  // Shared
  settings: SharedSettings;
  profiles: Record<ProfileId, ProfileSettings>;
  disabledEquipmentIds: string[];
  customExercises: Record<string, Exercise>;
  saved: Record<string, SavedWorkout>;
  recurring: Record<string, RecurringDay>;
  weeks: Record<string, WeekPlan>;
  logs: Record<LogKey, WorkoutLog>;
  history: CompletedWorkout[];
}
