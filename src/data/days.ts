import type { CoreDay, DayKind, ExtraDay } from '../types';
import type { Muscle } from './muscles';

/** One place in a workout. Each week the planner fills it with a different exercise from its pool. */
export interface SlotDef {
  slot: string;
  pool: string[];
  sets: number;
  reps: [number, number];
  rest?: number;
  main?: boolean;
  ss?: string;
  /** Custom exercises that train these muscles join the pool. */
  custom?: Muscle[];
}

export interface GuideStep {
  title: string;
  time: string;
  cue: string;
}

export interface DayDef {
  kind: DayKind;
  title: string;
  /** What it trains, in plain words. */
  muscles: string;
  /** Muscles lit on the figure. */
  show: Muscle[];
  slots: SlotDef[];
  warmup: GuideStep[];
  cooldown: GuideStep[];
}

const SHOULDER_PRESS = [
  'seated-db-shoulder-press',
  'machine-shoulder-press',
  'barbell-overhead-press',
  'arnold-press',
  'standing-db-overhead-press',
];
const SIDE_DELT = ['db-lateral-raises', 'cable-lateral-raise', 'cable-upright-row', 'lean-away-lateral-raise'];
const TRICEPS = [
  'cable-tricep-pushdown',
  'overhead-cable-extension',
  'skull-crusher',
  'straight-bar-pushdown',
  'db-overhead-extension',
  'close-grip-bench',
  'tricep-kickback',
  'bench-dip',
];
const BICEPS = [
  'db-bicep-curls',
  'hammer-curl',
  'cable-curl',
  'incline-db-curl',
  'barbell-curl',
  'preacher-curl',
  'machine-curl',
];
const VERTICAL = ['lat-pulldown', 'assisted-pullup-dip', 'neutral-grip-pulldown', 'plate-loaded-high-row', 'pull-up'];
const REAR_DELT = ['cable-face-pulls', 'reverse-pec-deck', 'rear-delt-raise', 'cable-rear-delt-fly'];
const ABS = ['hoist-ab-crunch', 'weighted-cable-crunch', 'decline-weighted-crunch', 'weighted-dead-bugs', 'plank'];
const LOWER_ABS = [
  'hanging-knee-raises',
  'reverse-crunch',
  'hanging-leg-raise',
  'db-plank-pull-throughs',
  'bicycle-crunch',
  'hollow-hold',
];
const ROTATION = [
  'cable-golf-chops',
  'cable-pallof-press',
  'med-ball-rotational-slam',
  'side-plank',
  'low-to-high-cable-lift',
  'db-suitcase-carry',
  'russian-twist',
];
const SINGLE_LEG = [
  'db-bulgarian-split-squat',
  'db-walking-lunges',
  'db-step-up',
  'alternating-reverse-lunges',
  'single-leg-rdl',
  'goblet-cossack-squat',
];
const LEG_ISO = [
  'seated-leg-curl',
  'leg-extension-machine',
  'cable-glute-kickback',
  'back-extension-45',
  'cable-pull-through',
  'cable-hip-abduction',
];
const CALVES = [
  'standing-calf-raise',
  'leg-press-calf-raise',
  'smith-calf-raise',
  'seated-calf-raise',
  'single-leg-calf-raise',
];

const UPPER_WARMUP: GuideStep[] = [
  { title: 'Band pull-aparts', time: '15 reps', cue: 'Squeeze your shoulder blades, arms straight.' },
  { title: 'Open book rotations', time: '6 each side', cue: 'On your side, open your top arm to the floor.' },
  { title: 'Two light sets of your first lift', time: '10 and 5 reps', cue: 'About half, then three quarters of your working weight.' },
];
const LOWER_WARMUP: GuideStep[] = [
  { title: '90/90 hip switches', time: '10 reps', cue: 'Sit tall and rotate your knees side to side.' },
  { title: 'Glute bridges', time: '12 reps', cue: 'Pause for two seconds at the top.' },
  { title: 'Two light sets of your first lift', time: '10 and 5 reps', cue: 'About half, then three quarters of your working weight.' },
];
const UPPER_COOLDOWN: GuideStep[] = [
  { title: 'Chest opener on a rack', time: '45 sec each side', cue: 'Forearm on the upright, turn away.' },
  { title: "Child's pose with side reach", time: '60 sec', cue: 'Walk your hands to each side.' },
];
const LOWER_COOLDOWN: GuideStep[] = [
  { title: 'Figure four stretch', time: '60 sec each side', cue: 'Ankle over knee, pull your thigh in.' },
  { title: 'Half-kneeling hip flexor stretch', time: '60 sec each side', cue: 'Tuck your tailbone, squeeze the back glute.' },
];

export const CORE_DAYS: Record<CoreDay, DayDef> = {
  push: {
    kind: 'push',
    title: 'Push',
    muscles: 'Chest, shoulders, triceps',
    show: ['chest', 'front-delts', 'side-delts', 'triceps'],
    slots: [
      { slot: 'press', pool: ['barbell-bench-press', 'incline-barbell-press', 'db-chest-press'], sets: 4, reps: [6, 8], main: true },
      { slot: 'shoulder', pool: SHOULDER_PRESS, sets: 3, reps: [8, 10] },
      {
        slot: 'chest',
        pool: [
          'incline-db-press',
          'cybex-pec-deck',
          'machine-chest-press',
          'cable-fly',
          'smith-incline-press',
          'assisted-dip',
          'cable-chest-press',
          'incline-db-fly',
          'incline-pushups',
        ],
        sets: 3,
        reps: [10, 12],
        custom: ['chest'],
      },
      { slot: 'side-delt', pool: SIDE_DELT, sets: 3, reps: [12, 15], custom: ['side-delts', 'front-delts'] },
      { slot: 'triceps', pool: TRICEPS, sets: 3, reps: [10, 12], custom: ['triceps'] },
      { slot: 'abs', pool: ABS, sets: 3, reps: [12, 15], custom: ['abs'] },
    ],
    warmup: UPPER_WARMUP,
    cooldown: UPPER_COOLDOWN,
  },
  pull: {
    kind: 'pull',
    title: 'Pull',
    muscles: 'Back, rear shoulders, biceps',
    show: ['lats', 'upper-back', 'rear-delts', 'biceps'],
    slots: [
      { slot: 'row', pool: ['chest-supported-tbar-row', 'barbell-row', 'seated-cable-row', 'machine-row'], sets: 4, reps: [8, 10], main: true },
      { slot: 'vertical', pool: VERTICAL, sets: 3, reps: [8, 10] },
      {
        slot: 'back',
        pool: ['single-arm-db-row', 'straight-arm-pulldown', 'chest-supported-db-row', 'single-arm-lat-pulldown', 'db-bent-over-row', 'trx-row'],
        sets: 3,
        reps: [10, 12],
        custom: ['lats', 'upper-back'],
      },
      { slot: 'rear-delt', pool: REAR_DELT, sets: 3, reps: [12, 15], custom: ['rear-delts'] },
      { slot: 'biceps', pool: BICEPS, sets: 3, reps: [10, 12], custom: ['biceps'] },
      { slot: 'rotation', pool: ROTATION, sets: 3, reps: [10, 12], custom: ['obliques'] },
    ],
    warmup: UPPER_WARMUP,
    cooldown: UPPER_COOLDOWN,
  },
  legs: {
    kind: 'legs',
    title: 'Legs',
    muscles: 'Quads, glutes, hamstrings, calves',
    show: ['quads', 'glutes', 'hamstrings', 'calves', 'adductors'],
    slots: [
      { slot: 'squat', pool: ['barbell-back-squat', 'leg-press-45', 'front-squat', 'smith-squat'], sets: 4, reps: [6, 8], main: true },
      { slot: 'hinge', pool: ['barbell-rdl', 'smith-hip-thrust', 'trap-bar-deadlift', 'db-rdl', 'hip-thrust'], sets: 3, reps: [8, 10] },
      { slot: 'single-leg', pool: SINGLE_LEG, sets: 3, reps: [8, 10] },
      { slot: 'leg-iso', pool: LEG_ISO, sets: 3, reps: [12, 15], custom: ['quads', 'hamstrings', 'glutes'] },
      { slot: 'calves', pool: CALVES, sets: 3, reps: [12, 15], custom: ['calves'] },
      { slot: 'lower-abs', pool: LOWER_ABS, sets: 3, reps: [10, 12] },
    ],
    warmup: LOWER_WARMUP,
    cooldown: LOWER_COOLDOWN,
  },
};

export const EXTRA_DAYS: Record<Exclude<ExtraDay, 'custom'>, DayDef> = {
  full: {
    kind: 'full',
    title: 'Full body',
    muscles: 'One move for everything, quick stations',
    show: ['quads', 'chest', 'lats', 'hamstrings', 'glutes', 'front-delts'],
    slots: [
      { slot: 'squat', pool: ['db-goblet-squat', 'leg-press-45', 'smith-squat'], sets: 3, reps: [10, 12], main: true },
      { slot: 'press', pool: ['db-chest-press', 'machine-chest-press', 'incline-db-press', 'incline-pushups'], sets: 3, reps: [10, 12] },
      { slot: 'pull', pool: ['lat-pulldown', 'seated-cable-row', 'single-arm-db-row', 'neutral-grip-pulldown', 'machine-row'], sets: 3, reps: [10, 12] },
      { slot: 'hinge', pool: ['db-rdl', 'hip-thrust', 'kb-deadlift', 'kb-swing'], sets: 3, reps: [10, 12] },
      { slot: 'rotation', pool: ROTATION, sets: 2, reps: [10, 12] },
    ],
    warmup: LOWER_WARMUP,
    cooldown: LOWER_COOLDOWN,
  },
  upper: {
    kind: 'upper',
    title: 'Upper body',
    muscles: 'Chest, back, shoulders, arms',
    show: ['chest', 'lats', 'upper-back', 'front-delts', 'side-delts', 'biceps', 'triceps'],
    slots: [
      { slot: 'press', pool: ['incline-db-press', 'machine-chest-press', 'db-chest-press', 'smith-incline-press'], sets: 3, reps: [8, 10], main: true },
      { slot: 'row', pool: ['seated-cable-row', 'machine-row', 'single-arm-db-row', 'chest-supported-db-row'], sets: 3, reps: [8, 10], main: true },
      { slot: 'shoulder', pool: SHOULDER_PRESS, sets: 3, reps: [10, 12] },
      { slot: 'vertical', pool: VERTICAL, sets: 3, reps: [10, 12] },
      { slot: 'biceps', pool: BICEPS, sets: 2, reps: [10, 12], ss: 'A' },
      { slot: 'triceps', pool: TRICEPS, sets: 2, reps: [10, 12], ss: 'A' },
    ],
    warmup: UPPER_WARMUP,
    cooldown: UPPER_COOLDOWN,
  },
  lower: {
    kind: 'lower',
    title: 'Lower body',
    muscles: 'Quads, glutes, hamstrings',
    show: ['quads', 'glutes', 'hamstrings', 'calves'],
    slots: [
      { slot: 'squat', pool: ['leg-press-45', 'db-goblet-squat', 'smith-squat'], sets: 3, reps: [10, 12], main: true },
      { slot: 'hinge', pool: ['db-rdl', 'hip-thrust', 'smith-hip-thrust', 'kb-deadlift'], sets: 3, reps: [10, 12], main: true },
      { slot: 'single-leg', pool: SINGLE_LEG, sets: 3, reps: [10, 12] },
      { slot: 'leg-iso', pool: LEG_ISO, sets: 3, reps: [12, 15] },
      { slot: 'calves', pool: CALVES, sets: 3, reps: [12, 15] },
    ],
    warmup: LOWER_WARMUP,
    cooldown: LOWER_COOLDOWN,
  },
  arms: {
    kind: 'arms',
    title: 'Arms and shoulders',
    muscles: 'Biceps, triceps, side and rear shoulders',
    show: ['biceps', 'triceps', 'side-delts', 'rear-delts', 'forearms'],
    slots: [
      { slot: 'shoulder', pool: SHOULDER_PRESS, sets: 3, reps: [8, 10], main: true },
      { slot: 'biceps-a', pool: BICEPS, sets: 3, reps: [10, 12], ss: 'A' },
      { slot: 'triceps-a', pool: TRICEPS, sets: 3, reps: [10, 12], ss: 'A' },
      { slot: 'biceps-b', pool: BICEPS, sets: 2, reps: [12, 15], ss: 'B' },
      { slot: 'triceps-b', pool: TRICEPS, sets: 2, reps: [12, 15], ss: 'B' },
      { slot: 'side-delt', pool: SIDE_DELT, sets: 3, reps: [12, 15] },
    ],
    warmup: UPPER_WARMUP,
    cooldown: UPPER_COOLDOWN,
  },
  glutes: {
    kind: 'glutes',
    title: 'Glutes and hamstrings',
    muscles: 'Glutes, hamstrings, hips',
    show: ['glutes', 'hamstrings', 'lower-back'],
    slots: [
      { slot: 'thrust', pool: ['smith-hip-thrust', 'hip-thrust', 'glute-bridge'], sets: 4, reps: [8, 10], main: true },
      { slot: 'hinge', pool: ['db-rdl', 'single-leg-rdl', 'cable-pull-through', 'kb-swing'], sets: 3, reps: [10, 12] },
      { slot: 'single-leg', pool: ['db-bulgarian-split-squat', 'db-step-up', 'alternating-reverse-lunges', 'db-walking-lunges'], sets: 3, reps: [10, 12] },
      { slot: 'glute-iso', pool: ['cable-glute-kickback', 'cable-hip-abduction'], sets: 3, reps: [12, 15] },
      { slot: 'ham-iso', pool: ['seated-leg-curl', 'back-extension-45'], sets: 3, reps: [12, 15] },
    ],
    warmup: LOWER_WARMUP,
    cooldown: LOWER_COOLDOWN,
  },
  core: {
    kind: 'core',
    title: 'Core',
    muscles: 'Abs, obliques, lower back',
    show: ['abs', 'obliques', 'lower-back'],
    slots: [
      { slot: 'abs', pool: ABS, sets: 3, reps: [12, 15], main: true },
      { slot: 'rotation', pool: ROTATION, sets: 3, reps: [10, 12] },
      { slot: 'lower-abs', pool: LOWER_ABS, sets: 3, reps: [10, 12] },
      { slot: 'hold', pool: ['plank', 'side-plank', 'hollow-hold', 'cable-pallof-press', 'db-suitcase-carry'], sets: 3, reps: [10, 12] },
      { slot: 'back', pool: ['back-extension-45'], sets: 2, reps: [12, 15] },
    ],
    warmup: [
      { title: 'Cat cow', time: '8 slow reps', cue: 'Move with your breath.' },
      { title: 'Glute bridges', time: '12 reps', cue: 'Pause at the top.' },
    ],
    cooldown: [{ title: "Child's pose with side reach", time: '60 sec', cue: 'Walk your hands to each side.' }],
  },
  golf: {
    kind: 'golf',
    title: 'Golf power',
    muscles: 'Rotation, hips, grip',
    show: ['obliques', 'glutes', 'abs', 'adductors', 'forearms'],
    slots: [
      { slot: 'power', pool: ['med-ball-rotational-slam', 'kb-swing'], sets: 3, reps: [6, 8], main: true },
      { slot: 'rotation', pool: ['cable-golf-chops', 'low-to-high-cable-lift'], sets: 3, reps: [8, 10], main: true },
      { slot: 'hips', pool: ['goblet-cossack-squat', 'single-leg-rdl', 'db-bulgarian-split-squat'], sets: 3, reps: [8, 10] },
      { slot: 'brace', pool: ['cable-pallof-press', 'db-suitcase-carry', 'side-plank'], sets: 3, reps: [10, 12] },
      { slot: 'mobility', pool: ['open-book', 'hip-switch', 'worlds-greatest-stretch'], sets: 2, reps: [30, 45] },
    ],
    warmup: [
      { title: 'Open book rotations', time: '6 each side', cue: 'Follow your hand with your eyes.' },
      { title: '90/90 hip switches', time: '10 reps', cue: 'Sit tall, no hands.' },
      { title: 'Easy practice swings', time: '10 each way', cue: 'Build speed gradually.' },
    ],
    cooldown: LOWER_COOLDOWN,
  },
  circuit: {
    kind: 'circuit',
    title: 'Dumbbell circuit',
    muscles: 'Full body, short rests',
    show: ['quads', 'chest', 'upper-back', 'abs', 'glutes', 'front-delts'],
    slots: [
      { slot: 'thruster', pool: ['db-goblet-squat-press', 'single-arm-db-thruster'], sets: 3, reps: [10, 12], rest: 30, ss: 'A' },
      { slot: 'pull', pool: ['db-renegade-rows', 'trx-row', 'db-bent-over-row'], sets: 3, reps: [10, 12], rest: 30, ss: 'A' },
      { slot: 'legs', pool: ['alternating-reverse-lunges', 'db-walking-lunges', 'kb-swing', 'goblet-cossack-squat'], sets: 3, reps: [10, 12], rest: 30, ss: 'A' },
      { slot: 'push', pool: ['incline-pushups', 'bench-dip'], sets: 3, reps: [10, 12], rest: 30, ss: 'A' },
      { slot: 'core', pool: ['mountain-climber', 'bicycle-crunch', 'russian-twist', 'db-plank-pull-throughs'], sets: 3, reps: [10, 12], rest: 90, ss: 'A' },
    ],
    warmup: [
      { title: 'Bodyweight squats', time: '10 reps', cue: 'Smooth and full depth.' },
      { title: 'Inchworm walkouts', time: '5 reps', cue: 'Walk out to a plank and back.' },
    ],
    cooldown: LOWER_COOLDOWN,
  },
  cardio: {
    kind: 'cardio',
    title: 'Easy cardio',
    muscles: 'Heart and lungs, low impact',
    show: ['quads', 'glutes', 'calves'],
    slots: [
      { slot: 'machine', pool: ['stair-climber', 'elliptical', 'rower', 'incline-walk'], sets: 1, reps: [25, 35], main: true },
      { slot: 'abs', pool: ['plank', 'side-plank', 'hollow-hold'], sets: 2, reps: [30, 45] },
    ],
    warmup: [],
    cooldown: LOWER_COOLDOWN,
  },
  run: {
    kind: 'run',
    title: 'Easy run',
    muscles: '30 to 45 minutes at a pace you can talk through',
    show: ['quads', 'hamstrings', 'calves', 'glutes'],
    slots: [
      { slot: 'run', pool: ['easy-steady-run'], sets: 1, reps: [30, 45], main: true },
      { slot: 'calf', pool: ['calf-stretch'], sets: 1, reps: [45, 60] },
      { slot: 'hip', pool: ['hip-flexor-stretch', 'figure-four'], sets: 1, reps: [45, 60] },
    ],
    warmup: [
      { title: 'Brisk walk', time: '3 min', cue: 'Ease in.' },
      { title: 'Leg swings', time: '10 each way', cue: 'Front to back, then side to side.' },
    ],
    cooldown: [],
  },
  mobility: {
    kind: 'mobility',
    title: 'Mobility and recovery',
    muscles: 'Hips, back, shoulders',
    show: ['adductors', 'glutes', 'upper-back', 'hamstrings'],
    slots: [
      { slot: 'spine', pool: ['cat-cow'], sets: 1, reps: [45, 60] },
      { slot: 'lunge', pool: ['worlds-greatest-stretch'], sets: 2, reps: [30, 45] },
      { slot: 'hip', pool: ['hip-switch', 'deep-squat-hold'], sets: 2, reps: [45, 60] },
      { slot: 'tspine', pool: ['open-book'], sets: 1, reps: [45, 60] },
      { slot: 'glute', pool: ['figure-four'], sets: 1, reps: [45, 60] },
      { slot: 'ham', pool: ['hamstring-stretch', 'hip-flexor-stretch'], sets: 1, reps: [45, 60] },
      { slot: 'upper', pool: ['chest-opener', 'childs-pose'], sets: 1, reps: [45, 60] },
    ],
    warmup: [],
    cooldown: [],
  },
};

export const CORE_ORDER: CoreDay[] = ['push', 'pull', 'legs'];
export const EXTRA_ORDER = Object.keys(EXTRA_DAYS) as Exclude<ExtraDay, 'custom'>[];

export const isCore = (k: DayKind): k is CoreDay => k === 'push' || k === 'pull' || k === 'legs';

export function dayDef(kind: DayKind): DayDef | null {
  if (kind === 'custom') return null;
  return isCore(kind) ? CORE_DAYS[kind] : EXTRA_DAYS[kind];
}
