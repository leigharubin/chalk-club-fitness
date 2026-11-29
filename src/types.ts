export type ProfileId = 'leighton' | 'kini';

export type ThemeMode = 'dark' | 'light';

export type DifficultyRating = 'too_easy' | 'just_right' | 'tough' | 'too_heavy';

export type ExercisePreference = 'liked' | 'disliked';

export type ExerciseCategory = 'strength' | 'core' | 'crosstraining' | 'cardio' | 'mobility';

export type LoggingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'weight_time'
  | 'cardio_run'
  | 'cardio_steady';

export interface GymEquipment {
  id: string;
  name: string;
  zone: string;
  description: string;
  defaultEnabled: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  equipmentId: string;
  gymZone: string;
  muscleGroup: string;
  category: ExerciseCategory;
  loggingType: LoggingType;
  defaultRestSeconds: number;
  weightUnitNote: string;
  incrementLbs: number;
  baseWeight: Record<ProfileId, number>;
  setupTips: string[];
  why: Record<ProfileId, string>;
  swaps: string[];
  isCustom?: boolean;
}

export interface PrescribedExercise {
  syncSlot?: number; // pairs Leighton's & Kini's exercises on the same day when training together
  exerciseId: string;
  sets: number;
  repsLabel: string; // e.g. "8-10", "12 each", "45 sec", "35 min"
  targetReps: number; // numeric target for progression (reps, seconds, or minutes)
  restSeconds?: number;
  tag?: 'Primary' | 'Golf Power' | 'Weighted Abs' | 'Functional Core' | 'Circuit' | 'Steady Cardio' | 'Accessory';
  coachNote?: Partial<Record<ProfileId, string>>;
}

export interface GuidedStep {
  title: string;
  duration: string;
  cue: string;
}

export interface WorkoutTemplate {
  id: string;
  owner: ProfileId | 'partner';
  dayNumber: number; // 1..5 synced rotation, 6..7 bonus specials
  title: string;
  subtitle: string;
  focusTag: 'Strength' | 'Cross-Training' | 'Cardio & Run' | 'Golf & Power' | 'Partner';
  estimatedMinutes: number;
  summary: string;
  warmup: GuidedStep[];
  exercises: PrescribedExercise[];
  cooldown: GuidedStep[];
}

export interface ProfileSettings {
  id: ProfileId;
  name: string;
  tagline: string;
  goalSummary: string;
  experienceLabel: string;
  idealMinutes: number;
  soreSpotsNote: string;
  nextRotationIndex: number; // 0..4
  customStartWeights: Record<string, number>;
  exercisePreferences?: Record<string, ExercisePreference>;
}

export interface LoggedSet {
  id: string;
  weight: number;
  reps: number; // reps, or seconds (for weight_time), or minutes (for cardio)
  distanceMiles?: number; // for easy steady runs
  paceNote?: string; // e.g., "10:30/mi" or "Level 6"
  completed: boolean;
}

export interface ActiveExerciseState {
  instanceId: string;
  syncSlot?: number;
  exerciseId: string; // primary fallback ID
  exerciseIdByProfile: Record<ProfileId, string>;
  originalExerciseId: string;
  isDiverged: boolean; // true when Leighton & Kini do different exercises at this slot
  onlyProfile?: ProfileId; // e.g., Kini-only optional steady cardio finisher
  tag?: PrescribedExercise['tag'];
  tagByProfile?: Partial<Record<ProfileId, PrescribedExercise['tag']>>;
  repsLabel: string;
  repsLabelByProfile: Record<ProfileId, string>;
  targetReps: number;
  targetRepsByProfile: Record<ProfileId, number>;
  restSeconds: number;
  coachNote?: Partial<Record<ProfileId, string>>;
  setsByProfile: Record<ProfileId, LoggedSet[]>;
  ratingByProfile: Partial<Record<ProfileId, DifficultyRating>>;
  notesByProfile: Partial<Record<ProfileId, string>>;
}

export interface ActiveSession {
  id: string;
  templateId: string;
  dayNumber?: number;
  templateTitle: string;
  focusTag: WorkoutTemplate['focusTag'];
  startedAt: string; // ISO
  isPartnerMode: boolean;
  primaryProfile: ProfileId;
  participants: ProfileId[];
  warmupDone: boolean[];
  cooldownDone: boolean[];
  exercises: ActiveExerciseState[];
  sessionNote: string;
  runLocation?: 'Gym Treadmill' | 'McCarren Park / Outdoor' | 'East River Waterfront';
}

export interface CompletedExerciseLog {
  exerciseId: string;
  exerciseName: string;
  category: ExerciseCategory;
  loggingType: LoggingType;
  sets: LoggedSet[];
  rating?: DifficultyRating;
  note?: string;
}

export interface CompletedWorkout {
  id: string;
  profileId: ProfileId;
  templateId: string;
  templateTitle: string;
  focusTag: WorkoutTemplate['focusTag'];
  date: string; // ISO
  durationMinutes: number;
  wasPartnerMode: boolean;
  partnerName?: string;
  exercises: CompletedExerciseLog[];
  sessionNote?: string;
  runLocation?: string;
  isSample?: boolean;
}

export interface AppState {
  schemaVersion: number;
  programStartDate: string; // YYYY-MM-DD
  activeProfile: ProfileId;
  theme: ThemeMode;
  profiles: Record<ProfileId, ProfileSettings>;
  disabledEquipmentIds: string[];
  customExercises: Record<string, Exercise>;
  exerciseOverrides: Record<string, string>; // key: `${templateId}::${slot}` -> exerciseId
  history: CompletedWorkout[];
  activeSession: ActiveSession | null;
  hasSampleData: boolean;
}
