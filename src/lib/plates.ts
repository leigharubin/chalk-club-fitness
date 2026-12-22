import type { Exercise } from '../types';

export const PLATES = [45, 35, 25, 10, 5, 2.5] as const;

/** Weight of the bar itself. Smith and sled numbers are plates only, so their "bar" is 0. */
export const barWeight = (ex: Exercise): number => (ex.load === 'barbell' ? 45 : 0);

/** Plates for each side, heaviest first, plus anything that cannot be loaded exactly. */
export function platesPerSide(total: number, bar: number): { plates: number[]; left: number } {
  let side = Math.max(0, (total - bar) / 2);
  const plates: number[] = [];
  for (const p of PLATES) {
    while (side >= p - 1e-9) {
      plates.push(p);
      side -= p;
    }
  }
  return { plates, left: Math.round(side * 2 * 100) / 100 };
}

/** Ramp-up sets before a heavy lift: light and fast to nearly there. */
export function warmupSets(ex: Exercise, work: number): { w: number; r: number }[] {
  const bar = barWeight(ex);
  const round = (w: number) => Math.max(bar || ex.inc || 5, Math.round(w / 5) * 5);
  const steps: [number, number][] = [
    [0.45, 10],
    [0.65, 5],
    [0.85, 3],
  ];
  const out: { w: number; r: number }[] = [];
  for (const [pct, r] of steps) {
    const w = round(work * pct);
    if (w < work && w !== out[out.length - 1]?.w) out.push({ w, r });
  }
  return out;
}
