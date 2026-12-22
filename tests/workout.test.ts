import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXERCISES } from '../src/data/exercises';
import * as A from '../src/lib/actions';
import { liveRecords, recordsByWorkout } from '../src/lib/coach';
import { itemsFor, weekList } from '../src/lib/plan';
import { liftTrends, weekHistory } from '../src/lib/stats';
import { getDefaultAppState } from '../src/lib/storage';
import { afterHold, EMPTY_TIMERS, hasAnyTimer, holdTimer, loadTimers, nextDeadline, OVER_MS, persistTimers, restTimer, setPersonTimer, type Hold } from '../src/lib/timer';
import { gifFor, thumbFor } from '../src/data/media';
import type { AppState, CompletedWorkout, ProfileId, SetRow } from '../src/types';

const WEEK = '2026-12-21';
const NOW = new Date(2026, 11, 22, 18);
const bench = EXERCISES['barbell-bench-press'];
const fresh = (): AppState => A.ensureWeek(getDefaultAppState(), WEEK);
const key = (day: string, pid: ProfileId) => A.logKey(WEEK, day, pid);
const ids = (s: AppState, day: string, pid: ProfileId = 'leighton') => itemsFor(s.weeks[WEEK].days[day], pid).map((it) => it.ids[pid]);
const tickAll = (s: AppState, day: string, k: string, pid: ProfileId = 'leighton') =>
  s.logs[key(day, pid)].sets[k].reduce((acc, r) => A.toggleSet(acc, key(day, pid), k, r.id, true), s);

function past(id: string, date: string, sets: [number, number][], pid: ProfileId = 'leighton'): CompletedWorkout {
  return {
    id, profileId: pid, templateId: 'push', templateTitle: 'Push', focusTag: 'Strength', date, durationMinutes: 45, wasPartnerMode: false,
    exercises: [{ exerciseId: bench.id, exerciseName: bench.name, category: 'strength', loggingType: 'weight_reps', sets: sets.map(([weight, reps], i) => ({ id: String(i), weight, reps, completed: true })) }],
  };
}

test('records during a workout: only the first set at a new best counts', () => {
  const history = [past('a', '2026-12-10T18:00:00.000Z', [[165, 8]])];
  const rows: SetRow[] = [
    { id: 'w', o: 0, type: 'w', w: 200, r: 5, done: true },
    { id: '1', o: 1, type: 'n', w: 170, r: 8, done: true },
    { id: '2', o: 2, type: 'n', w: 170, r: 8, done: true },
    { id: '3', o: 3, type: 'n', w: 170, r: 9, done: true },
    { id: '4', o: 4, type: 'n', w: 300, r: 1 },
  ];
  const got = liveRecords(history, 'leighton', bench, rows);
  assert.deepEqual([...got.keys()], ['1', '3'], 'not the warm-up, the repeat, or a set that is not done');
  assert.ok(got.get('1')!.includes('weight') && !got.get('3')!.includes('weight') && got.get('3')!.includes('e1rm'));
  assert.equal(liveRecords([], 'leighton', bench, rows).size, 0, 'the first time ever is not a record');
});

test('records in history are judged by what came before, whatever order they are stored in', () => {
  const h = [past('c', '2026-12-15T18:00:00.000Z', [[165, 8]]), past('b', '2026-12-08T18:00:00.000Z', [[175, 8]]), past('a', '2026-12-01T18:00:00.000Z', [[165, 8]]), past('k', '2026-12-02T18:00:00.000Z', [[65, 8]], 'kini')];
  const by = recordsByWorkout(h, EXERCISES);
  assert.deepEqual(['a', 'b', 'c', 'k'].map((id) => by.get(id)!.length), [0, 1, 0, 0]);
  assert.equal(by.get('b')![0].label, '175 lb × 8');
});

test('timed sets: both sides, stopping early, and the rest after', () => {
  const hold: Omit<Hold, 'did'> = { week: WEEK, day: 'push', pid: 'leighton', k: 'abs', id: '1', seconds: 45, sides: 1, rest: 60 };
  const t = holdTimer(hold, 0);
  assert.deepEqual([t.endsAt, t.total, t.label], [45_000, 45, 'Hold']);
  const full = afterHold(t, 45_000);
  assert.deepEqual([full.did, full.next?.endsAt, full.next?.hold], [45, 105_000, undefined]);
  assert.equal(afterHold(t, 38_200).did, 38, 'stopped early logs the time held');
  assert.equal(afterHold(holdTimer({ ...hold, rest: 0 }, 0), 45_000).next, null);

  const first = holdTimer({ ...hold, sides: 2 }, 0);
  const second = afterHold(first, 30_000);
  assert.equal(second.did, undefined, 'nothing is logged between sides');
  assert.deepEqual([second.next!.label, second.next!.endsAt, second.next!.hold!.sides], ['Other side', 80_000, 1]);
  assert.equal(afterHold(second.next!, 80_000).did, 30, 'the shorter side counts');

  let s = A.startLog(fresh(), WEEK, 'push', 'leighton', NOW);
  const target = s.logs[key('push', 'leighton')].sets.abs.map((r) => r.r);
  s = A.logHold(s, key('push', 'leighton'), 'abs', '1', 38);
  assert.deepEqual(s.logs[key('push', 'leighton')].sets.abs.map((r) => [r.r, Boolean(r.done)]), [[38, true], ...target.slice(1).map((r) => [r, false])]);
});

test('undo a shuffle: the old exercises come back, with sets logged since then kept', () => {
  let s = A.startLog(fresh(), WEEK, 'pull', 'leighton', NOW);
  s = tickAll(s, 'pull', 'row');
  const before = s;
  s = A.shuffleDay(s, WEEK, 'pull');
  assert.notDeepEqual(ids(s, 'pull'), ids(before, 'pull'));
  s = A.startLog(s, WEEK, 'pull', 'kini', NOW); // the other person starts in the meantime
  s = A.toggleSet(s, key('pull', 'kini'), 'row', '1', true);
  s = A.undoDay(s, before, WEEK, 'pull');
  assert.deepEqual(ids(s, 'pull'), ids(before, 'pull'));
  assert.deepEqual(s.logs[key('pull', 'leighton')].sets, before.logs[key('pull', 'leighton')].sets);
  assert.ok(s.logs[key('pull', 'kini')].sets.row.some((r) => r.done), 'their set is still there');
});

test('undo removing an exercise or a whole day', () => {
  let s = A.startLog(fresh(), WEEK, 'push', 'leighton', NOW);
  s = tickAll(s, 'push', 'triceps');
  let before = s;
  s = A.removeExercise(s, WEEK, 'push', 'triceps', 'both', 'leighton');
  assert.equal(s.logs[key('push', 'leighton')].sets.triceps, undefined);
  s = A.toggleSet(s, key('push', 'leighton'), 'press', '1', true);
  s = A.undoDay(s, before, WEEK, 'push', 'triceps');
  assert.ok(s.logs[key('push', 'leighton')].sets.triceps.every((r) => r.done));
  assert.ok(s.logs[key('push', 'leighton')].sets.press[0].done, 'a set ticked after the removal stays');

  const added = A.addPreset(s, WEEK, 'arms', 'both');
  s = A.startLog(added.state, WEEK, added.dayId, 'kini', NOW);
  before = s;
  s = A.removeDay(s, WEEK, added.dayId, 'kini');
  assert.equal(weekList(s.weeks[WEEK]).length, 3);
  s = A.undoDay(s, before, WEEK, added.dayId);
  assert.equal(weekList(s.weeks[WEEK]).length, 4);
  assert.ok(s.logs[key(added.dayId, 'kini')]);
});

test('nobody can take away sets the other person has checked off', () => {
  let s = A.addPreset(fresh(), WEEK, 'arms', 'both').state;
  const day = weekList(s.weeks[WEEK])[3];
  const k = itemsFor(day, 'kini')[0].k;
  for (const p of ['leighton', 'kini'] as const) s = A.startLog(s, WEEK, day.id, p, NOW);
  s = A.toggleSet(s, key(day.id, 'kini'), k, '1', true);
  const kinis = s.logs[key(day.id, 'kini')].sets[k];
  const item = (x: AppState) => x.weeks[WEEK].days[day.id].items[k].ids;

  const swapped = A.swapExercise(s, WEEK, day.id, k, 'both', 'preacher-curl', 'leighton');
  assert.deepEqual([item(swapped).leighton, item(swapped).kini], ['preacher-curl', item(s).kini]);
  assert.equal(swapped.logs[key(day.id, 'kini')].sets[k], kinis);

  const removed = A.removeExercise(s, WEEK, day.id, k, 'both', 'leighton');
  assert.deepEqual(Object.keys(item(removed)), ['kini']);
  assert.equal(removed.logs[key(day.id, 'kini')].sets[k], kinis);

  const gone = A.removeDay(s, WEEK, day.id, 'leighton');
  assert.equal(gone.weeks[WEEK].days[day.id].who, 'kini', 'the day stays, for Kini');
  assert.equal(itemsFor(gone.weeks[WEEK].days[day.id], 'leighton').length, 0);
  assert.equal(gone.logs[key(day.id, 'kini')].sets[k], kinis);
  assert.equal(gone.logs[key(day.id, 'leighton')], undefined);

  // Your own sets are yours to clear.
  assert.equal(item(A.swapExercise(s, WEEK, day.id, k, 'both', 'preacher-curl', 'kini')).kini, 'preacher-curl');
});

test('an exercise the other phone added mid-workout can be logged right away', () => {
  let s = A.startLog(fresh(), WEEK, 'push', 'leighton', NOW);
  const it = A.itemFor(EXERCISES, 'cable-fly', 90, 'both');
  // Only the plan has arrived so far, not the rows for it.
  s = { ...s, weeks: { ...s.weeks, [WEEK]: { days: { ...s.weeks[WEEK].days, push: { ...s.weeks[WEEK].days.push, items: { ...s.weeks[WEEK].days.push.items, [it.k]: it } } } } } };
  const view = A.viewLog(s, WEEK, 'push', 'leighton', NOW)!;
  assert.ok(view.sets[it.k].length >= 2);
  s = A.toggleSet(A.startLog(s, WEEK, 'push', 'leighton', NOW), key('push', 'leighton'), it.k, view.sets[it.k][0].id, true);
  assert.ok(s.logs[key('push', 'leighton')].sets[it.k][0].done);
});

test('starting a workout drops one that was opened by mistake, never one with sets in it', () => {
  let s = A.beginWorkout(fresh(), WEEK, 'push', 'leighton', NOW);
  s = A.beginWorkout(s, WEEK, 'pull', 'leighton', NOW);
  assert.deepEqual(Object.keys(s.logs), [key('pull', 'leighton')]);
  s = A.toggleSet(s, key('pull', 'leighton'), 'row', '1', true);
  s = A.beginWorkout(s, WEEK, 'push', 'kini', NOW);
  s = A.beginWorkout(s, WEEK, 'legs', 'leighton', NOW);
  assert.equal(Object.keys(s.logs).length, 3);
});

test('saved days can be added for one person, once or every week', () => {
  const items = ['cable-fly', 'plank'].map((id, i) => A.itemFor(EXERCISES, id, (i + 1) * 10, 'both'));
  const saved = { id: 'sv1', title: 'Chest and abs', items };
  let s = A.saveWorkout(fresh(), saved);
  const once = A.addSaved(s, WEEK, saved, 'kini');
  assert.deepEqual(itemsFor(once.state.weeks[WEEK].days[once.dayId], 'leighton'), []);
  assert.equal(itemsFor(once.state.weeks[WEEK].days[once.dayId], 'kini').length, 2);

  const weekly = A.addSaved(s, WEEK, saved, 'both', true);
  s = A.ensureWeek(weekly.state, '2026-12-28');
  assert.deepEqual(weekList(s.weeks['2026-12-28']).map((d) => d.title), ['Push', 'Pull', 'Legs', 'Chest and abs']);
  assert.equal(weekList(A.ensureWeek(A.deleteSaved(weekly.state, 'sv1'), '2026-12-28').weeks['2026-12-28']).length, 3, 'deleting it stops the repeat');
});

test('weekly bars and strongest lifts', () => {
  const now = new Date('2026-12-22T12:00:00.000Z').getTime();
  const state = { ...getDefaultAppState(), history: [past('a', '2026-09-01T18:00:00.000Z', [[150, 8]]), past('b', '2026-12-15T18:00:00.000Z', [[165, 8], [165, 8]])] };
  const weeks = weekHistory(state, 'leighton', WEEK, 8);
  assert.deepEqual(weeks.map((w) => w.sum.sets), [0, 0, 0, 0, 0, 0, 2, 0]);
  const [lift] = liftTrends(state, 'leighton', 5, now);
  assert.equal(lift.ex.id, bench.id);
  assert.ok(Math.abs(lift.now - 209) < 0.01 && Math.abs(lift.change! - 19) < 0.01, `${lift.now} ${lift.change}`);
  assert.equal(liftTrends(state, 'kini', 5, now).length, 0);
});

test('timers are independent per person and migrate legacy saved timers', () => {
  const lRest = restTimer(90, 'Bench Press', 1000);
  const kRest = restTimer(60, 'Chest Press', 1000);
  let timers = setPersonTimer(EMPTY_TIMERS, 'leighton', lRest);
  timers = setPersonTimer(timers, 'kini', kRest);
  assert.equal(timers.leighton?.endsAt, 91_000);
  assert.equal(timers.kini?.endsAt, 61_000);
  assert.equal(hasAnyTimer(timers, ['leighton', 'kini']), true);
  assert.equal(nextDeadline(timers, 1000), 61_030, 'earliest running timer wins');

  // Finishing Kini leaves Leighton untouched
  const afterKini = setPersonTimer(timers, 'kini', { ...kRest, over: true, overAt: 61_000 });
  assert.equal(afterKini.leighton?.endsAt, 91_000);
  assert.equal(nextDeadline(afterKini, 61_000), 61_000 + OVER_MS, 'over banner clears before Leighton ends');
  assert.deepEqual(persistTimers(afterKini), { leighton: lRest, kini: null }, 'over notices are not persisted');

  // Clearing Leighton keeps Kini
  const onlyKini = setPersonTimer(timers, 'leighton', null);
  assert.equal(onlyKini.leighton, null);
  assert.equal(onlyKini.kini?.endsAt, 61_000);
  assert.equal(hasAnyTimer(onlyKini, ['leighton']), false);
  assert.equal(hasAnyTimer(onlyKini, ['leighton', 'kini']), true);

  // Loading new format drops expired non-hold timers
  const restored = loadTimers(timers, 'leighton', 70_000);
  assert.equal(restored.leighton?.endsAt, 91_000);
  assert.equal(restored.kini, null);

  // Migrating an old single-timer record preserves it under the owner (or active profile)
  const legacyRest = loadTimers(lRest, 'kini', 5000);
  assert.equal(legacyRest.kini?.endsAt, 91_000);
  assert.equal(legacyRest.leighton, null);
  const legacyHold = holdTimer({ week: WEEK, day: 'push', pid: 'leighton', k: 'abs', id: '1', seconds: 30, sides: 1, rest: 45 }, 1000);
  const migratedHold = loadTimers(legacyHold, 'kini', 5000);
  assert.equal(migratedHold.leighton?.hold?.pid, 'leighton');
  assert.equal(migratedHold.kini, null);
});

test('all mapped exercise GIFs and thumbnails resolve cleanly', () => {
  assert.equal(gifFor('cable-chest-press'), './gifs/0151-7xI5MXA.gif');
  assert.equal(thumbFor('cable-chest-press'), './thumbs/0151-7xI5MXA.webp');
  assert.equal(gifFor('neutral-grip-pulldown'), './gifs/0579-7F1DVzn.gif');
  assert.equal(thumbFor('neutral-grip-pulldown'), './thumbs/0579-7F1DVzn.webp');
  for (const id of Object.keys(EXERCISES)) {
    const g = gifFor(id);
    const t = thumbFor(id);
    assert.equal(Boolean(g), Boolean(t), `${id} should have both gif and thumb or neither`);
  }
});
