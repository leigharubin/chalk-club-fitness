/**
 * Sanity check for weekday set cap + adaptive coach guidance.
 * Run:  npx esbuild scripts/verify-coach.ts --bundle --platform=node --outfile=/tmp/verify-coach.js && node /tmp/verify-coach.js
 */
import { WORKOUT_TEMPLATES, INITIAL_PROFILES, getTemplatesForProfile, getPartnerTemplates, countWorkingSets } from '../src/data/workouts';
import { EXERCISES } from '../src/data/exercises';
import { createActiveSession, getRecommendationForExercise, getLiveRecommendation, adaptRemainingSets, buildPrefilledSets } from '../src/utils/coach';
import type { CompletedWorkout, DifficultyRating, LoggedSet } from '../src/types';

const MON = new Date(2026, 10, 30, 6, 30); // Mon Nov 30 2026, local time
const SAT = new Date(2026, 10, 28, 9, 0); // Sat Nov 28 2026, local time
const P = INITIAL_PROFILES;
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(`FAIL: ${msg}`);
};

console.log('=== WEEKDAY CAP (templates) ===');
const all = (d: Date) => [...getTemplatesForProfile('leighton', d), ...getTemplatesForProfile('kini', d), ...getPartnerTemplates(d)];
for (const t of WORKOUT_TEMPLATES) {
  const wd = all(MON).find((x) => x.id === t.id)!;
  const we = all(SAT).find((x) => x.id === t.id)!;
  console.log(`${t.id.padEnd(18)} raw=${countWorkingSets(t)} weekday=${countWorkingSets(wd)} weekend=${countWorkingSets(we)}  weekday: ${wd.exercises.map((e) => `${e.exerciseId}x${e.sets}`).join(', ')}`);
  assert(countWorkingSets(wd) <= 16, `${t.id} weekday cap`);
  assert(we === t, `${t.id} weekend unchanged`);
}

console.log('\n=== createActiveSession ===');
type S = ReturnType<typeof createActiveSession>;
const count = (s: S, p: 'leighton' | 'kini') => s.exercises.reduce((n, e) => n + e.setsByProfile[p].length, 0);
for (const [label, d] of [['Mon', MON], ['Sat', SAT]] as const) {
  const s = createActiveSession(getTemplatesForProfile('leighton', d)[0], 'leighton', true, P, [], [], undefined, undefined, d);
  const solo = createActiveSession(getTemplatesForProfile('kini', d)[0], 'kini', false, P, [], [], undefined, undefined, d);
  const partner = createActiveSession(getPartnerTemplates(d)[0], 'leighton', true, P, [], [], undefined, undefined, d);
  console.log(`${label}: Day1 partner L=${count(s, 'leighton')} K=${count(s, 'kini')} | Day1 solo K=${count(solo, 'kini')} | partner-special L=${count(partner, 'leighton')} K=${count(partner, 'kini')}`);
  if (label === 'Mon') assert(count(s, 'leighton') <= 16 && count(s, 'kini') <= 16 && count(solo, 'kini') <= 16 && count(partner, 'kini') <= 16, 'weekday session cap');
  else assert(count(s, 'leighton') === 23 && count(s, 'kini') === 21, 'weekend session unchanged');
}
const rawS = createActiveSession(WORKOUT_TEMPLATES[0], 'leighton', false, P, [], [], undefined, undefined, MON);
console.log(`Mon, raw uncapped template passed in: L=${count(rawS, 'leighton')}`);
assert(count(rawS, 'leighton') <= 16, 'raw template capped by createActiveSession');

console.log('\n=== ADAPTIVE GUIDANCE ===');
const ex = { ...EXERCISES['barbell-bench-press'], incrementLbs: 5 };
const prof = { ...P.leighton, customStartWeights: { 'barbell-bench-press': 100 } };
const mk = (w: number, r: number, c = true): LoggedSet => ({ id: Math.random().toString(36), weight: w, reps: r, completed: c });
const fmt = (sets: LoggedSet[]) => sets.map((s) => `${s.weight}x${s.reps}${s.completed ? '✓' : ''}`).join(' ');

const r0 = getRecommendationForExercise(ex, prof, 10, []);
console.log('Plan (no history):', r0.suggestedWeight, 'x', r0.suggestedReps);

const sets = buildPrefilledSets(ex, prof, 4, 10, []);
const next = sets.map((s, i) => (i === 0 ? { ...s, weight: 90, reps: 8, completed: true } : s));
const live = getLiveRecommendation(ex, prof, 10, [], next);
console.log('Live after set1=90x8:', live.suggestedWeight, 'x', live.suggestedReps, '|', live.coachTip);
const adapted = adaptRemainingSets(ex, prof, 10, [], sets, next);
console.log('Remaining sets:', fmt(adapted));
assert(adapted.slice(1).every((s) => s.weight === 90 && s.reps === 8), 'remaining sets adapt to 90x8');
const edited = adapted.map((s, i) => (i === 3 ? { ...s, weight: 95, reps: 6 } : s));
const next2 = edited.map((s, i) => (i === 1 ? { ...s, reps: 7, completed: true } : s));
const adapted2 = adaptRemainingSets(ex, prof, 10, [], edited, next2);
console.log('After set2=90x7 (set4 hand-edited to 95x6):', fmt(adapted2));
assert(adapted2[3].weight === 95 && adapted2[3].reps === 6, 'hand edits preserved');
const next3 = adapted2.map((s, i) => (i === 1 ? { ...s, completed: false } : s));
const unchecked = adaptRemainingSets(ex, prof, 10, [], adapted2, next3);
console.log('After unchecking set2 (values kept):', fmt(unchecked));
assert(unchecked === next3, 'uncheck leaves remaining sets alone');
const liveOn = getLiveRecommendation(ex, prof, 10, [], sets.map((s, i) => (i === 0 ? { ...s, completed: true } : s)));
console.log('On-plan set1:', liveOn.suggestedWeight, 'x', liveOn.suggestedReps, 'adjusted=', !!liveOn.adjusted, '|', liveOn.nextTimeSummary);
assert(!liveOn.adjusted, 'no adjustment when on plan');

const hist = (d: string, s: LoggedSet[], rating?: DifficultyRating): CompletedWorkout => ({
  id: d, profileId: 'leighton', templateId: 'leighton-1', templateTitle: '', focusTag: 'Strength', date: d, durationMinutes: 40, wasPartnerMode: false,
  exercises: [{ exerciseId: ex.id, exerciseName: ex.name, category: ex.category, loggingType: ex.loggingType, sets: s, rating }],
});
const h1 = [hist('2026-11-23T11:00:00Z', [mk(90, 8), mk(90, 8), mk(90, 8), mk(90, 8)])];
const n1 = getRecommendationForExercise(ex, prof, 10, h1);
console.log('\nNext session after 4x 90x8 (plan 100x10):', n1.suggestedWeight, 'x', n1.suggestedReps, '|', n1.coachTip);
assert(n1.suggestedWeight === 90 && n1.suggestedReps === 9 && n1.adjusted, 'next session based on 90x8');
const h2 = [hist('2026-11-25T11:00:00Z', [mk(90, 10), mk(90, 10), mk(90, 10)]), ...h1];
const n2 = getRecommendationForExercise(ex, prof, 10, h2);
console.log('Then 3x 90x10:', n2.suggestedWeight, 'x', n2.suggestedReps, '|', n2.progressionLabel);
const h3 = [hist('2026-11-27T11:00:00Z', [mk(95, 10), mk(95, 10), mk(95, 10)]), ...h2];
const n3 = getRecommendationForExercise(ex, prof, 10, h3);
console.log('Then 3x 95x10 (on plan):', n3.suggestedWeight, 'x', n3.suggestedReps, '| adjusted=', !!n3.adjusted);
const n4 = getRecommendationForExercise(ex, prof, 10, [hist('2026-11-23T11:00:00Z', [mk(100, 5), mk(100, 5), mk(100, 4)])]);
console.log('Way short (100x5):', n4.suggestedWeight, 'x', n4.suggestedReps, '|', n4.coachTip);
// Verifier repro: earlier skipped set must not be re-targeted
const skip = [mk(100, 10, false), mk(100, 10, false), mk(100, 10, false), mk(100, 10, false)];
const skipNext = skip.map((s, i) => (i === 2 ? { ...s, weight: 90, reps: 8, completed: true } : s));
const skipRes = adaptRemainingSets(ex, prof, 10, [], skip, skipNext);
console.log('Check set3 at 90x8 with sets 1-2 skipped:', fmt(skipRes));
assert(skipRes[0].weight === 100 && skipRes[1].weight === 100 && skipRes[3].weight === 90 && skipRes[3].reps === 8, 'only later sets re-targeted');
// 0-weight logged on a weighted lift is treated as "not entered"
const z = getRecommendationForExercise(ex, prof, 10, [hist('2026-11-23T11:00:00Z', [mk(0, 10), mk(0, 10)])]);
console.log('Logged 0 lbs x10:', z.suggestedWeight, 'x', z.suggestedReps, '|', z.coachTip);
assert(z.suggestedWeight >= 100, '0-weight log does not reset to 0');
const allDone = getLiveRecommendation(ex, prof, 10, [], [mk(90, 8), mk(90, 8)]);
console.log('All sets done off-plan:', allDone.coachTip);
assert(!allDone.coachTip.includes('remaining'), 'no remaining-sets text when all done');
console.log('\nALL CHECKS PASSED');
