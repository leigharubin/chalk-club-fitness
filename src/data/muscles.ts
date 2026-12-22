/** Muscle groups used for exercises, the body map and weekly set counts. */
export type Muscle =
  | 'chest'
  | 'lats'
  | 'upper-back'
  | 'traps'
  | 'lower-back'
  | 'front-delts'
  | 'side-delts'
  | 'rear-delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Chest',
  lats: 'Lats',
  'upper-back': 'Upper back',
  traps: 'Traps',
  'lower-back': 'Lower back',
  'front-delts': 'Front shoulders',
  'side-delts': 'Side shoulders',
  'rear-delts': 'Rear shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  obliques: 'Obliques',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  adductors: 'Inner thighs',
  calves: 'Calves',
};

export const MUSCLE_GROUP: Record<Muscle, MuscleGroup> = {
  chest: 'chest',
  lats: 'back',
  'upper-back': 'back',
  traps: 'back',
  'lower-back': 'back',
  'front-delts': 'shoulders',
  'side-delts': 'shoulders',
  'rear-delts': 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'biceps',
  abs: 'core',
  obliques: 'core',
  glutes: 'glutes',
  quads: 'quads',
  hamstrings: 'hamstrings',
  adductors: 'quads',
  calves: 'calves',
};

export const GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
];

export const GROUP_LABEL: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  core: 'Core',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

/** Which outline shapes light up for a muscle, per side of the figure. */
export const MUSCLE_SHAPES: Record<Muscle, { front?: string[]; back?: string[] }> = {
  chest: { front: ['chest'] },
  lats: { back: ['upper-back'] },
  'upper-back': { back: ['upper-back', 'trapezius'] },
  traps: { front: ['trapezius'], back: ['trapezius'] },
  'lower-back': { back: ['lower-back'] },
  'front-delts': { front: ['deltoids'] },
  'side-delts': { front: ['deltoids'], back: ['deltoids'] },
  'rear-delts': { back: ['deltoids'] },
  biceps: { front: ['biceps'] },
  triceps: { front: ['triceps'], back: ['triceps'] },
  forearms: { front: ['forearm'], back: ['forearm'] },
  abs: { front: ['abs'] },
  obliques: { front: ['obliques'] },
  glutes: { back: ['gluteal'] },
  quads: { front: ['quadriceps'] },
  hamstrings: { back: ['hamstring'] },
  adductors: { front: ['adductors'], back: ['adductors'] },
  calves: { front: ['calves'], back: ['calves'] },
};

/** The side of the figure that shows a muscle best. */
export function bestSide(m: Muscle): 'front' | 'back' {
  switch (m) {
    case 'lats':
    case 'upper-back':
    case 'traps':
    case 'lower-back':
    case 'rear-delts':
    case 'triceps':
    case 'glutes':
    case 'hamstrings':
    case 'calves':
      return 'back';
    default:
      return 'front';
  }
}
