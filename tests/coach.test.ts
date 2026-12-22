import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXERCISES } from '../src/data/exercises';
import * as A from '../src/lib/actions';
import { bests, e1rm, formatSet, previousFor, recordsBeaten, roundLoad, sessionRecords, setVolume, stepLoad, suggest } from '../src/lib/coach';
import { musclesFromText, normalizeExercise } from '../src/lib/normalize';
import { allExercises } from '../src/lib/plan';
import { platesPerSide, warmupSets } from '../src/lib/plates';
import { fullWeekStreak, recovery, series, weekSummary } from '../src/lib/stats';
import { getDefaultAppState, parseBackup, exportBackup, readState } from '../src/lib/storage';
import type { AppState, CompletedWorkout, Effort, LoggedSet, ProfileId } from '../src/types';

const bench = EXERCISES['barbell-bench-press'];
const curl = EXERCISES['db-bicep-curls'];
const assisted = EXERCISES['assisted-pullup-dip'];

function done(exId: string, sets: [w: number, r: number][], opts: { pid?: ProfileId; rating?: Effort; date?: string; extra?: Partial<CompletedWorkout> } = {}): CompletedWorkout {
  const date = opts.date ?? '2026-12-14T15:00:00.000Z';
  return {
    id: `w-${exId}-${date}`, profileId: opts.pid ?? 'leighton', templateId: 'push', templateTitle: 'Push', focusTag: 'Strength', date,
    durationMinutes: 45, wasPartnerMode: false,
    exercises: [{
      exerciseId: exId, exerciseName: exId, category: 'strength', loggingType: EXERCISES[exId].type, rating: opts.rating,
      sets: sets.map(([weight, reps], i): LoggedSet => ({ id: String(i), weight, reps, completed: true })),
    }],
    ...opts.extra,
  };
}
const withHistory = (...h: CompletedWorkout[]): AppState => ({ ...getDefaultAppState(), history: h });
const next = (s: AppState, ex = bench, range: [number, number] = [6, 8], pid: ProfileId = 'leighton') => {
  const { w, r, trend } = suggest(s, pid, ex, range);
  return [w, r, trend];
};

test('progression: add weight after hitting the top of the range, otherwise add a rep', () => {
  assert.deepEqual(next(withHistory()), [165, 8, 'new']);
  assert.deepEqual(next(withHistory(done('barbell-bench-press', [[165, 8], [165, 8], [165, 8]]))), [170, 6, 'up']);
  assert.deepEqual(next(withHistory(done('barbell-bench-press', [[165, 8], [165, 7], [165, 6]]))), [165, 8, 'up']);
  assert.deepEqual(next(withHistory(done('barbell-bench-press', [[165, 6], [165, 6], [165, 6]]))), [165, 7, 'up']);
  assert.deepEqual(next(withHistory(done('barbell-bench-press', [[185, 4], [185, 4]]))), [180, 6, 'down']);
});

test('progression: how it felt matters', () => {
  const h = (rating: Effort) => withHistory(done('barbell-bench-press', [[165, 8], [165, 8]], { rating }));
  assert.deepEqual(next(h('too_easy')), [170, 6, 'up']);
  assert.deepEqual(next(h('tough')), [165, 8, 'same']);
  assert.deepEqual(next(h('too_heavy')), [160, 8, 'down']);
});

test('progression: a different rep range is converted, not copied', () => {
  const s = withHistory(done('barbell-bench-press', [[185, 5], [185, 5]]));
  const [w] = next(s, bench, [10, 12]);
  assert.ok((w as number) >= 150 && (w as number) <= 160, `${w}`);
});

test('progression: assisted machines go the other way', () => {
  const s = withHistory(done('assisted-pullup-dip', [[65, 10], [65, 10]], { pid: 'kini' }));
  assert.deepEqual(next(s, assisted, [8, 10], 'kini'), [60, 8, 'up']);
  assert.equal(stepLoad(assisted, 0, 1), 0, 'no negative help');
});

test('timed and bodyweight exercises step in seconds and reps', () => {
  const carry = EXERCISES['db-suitcase-carry'];
  const plank = EXERCISES.plank;
  const crunch = EXERCISES['reverse-crunch'];
  const say = (id: string, sets: [number, number][], rating?: Effort) => {
    const ex = EXERCISES[id];
    const sug = suggest(withHistory(done(id, sets, { rating })), 'leighton', ex, ex.range ?? [10, 12]);
    return `${formatSet(ex, sug)}: ${sug.why}`;
  };
  assert.equal(say(carry.id, [[50, 30], [50, 30]]), '50 lb × 35 sec: Same weight, 5 more sec');
  assert.equal(say(plank.id, [[0, 40]]), '45 sec: 5 more sec than last time');
  assert.equal(say(crunch.id, [[0, 12]]), '13 reps: One more rep than last time');
  assert.equal(say(crunch.id, [[0, 12]], 'too_easy'), '14 reps: Two more reps than last time');
  assert.equal(formatSet(assisted, { w: 20, r: 12 }), '20 lb help × 12');
});

test('new exercises start in line with how strong someone has become', () => {
  const s = withHistory(done('barbell-bench-press', [[205, 8], [205, 8]]));
  const fly = suggest(s, 'leighton', EXERCISES['cybex-pec-deck'], [10, 12]);
  assert.ok(fly.w > EXERCISES['cybex-pec-deck'].start.leighton);
  assert.equal(suggest(s, 'kini', EXERCISES['cybex-pec-deck'], [10, 12]).w, 45, 'one person does not affect the other');
});

test('weights are ones the gym has', () => {
  assert.equal(roundLoad(curl, 18.7), 17.5);
  assert.equal(roundLoad(curl, 43), 45);
  assert.equal(roundLoad(bench, 162), 160);
  assert.equal(stepLoad(curl, 30, 1), 35);
  assert.equal(stepLoad(curl, 30, -1), 27.5);
  assert.equal(stepLoad(bench, 5, -1), 5);
});

test('volume counts both dumbbells and both sides', () => {
  assert.equal(setVolume(bench, 100, 10), 1000);
  assert.equal(setVolume(curl, 20, 10), 400);
  assert.equal(setVolume(EXERCISES['single-arm-db-row'], 50, 10), 1000);
  assert.equal(setVolume(assisted, 50, 10), 0);
});

test('records: first time sets the bar, later sets can beat it', () => {
  const h = [done('barbell-bench-press', [[165, 8]])];
  assert.deepEqual(recordsBeaten([], 'leighton', bench, { w: 300, r: 5 }), []);
  assert.deepEqual(recordsBeaten(h, 'leighton', bench, { w: 165, r: 8 }), []);
  assert.deepEqual(recordsBeaten(h, 'leighton', bench, { w: 170, r: 8 }).sort(), ['e1rm', 'volume', 'weight']);
  assert.deepEqual(recordsBeaten(h, 'leighton', bench, { w: 165, r: 9 }).sort(), ['e1rm', 'volume']);
  assert.equal(Math.round(bests(h, 'leighton', bench).e1rm!.value), Math.round(e1rm(165, 8)));
  const rec = sessionRecords(h, 'leighton', allExercises({}), done('barbell-bench-press', [[165, 9], [175, 6]]).exercises);
  assert.equal(rec.length, 1);
  assert.equal(rec[0].label, '175 lb × 6');
});

test('last time lines up set by set, warm-ups with warm-ups', () => {
  const past = { date: '', workoutId: '', log: done('barbell-bench-press', [[45, 10], [165, 8], [165, 7]]).exercises[0] };
  past.log.sets[0].type = 'w';
  const rows = [
    { id: 'a', o: 1, type: 'n' as const, w: 0, r: 0 },
    { id: 'b', o: 2, type: 'w' as const, w: 0, r: 0 },
    { id: 'c', o: 3, type: 'n' as const, w: 0, r: 0 },
    { id: 'd', o: 4, type: 'n' as const, w: 0, r: 0 },
  ];
  assert.deepEqual(previousFor(past, rows).map((s) => s?.reps), [8, 10, 7, undefined]);
});

test('plates and warm-ups', () => {
  assert.deepEqual(platesPerSide(225, 45), { plates: [45, 45], left: 0 });
  assert.deepEqual(platesPerSide(170, 45), { plates: [45, 10, 5, 2.5], left: 0 });
  assert.deepEqual(platesPerSide(45, 45), { plates: [], left: 0 });
  assert.equal(platesPerSide(171, 45).left, 1);
  assert.deepEqual(warmupSets(bench, 185), [{ w: 85, r: 10 }, { w: 120, r: 5 }, { w: 155, r: 3 }]);
  assert.deepEqual(warmupSets(bench, 45), []);
});

test('typing a weight fills the open sets after it, and never a finished one', () => {
  const W = '2026-12-21';
  const key = A.logKey(W, 'push', 'leighton');
  let s = A.startLog(A.ensureWeek(getDefaultAppState(), W), W, 'push', 'leighton', new Date(2026, 11, 22, 9));
  s = A.toggleSet(s, key, 'press', '3', true);
  const w3 = s.logs[key].sets.press[2].w;
  s = A.editSet(s, key, 'press', '1', { w: 999 });
  assert.deepEqual(s.logs[key].sets.press.map((r) => r.w), [999, 999, w3, 999]);
  s = A.editSet(s, key, 'press', '2', { r: 5 });
  assert.equal(s.logs[key].sets.press[0].r === 5, false);
  s = A.addSet(s, key, 'press');
  assert.equal(s.logs[key].sets.press.length, 5);
  assert.equal(s.logs[key].sets.press[4].w, 999);
  s = A.addWarmups(s, key, 'press', bench);
  assert.deepEqual(s.logs[key].sets.press.map((r) => r.type).join(''), 'wwwnnnnn');
});

test('finishing saves only sets that were done, and finishing twice cannot duplicate', () => {
  const W = '2026-12-21';
  const start = new Date(2026, 11, 22, 9);
  const key = A.logKey(W, 'push', 'leighton');
  let s = A.startLog(A.ensureWeek(getDefaultAppState(), W), W, 'push', 'leighton', start);
  s = A.toggleSet(s, key, 'press', '1', true);
  const open = s;
  const a = A.finishLogs(open, [key], new Date(start.getTime() + 45 * 60_000));
  assert.equal(a.saved.length, 1);
  assert.equal(a.saved[0].exercises.length, 1);
  assert.equal(a.saved[0].exercises[0].sets.length, 1);
  assert.equal(a.saved[0].durationMinutes, 45);
  const again = A.finishLogs({ ...open, history: a.state.history }, [key], new Date(start.getTime() + 46 * 60_000));
  assert.equal(again.state.history.length, 1);
  assert.equal(A.finishLogs(A.startLog(s, W, 'pull', 'kini', start), [A.logKey(W, 'pull', 'kini')]).saved.length, 0, 'empty workouts are not saved');
});

test('stats: week totals, streaks and recovery', () => {
  const day = (kind: 'push' | 'pull' | 'legs', weekKey: string, date: string) =>
    done('barbell-bench-press', [[100, 10], [100, 10]], { date, extra: { id: `${kind}${weekKey}`, kind, weekKey, dayId: kind } });
  const h = [
    day('push', '2026-12-07', '2026-12-07T15:00:00Z'), day('pull', '2026-12-07', '2026-12-09T15:00:00Z'), day('legs', '2026-12-07', '2026-12-11T15:00:00Z'),
    day('push', '2026-12-14', '2026-12-14T15:00:00Z'), day('pull', '2026-12-14', '2026-12-16T15:00:00Z'), day('legs', '2026-12-14', '2026-12-18T15:00:00Z'),
    day('push', '2026-12-21', '2026-12-21T15:00:00Z'),
  ];
  const now = new Date(2026, 11, 22, 12);
  assert.equal(fullWeekStreak(h, 'leighton', now), 2);
  assert.equal(fullWeekStreak(h, 'kini', now), 0);
  const s = withHistory(...h);
  const sum = weekSummary(s, '2026-12-14', 'leighton');
  assert.deepEqual([sum.workouts, sum.sets, sum.volume, sum.groups.chest, sum.groups.triceps], [3, 6, 6000, 6, 3]);
  const r = recovery(s, 'leighton', now.getTime());
  assert.ok(r.chest < 95 && r.chest > 60);
  assert.equal(r.quads, 100);
  assert.equal(series(s.history, 'leighton', bench, 'weight').length, 7);
});

test('data from the previous version comes across', () => {
  const old = {
    schemaVersion: 2, activeProfile: 'kini', theme: 'light', programStartDate: '2026-11-29',
    profiles: {
      leighton: { id: 'leighton', name: 'Leighton', nextRotationIndex: 2, customStartWeights: { 'barbell-bench-press': 175 }, exercisePreferences: { 'plank': 'disliked' }, goalSummary: 'x' },
      kini: { id: 'kini', name: 'Kini', nextRotationIndex: 2, customStartWeights: {}, tagline: 'y' },
    },
    disabledEquipmentIds: ['treadmill'],
    customExercises: { c1: { id: 'c1', name: 'Landmine Press', equipmentId: 'power-rack', gymZone: 'x', muscleGroup: 'Shoulders · Triceps', category: 'strength', loggingType: 'weight_reps', defaultRestSeconds: 90, weightUnitNote: 'lbs', incrementLbs: 5, baseWeight: { leighton: 50, kini: 25 }, setupTips: ['a'], why: {}, swaps: [] } },
    exerciseOverrides: { 'leighton-1::1': 'c1' },
    history: [done('barbell-bench-press', [[165, 8]]), { ...done('lat-pulldown', [[140, 8]]), isSample: true }],
    activeSession: {
      id: 'session-5', templateId: 'leighton-1', templateTitle: 'Upper', focusTag: 'Strength', startedAt: '2026-12-20T15:00:00.000Z', isPartnerMode: true,
      exercises: [{ exerciseId: 'lat-pulldown', exerciseIdByProfile: { leighton: 'lat-pulldown', kini: 'lat-pulldown' }, setsByProfile: { leighton: [{ id: '1', weight: 140, reps: 8, completed: true }], kini: [{ id: '1', weight: 60, reps: 8, completed: false }] } }],
    },
    hasSampleData: true,
  };
  const s = readState(old)!;
  assert.equal(s.schemaVersion, 3);
  assert.equal(s.activeProfile, 'kini');
  assert.equal(s.theme, 'light');
  assert.equal(s.profiles.leighton.customStartWeights['barbell-bench-press'], 175);
  assert.equal(s.profiles.leighton.exercisePreferences.plank, 'disliked');
  assert.deepEqual(s.disabledEquipmentIds, ['treadmill']);
  assert.deepEqual(s.customExercises.c1.primary, ['front-delts']);
  assert.deepEqual(s.customExercises.c1.secondary, ['triceps']);
  assert.deepEqual(s.customExercises.c1.start, { leighton: 50, kini: 25 });
  assert.equal(s.history.length, 2, 'sample data dropped, sets from the open workout kept');
  assert.equal(s.history[0].id, 'workout-leighton-session-5');
  assert.equal(JSON.stringify(parseBackup(exportBackup(s))), JSON.stringify(s));
  assert.equal(parseBackup('not json'), null);
  assert.equal(normalizeExercise({ nope: 1 }), undefined);
  assert.deepEqual(musclesFromText('Mid-Back · Lats · Rear Shoulders'), ['upper-back', 'lats', 'rear-delts']);
});
