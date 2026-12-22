import type { Exercise, LoggingType } from '../types';
import type { Muscle } from './muscles';

/**
 * Exercise library. Ids are permanent: history, preferences and GIF files point at them.
 * Starting weights are first-time suggestions only. After one logged set, history takes over.
 */

type Opts = Partial<
  Pick<Exercise, 'range' | 'family' | 'pair' | 'eachSide' | 'load' | 'assisted' | 'alt' | 'secondary'>
> & { type?: LoggingType; rest?: number; inc?: number };

const E: Record<string, Exercise> = {};

function add(
  id: string,
  name: string,
  equipmentId: string,
  primary: Muscle[],
  start: [leighton: number, kini: number],
  opts: Opts,
  cues: string[]
): void {
  E[id] = {
    id,
    name,
    equipmentId,
    primary,
    secondary: opts.secondary ?? [],
    type: opts.type ?? 'weight_reps',
    rest: opts.rest ?? 75,
    inc: opts.inc ?? 5,
    start: { leighton: start[0], kini: start[1] },
    cues,
    range: opts.range,
    family: opts.family,
    pair: opts.pair,
    eachSide: opts.eachSide,
    load: opts.load,
    assisted: opts.assisted,
    alt: opts.alt,
  };
}

const BW: Opts = { type: 'bodyweight_reps', inc: 0 };
const DB: Opts = { pair: true, inc: 2.5 };

// ===================== Chest =====================
add('barbell-bench-press', 'Bench Press (Barbell)', 'atlantis-benches', ['chest'], [165, 65],
  { secondary: ['front-delts', 'triceps'], rest: 120, load: 'barbell', family: 'flat-press', alt: { kini: 'machine-chest-press' } }, [
    'Eyes under the bar, feet flat, shoulder blades pulled together.',
    'Lower for two seconds to mid-chest, elbows about 45 degrees from your ribs.',
    'Press up and slightly back. No bounce off the chest.',
  ]);
add('incline-barbell-press', 'Incline Bench Press (Barbell)', 'atlantis-benches', ['chest'], [135, 55],
  { secondary: ['front-delts', 'triceps'], rest: 120, load: 'barbell', family: 'incline-press', alt: { kini: 'incline-db-press' } }, [
    'Keep your upper back tight against the incline pad.',
    'Lower the bar to the top of your chest, just below the collarbone.',
    'Press straight up over your shoulders.',
  ]);
add('db-chest-press', 'Bench Press (Dumbbell)', 'dumbbells', ['chest'], [65, 25],
  { ...DB, secondary: ['front-delts', 'triceps'], rest: 90, family: 'flat-press' }, [
    'Start with the dumbbells over your shoulders, palms turned slightly in.',
    'Lower until your elbows dip just below the bench.',
    'Press up and together without clanking them at the top.',
  ]);
add('incline-db-press', 'Incline Bench Press (Dumbbell)', 'dumbbells', ['chest'], [55, 20],
  { ...DB, secondary: ['front-delts', 'triceps'], rest: 90, family: 'incline-press' }, [
    'Set the bench to a low incline, about 30 degrees.',
    'Shoulder blades down and back on the pad.',
    'Lower for two seconds, then press over your upper chest.',
  ]);
add('machine-chest-press', 'Chest Press (Machine)', 'strive-cybex', ['chest'], [135, 50],
  { secondary: ['front-delts', 'triceps'], rest: 90, family: 'flat-press' }, [
    'Set the seat so the handles line up with mid-chest.',
    'Press without locking your elbows hard.',
    'Return slowly until you feel a stretch across the chest.',
  ]);
add('smith-incline-press', 'Incline Press (Smith Machine)', 'smith-machine', ['chest'], [90, 30],
  { secondary: ['front-delts', 'triceps'], rest: 90, load: 'smith', family: 'incline-press' }, [
    'Bench at a low incline, bar path ending at your upper chest.',
    'Unlock the bar, lower under control, pause for a beat.',
    'Press up and re-rack with a wrist turn.',
  ]);
add('cable-chest-press', 'Chest Press (Cable)', 'cable-tower', ['chest'], [45, 20],
  { secondary: ['front-delts', 'triceps', 'abs'], rest: 75, family: 'flat-press' }, [
    'Handles at chest height, one foot forward for balance.',
    'Brace your stomach and press both hands forward.',
    'Let the handles come back until your elbows reach your sides.',
  ]);
add('cybex-pec-deck', 'Chest Fly (Machine)', 'strive-cybex', ['chest'], [110, 45],
  { rest: 60, family: 'fly' }, [
    'Handles at chest height, slight bend in the elbows.',
    'Squeeze your chest to bring the handles together.',
    'Open slowly and stop when you feel a stretch.',
  ]);
add('cable-fly', 'Chest Fly (Cable)', 'cable-tower', ['chest'], [25, 10],
  { secondary: ['front-delts'], rest: 60, family: 'fly' }, [
    'Pulleys at shoulder height, step forward into a split stance.',
    'Hug a big barrel: soft elbows, hands meeting in front of your chest.',
    'Resist on the way back. Shoulders stay down.',
  ]);
add('incline-db-fly', 'Incline Fly (Dumbbell)', 'dumbbells', ['chest'], [25, 10],
  { ...DB, rest: 60, family: 'fly' }, [
    'Low incline, palms facing each other above your chest.',
    'Open your arms wide with a fixed, slight elbow bend.',
    'Stop level with the bench, then squeeze back up.',
  ]);
add('assisted-dip', 'Chest Dip (Assisted)', 'assisted-pullup', ['chest', 'triceps'], [20, 65],
  { secondary: ['front-delts'], rest: 90, assisted: true, family: 'dip' }, [
    'Knees on the pad, lean your torso slightly forward.',
    'Lower until your upper arms are level with the floor.',
    'Push up without shrugging. Less assistance means harder.',
  ]);
add('incline-pushups', 'Push Up', 'turf-mat', ['chest'], [0, 0],
  { range: [10, 15], ...BW, secondary: ['triceps', 'front-delts', 'abs'], rest: 60, family: 'pushup' }, [
    'Straight line from head to heels, hands just wider than shoulders.',
    'Lower your chest to the floor, or use a bench to make it easier.',
    'Push the floor away and squeeze your glutes.',
  ]);

// ===================== Shoulders =====================
add('seated-db-shoulder-press', 'Seated Shoulder Press (Dumbbell)', 'dumbbells', ['front-delts', 'side-delts'], [45, 15],
  { ...DB, secondary: ['triceps'], rest: 90, family: 'ohp' }, [
    'Back against the upright bench, ribs down.',
    'Start at ear height, elbows slightly in front of your body.',
    'Press up without arching your lower back.',
  ]);
add('standing-db-overhead-press', 'Overhead Press (Dumbbell)', 'dumbbells', ['front-delts', 'side-delts'], [40, 15],
  { ...DB, secondary: ['triceps', 'abs'], rest: 90, family: 'ohp' }, [
    'Feet hip-width, glutes and stomach tight.',
    'Press overhead until your arms are by your ears.',
    'Lower to your shoulders with control.',
  ]);
add('barbell-overhead-press', 'Overhead Press (Barbell)', 'power-rack', ['front-delts', 'side-delts'], [95, 45],
  { secondary: ['triceps', 'abs'], rest: 120, load: 'barbell', family: 'ohp', alt: { kini: 'standing-db-overhead-press' } }, [
    'Bar on your front shoulders, hands just outside them.',
    'Move your head back, press up, then push your head through.',
    'Squeeze your glutes so your back does not arch.',
  ]);
add('machine-shoulder-press', 'Shoulder Press (Machine)', 'strive-cybex', ['front-delts', 'side-delts'], [90, 30],
  { secondary: ['triceps'], rest: 90, family: 'ohp' }, [
    'Seat height so the handles start at your shoulders.',
    'Press up smoothly, stop just short of locking out.',
    'Lower until your elbows are at a right angle.',
  ]);
add('arnold-press', 'Arnold Press (Dumbbell)', 'dumbbells', ['front-delts', 'side-delts'], [35, 12.5],
  { ...DB, secondary: ['triceps'], rest: 90, family: 'ohp' }, [
    'Start with palms facing you at chin height.',
    'Rotate your palms forward as you press up.',
    'Reverse the turn on the way down.',
  ]);
add('db-lateral-raises', 'Lateral Raise (Dumbbell)', 'dumbbells', ['side-delts'], [20, 7.5],
  { ...DB, rest: 60, family: 'lateral' }, [
    'Slight lean forward, soft elbows.',
    'Raise out to the sides until your hands reach shoulder height.',
    'Lower for two seconds. No swinging.',
  ]);
add('cable-lateral-raise', 'Lateral Raise (Cable)', 'cable-tower', ['side-delts'], [10, 5],
  { rest: 60, eachSide: true, family: 'lateral' }, [
    'Pulley at the bottom, cable running behind you.',
    'Raise one arm out to shoulder height.',
    'Keep tension the whole way down.',
  ]);
add('lean-away-lateral-raise', 'Leaning Lateral Raise (Dumbbell)', 'dumbbells', ['side-delts'], [15, 7.5],
  { inc: 2.5, rest: 60, eachSide: true, family: 'lateral' }, [
    'Hold a rack with one hand and lean away from it.',
    'Raise the free arm to shoulder height.',
    'Lower slowly past the point where it feels heavy.',
  ]);
add('cable-upright-row', 'Upright Row (Cable)', 'cable-tower', ['side-delts', 'traps'], [60, 25],
  { secondary: ['biceps'], rest: 60, family: 'upright-row' }, [
    'Rope on the low pulley, hands shoulder-width.',
    'Lead with your elbows and stop at chest height.',
    'Lower slowly. If your shoulders pinch, go lighter and lower.',
  ]);
add('cable-face-pulls', 'Face Pull (Cable)', 'cable-tower', ['rear-delts', 'upper-back'], [50, 25],
  { rest: 60, family: 'face-pull' }, [
    'Rope at face height, thumbs pointing back.',
    'Pull toward your forehead and split the rope apart.',
    'Hold for a second with elbows high.',
  ]);
add('reverse-pec-deck', 'Reverse Fly (Machine)', 'strive-cybex', ['rear-delts'], [80, 30],
  { secondary: ['upper-back'], rest: 60, family: 'rear-fly' }, [
    'Chest against the pad, handles at shoulder height.',
    'Open your arms wide and squeeze the backs of your shoulders.',
    'Return slowly without letting the stack touch.',
  ]);
add('rear-delt-raise', 'Rear Delt Raise (Dumbbell)', 'dumbbells', ['rear-delts'], [17.5, 7.5],
  { ...DB, secondary: ['upper-back'], rest: 60, family: 'rear-fly' }, [
    'Hinge at the hips until your chest nearly faces the floor.',
    'Raise the dumbbells out wide, thumbs slightly down.',
    'Keep your neck long and your back still.',
  ]);
add('cable-rear-delt-fly', 'Rear Delt Fly (Cable)', 'cable-tower', ['rear-delts'], [15, 5],
  { secondary: ['upper-back'], rest: 60, family: 'rear-fly' }, [
    'Pulleys at shoulder height, grab the opposite cables without handles.',
    'Pull your arms apart until they are straight out to the sides.',
    'Control the return until your hands cross.',
  ]);

// ===================== Triceps =====================
add('cable-tricep-pushdown', 'Triceps Pushdown (Rope)', 'cable-tower', ['triceps'], [60, 25],
  { rest: 60, family: 'pushdown' }, [
    'Elbows pinned to your sides.',
    'Push down and spread the rope at the bottom.',
    'Come up only until your forearms are level.',
  ]);
add('straight-bar-pushdown', 'Triceps Pushdown (Bar)', 'cable-tower', ['triceps'], [65, 25],
  { rest: 60, family: 'pushdown' }, [
    'Overhand grip, shoulders down.',
    'Press the bar to your thighs and lock out.',
    'Only your forearms move.',
  ]);
add('overhead-cable-extension', 'Overhead Triceps Extension (Cable)', 'cable-tower', ['triceps'], [50, 20],
  { rest: 60, family: 'overhead-ext' }, [
    'Rope from a low or mid pulley, face away from the stack.',
    'Elbows by your ears, hands behind your head.',
    'Extend forward and up without flaring your elbows.',
  ]);
add('db-overhead-extension', 'Overhead Triceps Extension (Dumbbell)', 'dumbbells', ['triceps'], [50, 20],
  { inc: 5, rest: 60, family: 'overhead-ext' }, [
    'Hold one dumbbell with both hands overhead.',
    'Lower it behind your head until you feel a stretch.',
    'Press up, keeping your elbows pointed forward.',
  ]);
add('skull-crusher', 'Skullcrusher (Dumbbell)', 'dumbbells', ['triceps'], [25, 10],
  { ...DB, rest: 60, family: 'skullcrusher' }, [
    'Lie on a flat bench, arms straight over your shoulders.',
    'Bend only at the elbows and lower beside your head.',
    'Extend back up. Upper arms stay still.',
  ]);
add('close-grip-bench', 'Close Grip Bench Press (Barbell)', 'atlantis-benches', ['triceps'], [135, 55],
  { secondary: ['chest', 'front-delts'], rest: 90, load: 'barbell', family: 'close-press', alt: { kini: 'skull-crusher' } }, [
    'Hands shoulder-width, not narrower.',
    'Tuck your elbows and touch your lower chest.',
    'Drive up by straightening your arms.',
  ]);
add('tricep-kickback', 'Triceps Kickback (Dumbbell)', 'dumbbells', ['triceps'], [20, 7.5],
  { ...DB, rest: 45, family: 'kickback' }, [
    'Hinge forward, upper arms level with your torso.',
    'Straighten your arms and squeeze for a second.',
    'Lower only the forearms.',
  ]);
add('bench-dip', 'Bench Dip', 'dumbbells', ['triceps'], [0, 0],
  { range: [10, 15], ...BW, secondary: ['chest', 'front-delts'], rest: 60, family: 'dip' }, [
    'Hands on the bench edge, fingers forward, hips close to it.',
    'Lower until your elbows reach a right angle.',
    'Straighten your legs to make it harder.',
  ]);

// ===================== Back =====================
add('chest-supported-tbar-row', 'T-Bar Row (Chest Supported)', 'plate-loaded', ['upper-back', 'lats'], [90, 35],
  { secondary: ['rear-delts', 'biceps'], rest: 90, load: 'sled', family: 'row' }, [
    'Chest stays on the pad for every rep.',
    'Pull your elbows back and squeeze your shoulder blades.',
    'Lower until your arms are straight.',
  ]);
add('seated-cable-row', 'Seated Row (Cable)', 'cable-tower', ['upper-back', 'lats'], [135, 55],
  { secondary: ['biceps', 'rear-delts'], rest: 90, family: 'row' }, [
    'Sit tall with a slight bend in your knees.',
    'Pull the handle to your belly button.',
    'Reach forward at the end without rounding your lower back.',
  ]);
add('barbell-row', 'Bent Over Row (Barbell)', 'power-rack', ['upper-back', 'lats'], [135, 55],
  { secondary: ['rear-delts', 'biceps', 'lower-back'], rest: 105, load: 'barbell', family: 'row', alt: { kini: 'db-bent-over-row' } }, [
    'Hinge to about 45 degrees with a flat back.',
    'Pull the bar to your lower ribs.',
    'Lower with control. If you have to jerk, drop the weight.',
  ]);
add('machine-row', 'Seated Row (Machine)', 'strive-cybex', ['upper-back', 'lats'], [120, 50],
  { secondary: ['biceps', 'rear-delts'], rest: 90, family: 'row' }, [
    'Chest on the pad, seat set so you pull to your ribs.',
    'Drive your elbows straight back.',
    'Pause, then let your shoulders stretch forward.',
  ]);
add('db-bent-over-row', 'Bent Over Row (Dumbbell)', 'dumbbells', ['upper-back', 'lats'], [45, 17.5],
  { ...DB, secondary: ['rear-delts', 'biceps', 'lower-back'], rest: 75, family: 'row-db' }, [
    'Hinge at the hips, back flat, knees soft.',
    'Row the dumbbells to your hips.',
    'Lower all the way without losing your flat back.',
  ]);
add('chest-supported-db-row', 'Incline Row (Dumbbell)', 'dumbbells', ['upper-back', 'lats'], [45, 17.5],
  { ...DB, secondary: ['rear-delts', 'biceps'], rest: 75, family: 'row-db' }, [
    'Lie chest-down on a low incline bench.',
    'Row both dumbbells toward your hips.',
    'Squeeze for a second at the top.',
  ]);
add('single-arm-db-row', 'Single Arm Row (Dumbbell)', 'dumbbells', ['lats', 'upper-back'], [65, 25],
  { inc: 2.5, secondary: ['biceps', 'rear-delts'], rest: 75, eachSide: true, family: 'row-1arm' }, [
    'One hand and knee on the bench, back flat.',
    'Pull your elbow toward your back pocket.',
    'Lower to a full stretch. Do not twist.',
  ]);
add('trx-row', 'Inverted Row (TRX)', 'turf-mat', ['upper-back', 'lats'], [0, 0],
  { range: [10, 15], ...BW, secondary: ['biceps', 'rear-delts', 'abs'], rest: 60, family: 'row-bw' }, [
    'Lean back with straight arms, body in one line.',
    'Pull your chest to your hands.',
    'Walk your feet forward to make it harder.',
  ]);
add('lat-pulldown', 'Lat Pulldown (Cable)', 'cable-tower', ['lats'], [140, 60],
  { secondary: ['upper-back', 'biceps'], rest: 90, family: 'pulldown' }, [
    'Thighs snug under the pads, grip just wider than shoulders.',
    'Pull your elbows down to bring the bar to your upper chest.',
    'Let your arms go fully straight at the top.',
  ]);
add('neutral-grip-pulldown', 'Lat Pulldown (Close Grip)', 'cable-tower', ['lats'], [140, 60],
  { secondary: ['upper-back', 'biceps'], rest: 90, family: 'pulldown' }, [
    'Close-grip handle, palms facing each other.',
    'Pull to your collarbone with a tall chest.',
    'Control the way up for two seconds.',
  ]);
add('plate-loaded-high-row', 'High Row (Machine)', 'plate-loaded', ['lats', 'upper-back'], [70, 25],
  { secondary: ['biceps', 'rear-delts'], rest: 90, family: 'high-row', pair: true }, [
    'Reach up fully before each rep.',
    'Pull your elbows down and back.',
    'Work one arm at a time if one side lags.',
  ]);
add('assisted-pullup-dip', 'Pull Up (Assisted)', 'assisted-pullup', ['lats'], [20, 65],
  { secondary: ['upper-back', 'biceps'], rest: 90, assisted: true, family: 'pullup' }, [
    'Knees on the pad, hands just wider than shoulders.',
    'Pull until your chin clears the bar.',
    'Lower all the way. Less assistance means harder.',
  ]);
add('pull-up', 'Pull Up', 'power-rack', ['lats'], [0, 0],
  { range: [5, 8], ...BW, secondary: ['upper-back', 'biceps', 'abs'], rest: 105, family: 'pullup', alt: { kini: 'assisted-pullup-dip' } }, [
    'Hang from the cage bar with straight arms.',
    'Pull your elbows to your ribs until your chin clears the bar.',
    'Lower fully. Stop a rep before your form breaks.',
  ]);
add('single-arm-lat-pulldown', 'Single Arm Lat Pulldown (Cable)', 'cable-tower', ['lats'], [65, 30],
  { secondary: ['upper-back', 'biceps', 'obliques'], rest: 60, eachSide: true, family: 'pulldown-1arm' }, [
    'Half-kneel facing the stack, high pulley.',
    'Pull your elbow down to your side.',
    'Reach up long at the top without leaning.',
  ]);
add('straight-arm-pulldown', 'Straight Arm Pulldown (Cable)', 'cable-tower', ['lats'], [60, 25],
  { secondary: ['abs'], rest: 60, family: 'pullover' }, [
    'Rope or bar on a high pulley, hinge forward slightly.',
    'Sweep your hands to your thighs with nearly straight arms.',
    'Feel it under your armpits, not in your arms.',
  ]);
add('db-shrug', 'Shrug (Dumbbell)', 'dumbbells', ['traps'], [65, 25],
  { ...DB, inc: 5, rest: 60, family: 'shrug' }, [
    'Stand tall with the dumbbells at your sides.',
    'Lift your shoulders straight up, no rolling.',
    'Hold for a second, then lower slowly.',
  ]);
add('db-renegade-rows', 'Renegade Row (Dumbbell)', 'dumbbells', ['upper-back', 'abs'], [35, 15],
  { range: [12, 16], ...DB, secondary: ['lats', 'obliques'], rest: 60, family: 'renegade' }, [
    'High plank on the dumbbells, feet wide.',
    'Row one side without letting your hips turn.',
    'Alternate. Count every row.',
  ]);

// ===================== Biceps =====================
add('db-bicep-curls', 'Bicep Curl (Dumbbell)', 'dumbbells', ['biceps'], [30, 12.5],
  { ...DB, secondary: ['forearms'], rest: 60, family: 'curl' }, [
    'Elbows at your sides, palms turning up as you lift.',
    'Curl without swinging your back.',
    'Lower for two seconds.',
  ]);
add('hammer-curl', 'Hammer Curl (Dumbbell)', 'dumbbells', ['biceps', 'forearms'], [30, 12.5],
  { ...DB, rest: 60, family: 'hammer' }, [
    'Palms face each other the whole time.',
    'Curl up toward your shoulders.',
    'Keep your elbows still.',
  ]);
add('incline-db-curl', 'Incline Curl (Dumbbell)', 'dumbbells', ['biceps'], [25, 10],
  { ...DB, rest: 60, family: 'incline-curl' }, [
    'Lie back on a 45 to 60 degree bench, arms hanging.',
    'Curl without letting your elbows drift forward.',
    'Lower to a full stretch.',
  ]);
add('cable-curl', 'Bicep Curl (Cable)', 'cable-tower', ['biceps'], [55, 20],
  { secondary: ['forearms'], rest: 60, family: 'curl' }, [
    'Straight or EZ bar on the low pulley.',
    'Curl to chest height, elbows pinned.',
    'Fight the cable on the way down.',
  ]);
add('barbell-curl', 'Bicep Curl (Barbell)', 'atlantis-benches', ['biceps'], [60, 30],
  { inc: 10, secondary: ['forearms'], rest: 75, family: 'curl' }, [
    'Grab a preset bar, hands shoulder-width.',
    'Curl up without leaning back.',
    'Lower until your arms are straight.',
  ]);
add('preacher-curl', 'Preacher Curl (Dumbbell)', 'dumbbells', ['biceps'], [25, 10],
  { inc: 2.5, rest: 60, eachSide: true, family: 'preacher' }, [
    'Back of your arm flat on the pad or an incline bench.',
    'Curl up and squeeze.',
    'Lower almost to straight, slowly.',
  ]);
add('machine-curl', 'Bicep Curl (Machine)', 'strive-cybex', ['biceps'], [70, 30],
  { rest: 60, family: 'preacher' }, [
    'Line your elbows up with the machine pivot.',
    'Curl up smoothly and hold for a beat.',
    'Lower without letting the stack rest.',
  ]);

// ===================== Quads and squats =====================
add('barbell-back-squat', 'Squat (Barbell)', 'power-rack', ['quads', 'glutes'], [205, 75],
  { secondary: ['hamstrings', 'lower-back', 'abs'], rest: 150, load: 'barbell', family: 'squat' }, [
    'Bar on your upper back, feet shoulder-width, big breath.',
    'Sit down between your hips until your thighs are level.',
    'Drive up through mid-foot, chest and hips together.',
  ]);
add('front-squat', 'Front Squat (Barbell)', 'power-rack', ['quads'], [135, 55],
  { secondary: ['glutes', 'abs', 'upper-back'], rest: 150, load: 'barbell', family: 'squat', alt: { kini: 'db-goblet-squat' } }, [
    'Bar rests on your front shoulders, elbows high.',
    'Sit straight down and stay tall.',
    'Push the floor away and keep your elbows up.',
  ]);
add('leg-press-45', 'Leg Press', 'leg-press', ['quads', 'glutes'], [270, 90],
  { inc: 10, secondary: ['hamstrings'], rest: 105, load: 'sled', family: 'leg-press' }, [
    'Feet shoulder-width in the middle of the platform.',
    'Lower until your knees reach about 90 degrees. Hips stay down.',
    'Press without locking your knees. Feet higher works the glutes more.',
  ]);
add('smith-squat', 'Squat (Smith Machine)', 'smith-machine', ['quads', 'glutes'], [135, 50],
  { secondary: ['hamstrings'], rest: 120, load: 'smith', family: 'squat' }, [
    'Feet slightly in front of the bar.',
    'Lower with control until your thighs are level.',
    'Drive up through your heels.',
  ]);
add('db-goblet-squat', 'Goblet Squat (Dumbbell)', 'dumbbells', ['quads', 'glutes'], [65, 30],
  { inc: 5, secondary: ['abs', 'adductors'], rest: 90, family: 'goblet' }, [
    'Hold one dumbbell upright at your chest.',
    'Sit down between your knees with a tall chest.',
    'Stand up and squeeze your glutes.',
  ]);
add('leg-extension-machine', 'Leg Extension (Machine)', 'strive-cybex', ['quads'], [130, 60],
  { rest: 60, family: 'leg-extension' }, [
    'Line your knees up with the pivot.',
    'Straighten your legs and hold for a second.',
    'Lower slowly.',
  ]);

// ===================== Hamstrings and hinges =====================
add('trap-bar-deadlift', 'Deadlift (Barbell)', 'power-rack', ['hamstrings', 'glutes', 'lower-back'], [245, 95],
  { range: [5, 6], inc: 10, secondary: ['quads', 'upper-back', 'forearms'], rest: 150, load: 'barbell', family: 'deadlift', alt: { kini: 'kb-deadlift' } }, [
    'Bar over mid-foot, shins close, back flat.',
    'Take the slack out, then push the floor away.',
    'Stand tall and lower by pushing your hips back.',
  ]);
add('barbell-rdl', 'Romanian Deadlift (Barbell)', 'power-rack', ['hamstrings', 'glutes'], [185, 65],
  { secondary: ['lower-back', 'forearms'], rest: 105, load: 'barbell', family: 'rdl', alt: { kini: 'db-rdl' } }, [
    'Soft knees. Push your hips straight back.',
    'Bar slides down your thighs to mid-shin.',
    'Stop when your hamstrings are tight, then stand up.',
  ]);
add('db-rdl', 'Romanian Deadlift (Dumbbell)', 'dumbbells', ['hamstrings', 'glutes'], [65, 27.5],
  { ...DB, secondary: ['lower-back', 'forearms'], rest: 90, family: 'rdl' }, [
    'Dumbbells close to your legs, back flat.',
    'Hips back until you feel a stretch behind your thighs.',
    'Drive your hips forward to stand.',
  ]);
add('kb-deadlift', 'Deadlift (Kettlebell)', 'turf-mat', ['hamstrings', 'glutes'], [70, 45],
  { range: [10, 12], secondary: ['quads', 'lower-back'], rest: 90, family: 'deadlift' }, [
    'Kettlebell between your ankles.',
    'Hinge, grip hard and flatten your back.',
    'Push the floor away and lock out with your glutes.',
  ]);
add('seated-leg-curl', 'Seated Leg Curl (Machine)', 'leg-press', ['hamstrings'], [120, 65],
  { rest: 60, family: 'leg-curl' }, [
    'Line your knees up with the pivot, pad above your heels.',
    'Curl down and back, then hold.',
    'Return over two seconds.',
  ]);
add('single-leg-rdl', 'Single Leg Romanian Deadlift (Dumbbell)', 'dumbbells', ['hamstrings', 'glutes'], [35, 15],
  { inc: 2.5, secondary: ['lower-back', 'abs'], rest: 75, eachSide: true, family: 'single-leg-hinge' }, [
    'Hold the dumbbell opposite your standing leg.',
    'Tip forward as one line from head to heel.',
    'Keep your hips square to the floor.',
  ]);
add('back-extension-45', 'Back Extension', 'core-stations', ['lower-back', 'glutes'], [35, 15],
  { range: [12, 15], secondary: ['hamstrings'], rest: 60, family: 'back-extension' }, [
    'Pad just below your hip bones, plate at your chest.',
    'Lower with a flat back, then squeeze your glutes to come up.',
    'Stop in a straight line. Do not overarch.',
  ]);
add('kb-swing', 'Kettlebell Swing', 'turf-mat', ['glutes', 'hamstrings'], [45, 25],
  { range: [15, 20], secondary: ['lower-back', 'abs'], rest: 60, family: 'swing' }, [
    'Hike the bell back between your legs.',
    'Snap your hips forward. Your arms are just ropes.',
    'Let it float to chest height, then hinge again.',
  ]);

// ===================== Glutes =====================
add('smith-hip-thrust', 'Hip Thrust (Smith Machine)', 'smith-machine', ['glutes'], [140, 80],
  { secondary: ['hamstrings'], rest: 90, load: 'smith', family: 'thrust' }, [
    'Upper back on the bench, bar padded across your hips.',
    'Drive up until your body is level, chin tucked.',
    'Hold for a second at the top.',
  ]);
add('hip-thrust', 'Hip Thrust (Barbell)', 'dumbbells', ['glutes'], [155, 95],
  { secondary: ['hamstrings'], rest: 90, load: 'barbell', family: 'thrust' }, [
    'Upper back on the bench, bar padded across your hips.',
    'Shins vertical at the top, ribs down.',
    'Squeeze, then lower without resting on the floor.',
  ]);
add('glute-bridge', 'Glute Bridge (Barbell)', 'turf-mat', ['glutes'], [155, 75],
  { secondary: ['hamstrings'], rest: 75, load: 'barbell', family: 'thrust' }, [
    'Lie on your back, bar over your hips, feet flat.',
    'Push through your heels and lift your hips.',
    'Pause at the top for two seconds.',
  ]);
add('cable-glute-kickback', 'Glute Kickback (Cable)', 'cable-tower', ['glutes'], [35, 20],
  { secondary: ['hamstrings'], rest: 45, eachSide: true, family: 'kickback-glute' }, [
    'Ankle strap on the low pulley, hold the frame.',
    'Push your heel back without arching.',
    'Return slowly and keep tension.',
  ]);
add('cable-hip-abduction', 'Hip Abduction (Cable)', 'cable-tower', ['glutes'], [20, 10],
  { rest: 45, eachSide: true, family: 'abduction' }, [
    'Stand side-on, ankle strap on the far leg.',
    'Lift the leg out to the side with your toes forward.',
    'Stay tall. Do not lean.',
  ]);
add('cable-pull-through', 'Pull Through (Cable)', 'cable-tower', ['glutes', 'hamstrings'], [80, 40],
  { secondary: ['lower-back'], rest: 60, family: 'pull-through' }, [
    'Face away from a low pulley, rope between your legs.',
    'Hinge back until your hands pass your knees.',
    'Drive your hips forward and squeeze.',
  ]);

// ===================== Single leg =====================
add('db-bulgarian-split-squat', 'Bulgarian Split Squat (Dumbbell)', 'dumbbells', ['quads', 'glutes'], [35, 15],
  { ...DB, secondary: ['hamstrings', 'adductors'], rest: 90, eachSide: true, family: 'split-squat' }, [
    'Back foot on the bench, front foot far enough to keep your heel down.',
    'Lower straight down until your thigh is level.',
    'Push through your front heel.',
  ]);
add('db-walking-lunges', 'Walking Lunge (Dumbbell)', 'dumbbells', ['quads', 'glutes'], [35, 15],
  { range: [16, 20], ...DB, secondary: ['hamstrings', 'adductors'], rest: 75, family: 'lunge' }, [
    'Take a long step and lower your back knee toward the floor.',
    'Torso tall, front heel down.',
    'Step straight through. Count every step.',
  ]);
add('alternating-reverse-lunges', 'Reverse Lunge (Dumbbell)', 'dumbbells', ['quads', 'glutes'], [35, 15],
  { range: [16, 20], ...DB, secondary: ['hamstrings'], rest: 75, family: 'lunge' }, [
    'Step back and lower until both knees reach 90 degrees.',
    'Keep your front shin steady.',
    'Push through the front foot to return. Count both legs.',
  ]);
add('db-step-up', 'Step Up (Dumbbell)', 'turf-mat', ['quads', 'glutes'], [30, 12.5],
  { ...DB, secondary: ['hamstrings', 'calves'], rest: 75, eachSide: true, family: 'step-up' }, [
    'Whole foot on a knee-height box.',
    'Stand up using the top leg only.',
    'Lower slowly. No push off the floor.',
  ]);
add('goblet-cossack-squat', 'Cossack Squat (Goblet)', 'dumbbells', ['adductors', 'glutes'], [25, 12.5],
  { range: [12, 16], inc: 5, secondary: ['quads'], rest: 60, family: 'cossack' }, [
    'Wide stance, weight at your chest.',
    'Shift onto one leg and sit deep, other leg straight.',
    'Alternate sides. Count every rep.',
  ]);

// ===================== Calves =====================
add('standing-calf-raise', 'Standing Calf Raise (Dumbbell)', 'dumbbells', ['calves'], [50, 20],
  { ...DB, inc: 5, rest: 45, family: 'calf' }, [
    'Balls of your feet on a step or plate.',
    'Drop your heels for a full stretch.',
    'Rise high and hold for a second.',
  ]);
add('smith-calf-raise', 'Calf Raise (Smith Machine)', 'smith-machine', ['calves'], [135, 50],
  { rest: 45, load: 'smith', family: 'calf' }, [
    'Balls of your feet on a plate under the bar.',
    'Lower slowly into the stretch.',
    'Push up onto your big toes.',
  ]);
add('leg-press-calf-raise', 'Calf Press (Leg Press)', 'leg-press', ['calves'], [220, 90],
  { inc: 10, rest: 45, load: 'sled', family: 'calf' }, [
    'Only the balls of your feet on the platform, safeties on.',
    'Let your toes come toward you.',
    'Press through and squeeze.',
  ]);
add('seated-calf-raise', 'Seated Calf Raise (Dumbbell)', 'dumbbells', ['calves'], [45, 20],
  { ...DB, inc: 5, rest: 45, family: 'calf' }, [
    'Sit with your toes on a plate, dumbbells on your knees.',
    'Lower your heels fully.',
    'Rise and pause at the top.',
  ]);
add('single-leg-calf-raise', 'Single Leg Calf Raise', 'turf-mat', ['calves'], [0, 0],
  { range: [12, 15], ...BW, rest: 45, eachSide: true, family: 'calf' }, [
    'One foot on a step, hold something for balance.',
    'Full stretch at the bottom.',
    'Rise as high as you can, two seconds down.',
  ]);

// ===================== Core =====================
add('hoist-ab-crunch', 'Ab Crunch (Machine)', 'core-stations', ['abs'], [95, 50],
  { rest: 60, family: 'crunch' }, [
    'Feet anchored, grip light.',
    'Curl your ribs toward your hips and breathe out.',
    'Return slowly until your abs stretch.',
  ]);
add('weighted-cable-crunch', 'Cable Crunch', 'cable-tower', ['abs'], [90, 45],
  { secondary: ['obliques'], rest: 60, family: 'crunch' }, [
    'Kneel under a high pulley, rope beside your head.',
    'Crunch down with your abs, not your arms.',
    'Hips stay still.',
  ]);
add('decline-weighted-crunch', 'Decline Crunch (Weighted)', 'core-stations', ['abs'], [25, 10],
  { secondary: ['obliques'], rest: 60, family: 'crunch' }, [
    'Hook your feet, plate at your chest.',
    'Curl up one vertebra at a time.',
    'Lower slowly and stop before you rest.',
  ]);
add('hanging-knee-raises', "Knee Raise (Captain's Chair)", 'core-stations', ['abs'], [0, 0],
  { range: [10, 15], ...BW, secondary: ['obliques'], rest: 60, family: 'leg-raise' }, [
    'Forearms on the pads, back flat.',
    'Lift your knees and tilt your hips up at the top.',
    'Lower without swinging.',
  ]);
add('hanging-leg-raise', 'Hanging Leg Raise', 'power-rack', ['abs'], [0, 0],
  { range: [8, 12], ...BW, secondary: ['obliques', 'forearms'], rest: 60, family: 'leg-raise', alt: { kini: 'hanging-knee-raises' } }, [
    'Hang from the bar with your shoulders engaged.',
    'Raise straight legs to hip height or higher.',
    'Lower slowly. Bend your knees to make it easier.',
  ]);
add('reverse-crunch', 'Reverse Crunch', 'turf-mat', ['abs'], [0, 0],
  { range: [12, 15], ...BW, rest: 45, family: 'leg-raise' }, [
    'Lie on your back, knees over your hips.',
    'Curl your hips off the mat toward your ribs.',
    'Lower with control. No swinging.',
  ]);
add('bicycle-crunch', 'Bicycle Crunch', 'turf-mat', ['abs', 'obliques'], [0, 0],
  { range: [20, 30], ...BW, rest: 45, family: 'bicycle' }, [
    'Hands light behind your head.',
    'Bring opposite elbow and knee together.',
    'Go slowly. Count both sides.',
  ]);
add('weighted-dead-bugs', 'Dead Bug (Dumbbell)', 'turf-mat', ['abs'], [25, 12.5],
  { range: [12, 16], inc: 2.5, secondary: ['obliques'], rest: 45, family: 'dead-bug' }, [
    'Lower back pressed into the mat, dumbbell over your chest.',
    'Extend one leg at a time.',
    'Breathe out as you extend. Count both sides.',
  ]);
add('plank', 'Plank', 'turf-mat', ['abs'], [0, 0],
  { range: [40, 60], type: 'time', inc: 0, secondary: ['obliques', 'glutes'], rest: 45, family: 'plank' }, [
    'Forearms down, straight line from head to heels.',
    'Squeeze your glutes and pull your elbows toward your toes.',
    'Stop when your hips drop.',
  ]);
add('hollow-hold', 'Hollow Hold', 'turf-mat', ['abs'], [0, 0],
  { range: [20, 40], type: 'time', inc: 0, rest: 45, family: 'hollow' }, [
    'Lie on your back and press your lower back down.',
    'Lift your shoulders and legs into a shallow curve.',
    'Bend your knees if your back lifts.',
  ]);
add('mountain-climber', 'Mountain Climber', 'turf-mat', ['abs'], [0, 0],
  { range: [30, 40], type: 'time', inc: 0, secondary: ['quads', 'front-delts'], rest: 30, family: 'mountain-climber' }, [
    'High plank, hands under shoulders.',
    'Drive your knees toward your chest one at a time.',
    'Hips stay low and level.',
  ]);
add('db-plank-pull-throughs', 'Plank Pull Through (Dumbbell)', 'turf-mat', ['abs', 'obliques'], [35, 15],
  { range: [12, 16], inc: 2.5, secondary: ['front-delts'], rest: 45, family: 'pull-through-plank' }, [
    'High plank, dumbbell just outside one hand.',
    'Reach under and drag it to the other side.',
    'Hips stay square. Count every pull.',
  ]);
add('russian-twist', 'Russian Twist (Medicine Ball)', 'turf-mat', ['obliques'], [12, 8],
  { range: [20, 24], inc: 2, secondary: ['abs'], rest: 45, family: 'twist' }, [
    'Sit back with a flat back, heels light.',
    'Turn your chest, not just your arms.',
    'Tap each side. Count both.',
  ]);
add('cable-golf-chops', 'Wood Chop (Cable, High to Low)', 'cable-tower', ['obliques'], [50, 22.5],
  { secondary: ['abs', 'side-delts'], rest: 60, eachSide: true, family: 'rotation' }, [
    'High pulley, stand side-on.',
    'Turn through your hips and pull down across your body.',
    'Fast down, slow back. Great for the downswing.',
  ]);
add('low-to-high-cable-lift', 'Wood Chop (Cable, Low to High)', 'cable-tower', ['obliques'], [45, 20],
  { secondary: ['abs', 'glutes', 'side-delts'], rest: 60, eachSide: true, family: 'rotation' }, [
    'Low pulley, weight on the leg nearest it.',
    'Push off, turn your hips and finish high.',
    'Control the return.',
  ]);
add('med-ball-rotational-slam', 'Rotational Slam (Medicine Ball)', 'turf-mat', ['obliques'], [12, 8],
  { range: [6, 8], inc: 2, secondary: ['abs', 'glutes', 'lats'], rest: 60, eachSide: true, family: 'rotation' }, [
    'Ball overhead, turn to one side.',
    'Slam it down outside your foot as hard as you can.',
    'Hips lead, hands follow.',
  ]);
add('cable-pallof-press', 'Pallof Press (Cable)', 'cable-tower', ['obliques', 'abs'], [40, 20],
  { rest: 45, eachSide: true, family: 'anti-rotation' }, [
    'Cable at chest height, stand side-on.',
    'Press straight out and do not let it turn you.',
    'Hold for two seconds each rep.',
  ]);
add('side-plank', 'Side Plank', 'turf-mat', ['obliques'], [0, 0],
  { range: [25, 40], type: 'time', inc: 0, secondary: ['abs', 'glutes'], rest: 30, eachSide: true, family: 'side-plank' }, [
    'Elbow under your shoulder, feet stacked.',
    'Lift your hips into a straight line.',
    'Drop the bottom knee to make it easier.',
  ]);
add('db-suitcase-carry', 'Suitcase Carry', 'dumbbells', ['obliques', 'forearms'], [65, 30],
  { range: [30, 40], type: 'weight_time', secondary: ['abs', 'traps'], rest: 45, eachSide: true, family: 'carry' }, [
    'One heavy dumbbell or kettlebell at your side.',
    'Walk tall without leaning toward it.',
    'Short steps, tight stomach.',
  ]);

// ===================== Full body =====================
add('db-goblet-squat-press', 'Squat to Press (Dumbbell)', 'dumbbells', ['quads', 'front-delts'], [35, 12.5],
  { ...DB, secondary: ['glutes', 'triceps', 'abs'], rest: 60, family: 'thruster' }, [
    'Dumbbells at your shoulders, squat down.',
    'Drive up and use the momentum to press.',
    'Lower to your shoulders before the next squat.',
  ]);
add('single-arm-db-thruster', 'Single Arm Thruster (Dumbbell)', 'dumbbells', ['quads', 'front-delts'], [40, 15],
  { inc: 2.5, secondary: ['glutes', 'triceps', 'obliques'], rest: 60, eachSide: true, family: 'thruster' }, [
    'One dumbbell at your shoulder.',
    'Squat, then drive up into a press.',
    'Stay square. Do not lean away.',
  ]);

// ===================== Cardio =====================
add('easy-steady-run', 'Running', 'treadmill', ['quads', 'calves'], [0, 0],
  { type: 'cardio_run', inc: 0, secondary: ['hamstrings', 'glutes'], rest: 0, family: 'cardio' }, [
    'Easy enough to hold a conversation.',
    'Short, quick steps. Relax your shoulders.',
    'Walk the last few minutes to cool down.',
  ]);
add('steady-stair-elliptical', 'Easy Cardio (Any Machine)', 'stair-elliptical', ['quads', 'glutes'], [0, 0],
  { type: 'cardio_steady', inc: 0, secondary: ['calves'], rest: 0, family: 'cardio' }, [
    'Pick any machine and a pace you could keep for an hour.',
    'Stand tall and go easy on the handrails.',
  ]);
add('stair-climber', 'Stair Climber', 'stair-elliptical', ['glutes', 'quads'], [0, 0],
  { type: 'cardio_steady', inc: 0, secondary: ['calves'], rest: 0, family: 'cardio' }, [
    'Whole foot on each step.',
    'Stand tall, fingertips on the rail at most.',
    'Keep a pace where you can still talk.',
  ]);
add('elliptical', 'Elliptical', 'stair-elliptical', ['quads', 'glutes'], [0, 0],
  { type: 'cardio_steady', inc: 0, secondary: ['hamstrings'], rest: 0, family: 'cardio' }, [
    'Push and pull the handles with your legs doing most of the work.',
    'Even pace, tall posture.',
  ]);
add('rower', 'Rowing Machine', 'stair-elliptical', ['upper-back', 'quads'], [0, 0],
  { type: 'cardio_steady', inc: 0, secondary: ['lats', 'hamstrings', 'biceps'], rest: 0, family: 'cardio' }, [
    'Legs, then back, then arms. Reverse on the way in.',
    'Long strokes at 20 to 24 a minute.',
  ]);
add('incline-walk', 'Incline Walk (Treadmill)', 'treadmill', ['glutes', 'calves'], [0, 0],
  { type: 'cardio_steady', inc: 0, secondary: ['hamstrings'], rest: 0, family: 'cardio' }, [
    'Set 8 to 12 percent incline at a brisk walk.',
    'Do not hold the rails.',
  ]);

// ===================== Mobility =====================
const M: Opts = { type: 'time', inc: 0, rest: 0 };
add('worlds-greatest-stretch', "World's Greatest Stretch", 'turf-mat', ['adductors', 'hamstrings'], [0, 0],
  { ...M, eachSide: true, family: 'mob-lunge' }, [
    'Long lunge, both hands inside your front foot.',
    'Drop your elbow toward the floor, then reach that arm to the ceiling.',
  ]);
add('hip-switch', '90/90 Hip Switch', 'turf-mat', ['glutes', 'adductors'], [0, 0], { ...M, family: 'mob-hip' }, [
  'Sit with both knees bent at 90 degrees.',
  'Rotate your knees to the other side without using your hands.',
]);
add('open-book', 'Open Book Rotation', 'turf-mat', ['upper-back'], [0, 0], { ...M, eachSide: true, family: 'mob-tspine' }, [
  'Lie on your side, knees stacked at 90 degrees.',
  'Open your top arm across to the floor and follow it with your eyes.',
]);
add('cat-cow', 'Cat Cow', 'turf-mat', ['lower-back'], [0, 0], { ...M, family: 'mob-spine' }, [
  'On hands and knees, round your back and tuck your chin.',
  'Then drop your belly and look up. Move with your breath.',
]);
add('childs-pose', "Child's Pose", 'turf-mat', ['lats'], [0, 0], { ...M, family: 'mob-lat' }, [
  'Sit back on your heels and reach your arms long.',
  'Walk your hands to each side to stretch your lats.',
]);
add('figure-four', 'Figure Four Stretch', 'turf-mat', ['glutes'], [0, 0], { ...M, eachSide: true, family: 'mob-glute' }, [
  'On your back, ankle over the opposite knee.',
  'Pull your thigh toward you until you feel it in your glute.',
]);
add('hip-flexor-stretch', 'Hip Flexor Stretch', 'turf-mat', ['quads'], [0, 0], { ...M, eachSide: true, family: 'mob-flexor' }, [
  'Half-kneel and tuck your tailbone.',
  'Squeeze the back glute and shift forward slightly.',
]);
add('hamstring-stretch', 'Hamstring Stretch', 'turf-mat', ['hamstrings'], [0, 0], { ...M, eachSide: true, family: 'mob-ham' }, [
  'Heel on a low bench, soft knee.',
  'Hinge forward with a flat back. Do not bounce.',
]);
add('calf-stretch', 'Calf Stretch', 'turf-mat', ['calves'], [0, 0], { ...M, eachSide: true, family: 'mob-calf' }, [
  'Hands on a wall, back heel down.',
  'Half the time with a straight knee, half with it bent.',
]);
add('deep-squat-hold', 'Deep Squat Hold', 'turf-mat', ['adductors', 'quads'], [0, 0], { ...M, family: 'mob-squat' }, [
  'Sit as low as you can with heels down. Hold a rack if you need to.',
  'Push your knees out with your elbows.',
]);
add('chest-opener', 'Chest Opener', 'turf-mat', ['chest', 'front-delts'], [0, 0], { ...M, eachSide: true, family: 'mob-chest' }, [
  'Forearm on a rack upright, elbow at shoulder height.',
  'Turn your body away until your chest opens.',
]);

export const EXERCISES: Readonly<Record<string, Exercise>> = E;

export const isMobility = (ex: Exercise): boolean => Boolean(ex.family?.startsWith('mob-'));
