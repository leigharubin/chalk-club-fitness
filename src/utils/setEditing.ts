import type { LoggedSet } from '../types';

export type SetEditableField = 'weight' | 'reps' | 'distanceMiles' | 'paceNote';

/** Fields whose edits cascade to the later, not-yet-completed sets of the same exercise. */
const CASCADING_FIELDS: ReadonlySet<SetEditableField> = new Set(['weight', 'reps']);

/**
 * Updates one set's field. For weight / reps, every LATER set that is not yet
 * completed receives the same value. Earlier sets and completed sets are never touched.
 */
export function applySetFieldChange(
  sets: LoggedSet[],
  setId: string,
  field: SetEditableField,
  value: number | string
): LoggedSet[] {
  const editedIdx = sets.findIndex((s) => s.id === setId);
  if (editedIdx === -1) return sets;
  const cascade = CASCADING_FIELDS.has(field);
  return sets.map((s, idx) => {
    if (idx === editedIdx) return { ...s, [field]: value };
    if (cascade && idx > editedIdx && !s.completed) return { ...s, [field]: value };
    return s;
  });
}

export interface RemovedSetInfo {
  sets: LoggedSet[];
  removed: LoggedSet;
  index: number;
}

/**
 * Removes a set (completed or not). Refuses to remove the last remaining set of an
 * exercise (returns null), since an exercise with zero sets has no clean UI.
 */
export function removeSet(sets: LoggedSet[], setId: string): RemovedSetInfo | null {
  if (sets.length <= 1) return null;
  const index = sets.findIndex((s) => s.id === setId);
  if (index === -1) return null;
  return {
    sets: [...sets.slice(0, index), ...sets.slice(index + 1)],
    removed: sets[index],
    index,
  };
}

/** Re-inserts a previously removed set at its original position (clamped to current length). */
export function restoreSet(sets: LoggedSet[], set: LoggedSet, index: number): LoggedSet[] {
  if (sets.some((s) => s.id === set.id)) return sets;
  const at = Math.max(0, Math.min(index, sets.length));
  return [...sets.slice(0, at), set, ...sets.slice(at)];
}

/**
 * Sanitizes raw text typed into a numeric set field.
 * - strips anything that isn't a digit (or a single '.', when decimals are allowed)
 * - drops redundant leading zeros ("08" -> "8", but keeps "0.5")
 * Returns the cleaned draft text plus its numeric value (empty -> 0).
 */
export function sanitizeNumericInput(
  raw: string,
  allowDecimal: boolean
): { text: string; value: number } {
  let text = raw.replace(',', '.').replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');
  if (allowDecimal) {
    const firstDot = text.indexOf('.');
    if (firstDot !== -1) {
      text = text.slice(0, firstDot + 1) + text.slice(firstDot + 1).replace(/\./g, '');
    }
    if (text.startsWith('.')) text = `0${text}`;
  }
  // Remove leading zeros that precede another digit ("007" -> "7", "0.5" stays)
  text = text.replace(/^0+(?=\d)/, '');
  const value = text === '' ? 0 : Number(text.endsWith('.') ? text.slice(0, -1) : text);
  return { text, value: Number.isFinite(value) ? value : 0 };
}

/** Text shown in a numeric set field when it isn't being edited (0 shows as empty + placeholder). */
export function formatNumericDisplay(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value) || value === 0) return '';
  return String(value);
}
