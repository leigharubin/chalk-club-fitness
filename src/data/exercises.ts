import { Exercise } from '../types';

export const EXERCISES: Record<string, Exercise> = {
  // ================= UPPER PUSH =================
  'barbell-bench-press': {
    id: 'barbell-bench-press',
    name: 'Barbell Bench Press',
    equipmentId: 'power-rack',
    chalkZone: 'Ground Floor Lifting Bays · Flat Bench',
    muscleGroup: 'Chest · Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 120,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 5,
    baseWeight: { leighton: 165, kini: 65 },
    setupTips: [
      'Set eyes directly under the bar; plant feet firmly on the floor and gently pinch shoulder blades into the bench.',
      'Lower the bar with control to mid-chest (about 2 seconds down), then drive smoothly up without bouncing.',
      'Keep elbows at a comfortable ~45° angle from your ribs to protect your shoulders.',
    ],
    why: {
      leighton:
        'Off-season upper-body strength anchor—builds the pressing power and trail-side drive that translates to higher clubhead speed.',
      kini:
        'Classic compound upper-body builder that strengthens chest, shoulders, and arms all at once.',
    },
    swaps: ['db-chest-press', 'incline-db-press', 'cable-chest-press', 'machine-chest-press'],
  },
  'db-chest-press': {
    id: 'db-chest-press',
    name: 'Dumbbell Chest Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Flat Bench',
    muscleGroup: 'Chest · Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 25 },
    setupTips: [
      'Sit at the end of a flat bench with dumbbells on your thighs, then kick them up smoothly as you lie back.',
      'Hold dumbbells at a slight 30–45° angle rather than straight out to the sides.',
      'Lower until elbows dip slightly below bench level for a full chest stretch, then press back together at the top.',
    ],
    why: {
      leighton:
        'Independent dumbbell pressing fixes left/right imbalances and lets your shoulders move through a natural, golf-friendly arc.',
      kini:
        'Your go-to upper-body strength staple—builds clean, balanced pushing strength and tones chest, shoulders, and triceps.',
    },
    swaps: ['incline-db-press', 'cable-chest-press', 'machine-chest-press', 'barbell-bench-press'],
  },
  'incline-db-press': {
    id: 'incline-db-press',
    name: 'Incline Dumbbell Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Adjustable Bench (30°)',
    muscleGroup: 'Upper Chest · Front Shoulders',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 55, kini: 20 },
    setupTips: [
      'Set the Chalk adjustable bench to a modest 30° incline (usually the 2nd notch—not too upright).',
      'Keep shoulder blades tucked against the pad and drive dumbbells straight up over your upper chest.',
      'Control the descent for 2 seconds; avoid clanking the weights hard at the top.',
    ],
    why: {
      leighton:
        'Builds upper chest and shoulder stability while keeping your rotator cuffs happy during heavy off-season lifting.',
      kini:
        'Shapes the upper chest and shoulders while improving posture—super joint-friendly and easy to set up.',
    },
    swaps: ['db-chest-press', 'cable-chest-press', 'machine-chest-press'],
  },
  'cable-chest-press': {
    id: 'cable-chest-press',
    name: 'Standing Split-Stance Cable Chest Press',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · Chest-Height Pulleys',
    muscleGroup: 'Chest · Core Stability',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per cable stack',
    incrementLbs: 5,
    baseWeight: { leighton: 45, kini: 20 },
    setupTips: [
      'Set both pulleys to chest height with D-handles; step forward into a staggered athletic split stance.',
      'Brace your abs tight so your torso stays rock-solid—no arching your lower back.',
      'Press handles forward and slightly together in front of your chest, then return slowly with tension.',
    ],
    why: {
      leighton:
        'Combines chest strength with athletic standing core bracing—mirroring the grounded power stance of a golf swing.',
      kini:
        'Sculpts chest and arms while firing up your abs to stay balanced—great functional alternative when benches are full.',
    },
    swaps: ['db-chest-press', 'machine-chest-press', 'incline-pushups'],
  },
  'machine-chest-press': {
    id: 'machine-chest-press',
    name: 'Seated Chest Press Machine',
    equipmentId: 'chest-press-machine',
    chalkZone: 'Selectorized Machine Zone · Chest Press',
    muscleGroup: 'Chest · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 135, kini: 50 },
    setupTips: [
      'Adjust the seat so the handles align with the middle of your chest (not up near your neck).',
      'Keep head and upper back flat against the pad and press smoothly without locking elbows harshly.',
    ],
    why: {
      leighton:
        'Fast, zero-setup chest strength work when benches are busy—lets you safely push near fatigue.',
      kini:
        'Guided smooth path that isolates chest and arms cleanly when you want steady tension without balancing dumbbells.',
    },
    swaps: ['db-chest-press', 'cable-chest-press', 'incline-db-press'],
  },
  'seated-db-shoulder-press': {
    id: 'seated-db-shoulder-press',
    name: 'Seated Dumbbell Shoulder Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Upright Bench',
    muscleGroup: 'Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 45, kini: 15 },
    setupTips: [
      'Set the bench one notch shy of completely vertical (about 80°) so your neck and lower back stay comfortable.',
      'Bring elbows slightly forward in front of your body (scapular plane) rather than flared straight out.',
      'Press overhead smoothly until arms are straight, then lower down to ear level.',
    ],
    why: {
      leighton:
        'Builds strong, resilient overhead shoulders and upper-back stability to support full backswing turn.',
      kini:
        'Calibrated to your 15–17.5 lb working range—tones shoulders cleanly and builds confident overhead strength.',
    },
    swaps: ['standing-db-overhead-press', 'db-lateral-raises', 'incline-db-press'],
  },
  'standing-db-overhead-press': {
    id: 'standing-db-overhead-press',
    name: 'Standing Dumbbell Overhead Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Shoulders · Triceps · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 42.5, kini: 15 },
    setupTips: [
      'Stand tall with feet hip-width apart, squeeze glutes and brace your ribs down so your lower back stays neutral.',
      'Press dumbbells straight overhead until biceps frame your ears, then lower smoothly to shoulder height.',
    ],
    why: {
      leighton:
        'Teaches whole-body bracing from feet to fingertips while building off-season shoulder strength and thoracic extension.',
      kini:
        'Turns shoulder pressing into a full-body functional move that activates your core with every rep.',
    },
    swaps: ['seated-db-shoulder-press', 'db-lateral-raises'],
  },
  'db-lateral-raises': {
    id: 'db-lateral-raises',
    name: 'Dumbbell Lateral Raises',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Side Shoulders',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 20, kini: 8 },
    setupTips: [
      'Stand tall with a slight bend in elbows; raise dumbbells out to your sides slightly forward of your hips.',
      'Stop right at shoulder height—pause half a second at the top and lower slowly for 2 seconds.',
    ],
    why: {
      leighton:
        'Strengthens shoulder stabilizers cleanly with zero joint strain.',
      kini:
        'Gives shoulders crisp, sculpted definition without needing heavy weight.',
    },
    swaps: ['seated-db-shoulder-press', 'cable-face-pulls'],
  },

  // ================= UPPER PULL =================
  'lat-pulldown': {
    id: 'lat-pulldown',
    name: 'Lat Pulldown Machine',
    equipmentId: 'lat-pulldown',
    chalkZone: 'Selectorized Machine Zone · Lat Pulldown',
    muscleGroup: 'Lats · Upper Back · Biceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 140, kini: 60 },
    setupTips: [
      'Lock the thigh pad snugly over your legs; grip the bar just outside shoulder width.',
      'Lean back very slightly (~15°), lift your chest, and pull elbows straight down toward your pockets.',
      'Control the bar all the way back up for a full lat stretch at the top.',
    ],
    why: {
      leighton:
        'Strong lats create downward lag and clubhead whip in the golf downswing while anchoring heavy deadlifts.',
      kini:
        'Calibrated right to your 60 lb working weight—tones your back, lifts posture, and balances out pushing days.',
    },
    swaps: ['single-arm-lat-pulldown', 'seated-cable-row', 'single-arm-db-row'],
  },
  'single-arm-lat-pulldown': {
    id: 'single-arm-lat-pulldown',
    name: 'Half-Kneeling Single-Arm Cable Pulldown',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · High Pulley',
    muscleGroup: 'Lats · Core · Shoulder Mobility',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack (each arm)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Attach a single D-handle to a high pulley; kneel on one knee (or sit on a bench) facing the cable.',
      'Start with arm extended overhead with palm facing forward, then rotate palm inward as you pull elbow toward your hip.',
      'Do all reps on one side, then switch.',
    ],
    why: {
      leighton:
        'Opens up overhead shoulder range and builds unilateral lat power—huge for keeping your trail elbow tucked in the golf swing.',
      kini:
        'Smooth unilateral back sculptor that fixes side-to-side imbalances and gently challenges your core.',
    },
    swaps: ['lat-pulldown', 'seated-cable-row', 'single-arm-db-row'],
  },
  'seated-cable-row': {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    equipmentId: 'lat-pulldown',
    chalkZone: 'Selectorized Machine Zone · Low Row',
    muscleGroup: 'Mid-Back · Rear Shoulders · Biceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 135, kini: 55 },
    setupTips: [
      'Plant feet on the footrests with knees slightly bent and sit tall with a proud chest.',
      'Pull the handle to your lower ribs, squeezing your shoulder blades together for 1 full second.',
      'Avoid rocking backward with momentum—let your back muscles do the work.',
    ],
    why: {
      leighton:
        'Builds thick mid-back posture and scapular control so you hold your spine angle cleanly through impact.',
      kini:
        'Posture powerhouse—strengthens upper and mid-back to undo desk-slouch and keep shoulders open during runs.',
    },
    swaps: ['single-arm-db-row', 'db-bent-over-row', 'lat-pulldown'],
  },
  'single-arm-db-row': {
    id: 'single-arm-db-row',
    name: 'Single-Arm Dumbbell Row',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Flat Bench',
    muscleGroup: 'Lats · Mid-Back · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell (each arm)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 25 },
    setupTips: [
      'Place one hand and knee on a flat bench (or brace your hand on the bench with both feet staggered on the floor).',
      'Pull the dumbbell back toward your hip pocket—not straight up to your armpit—keeping your torso level.',
    ],
    why: {
      leighton:
        'Builds asymmetric pulling strength and anti-rotation core stability with heavy dumbbells.',
      kini:
        'Super approachable back toner that targets lats and waist stabilizers without needing a machine.',
    },
    swaps: ['seated-cable-row', 'db-bent-over-row', 'lat-pulldown'],
  },
  'db-bent-over-row': {
    id: 'db-bent-over-row',
    name: 'Dumbbell Bent-Over Row',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Upper Back · Lats · Posterior Chain',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 45, kini: 17.5 },
    setupTips: [
      'Hinge hips back ~45° with a flat back and soft knees; let dumbbells hang directly under shoulders.',
      'Pull both dumbbells toward your hips, squeeze shoulder blades for a beat, and lower under control.',
    ],
    why: {
      leighton:
        'Great cross-training hinge-and-row combo that strengthens your golf address posture under fatigue.',
      kini:
        'Pairs effortlessly into dumbbell circuits—tones your entire back while firing up your core and glutes.',
    },
    swaps: ['single-arm-db-row', 'seated-cable-row'],
  },
  'cable-face-pulls': {
    id: 'cable-face-pulls',
    name: 'Cable Rope Face Pulls',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · Upper-Chest Pulley + Rope',
    muscleGroup: 'Rear Delts · Rotator Cuff · Upper Back',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 50, kini: 25 },
    setupTips: [
      'Set the rope attachment around face/upper-chest height and grab with thumbs pointing back toward you.',
      'Pull the rope apart toward your forehead/ears while pulling your hands back past your shoulders.',
      'Pause 1 second at the squeeze—this is about clean control, not max weight.',
    ],
    why: {
      leighton:
        'Gold-standard shoulder health & external rotation exercise—keeps your lead and trail shoulders bulletproof for golf.',
      kini:
        'Sculpts the back of your shoulders and opens up your chest for effortless, tall posture.',
    },
    swaps: ['db-lateral-raises', 'seated-cable-row'],
  },
  'cable-tricep-pushdown': {
    id: 'cable-tricep-pushdown',
    name: 'Cable Rope Tricep Pushdowns',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · High Pulley + Rope',
    muscleGroup: 'Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 60, kini: 25 },
    setupTips: [
      'Pin your elbows gently to your ribcage and lean forward slightly.',
      'Press the rope down and spread the ends apart at the bottom to squeeze the back of your arms.',
    ],
    why: {
      leighton:
        'Adds lockout strength to your bench press and keeps elbows strong through impact.',
      kini:
        'Clean, targeted arm-toning move for the back of your arms—zero neck or shoulder strain.',
    },
    swaps: ['db-bicep-curls', 'incline-pushups'],
  },
  'db-bicep-curls': {
    id: 'db-bicep-curls',
    name: 'Alternating Dumbbell Bicep Curls',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Biceps · Forearms',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 30, kini: 12.5 },
    setupTips: [
      'Stand tall with elbows tucked gently at your sides; curl one dumbbell up while rotating your palm upward.',
      'Avoid swinging your torso—lower slowly for 2 seconds for maximum tone.',
    ],
    why: {
      leighton:
        'Balances heavy pressing and strengthens forearm/elbow tendons for long off-season golf practice.',
      kini:
        'Classic arm-sculpting finisher that pairs smoothly with tricep pushdowns.',
    },
    swaps: ['cable-tricep-pushdown'],
  },

  // ================= LOWER BODY =================
  'barbell-back-squat': {
    id: 'barbell-back-squat',
    name: 'Barbell Back Squat',
    equipmentId: 'power-rack',
    chalkZone: 'Ground Floor Lifting Bays · Power Rack',
    muscleGroup: 'Quads · Glutes · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 120,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 5,
    baseWeight: { leighton: 205, kini: 75 },
    setupTips: [
      'Set safety pins just below bottom squat height; rest bar solidly across your upper traps (not your neck).',
      'Take a big breath into your belly, push knees out slightly over toes, and sit down until thighs are at least parallel.',
      'Drive through your whole foot—think "push the floor away" on the way up.',
    ],
    why: {
      leighton:
        'Ground-reaction force is the #1 driver of golf clubhead speed—heavy squats build explosive leg drive from the turf.',
      kini:
        'Full lower-body strength builder that powers up glutes, quads, and core stability.',
    },
    swaps: ['db-goblet-squat', 'db-bulgarian-split-squat', 'leg-extension-machine'],
  },
  'trap-bar-deadlift': {
    id: 'trap-bar-deadlift',
    name: 'Barbell / Trap Bar Deadlift',
    equipmentId: 'power-rack',
    chalkZone: 'Ground Floor Lifting Bays · Lifting Platform',
    muscleGroup: 'Glutes · Hamstrings · Full Back · Grip',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 150,
    weightUnitNote: 'total barbell / trap bar',
    incrementLbs: 10,
    baseWeight: { leighton: 245, kini: 95 },
    setupTips: [
      'Stand with mid-foot centered under the bar (or inside the trap bar); hinge hips back and grip firmly.',
      'Pull your chest tall to take the slack out of the bar, brace your abs hard, and drive feet through the floor.',
      'Stand tall squeezing glutes at the top—no need to lean far backward.',
    ],
    why: {
      leighton:
        'King of off-season athletic power—builds posterior chain strength, grip, and explosive hip extension for longer drives.',
      kini:
        'Builds full-body posterior strength and bulletproof hamstrings/glutes.',
    },
    swaps: ['barbell-rdl', 'db-rdl', 'hip-thrust'],
  },
  'barbell-rdl': {
    id: 'barbell-rdl',
    name: 'Barbell Romanian Deadlift (RDL)',
    equipmentId: 'power-rack',
    chalkZone: 'Ground Floor Lifting Bays · Platform',
    muscleGroup: 'Hamstrings · Glutes · Lower Back',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 105,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 5,
    baseWeight: { leighton: 185, kini: 65 },
    setupTips: [
      'Start standing tall with soft knees; glide the bar right along your thighs as you push your hips straight back.',
      'Stop around mid-shin when you feel a crisp hamstring stretch (keep your back flat—never round).',
      'Drive hips forward crisply to stand tall and squeeze glutes.',
    ],
    why: {
      leighton:
        'Trains the exact hip-hinge posture of your golf setup while bulletproofing hamstrings and lower back.',
      kini:
        'Incredible hamstring and glute sculptor that also protects your legs during long runs.',
    },
    swaps: ['db-rdl', 'seated-leg-curl', 'hip-thrust'],
  },
  'db-rdl': {
    id: 'db-rdl',
    name: 'Dumbbell Romanian Deadlift (RDL)',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Hamstrings · Glutes',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 27.5 },
    setupTips: [
      'Hold dumbbells in front of your thighs with a proud chest and a tiny unlock in your knees.',
      'Imagine shutting a car door behind you with your hips while sliding the dumbbells down close to your shins.',
      'Pause at mid-shin when you feel a deep stretch in your hamstrings, then drive hips forward to stand.',
    ],
    why: {
      leighton:
        'Zero-setup hinge power that strengthens hamstrings, glutes, and hip flexibility without waiting for a barbell.',
      kini:
        'Calibrated to your 25–30 lb range—one of the best moves for sculpting glutes/hamstrings and keeping running stride strong.',
    },
    swaps: ['barbell-rdl', 'seated-leg-curl', 'hip-thrust'],
  },
  'hip-thrust': {
    id: 'hip-thrust',
    name: 'Barbell or Dumbbell Hip Thrust',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Flat Bench + Pad',
    muscleGroup: 'Glutes · Hamstrings',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'total weight (barbell or heavy DB)',
    incrementLbs: 5,
    baseWeight: { leighton: 155, kini: 95 },
    setupTips: [
      'Rest your upper back (right below shoulder blades) across a flat bench; place a pad or heavy dumbbell across your hips.',
      'Walk feet out so shins are vertical at the top; keep your chin gently tucked looking forward—not at the ceiling.',
      'Drive through your heels, squeeze glutes hard for 1 full second at the top, and lower smoothly.',
    ],
    why: {
      leighton:
        'Direct glute power builder—strong glutes snap your hips open in the downswing and protect your lower back.',
      kini:
        'The #1 glute builder in the gym—high payoff, super knee-friendly, and powers up your uphill running stride.',
    },
    swaps: ['db-rdl', 'cable-glute-kickback', 'db-bulgarian-split-squat'],
  },
  'db-bulgarian-split-squat': {
    id: 'db-bulgarian-split-squat',
    name: 'Dumbbell Bulgarian Split Squat',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor · Flat Bench',
    muscleGroup: 'Glutes · Quads · Single-Leg Balance',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per dumbbell (each leg)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 37.5, kini: 15 },
    setupTips: [
      'Stand ~2 feet in front of a bench and rest the laces of your back foot on the pad (use the back leg just for balance).',
      'Lean your torso slightly forward (~15°) to load the front glute; lower smoothly until your back knee hovers near the floor.',
      'Drive up through your front mid-foot and heel. Finish all reps on one leg before switching.',
    ],
    why: {
      leighton:
        'Builds rock-solid lead-leg posting strength so you transfer every ounce of energy into the golf ball without swaying.',
      kini:
        'Calibrated to your 15–17.5 lb working weight—sculpts glutes & quads while building single-leg stability that prevents running injuries.',
    },
    swaps: ['db-walking-lunges', 'db-goblet-squat', 'alternating-reverse-lunges'],
  },
  'db-goblet-squat': {
    id: 'db-goblet-squat',
    name: 'Dumbbell Goblet Squat',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight Floor',
    muscleGroup: 'Quads · Glutes · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs (1 dumbbell held vertically)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Cup one dumbbell vertically tight against your chest with elbows tucked down.',
      'Sit smoothly between your knees keeping your chest proud and heels glued to the floor.',
      'Drive straight up and squeeze glutes at the top.',
    ],
    why: {
      leighton:
        'Great athletic squat that opens hip mobility while letting your torso stay super upright.',
      kini:
        'Effortless setup, lights up quads, glutes, and deep core all at once without loading your spine.',
    },
    swaps: ['barbell-back-squat', 'db-bulgarian-split-squat', 'leg-extension-machine'],
  },
  'seated-leg-curl': {
    id: 'seated-leg-curl',
    name: 'Seated / Lying Leg Curl Machine',
    equipmentId: 'leg-curl',
    chalkZone: 'Selectorized Machine Zone · Leg Curl',
    muscleGroup: 'Hamstrings',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 120, kini: 65 },
    setupTips: [
      'Line your knee joint up with the machine pivot dot and secure the lap pad snugly.',
      'Curl smoothly all the way back, pause 1 second at the squeeze, and take 2 full seconds returning.',
    ],
    why: {
      leighton:
        'Isolates hamstrings safely after heavy squats/RDLs to keep knees balanced and athletic.',
      kini:
        'Shapes the back of the legs and strengthens hamstrings to keep your knees feeling great on 30–60 min runs.',
    },
    swaps: ['db-rdl', 'hip-thrust'],
  },
  'leg-extension-machine': {
    id: 'leg-extension-machine',
    name: 'Leg Extension Machine',
    equipmentId: 'leg-extension',
    chalkZone: 'Selectorized Machine Zone · Leg Extension',
    muscleGroup: 'Quads',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 130, kini: 60 },
    setupTips: [
      'Adjust backrest so knees align with the pivot point and ankle pad sits comfortably above your shoes.',
      'Extend smoothly to straight legs, squeeze quads for 1 beat, and lower with control.',
    ],
    why: {
      leighton:
        'Targeted quad strength and knee-tendon resilience when squat racks are taken.',
      kini:
        'Clean quad sculptor with zero lower-back fatigue.',
    },
    swaps: ['db-goblet-squat', 'db-walking-lunges'],
  },
  'cable-glute-kickback': {
    id: 'cable-glute-kickback',
    name: 'Cable Glute Kickbacks',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · Low Pulley + Ankle Strap',
    muscleGroup: 'Glutes',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs pin stack (each leg)',
    incrementLbs: 5,
    baseWeight: { leighton: 35, kini: 20 },
    setupTips: [
      'Clip an ankle strap to the lowest pulley; face the tower and hold the frame with a slight forward lean.',
      'Keep your core braced (no arching lower back!) and drive your heel straight back & slightly out, squeezing the glute.',
    ],
    why: {
      leighton:
        'Great glute activation and hip-extension isolation without loading your spine.',
      kini:
        'Pure glute finisher—keeps constant cable tension on the glutes for awesome shape and tone.',
    },
    swaps: ['hip-thrust', 'db-walking-lunges'],
  },
  'db-walking-lunges': {
    id: 'db-walking-lunges',
    name: 'Dumbbell Walking Lunges',
    equipmentId: 'dumbbells',
    chalkZone: 'Turf / Open Floor Corridor',
    muscleGroup: 'Glutes · Quads · Conditioning',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell (total steps)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Hold dumbbells at your sides and take smooth, medium-long strides down the open floor.',
      'Gently tap or hover your back knee near the floor, then drive through the front heel into your next step.',
    ],
    why: {
      leighton:
        'Builds dynamic single-leg strength, hip flexor length, and athletic conditioning.',
      kini:
        'Sculpts legs and glutes dynamically while getting your heart rate gently elevated.',
    },
    swaps: ['alternating-reverse-lunges', 'db-bulgarian-split-squat'],
  },

  // ================= WEIGHTED & FUNCTIONAL ABS + GOLF POWER =================
  'weighted-cable-crunch': {
    id: 'weighted-cable-crunch',
    name: 'Weighted Kneeling Cable Crunch',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · High Pulley + Rope + Mat',
    muscleGroup: 'Upper & Lower Abs (Weighted)',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 90, kini: 45 },
    setupTips: [
      'Kneel on a mat facing the high pulley holding the rope ends right beside your temples/ears.',
      'Lock your hips in place—do NOT sit back on your heels. Instead, curl your ribcage down toward your pelvis like crunching an accordion.',
      'Exhale hard at the bottom squeeze for 1 full second, then slowly uncurl to a gentle stretch.',
    ],
    why: {
      leighton:
        'Builds thick, resilient weighted abs that protect your spine and transfer rotational torque through your golf swing.',
      kini:
        'The #1 weighted ab exercise for crisp definition—progressive cable load tones your abs far faster than endless bodyweight crunches.',
    },
    swaps: ['hanging-knee-raises', 'weighted-dead-bugs', 'db-plank-pull-throughs'],
  },
  'hanging-knee-raises': {
    id: 'hanging-knee-raises',
    name: 'Hanging Knee / Leg Raises',
    equipmentId: 'power-rack',
    chalkZone: 'Ground Floor Power Rack · Pull-Up Bar',
    muscleGroup: 'Lower Abs · Hip Flexors · Grip',
    category: 'core',
    loggingType: 'bodyweight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'bodyweight (add light DB between feet to progress)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Hang smoothly from a Chalk power rack bar (or use hanging ab straps if available) with shoulders engaged—don’t swing.',
      'Tuck your tailbone under and curl your knees (or straight legs for Leighton) up toward your chest using your lower abs.',
      'Lower slowly for 2 seconds to stop momentum before the next rep.',
    ],
    why: {
      leighton:
        'Builds functional lower-ab strength and grip endurance simultaneously—progress to straight-leg raises as it gets easy.',
      kini:
        'Targets the lower abs cleanly with zero neck strain—curling the pelvis up at the top is the secret to feeling the burn.',
    },
    swaps: ['weighted-dead-bugs', 'weighted-cable-crunch', 'db-plank-pull-throughs'],
  },
  'cable-golf-chops': {
    id: 'cable-golf-chops',
    name: 'High-to-Low Cable Woodchops',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · High Pulley + D-Handle',
    muscleGroup: 'Obliques · Rotational Core · Golf Power',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack (each side)',
    incrementLbs: 5,
    baseWeight: { leighton: 50, kini: 22.5 },
    setupTips: [
      'Stand sideways to a high cable pulley with feet wider than shoulder width and arms fairly straight.',
      'Rotate from your hips and ribcage—NOT just pulling with your arms—driving the handle diagonally down across your body.',
      'For Leighton: explode crisply on the chop (like a downswing), then control the return slowly.',
    ],
    why: {
      leighton:
        'Directly trains downswing rotational speed and X-factor separation between hips and torso for extra yards off the tee.',
      kini:
        'Sculpts your obliques and cinch-waist rotational muscles functionally while standing—feels athletic and energizing.',
    },
    swaps: ['low-to-high-cable-lift', 'cable-pallof-press', 'db-suitcase-carry'],
  },
  'low-to-high-cable-lift': {
    id: 'low-to-high-cable-lift',
    name: 'Explosive Low-to-High Cable Rotational Lift',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · Low Pulley + D-Handle',
    muscleGroup: 'Obliques · Hips · Thoracic Rotation',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack (each side)',
    incrementLbs: 5,
    baseWeight: { leighton: 45, kini: 20 },
    setupTips: [
      'Set the pulley near the bottom; stand sideways in an athletic stance (or half-kneeling for extra core focus).',
      'Start low by your outside hip, then drive through your trail hip and rotate cleanly upward across your chest to finish high.',
      'Keep both arms extended smoothly and pivot your back foot naturally.',
    ],
    why: {
      leighton:
        'Pure clubhead-speed builder—trains explosive hip-to-ribcage follow-through and thoracic mobility on both sides.',
      kini:
        'Carves diagonal obliques and connects your hips to your upper body for functional, toned core strength.',
    },
    swaps: ['cable-golf-chops', 'cable-pallof-press', 'weighted-cable-crunch'],
  },
  'cable-pallof-press': {
    id: 'cable-pallof-press',
    name: 'Cable Pallof Press (Anti-Rotation Core)',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover Tower · Chest-Height Pulley',
    muscleGroup: 'Deep Core · Obliques · Spine Stability',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs pin stack (each side)',
    incrementLbs: 5,
    baseWeight: { leighton: 40, kini: 20 },
    setupTips: [
      'Stand sideways to a chest-height cable with D-handle held at the center of your sternum; step out until there is firm tension.',
      'Press your hands straight out in front of your chest, resisting the cable’s urge to twist you back.',
      'Hold for 2 full seconds with arms extended, pull back to chest, and repeat on both sides.',
    ],
    why: {
      leighton:
        'Teaches your core to brake and stabilize against high rotational forces—crucial for golf consistency and back longevity.',
      kini:
        'Activates your deep transverse abs (nature’s corset) for functional waist toning and rock-solid running posture.',
    },
    swaps: ['db-suitcase-carry', 'weighted-dead-bugs', 'cable-golf-chops'],
  },
  'weighted-dead-bugs': {
    id: 'weighted-dead-bugs',
    name: 'Weighted Dumbbell Dead Bugs',
    equipmentId: 'turf-mat',
    chalkZone: 'Stretching & Functional Mat Area + Dumbbell',
    muscleGroup: 'Deep Core · Lower Abs',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB held overhead)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 25, kini: 12.5 },
    setupTips: [
      'Lie on your back holding one dumbbell straight up over your chest with knees bent 90° above your hips.',
      'Press your lower back firmly into the mat—zero gap underneath.',
      'Slowly extend one leg low toward the floor while slightly reaching the dumbbell back; exhale and return without letting your back arch.',
    ],
    why: {
      leighton:
        'Bulletproofs deep spinal bracing while teaching hips to move independently from your lower back.',
      kini:
        'Deep, flat-stomach core toner—adding a dumbbell overhead makes every slow rep light up your entire midsection.',
    },
    swaps: ['weighted-cable-crunch', 'db-plank-pull-throughs', 'hanging-knee-raises'],
  },
  'db-plank-pull-throughs': {
    id: 'db-plank-pull-throughs',
    name: 'Dumbbell Plank Pull-Throughs',
    equipmentId: 'turf-mat',
    chalkZone: 'Stretching & Functional Mat Area + Dumbbell',
    muscleGroup: 'Full Core · Obliques · Shoulders',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 dumbbell · total pulls)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Set up in a strong high plank with feet slightly wider than hip-width and one dumbbell resting just outside your left hand.',
      'Reach your right hand underneath your body, grab the dumbbell, and drag it smoothly across to your right side.',
      'Keep your hips frozen parallel to the floor—imagine balancing a cup of coffee on your lower back!',
    ],
    why: {
      leighton:
        'Elite anti-rotation weighted core work—trains rock-solid trunk stability and shoulder endurance.',
      kini:
        'Functional ab-toning powerhouse that fires up your entire core, obliques, and arms without doing a single sit-up.',
    },
    swaps: ['weighted-dead-bugs', 'weighted-cable-crunch', 'db-suitcase-carry'],
  },
  'db-suitcase-carry': {
    id: 'db-suitcase-carry',
    name: 'Single-Arm Dumbbell Suitcase Carry',
    equipmentId: 'dumbbells',
    chalkZone: 'Open Floor / Turf Corridor',
    muscleGroup: 'Obliques · Deep Core · Grip',
    category: 'core',
    loggingType: 'weight_time',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB · seconds per side)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Hold one heavy dumbbell or kettlebell in ONE hand only (like carrying a heavy suitcase).',
      'Stand completely tall—resist leaning toward or away from the weight—and walk slowly and deliberately for the target seconds.',
      'Switch hands and repeat on the other side.',
    ],
    why: {
      leighton:
        'Heavy lateral core bracing + grip strength—prevents side-bend breakdown in your golf swing and feels awesome.',
      kini:
        'Secret weapon for sculpting your waist and obliques functionally while strengthening hips for long runs.',
    },
    swaps: ['cable-pallof-press', 'cable-golf-chops', 'db-plank-pull-throughs'],
  },

  // ================= DB & BODYWEIGHT CROSS-TRAINING =================
  'db-goblet-squat-press': {
    id: 'db-goblet-squat-press',
    name: 'Dumbbell Squat to Overhead Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight / Functional Floor',
    muscleGroup: 'Full Body · Quads · Glutes · Shoulders',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 12.5 },
    setupTips: [
      'Hold dumbbells at shoulder height, sit smoothly into a controlled squat, then use the leg drive to press straight overhead.',
      'Move with a steady, athletic rhythm—exhale as you press up.',
    ],
    why: {
      leighton:
        'Links lower-body leg drive directly into upper-body speed—great conditioning without needing bikes or sleds.',
      kini:
        'Heart-pumping full-body cross-training staple that tones legs, glutes, shoulders, and abs in one fluid motion.',
    },
    swaps: ['single-arm-db-thruster', 'db-goblet-squat'],
  },
  'single-arm-db-thruster': {
    id: 'single-arm-db-thruster',
    name: 'Single-Arm Dumbbell Thrusters',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight / Functional Floor',
    muscleGroup: 'Full Body · Rotational Core · Legs',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB · reps each arm)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 40, kini: 15 },
    setupTips: [
      'Rack one dumbbell at your right shoulder with your free arm out slightly for balance.',
      'Drop into a crisp squat, then explode upward driving the dumbbell overhead in one connected motion.',
      'Complete reps on one arm, then switch sides.',
    ],
    why: {
      leighton:
        'Explosive unilateral ground-to-sky power—mimics driving off the ground for faster golf clubhead speed.',
      kini:
        'Fun, dynamic cross-training move that spikes your heart rate and challenges your core to stay centered.',
    },
    swaps: ['db-goblet-squat-press', 'db-goblet-squat'],
  },
  'goblet-cossack-squat': {
    id: 'goblet-cossack-squat',
    name: 'Goblet Cossack Squats (Lateral Mobility)',
    equipmentId: 'dumbbells',
    chalkZone: 'Stretching & Functional Floor + Light DB',
    muscleGroup: 'Hips · Inner Thighs · Glutes · Mobility',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB · total alternating reps)',
    incrementLbs: 5,
    baseWeight: { leighton: 25, kini: 12.5 },
    setupTips: [
      'Take a wide stance holding a light dumbbell at your chest as a counterbalance.',
      'Shift your hips sideways and sink down over your right heel while keeping your left leg straight (toes can point up).',
      'Push smoothly back to center and alternate sides—focus on smooth depth and hip mobility.',
    ],
    why: {
      leighton:
        'Game-changer for golf hip mobility and lateral weight shift—unlocks deeper hip turn without losing posture.',
      kini:
        'Tones inner thighs and glutes while opening up tight runner hips.',
    },
    swaps: ['alternating-reverse-lunges', 'db-goblet-squat'],
  },
  'alternating-reverse-lunges': {
    id: 'alternating-reverse-lunges',
    name: 'Dumbbell Alternating Reverse Lunges',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free Weight / Functional Floor',
    muscleGroup: 'Glutes · Quads · Balance',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell (total reps)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Hold dumbbells by your sides, step smoothly backward into a controlled lunge, and lightly kiss your back knee toward the floor.',
      'Drive through your front foot to stand tall, then switch legs.',
    ],
    why: {
      leighton:
        'Knee-friendly single-leg conditioning that keeps hips strong and balanced.',
      kini:
        'Ultra-smooth circuit staple—easy on the knees while sculpting glutes and keeping your heart rate up.',
    },
    swaps: ['db-walking-lunges', 'db-goblet-squat'],
  },
  'incline-pushups': {
    id: 'incline-pushups',
    name: 'Push-Ups (Floor or Bench-Elevated)',
    equipmentId: 'turf-mat',
    chalkZone: 'Functional Floor / Flat Bench',
    muscleGroup: 'Chest · Arms · Core',
    category: 'crosstraining',
    loggingType: 'bodyweight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'bodyweight',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Keep a straight line from head to heels—glutes and abs gently braced.',
      'Lower chest with control to the floor (or sturdy bench edge for clean full-range reps) with elbows at ~45°.',
    ],
    why: {
      leighton:
        'Great bodyweight upper-body & plank endurance finisher in cross-training circuits.',
      kini:
        'Sculpts chest, shoulders, arms, and abs simultaneously—use a bench edge whenever you want super crisp full depth.',
    },
    swaps: ['db-chest-press', 'cable-chest-press'],
  },
  'db-renegade-rows': {
    id: 'db-renegade-rows',
    name: 'Dumbbell Renegade Rows',
    equipmentId: 'dumbbells',
    chalkZone: 'Functional Mat Area · Hex Dumbbells',
    muscleGroup: 'Back · Core · Shoulders',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell (total alternating rows)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Start in a strong high plank gripping two sturdy hex dumbbells with feet set wider than your hips for stability.',
      'Press one dumbbell firmly into the floor as you row the other to your hip—keep hips squared without twisting!',
    ],
    why: {
      leighton:
        'Brutal, efficient upper-back + anti-rotation core circuit combo.',
      kini:
        'Double-duty toning move that hits back, arms, and deep abs all in one circuit station.',
    },
    swaps: ['db-bent-over-row', 'db-plank-pull-throughs'],
  },

  // ================= EASY STEADY CARDIO & RUNNING =================
  'easy-steady-run': {
    id: 'easy-steady-run',
    name: 'Easy Steady Run',
    equipmentId: 'treadmill',
    chalkZone: 'Cardio Deck Treadmill · or Williamsburg Outdoor',
    muscleGroup: 'Aerobic Base · Endurance · Recovery',
    category: 'cardio',
    loggingType: 'cardio_run',
    defaultRestSeconds: 0,
    weightUnitNote: 'minutes & miles (easy conversational pace)',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Keep this purely easy & steady—no stressful intervals! You should be able to speak in full sentences the whole time.',
      'On Chalk’s treadmill, set a gentle 1% incline to mimic flat Williamsburg streets.',
      'Running outdoors? McCarren Park loop or East River Waterfront (Domino Park → Greenpoint) are flat, scenic options.',
    ],
    why: {
      leighton:
        'Just 1 easy run per week builds heart health and 18-hole walking stamina without eating into your heavy off-season strength.',
      kini:
        'Tailored to your 9:45/mi half-marathon engine—cruise comfortably around ~10:15–10:45/mi for 30–60 mins to build effortless endurance.',
    },
    swaps: ['steady-stair-elliptical'],
  },
  'steady-stair-elliptical': {
    id: 'steady-stair-elliptical',
    name: 'Easy Steady Cardio (Stair Climber / Incline Walk / Elliptical)',
    equipmentId: 'stair-elliptical',
    chalkZone: 'Cardio Deck · Stair Climber, Treadmill, or Elliptical',
    muscleGroup: 'Aerobic Conditioning · Glutes · Low-Impact',
    category: 'cardio',
    loggingType: 'cardio_steady',
    defaultRestSeconds: 0,
    weightUnitNote: 'minutes (steady Zone-2 effort)',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Pick whichever Chalk cardio deck machine feels best today: Stair Climber (light hands, stand tall!), Incline Treadmill Walk (8–10% incline @ 3.0–3.3 mph), or Elliptical.',
      'Stay in a smooth, steady Zone-2 rhythm where you’re lightly sweating but never gasping.',
    ],
    why: {
      leighton:
        'Low-impact conditioning that flushes out leg soreness without beating up your joints.',
      kini:
        'Adds extra aerobic conditioning & glute endurance alongside your 1 weekly run—super gentle on your legs.',
    },
    swaps: ['easy-steady-run'],
  },
};
