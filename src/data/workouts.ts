import { PrescribedExercise, ProfileId, ProfileSettings, WorkoutTemplate } from '../types';

export const PROGRAM_START_DATE = '2026-11-29';

export const INITIAL_PROFILES: Record<ProfileId, ProfileSettings> = {
  leighton: {
    id: 'leighton',
    name: 'Leighton',
    tagline: 'Off-Season Strength · Golf Speed & Flexibility',
    goalSummary:
      'Synced 5-day program with Kini: heavy off-season strength on flat benches & racks, golf clubhead speed & mobility, weighted functional abs, and lighter cardio.',
    experienceLabel: 'Experienced Lifter (10+ yrs)',
    idealMinutes: 60,
    soreSpotsNote: 'Prioritize thoracic spine mobility, shoulder health & hip rotation for golf longevity.',
    nextRotationIndex: 0,
    customStartWeights: {},
  },
  kini: {
    id: 'kini',
    name: 'Kini',
    tagline: 'Lean Strength · Sculpted Core · Steady Runner',
    goalSummary:
      'Synced 5-day program with Leighton: lean strength in glutes, legs & upper body, weighted & functional abs, DB/bodyweight circuits, steady cardio, and 1 easy 30–60 min run.',
    experienceLabel: 'Intermediate · Half Marathon Finisher (9:45/mi)',
    idealMinutes: 55,
    soreSpotsNote: 'Keep runs purely easy & steady (10:15–10:45/mi) and circuits dumbbell/bodyweight focused.',
    nextRotationIndex: 0,
    customStartWeights: {},
  },
};

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  // =========================================================================
  // DAY 1 (SYNCED): UPPER BODY STRENGTH & WEIGHTED ABS
  // =========================================================================
  {
    id: 'leighton-1',
    owner: 'leighton',
    dayNumber: 1,
    title: 'Upper Body Strength & Weighted Abs',
    subtitle: 'Bench Press · T-Bar Row · Lat Pulldown · Golf Chops · Rocking Ab Crunch',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Day 1 Kickoff! Synced with Kini across the Barbell Room, Cable Jungle, and Rocking Ab Crunch—you diverge only for heavy Bench Press & Cable Golf Chops while Kini hits DB Chest & Shoulder Press.',
    warmup: [
      {
        title: 'Open-Book Thoracic Rotations',
        duration: '2 min (8 each side)',
        cue: 'Lie on your side on a mat, knees stacked at 90°, and sweep your top arm open to unlock your shoulders and golf backswing.',
      },
      {
        title: 'Resistance Band Shoulder Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Grab bands together from the studio—warm up rotator cuffs and squeeze shoulder blades smoothly.',
      },
      {
        title: '2 Light Pressing Warm-Up Sets',
        duration: '2 min',
        cue: 'Leighton: empty bar × 10, then 115 lbs × 5. Kini: 15 lb dumbbells × 10 smooth reps.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'barbell-bench-press',
        sets: 4,
        repsLabel: '6–8',
        targetReps: 8,
        restSeconds: 120,
        tag: 'Primary',
      },
      {
        syncSlot: 2,
        exerciseId: 'chest-supported-tbar-row',
        sets: 4,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          leighton: 'Shared Chest-Supported T-Bar Row—chest pad locks your spine so you can load heavy with zero lower-back fatigue!',
        },
      },
      {
        syncSlot: 3,
        exerciseId: 'incline-db-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Accessory',
      },
      {
        syncSlot: 4,
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        syncSlot: 5,
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Drive explosively through your hips on the downswing chop while Kini hits Seated DB Shoulder Press nearby.',
        },
      },
      {
        syncSlot: 6,
        exerciseId: 'hoist-ab-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 7,
        exerciseId: 'cable-face-pulls',
        sets: 3,
        repsLabel: '15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Accessory',
      },
    ],
    cooldown: [
      {
        title: 'Power Rack Chest & Shoulder Opener',
        duration: '60 sec each side',
        cue: 'Rest forearm against a rack upright and gently rotate away to open tight pecs.',
      },
      {
        title: 'Child’s Pose Lat Reach (Left & Right)',
        duration: '90 sec',
        cue: 'Walk both hands to one side on a mat and breathe deep into your ribcage and lats.',
      },
    ],
  },
  {
    id: 'kini-1',
    owner: 'kini',
    dayNumber: 1,
    title: 'Upper Body Strength & Weighted Abs',
    subtitle: 'DB Press (25 lb) · T-Bar Row · Lat Pulldown (60 lb) · Shoulders · Rocking Ab Crunch',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Day 1 Kickoff! Synced with Leighton on 5 shared stations (T-Bar Row, Incline DB Press, Lat Pulldown, Rocking Ab Crunch & Face Pulls), tailored to your 25 lb DB Press, 60 lb Lat Pulldown & 15–17.5 lb Shoulder Press.',
    warmup: [
      {
        title: 'Open-Book Thoracic Rotations',
        duration: '2 min (8 each side)',
        cue: 'Open up chest and upper back side-by-side on the mats before lifting.',
      },
      {
        title: 'Resistance Band Shoulder Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Wake up shoulder blades and posture muscles before pressing and pulling.',
      },
      {
        title: '1 Light Warm-Up Set of DB Chest Press',
        duration: '1 min',
        cue: '15 lb dumbbells × 10 smooth reps to groove the motion.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'db-chest-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated right to your 25 lb dumbbells—controlled 2-second lower!',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'chest-supported-tbar-row',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Shared Chest-Supported T-Bar Row—chest pad supports your torso so you feel every rep cleanly in your upper back.',
        },
      },
      {
        syncSlot: 3,
        exerciseId: 'incline-db-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Accessory',
      },
      {
        syncSlot: 4,
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Starting right at your 60 lb working weight on the Cable Jungle—pull elbows straight down!',
        },
      },
      {
        syncSlot: 5,
        exerciseId: 'seated-db-shoulder-press',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to 15–17.5 lbs each on the half-increment dumbbell rack while Leighton hits Golf Chops.',
        },
      },
      {
        syncSlot: 6,
        exerciseId: 'hoist-ab-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
        coachNote: {
          kini: 'Shared Rocking Ab Crunch Machine—exhale hard and curl your ribcage down for crisp, toned abs!',
        },
      },
      {
        syncSlot: 7,
        exerciseId: 'cable-face-pulls',
        sets: 3,
        repsLabel: '15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Accessory',
      },
    ],
    cooldown: [
      {
        title: 'Power Rack Chest & Shoulder Opener',
        duration: '45 sec each side',
        cue: 'Rest forearm on a rack upright and gently turn away to open tight chest & shoulders.',
      },
      {
        title: 'Child’s Pose Lat Reach',
        duration: '60 sec',
        cue: 'Melt upper-back and neck tension on a mat together.',
      },
    ],
  },

  // =========================================================================
  // DAY 2 (SYNCED): LOWER BODY STRENGTH, GLUTES & LOWER ABS
  // =========================================================================
  {
    id: 'leighton-2',
    owner: 'leighton',
    dayNumber: 2,
    title: 'Lower Body Strength, Glutes & Lower Abs',
    subtitle: 'Power Cage Squats · Barbell RDL · Split Squats · 45° Back Ext · VKR Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Synced Lower Body day! Train side-by-side with Kini on Bulgarian Split Squats, 45° Back Extensions, Cable Tower (your Pallof Press / her Glute Kickbacks), and Captain’s Chair VKR lower abs.',
    warmup: [
      {
        title: '90/90 Hip Switches + Glute Bridges',
        duration: '2 min',
        cue: '10 slow 90/90 hip switches (golf hip mobility!) + 12 glute bridges together on the mats.',
      },
      {
        title: 'World’s Greatest Stretch',
        duration: '2 min (5 each side)',
        cue: 'Deep lunge, drop inside elbow toward ankle, then twist chest open toward the ceiling.',
      },
      {
        title: '2 Progressive Lower-Body Warm-Up Sets',
        duration: '2 min',
        cue: 'Leighton: bodyweight squats × 10, then 135 lbs × 5 in the Power Cage. Kini: light hip thrust warm-up.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'barbell-back-squat',
        sets: 4,
        repsLabel: '6–8',
        targetReps: 8,
        restSeconds: 120,
        tag: 'Primary',
        coachNote: {
          leighton: 'Power Cage squats for golf ground-reaction power while Kini hits Smith Machine Hip Thrusts nearby.',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'barbell-rdl',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 105,
        tag: 'Primary',
        coachNote: {
          leighton: 'Barbell RDL (or tap Swap to DB RDL to lift dumbbells right beside Kini!).',
        },
      },
      {
        syncSlot: 3,
        exerciseId: 'db-bulgarian-split-squat',
        sets: 3,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 75,
        tag: 'Golf Power',
      },
      {
        syncSlot: 4,
        exerciseId: 'back-extension-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Shared 45° back extension bench—hug a 25–45 lb plate for glute & lower-back golf armor.',
        },
      },
      {
        syncSlot: 5,
        exerciseId: 'cable-pallof-press',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Functional Core',
        coachNote: {
          leighton: 'Same Cable Tower as Kini’s Glute Kickbacks—anti-rotation core for swing consistency.',
        },
      },
      {
        syncSlot: 6,
        exerciseId: 'hanging-knee-raises',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Functional Core',
        coachNote: {
          leighton: 'Shared Captain’s Chair VKR across the L1 stairwell—go straight-leg raises for extra burn.',
        },
      },
    ],
    cooldown: [
      {
        title: 'Figure-4 Glute & Piriformis Stretch',
        duration: '60 sec each side',
        cue: 'Cross ankle over opposite knee on a mat and gently pull thigh in to unlock tight hips.',
      },
      {
        title: 'Half-Kneeling Hip Flexor Stretch',
        duration: '60 sec each side',
        cue: 'Tuck your tailbone under and squeeze the back glute.',
      },
    ],
  },
  {
    id: 'kini-2',
    owner: 'kini',
    dayNumber: 2,
    title: 'Lower Body Strength, Glutes & Lower Abs',
    subtitle: 'Smith Hip Thrust · DB RDL (25–30 lb) · Split Squats (15–17.5 lb) · 45° Glute Ext · VKR Abs',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Synced Lower Body day with Leighton! Share Bulgarian Split Squats, 45° Glute Extensions, Cable Tower, and Captain’s Chair VKR lower abs—while opening with your Smith Hip Thrust & 25–30 lb DB RDLs.',
    warmup: [
      {
        title: '90/90 Hip Switches + Glute Bridges',
        duration: '2 min',
        cue: '2 × 12 glute bridges with a 2-second squeeze to wake up your glutes before lifting.',
      },
      {
        title: 'World’s Greatest Stretch + Leg Swings',
        duration: '2 min (5 each side)',
        cue: 'Open hip flexors and hamstrings smoothly together.',
      },
      {
        title: 'Bodyweight Split Squat Practice',
        duration: '1 min (6 each leg)',
        cue: 'Find your comfortable foot distance in front of the bench.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'smith-hip-thrust',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'An angled Smith machine makes hip thrust setup super quick while Leighton squats in the Power Cage.',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'db-rdl',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to your 25–30 lb dumbbells—slide close along your shins and feel the hamstring stretch.',
        },
      },
      {
        syncSlot: 3,
        exerciseId: 'db-bulgarian-split-squat',
        sets: 3,
        repsLabel: '8–10 each',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Shared station! Calibrated right to 15–17.5 lbs on the dumbbell rack—slight forward lean loads your glute.',
        },
      },
      {
        syncSlot: 4,
        exerciseId: 'back-extension-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Accessory',
        coachNote: {
          kini: 'Shared 45° back extension bench—turn toes out slightly, round upper back gently, and squeeze glutes hard!',
        },
      },
      {
        syncSlot: 5,
        exerciseId: 'cable-glute-kickback',
        sets: 3,
        repsLabel: '12 each',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Accessory',
        coachNote: {
          kini: 'Same Cable Tower as Leighton’s Pallof Press—pure glute finisher!',
        },
      },
      {
        syncSlot: 6,
        exerciseId: 'hanging-knee-raises',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Functional Core',
        coachNote: {
          kini: 'Shared Captain’s Chair VKR across the L1 stairwell—forearms supported for pure lower-ab burn!',
        },
      },
    ],
    cooldown: [
      {
        title: 'Figure-4 Glute Stretch on Mat',
        duration: '60 sec each side',
        cue: 'Relax shoulders into the mat and breathe slowly into your glutes.',
      },
      {
        title: 'Kneeling Hip Flexor & Quad Stretch',
        duration: '60 sec each side',
        cue: 'Gently tuck hips forward to lengthen tight runner hip flexors.',
      },
    ],
  },

  // =========================================================================
  // DAY 3 (SYNCED): DB CROSS-TRAINING, MOBILITY & FUNCTIONAL CORE CIRCUIT
  // =========================================================================
  {
    id: 'leighton-3',
    owner: 'leighton',
    dayNumber: 3,
    title: 'DB Cross-Training, Mobility & Core Circuit',
    subtitle: 'Med Ball Golf Speed · Cossack Squats · Shared DB & Weighted Abs Circuit',
    focusTag: 'Cross-Training',
    estimatedMinutes: 50,
    summary:
      'Synced Functional Studio circuit (zero heavy sleds or assault bikes)! Open with explosive Med Ball Golf Slams & Cossack Hip Mobility while Kini hits DB Squat-to-Press & Lunges, then crush Push-Ups, Renegade Rows, Dead Bugs & Plank Pull-Throughs together.',
    warmup: [
      {
        title: 'Cat-Cow + Thread the Needle',
        duration: '2 min',
        cue: 'Mobilize upper back and shoulders together on the studio mats.',
      },
      {
        title: 'Bodyweight Squats + Lateral Lunges',
        duration: '2 min',
        cue: '10 smooth squats + 6 lateral lunges each side to wake up hips and glutes.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'med-ball-rotational-slam',
        sets: 4,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Max speed intent on the studio med balls—fire your hips first for pure clubhead speed!',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'goblet-cossack-squat',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Golf Power',
      },
      {
        syncSlot: 3,
        exerciseId: 'incline-pushups',
        sets: 3,
        repsLabel: '15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 4,
        exerciseId: 'db-renegade-rows',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 5,
        exerciseId: 'weighted-dead-bugs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 6,
        exerciseId: 'db-plank-pull-throughs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
    ],
    cooldown: [
      {
        title: 'Supine Spinal Twist (Both Sides)',
        duration: '60 sec each side',
        cue: 'Drop both knees gently to one side while keeping opposite shoulder grounded.',
      },
      {
        title: 'Deep Squat Hold + Thoracic Reach',
        duration: '60 sec',
        cue: 'Open hips and thoracic spine while Kini does her optional 15-min cardio flush.',
      },
    ],
  },
  {
    id: 'kini-3',
    owner: 'kini',
    dayNumber: 3,
    title: 'DB Cross-Training, Mobility & Core Circuit',
    subtitle: 'DB Squat-to-Press · Lunges · Shared DB & Weighted Abs · Optional Cardio',
    focusTag: 'Cross-Training',
    estimatedMinutes: 55,
    summary:
      'Synced Functional Studio circuit with Leighton (no heavy sleds or bikes)! Same shared Push-Ups, Renegade Rows, Weighted Dead Bugs & Plank Pull-Throughs—plus an optional 15-min easy Stair Climber or Elliptical finish just for you.',
    warmup: [
      {
        title: 'Cat-Cow + Thread the Needle',
        duration: '2 min',
        cue: 'Mobilize upper back and shoulders together on the studio mats.',
      },
      {
        title: 'Bodyweight Squats + Inchworm Walkouts',
        duration: '2 min',
        cue: '10 smooth squats + 4 slow inchworms to prime full-body movement.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'db-goblet-squat-press',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 2,
        exerciseId: 'alternating-reverse-lunges',
        sets: 3,
        repsLabel: '16 total',
        targetReps: 16,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 3,
        exerciseId: 'incline-pushups',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 4,
        exerciseId: 'db-renegade-rows',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        syncSlot: 5,
        exerciseId: 'weighted-dead-bugs',
        sets: 3,
        repsLabel: '14 total',
        targetReps: 14,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 6,
        exerciseId: 'db-plank-pull-throughs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 7,
        exerciseId: 'steady-stair-elliptical',
        sets: 1,
        repsLabel: '15 min easy',
        targetReps: 15,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          kini: 'Optional easy 15-min Stair Climber or Elliptical finish (Kini-only—Leighton wraps up after core!).',
        },
      },
    ],
    cooldown: [
      {
        title: 'Child’s Pose + Side Reach',
        duration: '60 sec',
        cue: 'Slow nasal inhales, long relaxed exhales to bring your heart rate down.',
      },
      {
        title: 'Seated Hamstring & Hip Stretch',
        duration: '60 sec each side',
        cue: 'Keep a soft knee and gently lengthen the back of your legs.',
      },
    ],
  },

  // =========================================================================
  // DAY 4 (SYNCED): FULL-BODY STRENGTH, OBLIQUES & CONDITIONING
  // =========================================================================
  {
    id: 'leighton-4',
    owner: 'leighton',
    dayNumber: 4,
    title: 'Full-Body Strength, Obliques & Power',
    subtitle: 'Deadlifts Zone · Shared Cable Press & Pull-Ups · Obliques · Decline Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Synced Full-Body day! You anchor with heavy Deadlifts while Kini hits 45° Leg Press, then stay together for Split-Stance Cable Chest Press, Assisted/Strict Pull-Ups, Rotational Lifts & Heavy Suitcase Carries—finishing with Overhead Press & Decline Abs while Kini does steady cardio.',
    warmup: [
      {
        title: 'Glute Bridges + Inchworms',
        duration: '2 min',
        cue: '12 slow glute bridges + 5 walking inchworms together to wake up hamstrings and core.',
      },
      {
        title: 'Plank to Downward Dog',
        duration: '2 min (8 slow transitions)',
        cue: 'Opens shoulders, abs, and calves all at once.',
      },
      {
        title: '2 Progressive Deadlift Warm-Up Sets',
        duration: '2 min',
        cue: '135 lbs × 6, then 185 lbs × 4 fast, crisp pulls with colored bumper plates.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'trap-bar-deadlift',
        sets: 4,
        repsLabel: '5–6',
        targetReps: 6,
        restSeconds: 150,
        tag: 'Primary',
        coachNote: {
          leighton: 'Heavy pulls in the Deadlifts zone while Kini hits 45° Leg Press (or Goblet Squats beside you!).',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'cable-chest-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Golf Power',
      },
      {
        syncSlot: 3,
        exerciseId: 'assisted-pullup-dip',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          leighton: 'Shared Assisted Pull-Up tower—flip the knee pad away for strict bodyweight pull-ups or use light counterweight.',
        },
      },
      {
        syncSlot: 4,
        exerciseId: 'low-to-high-cable-lift',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
      },
      {
        syncSlot: 5,
        exerciseId: 'db-suitcase-carry',
        sets: 3,
        repsLabel: '35 sec each',
        targetReps: 35,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 6,
        exerciseId: 'standing-db-overhead-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
      },
      {
        syncSlot: 7,
        exerciseId: 'decline-weighted-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
        coachNote: {
          leighton: 'Barbell room Decline Ab Bench—hug a 25 lb plate with a controlled twist while Kini hits her 20-min steady cardio.',
        },
      },
    ],
    cooldown: [
      {
        title: 'Standing Hamstring Hinge Stretch',
        duration: '60 sec each side',
        cue: 'Prop heel on a low bench with soft knee and hinge forward gently with a flat back.',
      },
      {
        title: '90/90 Hip Rotation Wind-Down',
        duration: '90 sec',
        cue: 'Slow deep exhales as you fold forward gently over your front shin.',
      },
    ],
  },
  {
    id: 'kini-4',
    owner: 'kini',
    dayNumber: 4,
    title: 'Full-Body Strength, Obliques & Steady Cardio',
    subtitle: '45° Leg Press · Shared Cable Press & Pull-Ups · Obliques · 20-Min Cardio',
    focusTag: 'Cross-Training',
    estimatedMinutes: 55,
    summary:
      'Synced Full-Body day with Leighton! Share Split-Stance Cable Chest Press, Assisted Pull-Up tower, Rotational Oblique Lifts & Suitcase Carries—plus 45° Leg Press, Walking Lunges, and 20 min easy steady cardio.',
    warmup: [
      {
        title: 'Glute Bridges + Inchworms',
        duration: '2 min',
        cue: '12 slow glute bridges + 5 walking inchworms together to wake up hamstrings and core.',
      },
      {
        title: 'Plank to Downward Dog',
        duration: '2 min (8 slow transitions)',
        cue: 'Opens shoulders, abs, and calves all at once.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'leg-press-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Place feet slightly higher on the 45° Leg Press sled for extra glutes (or tap Swap to DB Goblet Squat right beside Leighton!).',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'cable-chest-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Primary',
      },
      {
        syncSlot: 3,
        exerciseId: 'assisted-pullup-dip',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Shared Assisted Pull-Up tower—great progression toward unassisted pull-ups!',
        },
      },
      {
        syncSlot: 4,
        exerciseId: 'low-to-high-cable-lift',
        sets: 3,
        repsLabel: '12 each',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
        coachNote: {
          kini: 'Shared Cable Tower—sculpts obliques and waist definition cleanly!',
        },
      },
      {
        syncSlot: 5,
        exerciseId: 'db-suitcase-carry',
        sets: 3,
        repsLabel: '35 sec each',
        targetReps: 35,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 6,
        exerciseId: 'db-walking-lunges',
        sets: 2,
        repsLabel: '16 steps',
        targetReps: 16,
        restSeconds: 60,
        tag: 'Accessory',
      },
      {
        syncSlot: 7,
        exerciseId: 'steady-stair-elliptical',
        sets: 1,
        repsLabel: '20 min easy',
        targetReps: 20,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          kini: 'Easy 20-min Stair Climber, Elliptical, or Incline Treadmill while Leighton finishes Decline Abs.',
        },
      },
    ],
    cooldown: [
      {
        title: 'Standing Quad & Hip Flexor Stretch',
        duration: '45 sec each side',
        cue: 'Hold a bench or wall for balance and keep knees close together.',
      },
      {
        title: 'Supine Twist Core Release',
        duration: '60 sec each side',
        cue: 'Let your obliques and lower back unwind completely.',
      },
    ],
  },

  // =========================================================================
  // DAY 5 (SYNCED): EASY STEADY RUN & MOBILITY RECOVERY
  // =========================================================================
  {
    id: 'leighton-5',
    owner: 'leighton',
    dayNumber: 5,
    title: 'Easy Steady Run & Mobility Recovery',
    subtitle: '25–35 Min Conversational Run · Shared Light Core & Deep Stretch',
    focusTag: 'Cardio & Run',
    estimatedMinutes: 40,
    summary:
      'Synced weekly run day! Start together on the treadmills or outdoors (McCarren Park / East River)—you cruise an easy 25–35 min while Kini can extend to 30–60 min.',
    warmup: [
      {
        title: 'Brisk 3-Min Walk + Leg Swings',
        duration: '4 min',
        cue: '10 front-to-back and 10 side-to-side leg swings together.',
      },
      {
        title: 'Ankle Circles & Calf Raises',
        duration: '1 min',
        cue: '15 slow calf raises to prep your Achilles and feet.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'easy-steady-run',
        sets: 1,
        repsLabel: '25–35 min easy',
        targetReps: 30,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          leighton: 'Keep heart rate comfortable and conversational—zero intervals, just smooth stamina.',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'cable-pallof-press',
        sets: 2,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Functional Core',
        coachNote: {
          leighton: 'Optional quick 5-min post-run core stability together if you ran inside the gym.',
        },
      },
    ],
    cooldown: [
      {
        title: 'Pigeon / Figure-4 Hip Opener',
        duration: '90 sec each side',
        cue: 'Melt tension out of your glutes and hips after running.',
      },
      {
        title: 'Open-Book Thoracic Spine Mobility',
        duration: '60 sec each side',
        cue: 'Keep your upper back supple for your golf swing.',
      },
      {
        title: 'Standing Calf Wall Stretch',
        duration: '45 sec each side',
        cue: 'Back heel pressed down, gently bend front knee toward the wall.',
      },
    ],
  },
  {
    id: 'kini-5',
    owner: 'kini',
    dayNumber: 5,
    title: 'Easy Steady Run & Mobility Recovery',
    subtitle: '30–60 Min Easy Pace (~10:15–10:45/mi) · Shared Light Core & Stretch',
    focusTag: 'Cardio & Run',
    estimatedMinutes: 50,
    summary:
      'Synced weekly run day with Leighton! Start together on the treadmills or outdoors (McCarren Park / East River)—cruise comfortably for 30–60 min at ~10:15–10:45/mi tailored to your 9:45 half marathon.',
    warmup: [
      {
        title: '3-Min Easy Walk + Ankle Mobility',
        duration: '3 min',
        cue: 'Ease into movement together before starting your steady jog.',
      },
      {
        title: 'Leg Swings & High-Knee March',
        duration: '2 min',
        cue: '10 swings each direction per leg to open up your stride.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'easy-steady-run',
        sets: 1,
        repsLabel: '30–60 min easy',
        targetReps: 40,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          kini: 'Settle into a relaxed ~10:15–10:45/mi conversational cruise—zero intervals, pure rhythm!',
        },
      },
      {
        syncSlot: 2,
        exerciseId: 'cable-pallof-press',
        sets: 2,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Functional Core',
        coachNote: {
          kini: 'Optional quick 5-min post-run core stability together if you ran inside the gym.',
        },
      },
    ],
    cooldown: [
      {
        title: 'Standing Calf & Achilles Stretch',
        duration: '60 sec each side',
        cue: 'Do 30 sec with back knee straight, then 30 sec with back knee gently bent.',
      },
      {
        title: 'Figure-4 Glute & IT Band Release',
        duration: '60 sec each side',
        cue: 'Keeps hips happy after 30–60 min runs.',
      },
      {
        title: 'Standing Hamstring Reach',
        duration: '45 sec each side',
        cue: 'Gentle stretch—never bounce.',
      },
    ],
  },

  // ===================== BONUS QUICK PARTNER SPECIALS =====================
  {
    id: 'partner-strength',
    owner: 'partner',
    dayNumber: 6,
    title: 'Quick 45-Min Express Full-Body Together',
    subtitle: '100% Identical Stations · Zero Barbell Unloading · Rocking Ab Crunch',
    focusTag: 'Partner',
    estimatedMinutes: 45,
    summary:
      'Short on time? Every single move uses quick-pin stacks or dumbbells so you and Kini do the exact same 6 stations back-to-back in 45 minutes flat.',
    warmup: [
      {
        title: 'World’s Greatest Stretch Together',
        duration: '2 min (5 each side)',
        cue: 'Open hips, thoracic spine, and hamstrings side-by-side on the mats.',
      },
      {
        title: 'Glute Bridges + Shoulder Circles',
        duration: '2 min',
        cue: '12 bridges + 15 slow arm circles to prime both upper and lower body.',
      },
    ],
    exercises: [
      {
        syncSlot: 1,
        exerciseId: 'db-goblet-squat',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        syncSlot: 2,
        exerciseId: 'db-chest-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        syncSlot: 3,
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Primary',
      },
      {
        syncSlot: 4,
        exerciseId: 'db-rdl',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        syncSlot: 5,
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        syncSlot: 6,
        exerciseId: 'hoist-ab-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
    ],
    cooldown: [
      {
        title: 'Figure-4 Hip & Chest Opener',
        duration: '3 min',
        cue: 'Unwind glutes, hips, and shoulders together on the stretching mats.',
      },
    ],
  },
];

// =========================================================================
// WEEKDAY QUICK-SESSION CAP
// Mon–Fri sessions are capped at WEEKDAY_MAX_WORKING_SETS total working sets
// (warm-up / cooldown steps are separate and never counted) so they fit
// before work. Weekend sessions use the full template.
// =========================================================================

export const WEEKDAY_MAX_WORKING_SETS = 16;

/** True when the local calendar date is Monday–Friday. */
export function isWeekdayDate(date: Date = new Date()): boolean {
  const day = date.getDay(); // 0=Sun .. 6=Sat (local time)
  return day >= 1 && day <= 5;
}

export function countWorkingSets(template: Pick<WorkoutTemplate, 'exercises'>): number {
  return template.exercises.reduce((sum, e) => sum + Math.max(0, e.sets), 0);
}

// Higher = more important to keep. Main compound work survives longest.
function tagPriority(tag: PrescribedExercise['tag']): number {
  switch (tag) {
    case 'Primary':
      return 5;
    case 'Golf Power':
    case 'Circuit':
      return 4;
    case 'Functional Core':
    case 'Weighted Abs':
      return 3;
    case 'Accessory':
      return 2;
    case 'Steady Cardio':
      return 1;
    default:
      return 2;
  }
}

/**
 * Trims a template's prescribed sets so the total working sets is <= maxSets.
 * Order of trimming (stops as soon as the total fits):
 *   1. non-primary lifts above 3 sets -> 3
 *   2. non-primary lifts -> 2 sets (lowest priority / latest in the workout first)
 *   3. primary compound lifts above 3 sets -> 3
 *   4. non-primary lifts -> 1 set (lowest priority first)
 *   5. primary compound lifts -> 2 sets (latest first)
 *   6. drop whole lowest-priority non-primary exercises (latest first)
 * Exercise order, sync slots and everything else are preserved.
 */
export function capTemplateSets(
  template: WorkoutTemplate,
  maxSets: number = WEEKDAY_MAX_WORKING_SETS
): WorkoutTemplate {
  const original = countWorkingSets(template);
  if (original <= maxSets) return template;

  const items = template.exercises.map((ex, index) => ({
    ex,
    index,
    sets: ex.sets,
    priority: tagPriority(ex.tag),
    isPrimary: ex.tag === 'Primary',
    dropped: false,
  }));
  let total = original;

  // Lowest priority first; within the same priority, latest in the workout first.
  const byTrimOrder = (list: typeof items) =>
    list.slice().sort((a, b) => a.priority - b.priority || b.index - a.index);

  const reduceTo = (filter: (i: (typeof items)[number]) => boolean, floor: number) => {
    // One set at a time, round-robin in trim order, so cuts are spread out.
    let changed = true;
    while (total > maxSets && changed) {
      changed = false;
      for (const item of byTrimOrder(items.filter((i) => !i.dropped && filter(i)))) {
        if (total <= maxSets) break;
        if (item.sets > floor) {
          item.sets -= 1;
          total -= 1;
          changed = true;
        }
      }
    }
  };

  reduceTo((i) => !i.isPrimary, 3);
  reduceTo((i) => !i.isPrimary, 2);
  reduceTo((i) => i.isPrimary, 3);
  reduceTo((i) => !i.isPrimary, 1);
  reduceTo((i) => i.isPrimary, 2);
  for (const item of byTrimOrder(items.filter((i) => !i.isPrimary))) {
    if (total <= maxSets) break;
    if (items.filter((i) => !i.dropped).length <= 1) break;
    item.dropped = true;
    total -= item.sets;
  }

  const exercises: PrescribedExercise[] = items
    .filter((i) => !i.dropped)
    .map((i) => (i.sets === i.ex.sets ? i.ex : { ...i.ex, sets: i.sets }));

  return {
    ...template,
    exercises,
    estimatedMinutes: Math.max(
      20,
      Math.round((template.estimatedMinutes * (total / original)) / 5) * 5
    ),
    summary: `Weekday quick session: trimmed to ${total} working sets (from ${original}) so you're in and out before work. ${template.summary}`,
  };
}

/**
 * Returns the template as it should be trained on `date`: capped to
 * WEEKDAY_MAX_WORKING_SETS on Mon–Fri, unchanged on Sat/Sun.
 */
export function applyWeekdaySetCap(template: WorkoutTemplate, date: Date = new Date()): WorkoutTemplate {
  return isWeekdayDate(date) ? capTemplateSets(template) : template;
}

// All accessors below return the plan for `date` (default: today, local time),
// so Today previews and newly started sessions are weekday-capped automatically.
// Use WORKOUT_TEMPLATES directly for the raw, uncapped program.

export function getTemplatesForProfile(profileId: ProfileId, date: Date = new Date()): WorkoutTemplate[] {
  return WORKOUT_TEMPLATES.filter((t) => t.owner === profileId)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((t) => applyWeekdaySetCap(t, date));
}

export function getPartnerTemplates(date: Date = new Date()): WorkoutTemplate[] {
  return WORKOUT_TEMPLATES.filter((t) => t.owner === 'partner').map((t) =>
    applyWeekdaySetCap(t, date)
  );
}

export function getTemplateById(id: string, date: Date = new Date()): WorkoutTemplate | undefined {
  const t = WORKOUT_TEMPLATES.find((tpl) => tpl.id === id);
  return t ? applyWeekdaySetCap(t, date) : undefined;
}

export function getPairedTemplatesForDay(
  dayNumber: number,
  date: Date = new Date()
): {
  leighton?: WorkoutTemplate;
  kini?: WorkoutTemplate;
} {
  const l = WORKOUT_TEMPLATES.find((t) => t.owner === 'leighton' && t.dayNumber === dayNumber);
  const k = WORKOUT_TEMPLATES.find((t) => t.owner === 'kini' && t.dayNumber === dayNumber);
  return {
    leighton: l ? applyWeekdaySetCap(l, date) : undefined,
    kini: k ? applyWeekdaySetCap(k, date) : undefined,
  };
}
