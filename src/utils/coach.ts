import { EXERCISES } from '../data/exercises';
import { applyWeekdaySetCap, getPairedTemplatesForDay } from '../data/workouts';
import {
  ActiveExerciseState,
  ActiveSession,
  CompletedExerciseLog,
  CompletedWorkout,
  DifficultyRating,
  Exercise,
  ExercisePreference,
  LoggedSet,
  ProfileId,
  ProfileSettings,
  WorkoutTemplate,
} from '../types';

export function getAllExercises(
  customExercises?: Record<string, Exercise>
): Record<string, Exercise> {
  if (!customExercises || Object.keys(customExercises).length === 0) {
    return EXERCISES;
  }
  return { ...EXERCISES, ...customExercises };
}

export function getOverrideKey(templateId: string, slot: number): string {
  return `${templateId}::${slot}`;
}

export interface ExerciseRecommendation {
  suggestedWeight: number;
  suggestedReps: number;
  suggestedDistanceMiles?: number;
  suggestedPaceNote?: string;
  lastSummary: string | null;
  progressionLabel: string;
  progressionTone: 'up' | 'steady' | 'down' | 'start';
  coachTip: string;
  /** True when guidance was re-based on what was actually logged rather than the plan. */
  adjusted?: boolean;
  /** Human-readable explanation of the adjustment (also prepended to coachTip). */
  adjustmentNote?: string;
}

export function roundToGymIncrement(value: number, increment: number): number {
  if (increment <= 0) return Math.max(0, Math.round(value));
  const rounded = Math.round(value / increment) * increment;
  return Math.max(0, Number(rounded.toFixed(1)));
}

export function getLastExerciseLog(
  history: CompletedWorkout[],
  profileId: ProfileId,
  exerciseId: string
): { workoutDate: string; log: CompletedExerciseLog } | null {
  const sorted = history
    .filter((w) => w.profileId === profileId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  for (const workout of sorted) {
    const match = workout.exercises.find(
      (e) => e.exerciseId === exerciseId && e.sets.some((s) => s.completed)
    );
    if (match) {
      return { workoutDate: workout.date, log: match };
    }
  }
  return null;
}

export function formatRatingLabel(rating?: DifficultyRating): string {
  switch (rating) {
    case 'too_easy':
      return 'Too Easy';
    case 'just_right':
      return 'Just Right';
    case 'tough':
      return 'Tough';
    case 'too_heavy':
      return 'Too Heavy';
    default:
      return '';
  }
}

export function getRecommendationForExercise(
  exercise: Exercise,
  profile: ProfileSettings,
  targetReps: number,
  history: CompletedWorkout[],
  depth = 0
): ExerciseRecommendation {
  const lastEntry = getLastExerciseLog(history, profile.id, exercise.id);

  // Special handling for Easy Steady Run
  if (exercise.loggingType === 'cardio_run') {
    const defaultMin = profile.id === 'kini' ? 40 : 30;
    const defaultDist = profile.id === 'kini' ? 3.8 : 3.0;
    const defaultPace = profile.id === 'kini' ? '10:25/mi easy' : '9:45/mi easy';
    if (!lastEntry) {
      return {
        suggestedWeight: 0,
        suggestedReps: defaultMin,
        suggestedDistanceMiles: defaultDist,
        suggestedPaceNote: defaultPace,
        lastSummary: null,
        progressionLabel: 'Calibrated Pace',
        progressionTone: 'start',
        coachTip:
          profile.id === 'kini'
            ? 'Easy conversational pace (~10:15–10:45/mi) tailored to your 9:45 half marathon.'
            : 'Keep it relaxed and steady—easy heart rate, zero intervals.',
      };
    }
    const lastSet = lastEntry.log.sets.find((s) => s.completed) || lastEntry.log.sets[0];
    const lastMin = lastSet?.reps || defaultMin;
    const lastDist = lastSet?.distanceMiles || defaultDist;
    const nextMin =
      lastEntry.log.rating === 'too_easy'
        ? Math.min(profile.id === 'kini' ? 60 : 40, lastMin + 5)
        : lastMin;
    return {
      suggestedWeight: 0,
      suggestedReps: nextMin,
      suggestedDistanceMiles: Number(((nextMin / Math.max(1, lastMin)) * lastDist).toFixed(1)),
      suggestedPaceNote: lastSet?.paceNote || defaultPace,
      lastSummary: `Last run: ${lastMin} min · ${lastDist} mi${lastSet?.paceNote ? ` (${lastSet.paceNote})` : ''}`,
      progressionLabel: nextMin > lastMin ? '+5 Min Aerobic Build' : 'Steady Easy Cruise',
      progressionTone: nextMin > lastMin ? 'up' : 'steady',
      coachTip:
        nextMin > lastMin
          ? 'Last run felt super smooth—added 5 easy minutes if you have time today!'
          : 'Keep it comfortable and steady—consistency beats speed on easy run day.',
    };
  }

  // Special handling for steady low-impact cardio
  if (exercise.loggingType === 'cardio_steady') {
    if (!lastEntry) {
      return {
        suggestedWeight: 0,
        suggestedReps: targetReps,
        suggestedPaceNote: 'Zone 2 Easy',
        lastSummary: null,
        progressionLabel: 'Steady Zone 2',
        progressionTone: 'start',
        coachTip: 'Pick Stair Climber, Incline Walk, or Elliptical at an easy conversational rhythm.',
      };
    }
    const lastSet = lastEntry.log.sets.find((s) => s.completed) || lastEntry.log.sets[0];
    const lastMin = lastSet?.reps || targetReps;
    return {
      suggestedWeight: 0,
      suggestedReps: lastMin,
      suggestedPaceNote: lastSet?.paceNote || 'Zone 2 Easy',
      lastSummary: `Last time: ${lastMin} min (${lastSet?.paceNote || 'Zone 2'})`,
      progressionLabel: 'Steady Effort',
      progressionTone: 'steady',
      coachTip: 'Smooth low-impact flush—keep breathing relaxed and posture tall.',
    };
  }

  if (!lastEntry) {
    if (exercise.loggingType === 'bodyweight_reps') {
      return {
        suggestedWeight: 0,
        suggestedReps: targetReps,
        lastSummary: null,
        progressionLabel: 'Calibrated Start',
        progressionTone: 'start',
        coachTip: `Aim for ${targetReps} crisp, controlled reps per set.`,
      };
    }
    const customStart = profile.customStartWeights[exercise.id];
    const baseWeight =
      typeof customStart === 'number' ? customStart : exercise.baseWeight[profile.id];
    return {
      suggestedWeight: baseWeight,
      suggestedReps: targetReps,
      lastSummary: null,
      progressionLabel: 'Calibrated Start',
      progressionTone: 'start',
      coachTip: `Starting right in ${profile.name}'s calibrated zone (${baseWeight} lbs). Rate how it feels after and I’ll dial in next time!`,
    };
  }

  // Plan that was in effect for the last logged session (history before it), used to
  // detect when what was actually done differs from what was recommended.
  const priorPlan =
    depth === 0
      ? getRecommendationForExercise(
          exercise,
          profile,
          targetReps,
          history.filter(
            (w) => new Date(w.date).getTime() < new Date(lastEntry.workoutDate).getTime()
          ),
          depth + 1
        )
      : null;

  // Bodyweight reps
  if (exercise.loggingType === 'bodyweight_reps') {
    const completedSets = lastEntry.log.sets.filter((s) => s.completed);
    const avgReps = Math.round(
      completedSets.reduce((sum, s) => sum + s.reps, 0) / Math.max(1, completedSets.length)
    );
    const rating = lastEntry.log.rating;
    let nextReps = avgReps;
    let progressionLabel = 'Hold & Perfect Form';
    let progressionTone: ExerciseRecommendation['progressionTone'] = 'steady';
    let coachTip = 'Lock in clean, slow-controlled reps matching last time.';

    if (rating === 'too_easy') {
      nextReps = avgReps + 2;
      progressionLabel = '+2 Reps Progression';
      progressionTone = 'up';
      coachTip = 'Felt easy last time—pushing +2 reps per set today!';
    } else if (rating === 'too_heavy') {
      nextReps = Math.max(6, avgReps - 2);
      progressionLabel = 'Ease Back Slightly';
      progressionTone = 'down';
      coachTip = 'Felt very tough last time—focus on quality reps and full range.';
    } else if (rating === 'tough') {
      nextReps = avgReps;
      progressionLabel = 'Consolidate Reps';
      coachTip = `Felt tough at ${avgReps} reps—repeat it and make every rep smoother.`;
    } else if (avgReps >= targetReps) {
      nextReps = avgReps + 1;
      progressionLabel = '+1 Rep Progression';
      progressionTone = 'up';
      coachTip = 'Crushed your target reps last time—try +1 clean rep today.';
    } else {
      nextReps = Math.min(targetReps, avgReps + 1);
      progressionLabel = nextReps > avgReps ? '+1 Rep Target' : 'Hold & Perfect Form';
      progressionTone = nextReps > avgReps ? 'up' : 'steady';
      coachTip = `Building from the ${avgReps} reps you actually did—aim for ${nextReps} clean reps per set.`;
    }

    let adjustmentNote: string | undefined;
    if (priorPlan && priorPlan.suggestedReps !== avgReps) {
      adjustmentNote = `Adjusted to what you actually did last time: ${avgReps} reps (plan was ${priorPlan.suggestedReps}).`;
      coachTip = `${adjustmentNote} ${coachTip}`;
    }

    return {
      suggestedWeight: 0,
      suggestedReps: nextReps,
      lastSummary: `Last time: ${completedSets.length}×${avgReps} reps${rating ? ` · ${formatRatingLabel(rating)}` : ''}`,
      progressionLabel,
      progressionTone,
      coachTip,
      adjusted: Boolean(adjustmentNote),
      adjustmentNote,
    };
  }

  // Weight + reps or Weight + seconds (suitcase carry)
  const isCounterweight = exercise.id === 'assisted-pullup-dip';
  const completedSets = lastEntry.log.sets.filter((s) => s.completed);
  // Working weight = the weight actually used for the most sets (ties -> the harder one).
  // Deliberately NOT floored at the calibrated start weight: if they lifted lighter than
  // recommended, next time starts from what they really did.
  const summary = getWorkingSetSummary(completedSets, isCounterweight);
  const repsAtWorking = summary.reps;
  // A weighted lift logged at 0 lbs means the weight wasn't entered—fall back to the
  // calibrated start weight rather than "progressing" from 0. (0 is valid for counterweight.)
  const startWeight =
    typeof profile.customStartWeights[exercise.id] === 'number'
      ? profile.customStartWeights[exercise.id]
      : exercise.baseWeight[profile.id];
  const workingWeight =
    summary.weight <= 0 && !isCounterweight && startWeight > 0 ? startWeight : summary.weight;
  const rating = lastEntry.log.rating;
  const inc = exercise.incrementLbs || 2.5;
  const unitSuffix = exercise.loggingType === 'weight_time' ? 's' : '';
  const hitTarget = repsAtWorking >= targetReps;
  const harder = (w: number) =>
    isCounterweight ? Math.max(0, roundToGymIncrement(w - inc, inc)) : roundToGymIncrement(w + inc, inc);
  const easier = (w: number) =>
    isCounterweight ? roundToGymIncrement(w + inc, inc) : Math.max(inc, roundToGymIncrement(w - inc, inc));

  let nextWeight = workingWeight;
  let nextReps = targetReps;
  let progressionLabel = 'Hold Steady';
  let progressionTone: ExerciseRecommendation['progressionTone'] = 'steady';
  let coachTip = 'Solid groove last time—repeat this weight and own every single rep.';

  if (rating === 'too_heavy') {
    nextWeight = easier(workingWeight);
    nextReps = hitTarget ? targetReps : Math.min(targetReps, repsAtWorking + 2);
    progressionLabel = isCounterweight ? `+${inc} lbs Assist` : `-${inc} lbs Reset`;
    progressionTone = 'down';
    coachTip = isCounterweight
      ? `Added +${inc} lbs of counterweight so you hit crisp full-range reps.`
      : `Felt too heavy at ${workingWeight} lbs last time—dialed back ${inc} lbs so your form stays crisp.`;
  } else if (hitTarget && rating === 'tough') {
    nextWeight = workingWeight;
    progressionLabel = 'Consolidate Weight';
    coachTip = `Felt tough at ${workingWeight} lbs last time—keeping steady so it feels smoother today.`;
  } else if (hitTarget) {
    nextWeight = harder(workingWeight);
    progressionLabel = isCounterweight
      ? `-${inc} lbs Assist${rating === 'too_easy' ? ' Level Up' : ''}`
      : `+${inc} lbs ${rating === 'too_easy' ? 'Level Up' : 'Progression'}`;
    progressionTone = 'up';
    coachTip =
      rating === 'too_easy'
        ? isCounterweight
          ? `Last time felt too easy—dropped assistance by ${inc} lbs so you lift more of your own bodyweight!`
          : `Last time felt too easy—bumped your target up +${inc} lbs today!`
        : isCounterweight
        ? `Hit all ${targetReps}${unitSuffix} cleanly—reducing counterweight by ${inc} lbs today!`
        : `Hit all ${targetReps}${unitSuffix} cleanly at ${workingWeight} lbs last time—ready for +${inc} lbs today!`;
  } else if (repsAtWorking < Math.ceil(targetReps * 0.6)) {
    // Fell well short of the target: lighten the load and rebuild reps.
    nextWeight = easier(workingWeight);
    nextReps = Math.min(targetReps, repsAtWorking + 2);
    progressionLabel = isCounterweight ? `+${inc} lbs Assist` : `-${inc} lbs Rebuild`;
    progressionTone = 'down';
    coachTip = `Only ${repsAtWorking}${unitSuffix} per set at ${workingWeight} lbs last time—${
      isCounterweight ? 'adding a little assistance' : `easing to ${nextWeight} lbs`
    } and aiming for ${nextReps}${unitSuffix}.`;
  } else {
    // Close to target: same weight, build reps toward the target.
    nextWeight = workingWeight;
    nextReps = Math.min(targetReps, repsAtWorking + (rating === 'too_easy' ? 2 : 1));
    progressionLabel = `+${nextReps - repsAtWorking} Rep Target`;
    progressionTone = 'up';
    coachTip = `Same weight (${workingWeight} lbs), building from ${repsAtWorking} to ${nextReps}${unitSuffix} per set.`;
  }

  let adjustmentNote: string | undefined;
  if (
    priorPlan &&
    (Math.abs(priorPlan.suggestedWeight - workingWeight) > 0.01 ||
      priorPlan.suggestedReps !== repsAtWorking)
  ) {
    adjustmentNote = `Adjusted to what you actually did last time: ${workingWeight} lbs × ${repsAtWorking}${unitSuffix} (plan was ${priorPlan.suggestedWeight} × ${priorPlan.suggestedReps}${unitSuffix}).`;
    coachTip = `${adjustmentNote} ${coachTip}`;
  }

  return {
    suggestedWeight: nextWeight,
    suggestedReps: nextReps,
    lastSummary: `Last time: ${completedSets.length}×${repsAtWorking}${unitSuffix} @ ${workingWeight} lbs${rating ? ` · ${formatRatingLabel(rating)}` : ''}`,
    progressionLabel,
    progressionTone,
    coachTip,
    adjusted: Boolean(adjustmentNote),
    adjustmentNote,
  };
}

/**
 * Summarizes completed sets as the weight used for the most sets (ties -> heavier,
 * or lighter for counterweight-assisted machines) and the average reps at that weight.
 */
export function getWorkingSetSummary(
  completedSets: LoggedSet[],
  isCounterweight = false
): { weight: number; reps: number } {
  if (completedSets.length === 0) return { weight: 0, reps: 0 };
  const counts = new Map<number, number>();
  for (const s of completedSets) counts.set(s.weight, (counts.get(s.weight) || 0) + 1);
  let weight = completedSets[0].weight;
  let best = 0;
  for (const [w, c] of counts) {
    const harder = isCounterweight ? w < weight : w > weight;
    if (c > best || (c === best && harder)) {
      weight = w;
      best = c;
    }
  }
  const atWeight = completedSets.filter((s) => s.weight === weight);
  const reps = Math.round(atWeight.reduce((sum, s) => sum + s.reps, 0) / atWeight.length);
  return { weight, reps };
}

export interface LiveRecommendation extends ExerciseRecommendation {
  /** What the coach expects next session if the exercise is finished as logged so far. */
  nextTimeSummary?: string;
}

/**
 * In-session guidance. Starts from the history-based recommendation, then, once sets are
 * logged in the current session, re-bases the target for the REMAINING sets on what was
 * actually done (e.g. plan 100×10 but logged 90×8 -> remaining sets 90×8).
 * `suggestedWeight` / `suggestedReps` are the targets for the remaining sets.
 */
export function getLiveRecommendation(
  exercise: Exercise,
  profile: ProfileSettings,
  targetReps: number,
  history: CompletedWorkout[],
  sessionSets: LoggedSet[],
  sessionRating?: DifficultyRating
): LiveRecommendation {
  const base = getRecommendationForExercise(exercise, profile, targetReps, history);
  if (exercise.loggingType === 'cardio_run' || exercise.loggingType === 'cardio_steady') {
    return base;
  }
  const done = sessionSets.filter((s) => s.completed);
  if (done.length === 0) return base;

  const isBodyweight = exercise.loggingType === 'bodyweight_reps';
  const unitSuffix = exercise.loggingType === 'weight_time' ? 's' : '';
  const last = done[done.length - 1];
  // 0 lbs on a weighted (non-counterweight) lift = weight not entered; keep the planned weight.
  const remainingWeight = isBodyweight
    ? 0
    : last.weight <= 0 && exercise.id !== 'assisted-pullup-dip'
    ? base.suggestedWeight
    : last.weight;
  const remainingReps = last.reps >= base.suggestedReps ? base.suggestedReps : last.reps;

  // Project next session as if the exercise were finished exactly as logged so far.
  const projected = getRecommendationForExercise(
    exercise,
    profile,
    targetReps,
    [
      {
        id: '__live-projection__',
        profileId: profile.id,
        templateId: '',
        templateTitle: '',
        focusTag: 'Strength',
        date: new Date(
          Math.max(Date.now(), ...history.map((w) => new Date(w.date).getTime())) + 1000
        ).toISOString(),
        durationMinutes: 0,
        wasPartnerMode: false,
        exercises: [
          {
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            category: exercise.category,
            loggingType: exercise.loggingType,
            sets: done,
            rating: sessionRating,
          },
        ],
      },
      ...history,
    ],
    1 // skip "plan vs actual" note for the projection itself
  );
  const nextTimeSummary = isBodyweight
    ? `Next time: ${projected.suggestedReps} reps`
    : `Next time: ${projected.suggestedWeight} lbs × ${projected.suggestedReps}${unitSuffix}`;

  const changed =
    (!isBodyweight && Math.abs(remainingWeight - base.suggestedWeight) > 0.01) ||
    remainingReps !== base.suggestedReps;
  if (!changed) {
    return { ...base, nextTimeSummary };
  }

  const did = isBodyweight ? `${last.reps} reps` : `${last.weight} lbs × ${last.reps}${unitSuffix}`;
  const plan = isBodyweight
    ? `${base.suggestedReps} reps`
    : `${base.suggestedWeight} × ${base.suggestedReps}${unitSuffix}`;
  const remaining = isBodyweight
    ? `${remainingReps} reps`
    : `${remainingWeight} lbs × ${remainingReps}${unitSuffix}`;
  const anyRemaining = sessionSets.some((s) => !s.completed);
  const adjustmentNote = anyRemaining
    ? `Adjusted: you logged ${did} (plan was ${plan}), so remaining sets are set to ${remaining}. ${nextTimeSummary}.`
    : `Adjusted: you logged ${did} (plan was ${plan}). ${nextTimeSummary}.`;

  return {
    ...base,
    suggestedWeight: remainingWeight,
    suggestedReps: remainingReps,
    progressionLabel: 'Adjusted to Your Sets',
    progressionTone: remainingWeight < base.suggestedWeight || remainingReps < base.suggestedReps ? 'down' : 'steady',
    coachTip: adjustmentNote,
    adjusted: true,
    adjustmentNote,
    nextTimeSummary,
  };
}

/**
 * Re-targets the not-yet-completed sets after a set is logged/edited/unchecked.
 * Pass the exercise's sets before (`prevSets`) and after (`nextSets`) the change.
 * Only incomplete sets still holding the previous auto-target are updated, so values
 * the user typed by hand are never overwritten. Returns `nextSets` (same reference)
 * when nothing needs to change.
 */
export function adaptRemainingSets(
  exercise: Exercise,
  profile: ProfileSettings,
  targetReps: number,
  history: CompletedWorkout[],
  prevSets: LoggedSet[],
  nextSets: LoggedSet[]
): LoggedSet[] {
  // Un-checking a set never rewrites the remaining sets: their values may have been
  // typed (or cascaded) by hand and should survive an accidental tap.
  const doneCount = (list: LoggedSet[]) => list.filter((s) => s.completed).length;
  if (doneCount(nextSets) < doneCount(prevSets)) return nextSets;
  const before = getLiveRecommendation(exercise, profile, targetReps, history, prevSets);
  const after = getLiveRecommendation(exercise, profile, targetReps, history, nextSets);
  if (
    Math.abs(before.suggestedWeight - after.suggestedWeight) < 0.01 &&
    before.suggestedReps === after.suggestedReps
  ) {
    return nextSets;
  }
  // Only sets AFTER the one that was just logged/edited are re-targeted; earlier
  // (skipped) sets are never touched.
  let changedIdx = -1;
  if (prevSets.length === nextSets.length) {
    nextSets.forEach((s, i) => {
      const p = prevSets[i];
      if (p.completed !== s.completed || p.weight !== s.weight || p.reps !== s.reps) changedIdx = i;
    });
  }
  if (changedIdx < 0) {
    nextSets.forEach((s, i) => {
      if (s.completed) changedIdx = i;
    });
  }
  let touched = false;
  const result = nextSets.map((s, i) => {
    if (
      i > changedIdx &&
      !s.completed &&
      Math.abs(s.weight - before.suggestedWeight) < 0.01 &&
      s.reps === before.suggestedReps
    ) {
      touched = true;
      return { ...s, weight: after.suggestedWeight, reps: after.suggestedReps };
    }
    return s;
  });
  return touched ? result : nextSets;
}

function preferenceRank(pref?: ExercisePreference): number {
  if (pref === 'liked') return 2;
  if (pref === 'disliked') return 0;
  return 1;
}

export function resolveAvailableExercise(
  exerciseId: string,
  disabledEquipmentIds: string[],
  customExercises?: Record<string, Exercise>
): Exercise {
  const all = getAllExercises(customExercises);
  const primary = all[exerciseId];
  if (!primary) {
    return Object.values(all)[0];
  }
  if (!disabledEquipmentIds.includes(primary.equipmentId)) {
    return primary;
  }
  for (const swapId of primary.swaps) {
    const swap = all[swapId];
    if (swap && !disabledEquipmentIds.includes(swap.equipmentId)) {
      return swap;
    }
  }
  return primary;
}

export interface ResolvedExerciseResult {
  exercise: Exercise;
  reason?: 'override' | 'disliked_swap' | 'liked_boost' | 'equipment_swap';
}

/**
 * Resolves the best exercise for a workout slot given explicit plan overrides,
 * disabled gym equipment, and the user's Like / Dislike preferences.
 * - Explicit overrides win first.
 * - Disliked exercises are automatically swapped for the top compatible alternative.
 * - Liked compatible swaps are rotated in more often (2 of every 3 sessions) when the default is neutral.
 */
export function resolveExerciseForProfile(params: {
  templateId: string;
  slot: number;
  prescribedExerciseId: string;
  profile: ProfileSettings;
  disabledEquipmentIds: string[];
  customExercises?: Record<string, Exercise>;
  exerciseOverrides?: Record<string, string>;
  completedWorkoutCount: number;
  usedExerciseIds?: Set<string>;
}): ResolvedExerciseResult {
  const {
    templateId,
    slot,
    prescribedExerciseId,
    profile,
    disabledEquipmentIds,
    customExercises,
    exerciseOverrides,
    completedWorkoutCount,
    usedExerciseIds,
  } = params;

  const all = getAllExercises(customExercises);
  const prefs = profile.exercisePreferences || {};
  const overrideId = exerciseOverrides?.[getOverrideKey(templateId, slot)];

  // 1. Explicit user replacement override for this slot
  if (overrideId && all[overrideId]) {
    const overrideEx = all[overrideId];
    if (!disabledEquipmentIds.includes(overrideEx.equipmentId)) {
      return { exercise: overrideEx, reason: 'override' };
    }
  }

  const base = all[prescribedExerciseId] || Object.values(all)[0];
  const baseDisabled = disabledEquipmentIds.includes(base.equipmentId);
  const basePref = prefs[base.id];

  // Collect compatible swaps (plus reverse swaps where another exercise lists `base.id` as a swap)
  const compatibleIds = new Set<string>(base.swaps);
  for (const candidate of Object.values(all)) {
    if (candidate.id !== base.id && candidate.swaps.includes(base.id)) {
      compatibleIds.add(candidate.id);
    }
  }

  const availableSwaps = Array.from(compatibleIds)
    .map((id) => all[id])
    .filter(
      (ex): ex is Exercise =>
        Boolean(ex) &&
        !disabledEquipmentIds.includes(ex.equipmentId) &&
        !(usedExerciseIds && usedExerciseIds.has(ex.id))
    )
    .sort((a, b) => preferenceRank(prefs[b.id]) - preferenceRank(prefs[a.id]));

  // 2. If base equipment is disabled, pick best available swap (favoring liked, avoiding disliked)
  if (baseDisabled) {
    if (availableSwaps.length > 0) {
      return { exercise: availableSwaps[0], reason: 'equipment_swap' };
    }
    return { exercise: base };
  }

  // 3. If user disliked the prescribed exercise, automatically swap to a non-disliked alternative
  if (basePref === 'disliked') {
    const preferredAlt = availableSwaps.find((ex) => prefs[ex.id] !== 'disliked');
    if (preferredAlt) {
      return { exercise: preferredAlt, reason: 'disliked_swap' };
    }
    // Fallback: any enabled exercise in the same category not disliked or already used
    const categoryAlt = Object.values(all)
      .filter(
        (ex) =>
          ex.id !== base.id &&
          ex.category === base.category &&
          ex.loggingType === base.loggingType &&
          !disabledEquipmentIds.includes(ex.equipmentId) &&
          prefs[ex.id] !== 'disliked' &&
          !(usedExerciseIds && usedExerciseIds.has(ex.id))
      )
      .sort((a, b) => preferenceRank(prefs[b.id]) - preferenceRank(prefs[a.id]))[0];
    if (categoryAlt) {
      return { exercise: categoryAlt, reason: 'disliked_swap' };
    }
    return { exercise: base };
  }

  // 4. If user liked the prescribed exercise, always keep it
  if (basePref === 'liked') {
    return { exercise: base };
  }

  // 5. Base is neutral: if a compatible swap is liked, feature it more often (2 of every 3 cycles)
  const likedSwap = availableSwaps.find((ex) => prefs[ex.id] === 'liked');
  if (likedSwap && completedWorkoutCount % 3 !== 2) {
    return { exercise: likedSwap, reason: 'liked_boost' };
  }

  return { exercise: base };
}

export function getAvailableSwaps(
  exerciseId: string,
  disabledEquipmentIds: string[],
  customExercises?: Record<string, Exercise>,
  preferences?: Record<string, ExercisePreference>
): Exercise[] {
  const all = getAllExercises(customExercises);
  const ex = all[exerciseId];
  if (!ex) return [];

  const swapIds = new Set<string>(ex.swaps);
  for (const candidate of Object.values(all)) {
    if (candidate.id !== exerciseId && candidate.swaps.includes(exerciseId)) {
      swapIds.add(candidate.id);
    }
  }

  const swaps = Array.from(swapIds)
    .map((id) => all[id])
    .filter((s): s is Exercise => Boolean(s))
    .sort((a, b) => preferenceRank(preferences?.[b.id]) - preferenceRank(preferences?.[a.id]));

  const enabledSwaps = swaps.filter((s) => !disabledEquipmentIds.includes(s.equipmentId));
  return enabledSwaps.length > 0 ? enabledSwaps : swaps;
}

export function buildPrefilledSets(
  exercise: Exercise,
  profile: ProfileSettings,
  setCount: number,
  targetReps: number,
  history: CompletedWorkout[]
): LoggedSet[] {
  const rec = getRecommendationForExercise(exercise, profile, targetReps, history);
  return Array.from({ length: setCount }, (_, idx) => ({
    id: `${exercise.id}-${profile.id}-set-${idx + 1}-${Date.now()}`,
    weight: rec.suggestedWeight,
    reps: rec.suggestedReps,
    distanceMiles: rec.suggestedDistanceMiles,
    paceNote: rec.suggestedPaceNote,
    completed: false,
  }));
}

export function createActiveSession(
  template: WorkoutTemplate,
  primaryProfile: ProfileId,
  isPartnerMode: boolean,
  profiles: Record<ProfileId, ProfileSettings>,
  history: CompletedWorkout[],
  disabledEquipmentIds: string[],
  customExercises?: Record<string, Exercise>,
  exerciseOverrides?: Record<string, string>,
  startedAtDate: Date = new Date()
): ActiveSession {
  // Weekday (Mon–Fri) sessions are capped to 16 working sets; weekends use the full plan.
  template = applyWeekdaySetCap(template, startedAtDate);
  const participants: ProfileId[] = isPartnerMode
    ? primaryProfile === 'leighton'
      ? ['leighton', 'kini']
      : ['kini', 'leighton']
    : [primaryProfile];

  const leightonCompletedCount = history.filter((w) => w.profileId === 'leighton').length;
  const kiniCompletedCount = history.filter((w) => w.profileId === 'kini').length;

  const paired =
    template.owner !== 'partner' ? getPairedTemplatesForDay(template.dayNumber, startedAtDate) : {};

  let exercises: ActiveExerciseState[] = [];

  if (paired.leighton && paired.kini) {
    // Collect all unique sync slots in ascending order across Leighton & Kini
    const slotNums = Array.from(
      new Set([
        ...paired.leighton.exercises.map((e, i) => e.syncSlot ?? i + 1),
        ...paired.kini.exercises.map((e, i) => e.syncSlot ?? i + 1),
      ])
    ).sort((a, b) => a - b);

    const usedL = new Set<string>();
    const usedK = new Set<string>();

    exercises = slotNums.map((slot, index) => {
      const lPrescribed = paired.leighton!.exercises.find(
        (e, i) => (e.syncSlot ?? i + 1) === slot
      );
      const kPrescribed = paired.kini!.exercises.find(
        (e, i) => (e.syncSlot ?? i + 1) === slot
      );

      const fallbackPrescribed = lPrescribed || kPrescribed!;
      const lResolved = resolveExerciseForProfile({
        templateId: paired.leighton!.id,
        slot,
        prescribedExerciseId: (lPrescribed || fallbackPrescribed).exerciseId,
        profile: profiles.leighton,
        disabledEquipmentIds,
        customExercises,
        exerciseOverrides,
        completedWorkoutCount: leightonCompletedCount,
        usedExerciseIds: usedL,
      });
      const kResolved = resolveExerciseForProfile({
        templateId: paired.kini!.id,
        slot,
        prescribedExerciseId: (kPrescribed || fallbackPrescribed).exerciseId,
        profile: profiles.kini,
        disabledEquipmentIds,
        customExercises,
        exerciseOverrides,
        completedWorkoutCount: kiniCompletedCount,
        usedExerciseIds: usedK,
      });

      const lEx = lResolved.exercise;
      const kEx = kResolved.exercise;
      if (lPrescribed) usedL.add(lEx.id);
      if (kPrescribed) usedK.add(kEx.id);

      const onlyProfile: ProfileId | undefined =
        lPrescribed && !kPrescribed
          ? 'leighton'
          : !lPrescribed && kPrescribed
          ? 'kini'
          : undefined;

      const primaryEx = primaryProfile === 'leighton' ? lEx : kEx;
      const primaryPrescribed =
        (primaryProfile === 'leighton' ? lPrescribed : kPrescribed) || fallbackPrescribed;

      const isDiverged = !onlyProfile && lEx.id !== kEx.id;

      const lNote =
        lResolved.reason === 'disliked_swap'
          ? 'Auto-swapped in based on your exercise preferences.'
          : lResolved.reason === 'liked_boost'
          ? 'Boosted into today’s workout because you liked this move!'
          : lResolved.reason === 'override'
          ? undefined
          : lPrescribed?.coachNote?.leighton;

      const kNote =
        kResolved.reason === 'disliked_swap'
          ? 'Auto-swapped in based on your exercise preferences.'
          : kResolved.reason === 'liked_boost'
          ? 'Boosted into today’s workout because you liked this move!'
          : kResolved.reason === 'override'
          ? undefined
          : kPrescribed?.coachNote?.kini;

      return {
        instanceId: `${template.id}-slot-${slot}-${index}-${Date.now()}`,
        syncSlot: slot,
        exerciseId: primaryEx.id,
        exerciseIdByProfile: {
          leighton: lEx.id,
          kini: kEx.id,
        },
        originalExerciseId: primaryPrescribed.exerciseId,
        isDiverged,
        onlyProfile,
        tag: primaryPrescribed.tag,
        tagByProfile: {
          leighton: lPrescribed?.tag,
          kini: kPrescribed?.tag,
        },
        repsLabel: primaryPrescribed.repsLabel,
        repsLabelByProfile: {
          leighton: (lPrescribed || fallbackPrescribed).repsLabel,
          kini: (kPrescribed || fallbackPrescribed).repsLabel,
        },
        targetReps: primaryPrescribed.targetReps,
        targetRepsByProfile: {
          leighton: (lPrescribed || fallbackPrescribed).targetReps,
          kini: (kPrescribed || fallbackPrescribed).targetReps,
        },
        restSeconds: primaryPrescribed.restSeconds ?? primaryEx.defaultRestSeconds,
        coachNote: {
          leighton: lNote,
          kini: kNote,
        },
        setsByProfile: {
          leighton: lPrescribed
            ? buildPrefilledSets(
                lEx,
                profiles.leighton,
                lPrescribed.sets,
                lPrescribed.targetReps,
                history
              )
            : [],
          kini: kPrescribed
            ? buildPrefilledSets(
                kEx,
                profiles.kini,
                kPrescribed.sets,
                kPrescribed.targetReps,
                history
              )
            : [],
        },
        ratingByProfile: {},
        notesByProfile: {},
      };
    });
  } else {
    // Partner Special (shared stations, respecting overrides & preferences)
    const usedL = new Set<string>();
    const usedK = new Set<string>();

    exercises = template.exercises.map((prescribed, index) => {
      const slot = prescribed.syncSlot ?? index + 1;
      const lRes = resolveExerciseForProfile({
        templateId: template.id,
        slot,
        prescribedExerciseId: prescribed.exerciseId,
        profile: profiles.leighton,
        disabledEquipmentIds,
        customExercises,
        exerciseOverrides,
        completedWorkoutCount: leightonCompletedCount,
        usedExerciseIds: usedL,
      });
      const kRes = resolveExerciseForProfile({
        templateId: template.id,
        slot,
        prescribedExerciseId: prescribed.exerciseId,
        profile: profiles.kini,
        disabledEquipmentIds,
        customExercises,
        exerciseOverrides,
        completedWorkoutCount: kiniCompletedCount,
        usedExerciseIds: usedK,
      });
      const lEx = lRes.exercise;
      const kEx = kRes.exercise;
      usedL.add(lEx.id);
      usedK.add(kEx.id);
      const primaryEx = primaryProfile === 'leighton' ? lEx : kEx;

      return {
        instanceId: `${template.id}-ex-${index}-${Date.now()}`,
        syncSlot: slot,
        exerciseId: primaryEx.id,
        exerciseIdByProfile: {
          leighton: lEx.id,
          kini: kEx.id,
        },
        originalExerciseId: prescribed.exerciseId,
        isDiverged: lEx.id !== kEx.id,
        tag: prescribed.tag,
        tagByProfile: {
          leighton: prescribed.tag,
          kini: prescribed.tag,
        },
        repsLabel: prescribed.repsLabel,
        repsLabelByProfile: {
          leighton: prescribed.repsLabel,
          kini: prescribed.repsLabel,
        },
        targetReps: prescribed.targetReps,
        targetRepsByProfile: {
          leighton: prescribed.targetReps,
          kini: prescribed.targetReps,
        },
        restSeconds: prescribed.restSeconds ?? primaryEx.defaultRestSeconds,
        coachNote: prescribed.coachNote,
        setsByProfile: {
          leighton: buildPrefilledSets(
            lEx,
            profiles.leighton,
            prescribed.sets,
            prescribed.targetReps,
            history
          ),
          kini: buildPrefilledSets(
            kEx,
            profiles.kini,
            prescribed.sets,
            prescribed.targetReps,
            history
          ),
        },
        ratingByProfile: {},
        notesByProfile: {},
      };
    });
  }

  return {
    id: `session-${Date.now()}`,
    templateId: template.id,
    dayNumber: template.dayNumber,
    templateTitle: template.title,
    focusTag: template.focusTag,
    startedAt: startedAtDate.toISOString(),
    isPartnerMode,
    primaryProfile,
    participants,
    warmupDone: template.warmup.map(() => false),
    cooldownDone: template.cooldown.map(() => false),
    exercises,
    sessionNote: '',
    runLocation: template.focusTag === 'Cardio & Run' ? 'Gym Treadmill' : undefined,
  };
}

// ================= PROGRESS & STATS HELPERS =================

export function getProfileHistory(
  history: CompletedWorkout[],
  profileId: ProfileId
): CompletedWorkout[] {
  return history
    .filter((w) => w.profileId === profileId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getWeekStartKey(date: Date): string {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export function getWeeklyStreak(history: CompletedWorkout[], profileId: ProfileId): {
  currentWeeks: number;
  thisWeekCount: number;
  totalWorkouts: number;
} {
  const list = getProfileHistory(history, profileId);
  const now = new Date();
  const thisWeekKey = getWeekStartKey(now);

  const byWeek = new Map<string, number>();
  for (const w of list) {
    const key = getWeekStartKey(new Date(w.date));
    byWeek.set(key, (byWeek.get(key) || 0) + 1);
  }

  const thisWeekCount = byWeek.get(thisWeekKey) || 0;

  let streak = 0;
  const cursor = new Date(thisWeekKey + 'T12:00:00');
  // If user hasn't worked out yet this week, still count active streak from last week
  if (!byWeek.has(thisWeekKey)) {
    cursor.setDate(cursor.getDate() - 7);
  }
  while (byWeek.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return {
    currentWeeks: streak,
    thisWeekCount,
    totalWorkouts: list.length,
  };
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  bestWeight: number;
  repsAtBest: number;
  date: string;
  unitNote: string;
}

export function getPersonalRecords(
  history: CompletedWorkout[],
  profileId: ProfileId,
  customExercises?: Record<string, Exercise>
): PersonalRecord[] {
  const all = getAllExercises(customExercises);
  const list = getProfileHistory(history, profileId);
  const map = new Map<string, PersonalRecord>();

  for (const workout of list) {
    for (const exLog of workout.exercises) {
      if (exLog.loggingType !== 'weight_reps' && exLog.loggingType !== 'weight_time') continue;
      for (const s of exLog.sets) {
        if (!s.completed || s.weight <= 0) continue;
        const existing = map.get(exLog.exerciseId);
        if (
          !existing ||
          s.weight > existing.bestWeight ||
          (s.weight === existing.bestWeight && s.reps > existing.repsAtBest)
        ) {
          const exDef = all[exLog.exerciseId];
          map.set(exLog.exerciseId, {
            exerciseId: exLog.exerciseId,
            exerciseName: exLog.exerciseName,
            bestWeight: s.weight,
            repsAtBest: s.reps,
            date: workout.date,
            unitNote: exDef?.weightUnitNote || 'lbs',
          });
        }
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.bestWeight - a.bestWeight);
}

export interface StrengthPoint {
  date: string;
  label: string;
  weight: number;
  reps: number;
}

export function getStrengthSeries(
  history: CompletedWorkout[],
  profileId: ProfileId,
  exerciseId: string
): StrengthPoint[] {
  const list = getProfileHistory(history, profileId).slice().reverse();
  const points: StrengthPoint[] = [];

  for (const workout of list) {
    const match = workout.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const completed = match.sets.filter((s) => s.completed && s.weight > 0);
    if (completed.length === 0) continue;
    const topSet = completed.reduce((best, s) => (s.weight > best.weight ? s : best), completed[0]);
    const d = new Date(workout.date);
    points.push({
      date: workout.date,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weight: topSet.weight,
      reps: topSet.reps,
    });
  }

  return points;
}

export interface CalendarCell {
  dateKey: string;
  dayNum: number;
  isToday: boolean;
  workouts: CompletedWorkout[];
}

export function getCalendarGrid(
  history: CompletedWorkout[],
  profileId: ProfileId,
  daysCount = 28
): CalendarCell[] {
  const list = getProfileHistory(history, profileId);
  const byDate = new Map<string, CompletedWorkout[]>();
  for (const w of list) {
    const key = new Date(w.date).toISOString().slice(0, 10);
    const arr = byDate.get(key) || [];
    arr.push(w);
    byDate.set(key, arr);
  }

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const todayKey = today.toISOString().slice(0, 10);

  const cells: CalendarCell[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({
      dateKey: key,
      dayNum: d.getDate(),
      isToday: key === todayKey,
      workouts: byDate.get(key) || [],
    });
  }
  return cells;
}
