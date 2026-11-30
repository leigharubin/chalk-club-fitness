// Run: node --experimental-strip-types scripts/test-set-editing.ts
import assert from 'node:assert/strict';
import {
  applySetFieldChange,
  formatNumericDisplay,
  removeSet,
  restoreSet,
  sanitizeNumericInput,
} from '../src/utils/setEditing.ts';

type S = { id: string; weight: number; reps: number; completed: boolean; distanceMiles?: number };
const mk = (id: string, weight: number, reps: number, completed = false): S => ({ id, weight, reps, completed });

// --- leading zero / numeric input ---
assert.equal(formatNumericDisplay(0), '');
assert.equal(formatNumericDisplay(undefined), '');
assert.equal(formatNumericDisplay(2.5), '2.5');
assert.deepEqual(sanitizeNumericInput('08', false), { text: '8', value: 8 });
assert.deepEqual(sanitizeNumericInput('0', false), { text: '0', value: 0 });
assert.deepEqual(sanitizeNumericInput('', false), { text: '', value: 0 });
assert.deepEqual(sanitizeNumericInput('2.', true), { text: '2.', value: 2 });
assert.deepEqual(sanitizeNumericInput('2.5', true), { text: '2.5', value: 2.5 });
assert.deepEqual(sanitizeNumericInput('0.5', true), { text: '0.5', value: 0.5 });
assert.deepEqual(sanitizeNumericInput('.5', true), { text: '0.5', value: 0.5 });
assert.deepEqual(sanitizeNumericInput('2,5', true), { text: '2.5', value: 2.5 });
assert.deepEqual(sanitizeNumericInput('1.2.3', true), { text: '1.23', value: 1.23 });
assert.deepEqual(sanitizeNumericInput('12.5', false), { text: '125', value: 125 });
assert.deepEqual(sanitizeNumericInput('-5e', true), { text: '5', value: 5 });
assert.deepEqual(sanitizeNumericInput('007.5', true), { text: '7.5', value: 7.5 });

// --- cascade to later uncompleted sets ---
const base = [mk('a', 100, 8, true), mk('b', 100, 8), mk('c', 100, 8, true), mk('d', 100, 8), mk('e', 100, 8)];
let out = applySetFieldChange(base as any, 'b', 'weight', 110) as S[];
assert.deepEqual(out.map((s) => s.weight), [100, 110, 100, 110, 110], 'later uncompleted get weight; completed + earlier untouched');
assert.deepEqual(out.map((s) => s.reps), [8, 8, 8, 8, 8]);
out = applySetFieldChange(base as any, 'd', 'reps', 10) as S[];
assert.deepEqual(out.map((s) => s.reps), [8, 8, 8, 10, 10], 'earlier sets untouched');
out = applySetFieldChange(base as any, 'a', 'reps', 6) as S[];
assert.deepEqual(out.map((s) => s.reps), [6, 6, 8, 6, 6], 'editing a completed set cascades only to later uncompleted');
out = applySetFieldChange(base as any, 'e', 'weight', 120) as S[];
assert.deepEqual(out.map((s) => s.weight), [100, 100, 100, 100, 120], 'last set: nothing after it');
out = applySetFieldChange(base as any, 'b', 'distanceMiles', 2) as S[];
assert.deepEqual(out.map((s) => s.distanceMiles), [undefined, 2, undefined, undefined, undefined], 'distance does not cascade');
assert.equal(applySetFieldChange(base as any, 'zzz', 'weight', 1), base, 'unknown id is a no-op');
assert.equal(base[1].weight, 100, 'input not mutated');

// partner mode isolation: the handler only replaces setsByProfile[profileId]
const setsByProfile = { leighton: base, kini: base.map((s) => ({ ...s, id: 'k' + s.id })) };
const next = { ...setsByProfile, leighton: applySetFieldChange(setsByProfile.leighton as any, 'b', 'weight', 135) };
assert.equal(next.kini, setsByProfile.kini, 'other person untouched');

// --- delete / undo ---
const r = removeSet(base as any, 'c')!;
assert.deepEqual(r.sets.map((s) => s.id), ['a', 'b', 'd', 'e']);
assert.equal(r.index, 2);
assert.equal(r.removed.id, 'c');
assert.equal(r.removed.completed, true, 'completed sets can be deleted');
assert.deepEqual(restoreSet(r.sets, r.removed, r.index).map((s) => s.id), ['a', 'b', 'c', 'd', 'e']);
assert.deepEqual(restoreSet([mk('a', 1, 1)] as any, r.removed, 9).map((s) => s.id), ['a', 'c'], 'clamped');
const twice = restoreSet(restoreSet(r.sets, r.removed, r.index), r.removed, r.index);
assert.equal(twice.length, 5, 'restore is idempotent');
assert.equal(removeSet([mk('only', 1, 1)] as any, 'only'), null, 'cannot delete last set');
assert.equal(removeSet(base as any, 'nope'), null);
let shrinking: any = base;
for (const id of ['a', 'b', 'c', 'd']) shrinking = removeSet(shrinking, id)!.sets;
assert.deepEqual(shrinking.map((s: S) => s.id), ['e']);
assert.equal(removeSet(shrinking, 'e'), null);

console.log('set-editing: all assertions passed');
