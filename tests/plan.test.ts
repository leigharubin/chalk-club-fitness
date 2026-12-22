import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CORE_DAYS, CORE_ORDER, EXTRA_DAYS, EXTRA_ORDER } from '../src/data/days';
import { EXERCISES } from '../src/data/exercises';
import { GYM_EQUIPMENT } from '../src/data/equipment';
import * as A from '../src/lib/actions';
import { addWeeks, weekIndex, weekKeyOf } from '../src/lib/dates';
import { allExercises, buildWeek, dayItems, estimateMinutes, idsOf, itemsFor, setCounts, suggestExtras, weekList, plannedSets } from '../src/lib/plan';
import { getDefaultAppState, upkeep } from '../src/lib/storage';
import { PROFILE_IDS, type AppState, type PlannedDay, type ProfileId } from '../src/types';

const WEEK = '2026-12-21';
const names = (d: PlannedDay, pid: ProfileId = 'leighton') => itemsFor(d, pid).map((it) => it.ids[pid]!);
const TUESDAY = new Date(2026, 11, 22, 9);
const SATURDAY = new Date(2026, 11, 26, 9);

function weeksAhead(n: number, start = getDefaultAppState()): { state: AppState; keys: string[] } {
  let state = start;
  const keys = Array.from({ length: n }, (_, i) => addWeeks(WEEK, i));
  for (const k of keys) state = A.ensureWeek(state, k);
  return { state, keys };
}

test('library: every exercise is complete and points at real equipment and exercises', () => {
  const equipment = new Set(GYM_EQUIPMENT.map((e) => e.id));
  for (const [id, ex] of Object.entries(EXERCISES)) {
    assert.equal(ex.id, id);
    assert.ok(equipment.has(ex.equipmentId), `${id}: unknown equipment ${ex.equipmentId}`);
    assert.ok(ex.primary.length && ex.cues.length >= 2, `${id}: needs a muscle and cues`);
    for (const alt of Object.values(ex.alt ?? {})) assert.ok(EXERCISES[alt!], `${id}: unknown alt ${alt}`);
    if (ex.type === 'weight_reps' || ex.type === 'weight_time') assert.ok(ex.start.leighton > 0 && ex.start.kini > 0, `${id}: needs starting weights`);
    assert.ok(!/[\u2013\u2014]/.test(ex.name + ex.cues.join('')), `${id}: plain punctuation only`);
  }
  for (const def of [...Object.values(CORE_DAYS), ...Object.values(EXTRA_DAYS)])
    for (const slot of def.slots) for (const id of slot.pool) assert.ok(EXERCISES[id], `${def.kind}/${slot.slot}: unknown ${id}`);
});

test('every week has exactly one push, one pull and one leg day', () => {
  const { state, keys } = weeksAhead(12);
  for (const k of keys) {
    const kinds = weekList(state.weeks[k]).map((d) => d.kind);
    assert.deepEqual(kinds, ['push', 'pull', 'legs']);
    for (const d of weekList(state.weeks[k])) assert.equal(dayItems(d).length, 6);
  }
});

test('no exercise repeats from one week to the next, for either person', () => {
  const { state, keys } = weeksAhead(26);
  for (let i = 1; i < keys.length; i++) {
    for (const kind of CORE_ORDER) {
      for (const pid of PROFILE_IDS) {
        const before = new Set(names(state.weeks[keys[i - 1]].days[kind], pid));
        const again = names(state.weeks[keys[i]].days[kind], pid).filter((id) => before.has(id));
        assert.deepEqual(again, [], `${pid} ${kind} in ${keys[i]} repeats ${again}`);
      }
    }
  }
});

test('the same workout never comes back within half a year', () => {
  const { state, keys } = weeksAhead(26);
  for (const kind of CORE_ORDER) {
    const seen = new Set(keys.map((k) => [...names(state.weeks[k].days[kind])].sort().join()));
    assert.equal(seen.size, keys.length, `${kind}: ${keys.length - seen.size} repeats`);
  }
});

test('main lifts come around often enough to progress on', () => {
  const { state, keys } = weeksAhead(24);
  for (const [kind, slot] of [['push', 'press'], ['pull', 'row'], ['legs', 'squat']] as const) {
    const lastSeen = new Map<string, number>();
    keys.forEach((k, i) => {
      const id = state.weeks[k].days[kind].items[slot].ids.leighton!;
      if (lastSeen.has(id)) assert.ok(i - lastSeen.get(id)! <= 5, `${id} took ${i - lastSeen.get(id)!} weeks to return`);
      lastSeen.set(id, i);
    });
  }
});

test('nothing is doubled up inside a day or across the core days of a week', () => {
  const { state, keys } = weeksAhead(26);
  for (const k of keys) {
    for (const pid of PROFILE_IDS) {
      const ids = CORE_ORDER.flatMap((c) => names(state.weeks[k].days[c], pid));
      assert.equal(new Set(ids).size, ids.length, `${pid} ${k}: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
      for (const c of CORE_ORDER) {
        const fams = names(state.weeks[k].days[c], pid).map((id) => EXERCISES[id].family ?? id);
        assert.equal(new Set(fams).size, fams.length, `${pid} ${k} ${c}: same movement twice (${fams})`);
      }
    }
  }
});

test('both phones build the same week without talking to each other', () => {
  const a = buildWeek(getDefaultAppState(), WEEK);
  const b = buildWeek(structuredClone(getDefaultAppState()), WEEK);
  assert.deepEqual(a, b);
});

test('what was actually done last week counts, even if it was not the plan', () => {
  let s = getDefaultAppState();
  const lastWeek = addWeeks(WEEK, -1);
  const only = (id: string) => ({
    id: `x-${id}`, profileId: 'leighton' as const, templateId: '', templateTitle: '', focusTag: '', date: `${lastWeek}T15:00:00.000Z`,
    durationMinutes: 40, wasPartnerMode: false,
    exercises: [{ exerciseId: id, exerciseName: id, category: 'strength', loggingType: 'weight_reps' as const, sets: [{ id: '1', weight: 100, reps: 8, completed: true }] }],
  });
  s = { ...s, history: ['barbell-bench-press', 'db-chest-press', 'chest-supported-tbar-row', 'barbell-back-squat'].map(only) };
  const week = buildWeek(s, WEEK);
  const all = CORE_ORDER.flatMap((c) => names(week.days[c]));
  for (const w of s.history) assert.ok(!all.includes(w.exercises[0].exerciseId), `${w.exercises[0].exerciseId} came straight back`);
});

test('switched-off equipment and disliked exercises stay out of the plan', () => {
  let s = getDefaultAppState();
  s = { ...s, disabledEquipmentIds: ['smith-machine', 'power-rack'] };
  s = A.setPreference(s, 'kini', 'plank', 'disliked');
  s = A.setPreference(s, 'leighton', 'bench-dip', 'disliked');
  const { state, keys } = weeksAhead(20, s);
  for (const k of keys) {
    for (const c of CORE_ORDER) {
      for (const pid of PROFILE_IDS) {
        for (const id of names(state.weeks[k].days[c], pid)) assert.ok(!['smith-machine', 'power-rack'].includes(EXERCISES[id].equipmentId), `${k}: ${id}`);
      }
      assert.ok(!names(state.weeks[k].days[c], 'kini').includes('plank'));
      assert.ok(!names(state.weeks[k].days[c], 'leighton').includes('bench-dip'));
    }
  }
});

test('turning equipment off mid-week replaces it in days nobody has started', () => {
  const now = weekKeyOf();
  let s = A.ensureWeek(getDefaultAppState(), now);
  const cable = () => weekList(s.weeks[now]).flatMap((d) => dayItems(d).flatMap(idsOf)).filter((id) => EXERCISES[id].equipmentId === 'cable-tower');
  const started = 'push';
  s = A.startLog(s, now, started, 'leighton');
  const before = names(s.weeks[now].days[started]);
  s = A.toggleEquipment(s, 'cable-tower');
  assert.deepEqual(names(s.weeks[now].days[started]), before, 'a day in progress is left alone');
  const left = ['pull', 'legs'].flatMap((c) => names(s.weeks[now].days[c]).concat(names(s.weeks[now].days[c], 'kini'))).filter((id) => EXERCISES[id].equipmentId === 'cable-tower');
  assert.deepEqual(left, []);
  assert.ok(cable().every((id) => before.includes(id) || names(s.weeks[now].days[started], 'kini').includes(id)));
});

test('shuffle changes every exercise and keeps ones already logged', () => {
  let s = A.ensureWeek(getDefaultAppState(), WEEK);
  const before = s.weeks[WEEK].days.push;
  const once = A.shuffleDay(s, WEEK, 'push').weeks[WEEK].days.push;
  assert.deepEqual(names(once).filter((id) => names(before).includes(id)), []);
  s = A.startLog(s, WEEK, 'push', 'leighton', TUESDAY);
  const key = A.logKey(WEEK, 'push', 'leighton');
  s = A.toggleSet(s, key, 'press', '1', true);
  s = A.shuffleDay(s, WEEK, 'push');
  const after = s.weeks[WEEK].days.push;
  assert.equal(after.items.press.ids.leighton, before.items.press.ids.leighton);
  assert.notEqual(after.items.triceps.ids.leighton, before.items.triceps.ids.leighton);
  assert.equal(s.logs[key].sets.press.find((r) => r.id === '1')!.done, true);
  assert.equal(s.logs[key].sets.triceps.length > 0, true);
});

test('weekday sessions stop at 16 sets, weekends get the full plan', () => {
  const { state, keys } = weeksAhead(8);
  for (const k of keys) {
    for (const c of CORE_ORDER) {
      const day = state.weeks[k].days[c];
      const sum = (d: Date, limit: number) => [...setCounts(day, 'leighton', d, limit).values()].reduce((a, b) => a + b, 0);
      assert.equal(sum(TUESDAY, 16), 16);
      assert.equal(sum(SATURDAY, 16), 19);
      assert.equal(sum(TUESDAY, 0), 19);
      const main = dayItems(day).find((it) => it.main)!;
      assert.equal(setCounts(day, 'leighton', TUESDAY, 16).get(main.k), 4, 'the main lift keeps its sets');
      const minutes = estimateMinutes(day, 'leighton', setCounts(day, 'leighton', TUESDAY, 16), allExercises({}));
      assert.ok(minutes >= 30 && minutes <= 55, `${c}: ${minutes} min`);
    }
  }
});

test('every preset can be added, for one person or both, and avoids what the week already has', () => {
  for (const kind of EXTRA_ORDER) {
    let s = A.ensureWeek(getDefaultAppState(), WEEK);
    const core = new Set(CORE_ORDER.flatMap((c) => names(s.weeks[WEEK].days[c])));
    const r = A.addPreset(s, WEEK, kind, 'both');
    s = r.state;
    const day = s.weeks[WEEK].days[r.dayId];
    assert.equal(weekList(s.weeks[WEEK]).length, 4);
    assert.equal(dayItems(day).length, EXTRA_DAYS[kind].slots.length, kind);
    const overlap = names(day).filter((id) => core.has(id));
    // Pools of one or two can overlap; most of the day must be new.
    assert.ok(overlap.length <= 1, `${kind} repeats ${overlap}`);
    const solo = A.addPreset(A.ensureWeek(getDefaultAppState(), WEEK), WEEK, kind, 'kini');
    assert.deepEqual(itemsFor(solo.state.weeks[WEEK].days[solo.dayId], 'leighton'), []);
  }
});

test('an extra set to repeat shows up in every following week until it is stopped', () => {
  let s = A.ensureWeek(getDefaultAppState(), WEEK);
  const r = A.addPreset(s, WEEK, 'run', 'kini', true);
  s = A.ensureWeek(r.state, addWeeks(WEEK, 1));
  const next = weekList(s.weeks[addWeeks(WEEK, 1)]);
  assert.deepEqual(next.map((d) => d.kind), ['push', 'pull', 'legs', 'run']);
  assert.equal(next[3].who, 'kini');
  s = A.stopRepeating(s, next[3].every!);
  s = A.ensureWeek(s, addWeeks(WEEK, 2));
  assert.equal(weekList(s.weeks[addWeeks(WEEK, 2)]).length, 3);
});

test('custom days keep exactly what was chosen', () => {
  const all = allExercises({});
  const items = ['hip-thrust', 'cable-curl', 'plank'].map((id, i) => A.itemFor(all, id, (i + 1) * 10, 'both'));
  const r = A.addCustom(A.ensureWeek(getDefaultAppState(), WEEK), WEEK, 'Travel day', items, 'both');
  const day = r.state.weeks[WEEK].days[r.dayId];
  assert.equal(day.title, 'Travel day');
  assert.deepEqual(names(day), ['hip-thrust', 'cable-curl', 'plank']);
  assert.equal([...setCounts(day, 'leighton', TUESDAY, 4).values()].reduce((a, b) => a + b), 9, 'the weekday limit does not touch custom days');
});

test('suggested extras fill the gaps in the week', () => {
  const s = A.ensureWeek(getDefaultAppState(), WEEK);
  const list = suggestExtras(s, WEEK, plannedSets(s, WEEK, 'leighton'));
  assert.ok(list.slice(0, 3).some((x) => x.reason), 'top picks say why');
  const withRun = A.addPreset(s, WEEK, 'run', 'both').state;
  assert.ok(!suggestExtras(withRun, WEEK, plannedSets(withRun, WEEK, 'leighton')).some((x) => x.kind === 'run'));
});

test('swap and remove can be for one person or both', () => {
  let s = A.ensureWeek(getDefaultAppState(), WEEK);
  s = A.swapExercise(s, WEEK, 'pull', 'biceps', 'kini', 'hammer-curl', 'kini');
  assert.equal(s.weeks[WEEK].days.pull.items.biceps.ids.kini, 'hammer-curl');
  assert.notEqual(s.weeks[WEEK].days.pull.items.biceps.ids.leighton, undefined);
  s = A.swapExercise(s, WEEK, 'pull', 'biceps', 'both', 'machine-curl', 'leighton');
  assert.deepEqual(s.weeks[WEEK].days.pull.items.biceps.ids, { leighton: 'machine-curl', kini: 'machine-curl' });
  s = A.removeExercise(s, WEEK, 'pull', 'biceps', 'leighton', 'leighton');
  assert.deepEqual(s.weeks[WEEK].days.pull.items.biceps.ids, { kini: 'machine-curl' });
  s = A.removeExercise(s, WEEK, 'pull', 'biceps', 'kini', 'kini');
  assert.equal(s.weeks[WEEK].days.pull.items.biceps, undefined);
});

test('reordering and supersets', () => {
  let s = A.ensureWeek(getDefaultAppState(), WEEK);
  const order = () => dayItems(s.weeks[WEEK].days.push).map((it) => it.k);
  const [a, b] = order();
  s = A.moveExercise(s, WEEK, 'push', a, 1);
  assert.deepEqual(order().slice(0, 2), [b, a]);
  s = A.toggleSuperset(s, WEEK, 'push', 'triceps');
  assert.equal(s.weeks[WEEK].days.push.items.triceps.ss, 'A');
  assert.equal(s.weeks[WEEK].days.push.items.abs.ss, 'A');
  s = A.toggleSuperset(s, WEEK, 'push', 'triceps');
  assert.equal(s.weeks[WEEK].days.push.items.triceps.ss, undefined);
  assert.equal(s.weeks[WEEK].days.push.items.abs.ss, undefined, 'a group of one is no group');
});

test('upkeep builds the week, drops old plans and closes workouts nobody finished', () => {
  let s = A.ensureWeek(getDefaultAppState(), addWeeks(WEEK, -12));
  s = A.ensureWeek(s, WEEK);
  s = A.startLog(s, WEEK, 'push', 'leighton', new Date(2026, 11, 21, 7));
  s = A.toggleSet(s, A.logKey(WEEK, 'push', 'leighton'), 'press', '1', true);
  s = A.startLog(s, WEEK, 'pull', 'kini', new Date(2026, 11, 21, 7));
  const r = upkeep(s, new Date(2026, 11, 22, 9));
  assert.equal(r.closed.length, 1, 'the one with sets is saved');
  assert.equal(r.state.history[0].durationMinutes, 60, 'and not as a 26 hour workout');
  assert.deepEqual(r.state.logs, {}, 'the empty one is dropped');
  assert.equal(r.state.weeks[addWeeks(WEEK, -12)], undefined);
  assert.equal(upkeep(r.state, new Date(2026, 11, 22, 9)).state, r.state, 'nothing left to do');
});

test('weeks start on Monday and count up by one', () => {
  assert.equal(weekKeyOf(new Date(2026, 11, 20, 23, 59)), '2026-12-14');
  assert.equal(weekKeyOf(new Date(2026, 11, 21, 0, 1)), '2026-12-21');
  assert.equal(weekKeyOf(new Date(2027, 0, 3, 12)), '2026-12-28');
  assert.equal(weekIndex('2026-12-28') - weekIndex('2026-12-21'), 1);
  assert.equal(addWeeks('2026-10-26', 1), '2026-11-02', 'across the clock change');
});
