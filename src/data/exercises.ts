import { Exercise } from '../types';

export const EXERCISES: Record<string, Exercise> = {
  // ================= UPPER PUSH =================
  'barbell-bench-press': {
    id: 'barbell-bench-press',
    name: 'Atlantis Barbell Bench Press',
    equipmentId: 'atlantis-benches',
    chalkZone: 'Barbell Room · Matte-Black Atlantis Flat Bench (2×)',
    muscleGroup: 'Chest · Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 120,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 5,
    baseWeight: { leighton: 165, kini: 65 },
    setupTips: [
      'Use one of Chalk’s two matte-black Atlantis Olympic flat benches; set eyes directly under the bar and plant feet firmly.',
      'Lower the bar with control to mid-chest (2 seconds down), then drive smoothly up without bouncing.',
      'Keep elbows tucked ~45° from your ribs to keep shoulders healthy for golf and heavy off-season lifting.',
    ],
    why: {
      leighton:
        'Off-season upper-body strength anchor on Chalk’s Atlantis benches—builds pressing power and trail-side drive for higher clubhead speed.',
      kini:
        'Classic compound upper-body builder that strengthens chest, shoulders, and arms all at once.',
    },
    swaps: ['db-chest-press', 'incline-db-press', 'cable-chest-press', 'machine-chest-press'],
  },
  'db-chest-press': {
    id: 'db-chest-press',
    name: 'Dumbbell Chest Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell Rack & Flat Bench',
    muscleGroup: 'Chest · Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 25 },
    setupTips: [
      'Grab from Chalk’s 3-tier GPI urethane rack (includes 2.5 lb half-increments like 22.5 & 27.5 lb for smooth progression!).',
      'Hold dumbbells at a comfortable 30–45° angle rather than flared straight out to the sides.',
      'Lower until elbows dip slightly below bench level for a full stretch, then press smoothly back together.',
    ],
    why: {
      leighton:
        'Independent dumbbell pressing fixes left/right imbalances and lets your shoulders move through a natural, golf-friendly arc.',
      kini:
        'Calibrated right to your 25 lb dumbbells—builds balanced pushing strength and tones chest, shoulders, and triceps.',
    },
    swaps: ['incline-db-press', 'cable-chest-press', 'machine-chest-press', 'cybex-pec-deck'],
  },
  'incline-db-press': {
    id: 'incline-db-press',
    name: 'Incline Dumbbell Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · Adjustable FID Bench (30°)',
    muscleGroup: 'Upper Chest · Front Shoulders',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 55, kini: 20 },
    setupTips: [
      'Set an adjustable FID bench to a modest 30° incline (2nd notch—not too upright) or swap to the Atlantis Incline Bench.',
      'Keep shoulder blades tucked against the pad and drive dumbbells straight up over your upper chest.',
      'Control the descent for 2 seconds; avoid clanking the dumbbells hard at the top.',
    ],
    why: {
      leighton:
        'Builds upper chest and shoulder stability while keeping your rotator cuffs happy during heavy off-season lifting.',
      kini:
        'Shapes upper chest and shoulders while improving posture—super joint-friendly and easy to set up.',
    },
    swaps: ['db-chest-press', 'cable-chest-press', 'machine-chest-press', 'cybex-pec-deck'],
  },
  'cable-chest-press': {
    id: 'cable-chest-press',
    name: 'Standing Split-Stance Cable Chest Press',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · Chest-Height Pulleys',
    muscleGroup: 'Chest · Core Stability',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per cable stack',
    incrementLbs: 5,
    baseWeight: { leighton: 45, kini: 20 },
    setupTips: [
      'Use Chalk’s open-span dual adjustable pulley crossover (or either multi-station cable jungle) with D-handles at chest height.',
      'Step into a staggered athletic split stance and brace your abs tight—no arching your lower back.',
      'Press handles forward and slightly together in front of your chest, then return slowly under tension.',
    ],
    why: {
      leighton:
        'Combines chest strength with athletic standing core bracing—mirroring the grounded power stance of a golf swing.',
      kini:
        'Sculpts chest and arms while firing up your abs to stay balanced—great functional alternative when benches are full.',
    },
    swaps: ['db-chest-press', 'machine-chest-press', 'cybex-pec-deck', 'incline-pushups'],
  },
  'machine-chest-press': {
    id: 'machine-chest-press',
    name: 'Strive SmartStrength Chest Press',
    equipmentId: 'strive-cybex',
    chalkZone: 'L1 Brick Window Wall · Strive Machine Row (Red Cam Dial)',
    muscleGroup: 'Chest · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 135, kini: 50 },
    setupTips: [
      'Chalk’s Strive SmartStrength machines have a signature red cam dial: set it to Position 2 (mid-range) for balanced tension.',
      'Adjust the seat so handles line up with mid-chest, keep upper back flat, and press smoothly without harsh lockouts.',
    ],
    why: {
      leighton:
        'Fast, zero-setup chest strength work on Chalk’s Strive line when Atlantis benches are busy.',
      kini:
        'Guided smooth path with variable cam tension that isolates chest and arms cleanly without balancing weights.',
    },
    swaps: ['db-chest-press', 'cable-chest-press', 'cybex-pec-deck', 'incline-db-press'],
  },
  'cybex-pec-deck': {
    id: 'cybex-pec-deck',
    name: 'Cybex Pec Deck / Rear Delt Fly',
    equipmentId: 'strive-cybex',
    chalkZone: 'L1 Stairwell Railing · Cybex Curved-Arch Fly Machine',
    muscleGroup: 'Chest or Rear Shoulders · Posture',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 110, kini: 45 },
    setupTips: [
      'Face outward for Chest Fly (arms wide, hug a big tree); face the pad with handles flipped back for Rear Delt Fly (posture gold!).',
      'Keep shoulders relaxed down away from your ears and pause 1 full second at the squeeze.',
    ],
    why: {
      leighton:
        'Flip it to Rear Delt Fly to bulletproof your upper back and shoulder rotation for golf longevity.',
      kini:
        'Effortless posture & upper-back sculptor right along Chalk’s stairwell railing—zero setup hassle.',
    },
    swaps: ['cable-face-pulls', 'machine-chest-press', 'db-lateral-raises'],
  },
  'seated-db-shoulder-press': {
    id: 'seated-db-shoulder-press',
    name: 'Seated Dumbbell Shoulder Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Rack (12.5 / 15 / 17.5 lb) & Upright Bench',
    muscleGroup: 'Shoulders · Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 45, kini: 15 },
    setupTips: [
      'Set an adjustable bench one notch shy of completely vertical (~80°) so your neck and lower back stay comfortable.',
      'Chalk’s GPI rack has 15 lb and 17.5 lb half-increments so you can progress smoothly without huge jumps.',
      'Keep elbows slightly forward of your shoulders and press overhead smoothly to straight arms.',
    ],
    why: {
      leighton:
        'Builds strong, resilient overhead shoulders and upper-back stability to support a full golf backswing turn.',
      kini:
        'Calibrated right to your 15–17.5 lb working range—tones shoulders cleanly and builds confident overhead strength.',
    },
    swaps: ['standing-db-overhead-press', 'db-lateral-raises', 'incline-db-press'],
  },
  'standing-db-overhead-press': {
    id: 'standing-db-overhead-press',
    name: 'Standing Dumbbell Overhead Press',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell Rack',
    muscleGroup: 'Shoulders · Triceps · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 42.5, kini: 15 },
    setupTips: [
      'Stand tall with feet hip-width apart, squeeze glutes, and brace your ribs down so your lower back stays neutral.',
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
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell Rack (5–50 lb)',
    muscleGroup: 'Side Shoulders',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 20, kini: 7.5 },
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
    swaps: ['seated-db-shoulder-press', 'cable-face-pulls', 'cybex-pec-deck'],
  },

  // ================= UPPER PULL =================
  'chest-supported-tbar-row': {
    id: 'chest-supported-tbar-row',
    name: 'Chest-Supported Plate-Loaded T-Bar Row',
    equipmentId: 'plate-loaded',
    chalkZone: 'Barbell Room · Matte-Black Plate-Loaded T-Bar Row (Apr 2025)',
    muscleGroup: 'Mid-Back · Lats · Rear Shoulders',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'total plates loaded (lbs)',
    incrementLbs: 5,
    baseWeight: { leighton: 90, kini: 35 },
    setupTips: [
      'Plant feet solidly on the angled footplate and rest your sternum firmly on the chest pad (takes 100% of stress off your lower back!).',
      'Use the neutral/medium grip to pull elbows back toward your hips, squeezing shoulder blades hard for 1 full second.',
      'Lower all the way to a deep mid-back stretch before the next pull.',
    ],
    why: {
      leighton:
        'One of Chalk’s best Apr 2025 upgrades—lets you load your upper/mid-back seriously heavy with zero lower-back fatigue before squats, deadlifts, or golf.',
      kini:
        'Chest pad locks your posture in place so you feel every single rep cleanly in your upper back without straining your lower back.',
    },
    swaps: ['seated-cable-row', 'single-arm-db-row', 'plate-loaded-high-row'],
  },
  'plate-loaded-high-row': {
    id: 'plate-loaded-high-row',
    name: 'Plate-Loaded Overhead Lat / High Row',
    equipmentId: 'plate-loaded',
    chalkZone: 'Barbell Room Brick Window Wall · Matte-Black Dual-Arm Frame (Apr 2025)',
    muscleGroup: 'Lats · Upper Back · Unilateral Pull',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per arm (each horn)',
    incrementLbs: 5,
    baseWeight: { leighton: 70, kini: 25 },
    setupTips: [
      'Load equal GPI plates on each independent arm along the brick window wall; lock the thigh pad snugly over your legs.',
      'Pull both arms down & back smoothly (or alternate one arm at a time for extra golf-swing shoulder symmetry!).',
      'Let the arms reach tall overhead at the top for a crisp lat stretch.',
    ],
    why: {
      leighton:
        'Independent dual-arm lat power builds balanced downward pull and lag for clubhead speed while keeping shoulders moving freely.',
      kini:
        'Ultra-smooth plate-loaded pull that shapes your lats and upper back cleanly whenever the cable pulldown is taken.',
    },
    swaps: ['lat-pulldown', 'single-arm-lat-pulldown', 'assisted-pullup-dip'],
  },
  'lat-pulldown': {
    id: 'lat-pulldown',
    name: 'Lat Pulldown Station',
    equipmentId: 'cable-tower',
    chalkZone: 'Multi-Station Cable Jungle (Barbell Room or Machine Aisle) / Strive Row',
    muscleGroup: 'Lats · Upper Back · Biceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 140, kini: 60 },
    setupTips: [
      'Available on both Multi-Station Cable Jungles AND Chalk’s L1 Strive line—lock the thigh pad snugly over your legs.',
      'Lean back very slightly (~15°), lift your chest, and pull elbows straight down toward your pockets.',
      'Control the bar all the way back up for a full lat stretch.',
    ],
    why: {
      leighton:
        'Strong lats create downward lag and clubhead whip in the golf downswing while anchoring heavy deadlifts.',
      kini:
        'Calibrated right to your 60 lb working weight—tones your back, lifts posture, and balances out pushing days.',
    },
    swaps: ['plate-loaded-high-row', 'assisted-pullup-dip', 'single-arm-lat-pulldown', 'seated-cable-row'],
  },
  'assisted-pullup-dip': {
    id: 'assisted-pullup-dip',
    name: 'Assisted Pull-Up (or Dip) Machine',
    equipmentId: 'assisted-pullup',
    chalkZone: 'Machine Aisle · Counterweighted Assisted Chin / Dip Tower',
    muscleGroup: 'Lats · Upper Back · Arms · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs counterweight (lower number = harder!)',
    incrementLbs: 5,
    baseWeight: { leighton: 20, kini: 65 },
    setupTips: [
      'Remember on assisted machines: MORE weight on the pin stack gives you MORE help—reduce counterweight over time as you get stronger!',
      'Set knees steadily on the pad, grab the wide neutral or overhand handles, and pull chest tall toward your hands.',
      'Leighton can also flip the knee pad out of the way for strict bodyweight pull-ups or chest dips!',
    ],
    why: {
      leighton:
        'Great for strict full-range pull-ups or controlled chest dips to build off-season upper-body power.',
      kini:
        'Fastest, most fun way to work toward real unassisted pull-ups while sculpting your back, shoulders, and arms.',
    },
    swaps: ['lat-pulldown', 'plate-loaded-high-row', 'single-arm-lat-pulldown'],
  },
  'single-arm-lat-pulldown': {
    id: 'single-arm-lat-pulldown',
    name: 'Half-Kneeling Single-Arm Cable Pulldown',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · High Pulley',
    muscleGroup: 'Lats · Core · Shoulder Mobility',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack (each arm)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Attach a single D-handle to a high pulley on either cable jungle; kneel on one knee on a mat facing the cable.',
      'Start with arm extended overhead, then rotate palm inward as you pull elbow smoothly toward your hip.',
    ],
    why: {
      leighton:
        'Opens overhead shoulder range and builds unilateral lat power—huge for keeping your trail elbow tucked in the golf swing.',
      kini:
        'Smooth unilateral back sculptor that fixes side-to-side imbalances and gently activates your core.',
    },
    swaps: ['plate-loaded-high-row', 'lat-pulldown', 'single-arm-db-row'],
  },
  'seated-cable-row': {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    equipmentId: 'cable-tower',
    chalkZone: 'Multi-Station Cable Jungle (Barbell Room or Machine Aisle)',
    muscleGroup: 'Mid-Back · Rear Shoulders · Biceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 135, kini: 55 },
    setupTips: [
      'Plant feet on the footrests with knees slightly bent and sit tall with a proud chest.',
      'Pull the handle to your lower ribs, squeezing shoulder blades together for 1 full second without rocking backward.',
    ],
    why: {
      leighton:
        'Builds thick mid-back posture and scapular control so you hold your spine angle cleanly through golf impact.',
      kini:
        'Posture powerhouse—strengthens upper and mid-back to undo desk-slouch and keep shoulders open during runs.',
    },
    swaps: ['chest-supported-tbar-row', 'single-arm-db-row', 'db-bent-over-row'],
  },
  'single-arm-db-row': {
    id: 'single-arm-db-row',
    name: 'Single-Arm Dumbbell Row',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Rack & Flat Bench',
    muscleGroup: 'Lats · Mid-Back · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell (each arm)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 25 },
    setupTips: [
      'Brace one hand on a flat bench with feet staggered firmly on the floor (or one knee on the bench).',
      'Pull the dumbbell back toward your hip pocket—not straight up to your armpit—keeping your torso level.',
    ],
    why: {
      leighton:
        'Builds asymmetric pulling strength and anti-rotation core stability with Chalk’s heavy GPI dumbbells.',
      kini:
        'Super approachable back toner that targets lats and waist stabilizers with zero machine wait.',
    },
    swaps: ['chest-supported-tbar-row', 'seated-cable-row', 'db-bent-over-row'],
  },
  'db-bent-over-row': {
    id: 'db-bent-over-row',
    name: 'Dumbbell Bent-Over Row',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell Rack',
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
    swaps: ['single-arm-db-row', 'chest-supported-tbar-row', 'seated-cable-row'],
  },
  'cable-face-pulls': {
    id: 'cable-face-pulls',
    name: 'Cable Rope Face Pulls',
    equipmentId: 'cable-tower',
    chalkZone: 'Multi-Station Cable Jungle · Upper-Chest Pulley + Rope',
    muscleGroup: 'Rear Delts · Rotator Cuff · Upper Back',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 50, kini: 25 },
    setupTips: [
      'Set the rope attachment around face height and grab with thumbs pointing back toward you.',
      'Pull the rope apart toward your forehead/ears while rotating hands back past your shoulders; pause 1 second at the squeeze.',
    ],
    why: {
      leighton:
        'Gold-standard shoulder health & external rotation move—keeps your lead and trail shoulders bulletproof for golf.',
      kini:
        'Sculpts the back of your shoulders and opens your chest for effortless, tall posture.',
    },
    swaps: ['cybex-pec-deck', 'db-lateral-raises', 'seated-cable-row'],
  },
  'cable-tricep-pushdown': {
    id: 'cable-tricep-pushdown',
    name: 'Cable Rope Tricep Pushdowns',
    equipmentId: 'cable-tower',
    chalkZone: 'Multi-Station Cable Jungle · High Pulley + Rope',
    muscleGroup: 'Triceps',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 60, kini: 25 },
    setupTips: [
      'Pin elbows gently to your ribcage and lean forward slightly.',
      'Press the rope down and spread the ends apart at the bottom to squeeze the back of your arms.',
    ],
    why: {
      leighton:
        'Adds lockout strength to your Atlantis bench press and keeps elbows strong through golf impact.',
      kini:
        'Clean, targeted arm-toning move for the back of your arms—zero neck or shoulder strain.',
    },
    swaps: ['db-bicep-curls', 'incline-pushups'],
  },
  'db-bicep-curls': {
    id: 'db-bicep-curls',
    name: 'Dumbbell or Star Trac Preacher Curls',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbells or Star Trac Preacher Bench',
    muscleGroup: 'Biceps · Forearms',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 30, kini: 12.5 },
    setupTips: [
      'Stand tall curling GPI dumbbells (or grab an EZ-curl preset bar from the barbell-room A-frame rack & use the Star Trac Preacher Bench!).',
      'Keep elbows quiet at your sides and lower slowly for 2 seconds for maximum tone.',
    ],
    why: {
      leighton:
        'Balances heavy pressing and strengthens forearm/elbow tendons for long off-season golf practice.',
      kini:
        'Classic arm-sculpting finisher—also easy to swap onto Chalk’s Strive Seated Bicep Curl machine along the brick wall.',
    },
    swaps: ['cable-tricep-pushdown'],
  },

  // ================= LOWER BODY =================
  'barbell-back-squat': {
    id: 'barbell-back-squat',
    name: 'Barbell Back Squat',
    equipmentId: 'power-rack',
    chalkZone: 'Free-Weight Room · Full Power Cage / Half Rack',
    muscleGroup: 'Quads · Glutes · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 120,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 5,
    baseWeight: { leighton: 205, kini: 75 },
    setupTips: [
      'Set safety pins inside Chalk’s power cage just below bottom squat height; rest bar solidly across your upper traps.',
      'Take a big breath into your belly, push knees out slightly over toes, and sit smoothly to parallel.',
      'Drive through your whole foot—think "push the floor away" on the way up.',
    ],
    why: {
      leighton:
        'Ground-reaction force is the #1 driver of golf clubhead speed—heavy squats build explosive leg drive from the turf.',
      kini:
        'Full lower-body strength builder that powers up glutes, quads, and core stability.',
    },
    swaps: ['leg-press-45', 'db-goblet-squat', 'db-bulgarian-split-squat', 'leg-extension-machine'],
  },
  'leg-press-45': {
    id: 'leg-press-45',
    name: '45° Plate-Loaded Leg Press',
    equipmentId: 'leg-press',
    chalkZone: 'L1 / Lower Machine Room · 45° Leg Press',
    muscleGroup: 'Quads · Glutes · Lower Body',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'total plates loaded (lbs)',
    incrementLbs: 10,
    baseWeight: { leighton: 270, kini: 90 },
    setupTips: [
      'Place feet shoulder-width near the middle-to-upper part of the sled (higher foot placement = more glutes & hamstrings!).',
      'Lower until knees hit ~90° while keeping your lower back glued flat against the pad—never let your tailbone curl up.',
      'Press smoothly through mid-foot & heels without locking your knees harshly at the top.',
    ],
    why: {
      leighton:
        'Awesome heavy leg-drive builder when Chalk’s power racks are busy—lets you safely load your legs with zero spinal fatigue.',
      kini:
        'High-payoff glute & leg sculptor that feels super secure and stable—great alternative to barbell squats.',
    },
    swaps: ['db-goblet-squat', 'barbell-back-squat', 'db-bulgarian-split-squat', 'leg-extension-machine'],
  },
  'trap-bar-deadlift': {
    id: 'trap-bar-deadlift',
    name: 'Barbell Deadlift (Colored Bumpers)',
    equipmentId: 'power-rack',
    chalkZone: 'Free-Weight Room · Dedicated Deadlifts Zone (Colored Bumper Plates)',
    muscleGroup: 'Glutes · Hamstrings · Full Back · Grip',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 150,
    weightUnitNote: 'total barbell (incl. 45 lb bar)',
    incrementLbs: 10,
    baseWeight: { leighton: 245, kini: 95 },
    setupTips: [
      'Set up in Chalk’s signed `Deadlifts` zone with colored competition bumper plates; stand with mid-foot right under the bar.',
      'Pull chest tall to take slack out of the bar, brace your abs hard, and drive feet straight through the floor.',
      'Stand tall squeezing glutes at the top—avoid leaning far backward.',
    ],
    why: {
      leighton:
        'King of off-season athletic power—builds posterior chain strength, grip, and explosive hip extension for longer drives.',
      kini:
        'Builds full-body posterior strength and bulletproof hamstrings/glutes.',
    },
    swaps: ['barbell-rdl', 'db-rdl', 'back-extension-45', 'smith-hip-thrust'],
  },
  'barbell-rdl': {
    id: 'barbell-rdl',
    name: 'Barbell Romanian Deadlift (RDL)',
    equipmentId: 'power-rack',
    chalkZone: 'Free-Weight Room · Lifting Bay / Preset Straight Barbells',
    muscleGroup: 'Hamstrings · Glutes · Lower Back',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 105,
    weightUnitNote: 'total barbell',
    incrementLbs: 5,
    baseWeight: { leighton: 185, kini: 65 },
    setupTips: [
      'Tip: Kini can grab a preset straight barbell straight off Chalk’s barbell-room A-frame rack—zero plate loading!',
      'Keep soft knees and glide the bar right along your thighs as you push hips straight back with a flat back.',
      'Stop around mid-shin at a crisp hamstring stretch, then drive hips forward to stand tall.',
    ],
    why: {
      leighton:
        'Trains the exact hip-hinge posture of your golf setup while bulletproofing hamstrings and lower back.',
      kini:
        'Incredible hamstring and glute sculptor that also protects your legs during long 30–60 min runs.',
    },
    swaps: ['db-rdl', 'back-extension-45', 'seated-leg-curl', 'smith-hip-thrust'],
  },
  'db-rdl': {
    id: 'db-rdl',
    name: 'Dumbbell Romanian Deadlift (RDL)',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell Rack',
    muscleGroup: 'Hamstrings · Glutes',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 65, kini: 27.5 },
    setupTips: [
      'Grab 25, 27.5, or 30 lb dumbbells from Chalk’s GPI rack; stand tall with proud chest and soft knees.',
      'Imagine shutting a car door behind you with your hips while sliding the dumbbells down close to your shins.',
      'Pause at mid-shin when you feel a deep stretch in your hamstrings, then drive hips forward to stand.',
    ],
    why: {
      leighton:
        'Zero-setup hinge power that strengthens hamstrings, glutes, and hip flexibility without waiting for a rack.',
      kini:
        'Calibrated right to your 25–30 lb range—one of the best moves for sculpting glutes/hamstrings and keeping your running stride strong.',
    },
    swaps: ['barbell-rdl', 'back-extension-45', 'seated-leg-curl', 'smith-hip-thrust'],
  },
  'back-extension-45': {
    id: 'back-extension-45',
    name: 'Star Trac 45° Back Extension (Glute & Posterior Focus)',
    equipmentId: 'core-stations',
    chalkZone: 'Free-Weight Room · Star Trac 45° Hyperextension Bench',
    muscleGroup: 'Glutes · Hamstrings · Lower Back',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs (plate or DB hugged to chest)',
    incrementLbs: 5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Adjust the thigh pad right below your hip crease so you can hinge cleanly from the hips.',
      'GLUTE SECRET: Round your upper back slightly, turn toes out 20°, and squeeze your glutes hard to lift—don’t hyperextend past a straight line!',
      'Hug a GPI plate or dumbbell tight to your chest as you get stronger.',
    ],
    why: {
      leighton:
        'Tour-pro secret for bulletproof lower-back & glute endurance through 18 holes and heavy off-season deadlifts.',
      kini:
        'Insanely effective glute and hamstring sculptor right on Chalk’s Star Trac bench—amazing knee-friendly runner armor!',
    },
    swaps: ['db-rdl', 'seated-leg-curl', 'smith-hip-thrust', 'cable-glute-kickback'],
  },
  'smith-hip-thrust': {
    id: 'smith-hip-thrust',
    name: 'Smith Machine (or Bench) Hip Thrust',
    equipmentId: 'smith-machine',
    chalkZone: 'Free-Weight Floor · Counterbalanced Angled Smith Machine + Bench',
    muscleGroup: 'Glutes · Hamstrings',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'total plates loaded (lbs)',
    incrementLbs: 5,
    baseWeight: { leighton: 140, kini: 80 },
    setupTips: [
      'Pull a flat bench perpendicular under Chalk’s counterbalanced angled Smith machine—way faster & easier than wrestling a loose barbell!',
      'Place a pad over your hips, rest upper back right below shoulder blades on the bench, and keep shins vertical at the top.',
      'Keep chin tucked looking forward, drive through heels, and pause 1 full second squeezing glutes at the top.',
    ],
    why: {
      leighton:
        'Direct glute power builder—strong glutes snap your hips open in the golf downswing and protect your lower back.',
      kini:
        'The #1 glute builder in the gym, made super easy & smooth on Chalk’s counterbalanced Smith machine—awesome for uphill running power.',
    },
    swaps: ['hip-thrust', 'back-extension-45', 'cable-glute-kickback', 'db-rdl'],
  },
  'hip-thrust': {
    id: 'hip-thrust',
    name: 'Barbell or Dumbbell Hip Thrust',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · Flat Bench + Heavy DB / Preset Bar',
    muscleGroup: 'Glutes · Hamstrings',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 90,
    weightUnitNote: 'total weight (barbell or heavy DB)',
    incrementLbs: 5,
    baseWeight: { leighton: 155, kini: 95 },
    setupTips: [
      'Rest upper back (below shoulder blades) across a flat bench; place a heavy GPI dumbbell or preset barbell + pad across your hips.',
      'Walk feet out so shins are vertical at the top; keep chin tucked forward and squeeze glutes for 1 full second at lockout.',
    ],
    why: {
      leighton:
        'Explosive glute hip-extension builder whenever the Smith machine is occupied.',
      kini:
        'Zero-wait glute staple using Chalk’s benches and heavy dumbbells or preset bars.',
    },
    swaps: ['smith-hip-thrust', 'back-extension-45', 'cable-glute-kickback'],
  },
  'db-bulgarian-split-squat': {
    id: 'db-bulgarian-split-squat',
    name: 'Dumbbell Bulgarian Split Squat',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Rack (15 / 17.5 lb) & Flat Bench',
    muscleGroup: 'Glutes · Quads · Single-Leg Balance',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs per dumbbell (each leg)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 37.5, kini: 15 },
    setupTips: [
      'Stand ~2 feet in front of a bench with back laces resting lightly on the pad.',
      'Lean torso slightly forward (~15°) to load the front glute; lower smoothly until back knee hovers near the floor.',
      'Drive through your front mid-foot and heel. Finish all reps on one leg before switching.',
    ],
    why: {
      leighton:
        'Builds rock-solid lead-leg posting strength so you transfer every ounce of ground energy into the golf ball without swaying.',
      kini:
        'Calibrated right to your 15–17.5 lb working weight—sculpts glutes & quads while building single-leg stability that prevents running injuries.',
    },
    swaps: ['db-walking-lunges', 'leg-press-45', 'db-goblet-squat', 'alternating-reverse-lunges'],
  },
  'db-goblet-squat': {
    id: 'db-goblet-squat',
    name: 'Dumbbell Goblet Squat',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight Floor · GPI Dumbbell / Kettlebell Rack',
    muscleGroup: 'Quads · Glutes · Core',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 75,
    weightUnitNote: 'lbs (1 DB or kettlebell held vertically)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Cup one GPI dumbbell or kettlebell vertically tight against your chest with elbows tucked down.',
      'Sit smoothly between your knees keeping your chest proud and heels glued to the floor, then drive straight up.',
    ],
    why: {
      leighton:
        'Great athletic squat that opens hip mobility while letting your torso stay super upright.',
      kini:
        'Effortless setup, lights up quads, glutes, and deep core all at once without loading your spine.',
    },
    swaps: ['leg-press-45', 'barbell-back-squat', 'db-bulgarian-split-squat', 'leg-extension-machine'],
  },
  'seated-leg-curl': {
    id: 'seated-leg-curl',
    name: 'Seated Leg Curl Machine',
    equipmentId: 'leg-press',
    chalkZone: 'L1 Machine Row · Lower-Body Selectorized Zone',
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
        'Shapes the back of the legs and strengthens hamstrings to keep knees feeling great on 30–60 min runs.',
    },
    swaps: ['back-extension-45', 'db-rdl', 'smith-hip-thrust'],
  },
  'leg-extension-machine': {
    id: 'leg-extension-machine',
    name: 'Strive SmartStrength Leg Extension',
    equipmentId: 'strive-cybex',
    chalkZone: 'L1 Brick Window Wall · Strive Machine Row (Red Cam Dial)',
    muscleGroup: 'Quads',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 130, kini: 60 },
    setupTips: [
      'Set the Strive red variable-cam dial to Position 2 (mid-range) and align knees with the pivot dot.',
      'Extend smoothly to straight legs, squeeze quads for 1 beat, and lower with 2-second control.',
    ],
    why: {
      leighton:
        'Targeted quad strength and knee-tendon resilience right on Chalk’s confirmed Strive Leg Extension.',
      kini:
        'Clean quad sculptor with zero lower-back fatigue—great for keeping knees bulletproof on runs.',
    },
    swaps: ['leg-press-45', 'db-goblet-squat', 'db-walking-lunges'],
  },
  'cable-glute-kickback': {
    id: 'cable-glute-kickback',
    name: 'Cable Glute Kickbacks',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · Low Pulley + Ankle Strap',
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
    swaps: ['back-extension-45', 'smith-hip-thrust', 'db-walking-lunges'],
  },
  'db-walking-lunges': {
    id: 'db-walking-lunges',
    name: 'Dumbbell Walking Lunges',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight / Open Functional Floor',
    muscleGroup: 'Glutes · Quads · Conditioning',
    category: 'strength',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs per dumbbell (total steps)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Hold GPI dumbbells at your sides and take smooth, medium-long strides.',
      'Hover your back knee softly near the floor, then drive through your front heel into the next step.',
    ],
    why: {
      leighton:
        'Builds dynamic single-leg strength, hip flexor length, and athletic conditioning.',
      kini:
        'Sculpts legs and glutes dynamically while getting your heart rate gently elevated.',
    },
    swaps: ['alternating-reverse-lunges', 'db-bulgarian-split-squat', 'leg-press-45'],
  },

  // ================= WEIGHTED & FUNCTIONAL ABS + GOLF POWER =================
  'hoist-ab-crunch': {
    id: 'hoist-ab-crunch',
    name: 'Hoist ROC-IT Selectorized Ab Crunch',
    equipmentId: 'core-stations',
    chalkZone: 'Machine Aisle · Hoist ROC-IT Rocking Ab Crunch (Curved Shoulder Pads)',
    muscleGroup: 'Upper & Lower Abs (Weighted)',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 95, kini: 50 },
    setupTips: [
      'Sit in Chalk’s Hoist ROC-IT rocking frame, hook ankles under the pads, and hold the dual curved shoulder handles comfortably.',
      'Exhale hard as you curl your ribcage smoothly down toward your hips—let the rocking seat pivot naturally so your abs do 100% of the work.',
      'Pause 1 second at peak contraction, then return slowly for 2 seconds without letting the stack slam.',
    ],
    why: {
      leighton:
        'Chalk’s Hoist ROC-IT machine loads your abs smoothly through a full spinal arc—builds rock-solid weighted core strength for golf torque.',
      kini:
        'Best weighted ab machine on Chalk’s floor! Progressive pin-stack resistance sculpts & tones abs dramatically faster than endless floor crunches.',
    },
    swaps: ['weighted-cable-crunch', 'decline-weighted-crunch', 'hanging-knee-raises'],
  },
  'weighted-cable-crunch': {
    id: 'weighted-cable-crunch',
    name: 'Weighted Kneeling Cable Crunch',
    equipmentId: 'cable-tower',
    chalkZone: 'Multi-Station Cable Jungle · High Pulley + Rope + Mat',
    muscleGroup: 'Upper & Lower Abs (Weighted)',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs pin stack',
    incrementLbs: 5,
    baseWeight: { leighton: 90, kini: 45 },
    setupTips: [
      'Kneel on a mat facing a high pulley holding the rope ends right beside your temples/ears.',
      'Lock hips in place—do NOT sit back on your heels. Curl ribcage down toward your pelvis like crunching an accordion.',
      'Exhale hard at the bottom squeeze for 1 full second, then slowly uncurl.',
    ],
    why: {
      leighton:
        'Builds thick, resilient weighted abs that protect your spine and transfer rotational torque through your golf swing.',
      kini:
        'Top-tier weighted ab exercise for crisp definition—progressive cable load sculpts abs cleanly and pairs great with the Hoist Ab Crunch.',
    },
    swaps: ['hoist-ab-crunch', 'decline-weighted-crunch', 'hanging-knee-raises'],
  },
  'decline-weighted-crunch': {
    id: 'decline-weighted-crunch',
    name: 'Weighted Decline Bench Crunch / Oblique Twist',
    equipmentId: 'core-stations',
    chalkZone: 'Barbell Room · Decline Ab Bench (Dual Leg Rollers)',
    muscleGroup: 'Full Abs · Obliques (Weighted)',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs (plate or DB held at chest)',
    incrementLbs: 5,
    baseWeight: { leighton: 25, kini: 10 },
    setupTips: [
      'Hook legs securely into Chalk’s Decline Ab Bench in the barbell room hugging a light GPI plate or dumbbell to your chest.',
      'Lower halfway back with a gently rounded spine (keep tension on your abs—never arch!), then curl up with an optional controlled side twist.',
    ],
    why: {
      leighton:
        'Weighted eccentric ab strength + controlled oblique rotation right inside the barbell room.',
      kini:
        'Awesome weighted ab finisher when the Hoist Ab Crunch or cables are busy—super effective for waistline tone.',
    },
    swaps: ['hoist-ab-crunch', 'weighted-cable-crunch', 'weighted-dead-bugs'],
  },
  'hanging-knee-raises': {
    id: 'hanging-knee-raises',
    name: 'Captain’s Chair VKR / Hanging Knee & Leg Raises',
    equipmentId: 'core-stations',
    chalkZone: 'L1 Across Stairwell · Captain’s Chair VKR (or Power Rack Pull-Up Rig)',
    muscleGroup: 'Lower Abs · Hip Flexors',
    category: 'core',
    loggingType: 'bodyweight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'bodyweight (pin light DB between feet to progress)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Use Chalk’s Captain’s Chair Vertical Knee Raise (VKR) frame across the L1 stairwell so your forearms stay supported (zero grip fatigue!).',
      'Press your lower back into the pad, tuck your tailbone under, and curl knees (or straight legs for Leighton) up toward your chest.',
      'Lower slowly for 2 seconds to stop any swinging before the next rep.',
    ],
    why: {
      leighton:
        'Builds serious lower-ab and hip-flexor control—go straight-leg raises on the VKR or hang from the pull-up rig for extra grip work.',
      kini:
        'Using Chalk’s Captain’s Chair VKR targets your lower abs cleanly with zero hand/grip fatigue—curling your pelvis up at the top is the magic cue!',
    },
    swaps: ['weighted-dead-bugs', 'hoist-ab-crunch', 'weighted-cable-crunch', 'db-plank-pull-throughs'],
  },
  'med-ball-rotational-slam': {
    id: 'med-ball-rotational-slam',
    name: 'Medicine Ball Rotational Power Slams / Throws',
    equipmentId: 'turf-mat',
    chalkZone: 'Functional / TRX Studio · Medicine & Slam Balls',
    muscleGroup: 'Golf Clubhead Speed · Obliques · Hips',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 60,
    weightUnitNote: 'lbs medicine/slam ball (reps each side)',
    incrementLbs: 2,
    baseWeight: { leighton: 12, kini: 8 },
    setupTips: [
      'Grab a 10–14 lb medicine/slam ball from Chalk’s functional studio (go light enough to move FAST—speed is the whole goal!).',
      'Stand sideways in your golf posture, coil back into your trail hip, then fire your hips first and slam/scoop explosively to the floor or wall.',
      'Reset cleanly for 1 beat between each explosive rep—complete both sides evenly.',
    ],
    why: {
      leighton:
        'The #1 off-season exercise for adding real mph to your golf clubhead speed—trains true ground-up rotational velocity using Chalk’s studio med balls.',
      kini:
        'Fun, stress-relieving athletic power move that fires up your obliques, hips, and whole core.',
    },
    swaps: ['low-to-high-cable-lift', 'cable-golf-chops', 'cable-pallof-press'],
  },
  'cable-golf-chops': {
    id: 'cable-golf-chops',
    name: 'High-to-Low Cable Woodchops',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · High Pulley + D-Handle',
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
      'For Leighton: explode crisply on the downswing chop, then control the return slowly.',
    ],
    why: {
      leighton:
        'Directly trains downswing rotational speed and X-factor separation between hips and torso for extra yards off the tee.',
      kini:
        'Sculpts your obliques and waist-cinching rotational muscles functionally while standing—feels athletic and energizing.',
    },
    swaps: ['low-to-high-cable-lift', 'med-ball-rotational-slam', 'cable-pallof-press', 'db-suitcase-carry'],
  },
  'low-to-high-cable-lift': {
    id: 'low-to-high-cable-lift',
    name: 'Explosive Low-to-High Cable Rotational Lift',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · Low Pulley + D-Handle',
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
    swaps: ['med-ball-rotational-slam', 'cable-golf-chops', 'cable-pallof-press'],
  },
  'cable-pallof-press': {
    id: 'cable-pallof-press',
    name: 'Cable Pallof Press (Anti-Rotation Core)',
    equipmentId: 'cable-tower',
    chalkZone: 'Cable Crossover / Multi-Station Jungle · Chest-Height Pulley',
    muscleGroup: 'Deep Core · Obliques · Spine Stability',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs pin stack (each side)',
    incrementLbs: 5,
    baseWeight: { leighton: 40, kini: 20 },
    setupTips: [
      'Stand sideways to a chest-height cable with D-handle held at the center of your sternum; step out until there is firm tension.',
      'Press hands straight out in front of your chest, resisting the cable’s urge to twist you back.',
      'Hold 2 full seconds with arms extended, pull back to chest, and repeat on both sides.',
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
    chalkZone: 'Functional Studio / Mat Area + GPI Dumbbell',
    muscleGroup: 'Deep Core · Lower Abs',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB held overhead)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 25, kini: 12.5 },
    setupTips: [
      'Lie on your back holding one GPI dumbbell straight up over your chest with knees bent 90° above your hips.',
      'Press your lower back firmly into the mat—zero gap underneath.',
      'Slowly extend one leg low toward the floor while reaching the dumbbell slightly back; exhale and return without letting your back arch.',
    ],
    why: {
      leighton:
        'Bulletproofs deep spinal bracing while teaching hips to move independently from your lower back.',
      kini:
        'Deep, flat-stomach core toner—adding a dumbbell overhead makes every slow rep light up your entire midsection.',
    },
    swaps: ['hoist-ab-crunch', 'weighted-cable-crunch', 'db-plank-pull-throughs', 'hanging-knee-raises'],
  },
  'db-plank-pull-throughs': {
    id: 'db-plank-pull-throughs',
    name: 'Dumbbell Plank Pull-Throughs',
    equipmentId: 'turf-mat',
    chalkZone: 'Functional Studio / Mat Area + Dumbbell',
    muscleGroup: 'Full Core · Obliques · Shoulders',
    category: 'core',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 dumbbell · total pulls)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Set up in a strong high plank with feet wider than hip-width and one dumbbell resting just outside your left hand.',
      'Reach your right hand underneath your body, grab the dumbbell, and drag it smoothly across to your right side.',
      'Keep hips frozen parallel to the floor—imagine balancing a cup of coffee on your lower back!',
    ],
    why: {
      leighton:
        'Elite anti-rotation weighted core work—trains rock-solid trunk stability and shoulder endurance.',
      kini:
        'Functional ab-toning powerhouse that fires up your entire core, obliques, and arms without doing a single sit-up.',
    },
    swaps: ['weighted-dead-bugs', 'hoist-ab-crunch', 'db-suitcase-carry'],
  },
  'db-suitcase-carry': {
    id: 'db-suitcase-carry',
    name: 'Single-Arm Kettlebell / Dumbbell Suitcase Carry',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight / Functional Floor · Kettlebells or GPI Dumbbells',
    muscleGroup: 'Obliques · Deep Core · Grip',
    category: 'core',
    loggingType: 'weight_time',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 KB/DB · seconds per side)',
    incrementLbs: 5,
    baseWeight: { leighton: 65, kini: 30 },
    setupTips: [
      'Hold one heavy cast-iron kettlebell or GPI dumbbell in ONE hand only (like carrying a heavy suitcase).',
      'Stand completely tall—resist leaning toward or away from the weight—and walk slowly and deliberately for the target seconds.',
      'Switch hands and repeat on the other side.',
    ],
    why: {
      leighton:
        'Heavy lateral core bracing + grip strength—prevents side-bend breakdown in your golf swing.',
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
    chalkZone: 'Main Free-Weight / Functional Studio · GPI Dumbbells',
    muscleGroup: 'Full Body · Quads · Glutes · Shoulders',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 12.5 },
    setupTips: [
      'Hold dumbbells at shoulder height, sit smoothly into a controlled squat, then use leg drive to press straight overhead.',
      'Move with a steady, athletic rhythm—exhale as you press up.',
    ],
    why: {
      leighton:
        'Links lower-body leg drive directly into upper-body speed—great conditioning without heavy sleds or assault bikes.',
      kini:
        'Heart-pumping full-body cross-training staple that tones legs, glutes, shoulders, and abs in one fluid motion.',
    },
    swaps: ['single-arm-db-thruster', 'db-goblet-squat'],
  },
  'single-arm-db-thruster': {
    id: 'single-arm-db-thruster',
    name: 'Single-Arm Dumbbell Thrusters',
    equipmentId: 'dumbbells',
    chalkZone: 'Main Free-Weight / Functional Studio',
    muscleGroup: 'Full Body · Rotational Core · Legs',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB · reps each arm)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 40, kini: 15 },
    setupTips: [
      'Rack one dumbbell at your right shoulder with free arm out slightly for balance.',
      'Drop into a crisp squat, then explode upward driving the dumbbell overhead in one connected motion.',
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
    chalkZone: 'Functional Studio / Open Floor + Light GPI DB or Kettlebell',
    muscleGroup: 'Hips · Inner Thighs · Glutes · Mobility',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs (1 DB/KB · total alternating reps)',
    incrementLbs: 5,
    baseWeight: { leighton: 25, kini: 12.5 },
    setupTips: [
      'Take a wide stance holding a light dumbbell or kettlebell at your chest as a counterbalance.',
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
    chalkZone: 'Main Free-Weight / Functional Studio',
    muscleGroup: 'Glutes · Quads · Balance',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell (total reps)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Hold GPI dumbbells by your sides, step smoothly backward into a controlled lunge, and lightly hover your back knee.',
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
    name: 'Push-Ups (Floor, Bench, or TRX)',
    equipmentId: 'turf-mat',
    chalkZone: 'Functional Studio · Floor, Bench, or Wall-Mounted TRX',
    muscleGroup: 'Chest · Arms · Core',
    category: 'crosstraining',
    loggingType: 'bodyweight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'bodyweight',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Keep a straight line from head to heels—glutes and abs gently braced.',
      'Lower chest with control to the floor, a sturdy bench edge, or Chalk’s wall-mounted TRX straps for an extra core burn!',
    ],
    why: {
      leighton:
        'Great bodyweight upper-body & plank endurance finisher in cross-training circuits.',
      kini:
        'Sculpts chest, shoulders, arms, and abs simultaneously—use a bench edge or TRX straps whenever you want crisp full depth.',
    },
    swaps: ['db-chest-press', 'cable-chest-press'],
  },
  'db-renegade-rows': {
    id: 'db-renegade-rows',
    name: 'Dumbbell Renegade Rows',
    equipmentId: 'dumbbells',
    chalkZone: 'Functional Studio / Mat Area · Dumbbells',
    muscleGroup: 'Back · Core · Shoulders',
    category: 'crosstraining',
    loggingType: 'weight_reps',
    defaultRestSeconds: 45,
    weightUnitNote: 'lbs per dumbbell (total alternating rows)',
    incrementLbs: 2.5,
    baseWeight: { leighton: 35, kini: 15 },
    setupTips: [
      'Start in a strong high plank with feet set wider than your hips (note: Chalk’s GPI dumbbells are round—brace your supporting hand firmly on the floor/mat next to the DB for rock-solid wrist safety!).',
      'Row one dumbbell to your hip while keeping hips completely squared without twisting.',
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
    chalkZone: 'Cardio Window Row · Matrix / TRUE Z9 Treadmills (or Williamsburg Outdoor)',
    muscleGroup: 'Aerobic Base · Endurance · Recovery',
    category: 'cardio',
    loggingType: 'cardio_run',
    defaultRestSeconds: 0,
    weightUnitNote: 'minutes & miles (easy conversational pace)',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Keep this purely easy & steady—no stressful intervals! You should be able to speak in full sentences the whole time.',
      'Inside Chalk, hop on one of the TRUE Z9 Soft System or Matrix window treadmills at a gentle 1% incline.',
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
    name: 'Easy Steady Cardio (StairMaster / Octane Elliptical / Concept2)',
    equipmentId: 'stair-elliptical',
    chalkZone: 'Cardio Deck · StairMaster StepMills, Octane/Precor Ellipticals, or L1 Concept2 Rowers',
    muscleGroup: 'Aerobic Conditioning · Glutes · Low-Impact',
    category: 'cardio',
    loggingType: 'cardio_steady',
    defaultRestSeconds: 0,
    weightUnitNote: 'minutes (steady Zone-2 effort)',
    incrementLbs: 0,
    baseWeight: { leighton: 0, kini: 0 },
    setupTips: [
      'Pick whichever Chalk cardio piece feels best today: StairMaster StepMill (light hands, stand tall!), Octane/Precor Elliptical, Incline Matrix Treadmill Walk, or easy L1 Concept2 RowErg.',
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
