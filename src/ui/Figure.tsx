import React, { useMemo } from 'react';
import { FIGURE, FIGURE_VIEW, type FigureSide } from '../data/figure';
import { bestSide, MUSCLE_GROUP, MUSCLE_SHAPES, type Muscle, type MuscleGroup } from '../data/muscles';
import type { FigureId } from '../types';

/** How strongly each outline shape is lit, 1 to 3. */
type Levels = Record<string, number>;

export function levelsFor(side: FigureSide, primary: Iterable<Muscle>, secondary: Iterable<Muscle> = []): Levels {
  const out: Levels = {};
  const mark = (m: Muscle, level: number) => {
    for (const shape of MUSCLE_SHAPES[m][side] ?? []) out[shape] = Math.max(out[shape] ?? 0, level);
  };
  for (const m of secondary) mark(m, 1);
  for (const m of primary) mark(m, 3);
  return out;
}

const SHAPE_GROUP: Record<FigureSide, Record<string, MuscleGroup>> = { front: {}, back: {} };
for (const [m, sides] of Object.entries(MUSCLE_SHAPES)) {
  for (const side of ['front', 'back'] as const) {
    for (const shape of sides[side] ?? []) SHAPE_GROUP[side][shape] ??= MUSCLE_GROUP[m as Muscle];
  }
}

/** Levels from a value per muscle group, such as sets this week. */
export function levelsFromGroups(side: FigureSide, level: (g: MuscleGroup) => number): Levels {
  return Object.fromEntries(Object.entries(SHAPE_GROUP[side]).map(([shape, g]) => [shape, level(g)]));
}

/** One side of the body. The visible heads, hands and feet never light up. */
export const Figure: React.FC<{ figure: FigureId; side: FigureSide; levels: Levels; label?: string; lit?: boolean }> = React.memo(
  ({ figure, side, levels, label, lit }) => {
    const parts = FIGURE[figure][side];
    let i = 0;
    return (
      <svg className={`figure${lit ? ' lit' : ''}`} viewBox={FIGURE_VIEW[figure][side].join(' ')} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {Object.entries(parts).map(([shape, d]) => {
          const level = shape === 'rest' ? 0 : Math.min(3, levels[shape] ?? 0);
          return (
            <path
              key={shape}
              d={d}
              className={shape === 'rest' ? 'rest' : level ? `hit-${level}` : undefined}
              style={lit && level ? ({ '--i': i++ } as React.CSSProperties) : undefined}
            />
          );
        })}
      </svg>
    );
  }
);

/** Front and back together. */
export const BodyMap: React.FC<{ figure: FigureId; primary: Iterable<Muscle>; secondary?: Iterable<Muscle>; label?: string; lit?: boolean }> = ({
  figure,
  primary,
  secondary = [],
  label,
  lit,
}) => {
  const p = [...primary];
  const s = [...secondary];
  return (
    <>
      <Figure figure={figure} side="front" levels={levelsFor('front', p, s)} label={label} lit={lit} />
      <Figure figure={figure} side="back" levels={levelsFor('back', p, s)} lit={lit} />
    </>
  );
};

/** The single side that shows a set of muscles best, for small spots. */
export const MiniFigure: React.FC<{ figure: FigureId; muscles: Muscle[] }> = ({ figure, muscles }) => {
  const side = useMemo(() => {
    const back = muscles.filter((m) => bestSide(m) === 'back').length;
    return back > muscles.length / 2 ? 'back' : 'front';
  }, [muscles]);
  const levels = useMemo(() => levelsFor(side, muscles), [side, muscles]);
  return <Figure figure={figure} side={side} levels={levels} />;
};
