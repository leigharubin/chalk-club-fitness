import { ProfileId, ProfileSettings, WorkoutTemplate } from '../types';

export const INITIAL_PROFILES: Record<ProfileId, ProfileSettings> = {
  leighton: {
    id: 'leighton',
    name: 'Leighton',
    tagline: 'Off-Season Strength · Golf Speed & Flexibility',
    goalSummary:
      'Build heavy off-season strength on Chalk’s Atlantis benches, racks & plate-loaded machines, boost golf clubhead speed & thoracic/hip mobility, and train weighted functional abs — with lighter cardio.',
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
      'Build lean strength in glutes, legs & upper body using Chalk’s GPI dumbbells, Smith machine, 45° back extension & Hoist ab crunch, enjoy DB/bodyweight circuits, steady cardio, and 1 easy 30–60 min run.',
    experienceLabel: 'Intermediate · Half Marathon Finisher (9:45/mi)',
    idealMinutes: 50,
    soreSpotsNote: 'Keep runs purely easy & steady (10:15–10:45/mi) and circuits dumbbell/bodyweight focused.',
    nextRotationIndex: 0,
    customStartWeights: {},
  },
};

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  // ===================== LEIGHTON'S 5-DAY ROTATION =====================
  {
    id: 'leighton-1',
    owner: 'leighton',
    dayNumber: 1,
    title: 'Upper Heavy Strength & Golf Core',
    subtitle: 'Atlantis Bench · T-Bar Row · Plate-Loaded High Row · Hoist Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Anchor your off-season upper-body strength on Chalk’s new Apr 2025 matte-black Atlantis benches and plate-loaded row/pulldown machines, finishing with golf chops and the Hoist ROC-IT Ab Crunch.',
    warmup: [
      {
        title: 'Open-Book Thoracic Rotations',
        duration: '2 min (8 each side)',
        cue: 'Lie on your side on a mat, knees stacked at 90°, and sweep your top arm open across to the floor to unlock your golf backswing.',
      },
      {
        title: 'Resistance Band Shoulder Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Grab a band from the functional studio—warm up rotator cuffs and squeeze shoulder blades together smoothly.',
      },
      {
        title: '2 Progressive Atlantis Bench Warm-Up Sets',
        duration: '2 min',
        cue: 'Empty bar × 10 reps, then ~115 lbs × 5 crisp reps before loading working weight.',
      },
    ],
    exercises: [
      {
        exerciseId: 'barbell-bench-press',
        sets: 4,
        repsLabel: '6–8',
        targetReps: 8,
        restSeconds: 120,
        tag: 'Primary',
      },
      {
        exerciseId: 'chest-supported-tbar-row',
        sets: 4,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          leighton: 'Chest pad locks your spine in place—go heavy on Chalk’s matte-black T-Bar Row with zero lower-back fatigue!',
        },
      },
      {
        exerciseId: 'incline-db-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Accessory',
      },
      {
        exerciseId: 'plate-loaded-high-row',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Try alternating arms or pulling smoothly together along Chalk’s brick window wall for symmetrical lat power.',
        },
      },
      {
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Drive explosively through your hips on the downswing chop, then control the return.',
        },
      },
      {
        exerciseId: 'hoist-ab-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
      },
      {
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
    id: 'leighton-2',
    owner: 'leighton',
    dayNumber: 2,
    title: 'Lower Strength, Hip Drive & Anti-Rotation Abs',
    subtitle: 'Power Cage Squats · RDLs · 45° Back Ext · Pallof & VKR Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Build ground-reaction force for longer golf drives with squats, RDLs, single-leg split squats, weighted Star Trac 45° Back Extensions for posterior golf armor, and Captain’s Chair VKR lower abs.',
    warmup: [
      {
        title: '90/90 Hip Switches',
        duration: '2 min (10 slow switches)',
        cue: 'Sit tall on a mat and smoothly windshield-wiper your knees from side to side—pure gold for internal golf hip rotation.',
      },
      {
        title: 'World’s Greatest Stretch',
        duration: '2 min (5 each side)',
        cue: 'Deep lunge, drop inside elbow toward ankle, then twist chest open toward the ceiling.',
      },
      {
        title: '2 Progressive Squat Warm-Up Sets',
        duration: '2 min',
        cue: 'Bodyweight squats × 10, then 135 lbs × 5 crisp reps inside the power cage.',
      },
    ],
    exercises: [
      {
        exerciseId: 'barbell-back-squat',
        sets: 4,
        repsLabel: '6–8',
        targetReps: 8,
        restSeconds: 120,
        tag: 'Primary',
      },
      {
        exerciseId: 'barbell-rdl',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 105,
        tag: 'Primary',
      },
      {
        exerciseId: 'db-bulgarian-split-squat',
        sets: 3,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 75,
        tag: 'Golf Power',
      },
      {
        exerciseId: 'back-extension-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Hug a 25–45 lb GPI plate on Chalk’s Star Trac 45° bench—incredible glute & lower-back armor for golf.',
        },
      },
      {
        exerciseId: 'cable-pallof-press',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Functional Core',
      },
      {
        exerciseId: 'hanging-knee-raises',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Functional Core',
        coachNote: {
          leighton: 'Use Chalk’s Captain’s Chair VKR across the L1 stairwell (or the pull-up rig)—go straight-leg raises for extra burn.',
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
        cue: 'Tuck your tailbone under and squeeze the back glute—no need to lean far forward.',
      },
    ],
  },
  {
    id: 'leighton-3',
    owner: 'leighton',
    dayNumber: 3,
    title: 'Golf Speed, Mobility & DB Cross-Training',
    subtitle: 'Med Ball Power · Hip Mobility · DB Circuit · Weighted Core',
    focusTag: 'Golf & Power',
    estimatedMinutes: 55,
    summary:
      'Explosive rotational power using Chalk’s studio medicine balls & cables paired with a dumbbell/bodyweight cross-training circuit (zero heavy sleds or assault bikes) and heavy weighted core.',
    warmup: [
      {
        title: 'Cat-Cow + Thread the Needle',
        duration: '2 min',
        cue: 'Mobilize upper back and shoulders before explosive rotational speed work.',
      },
      {
        title: 'Lateral Lunge to Reach',
        duration: '2 min (6 each side)',
        cue: 'Shift weight smoothly side-to-side to wake up adductors and glutes.',
      },
      {
        title: 'Standing Torso Turns with Light Dumbbell',
        duration: '1 min',
        cue: 'Golf posture—keep hips quiet while rotating shoulders smoothly.',
      },
    ],
    exercises: [
      {
        exerciseId: 'med-ball-rotational-slam',
        sets: 4,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Max speed intent on Chalk’s studio med balls—fire your hips first, then whip the ball through!',
        },
      },
      {
        exerciseId: 'goblet-cossack-squat',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Golf Power',
      },
      {
        exerciseId: 'single-arm-db-thruster',
        sets: 3,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 60,
        tag: 'Circuit',
      },
      {
        exerciseId: 'db-renegade-rows',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'db-plank-pull-throughs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        exerciseId: 'db-suitcase-carry',
        sets: 3,
        repsLabel: '35 sec each',
        targetReps: 35,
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
        cue: 'Sit comfortably in a deep squat holding onto a rack upright if needed, opening one arm skyward.',
      },
    ],
  },
  {
    id: 'leighton-4',
    owner: 'leighton',
    dayNumber: 4,
    title: 'Full-Body Off-Season Power & Core',
    subtitle: 'Deadlifts Zone · Standing Press · Cable Power · Decline Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'High-output full-body off-season strength session in Chalk’s signed Deadlifts zone, followed by overhead pressing, split-stance cable chest presses, explosive rotational lifts, and Decline Bench weighted abs.',
    warmup: [
      {
        title: 'Glute Bridges + Inchworms',
        duration: '2 min',
        cue: '12 slow glute bridges + 5 walking inchworms to wake up hamstrings and core.',
      },
      {
        title: 'Thoracic Extensions on Mat',
        duration: '2 min',
        cue: 'Open upper back before overhead pressing.',
      },
      {
        title: '2 Progressive Deadlift Warm-Up Sets',
        duration: '2 min',
        cue: '135 lbs × 6, then 185 lbs × 4 fast, crisp pulls with colored bumper plates.',
      },
    ],
    exercises: [
      {
        exerciseId: 'trap-bar-deadlift',
        sets: 4,
        repsLabel: '5–6',
        targetReps: 6,
        restSeconds: 150,
        tag: 'Primary',
      },
      {
        exerciseId: 'standing-db-overhead-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
      },
      {
        exerciseId: 'cable-chest-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Golf Power',
      },
      {
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Accessory',
      },
      {
        exerciseId: 'low-to-high-cable-lift',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
      },
      {
        exerciseId: 'decline-weighted-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
        coachNote: {
          leighton: 'Barbell room Decline Ab Bench—hug a 25 lb plate and add a controlled rotational twist on each rep!',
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
    id: 'leighton-5',
    owner: 'leighton',
    dayNumber: 5,
    title: 'Easy Steady Run & Golf Mobility',
    subtitle: '25–35 Min Conversational Run · Deep Hip & Spine Recovery',
    focusTag: 'Cardio & Run',
    estimatedMinutes: 40,
    summary:
      'Your single weekly running day—purely easy and steady on Chalk’s Matrix / TRUE Z9 window treadmills (or outdoors) to build heart health and 18-hole stamina without draining heavy lifting.',
    warmup: [
      {
        title: 'Brisk 3-Min Walk + Leg Swings',
        duration: '4 min',
        cue: '10 front-to-back and 10 side-to-side leg swings holding a wall or treadmill rail.',
      },
      {
        title: 'Ankle Circles & Calf Raises',
        duration: '1 min',
        cue: '15 slow calf raises to prep your Achilles and feet.',
      },
    ],
    exercises: [
      {
        exerciseId: 'easy-steady-run',
        sets: 1,
        repsLabel: '25–35 min easy',
        targetReps: 30,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          leighton: 'Keep heart rate comfortable and conversational—zero need to sprint or push pace.',
        },
      },
      {
        exerciseId: 'weighted-dead-bugs',
        sets: 2,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Functional Core',
        coachNote: {
          leighton: 'Light recovery core activation after your run—slow exhales.',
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

  // ===================== KINI'S 5-DAY ROTATION =====================
  {
    id: 'kini-1',
    owner: 'kini',
    dayNumber: 1,
    title: 'Lower Body Strength, Glutes & Weighted Abs',
    subtitle: 'Smith Hip Thrust · Split Squats · RDLs · 45° Glute Ext · Hoist Abs',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Sculpt strong glutes & legs using Chalk’s counterbalanced Smith machine, GPI half-increment dumbbells (15–17.5 lb Split Squats, 25–30 lb RDLs), Star Trac 45° Back Extension, and Hoist ROC-IT Ab Crunch.',
    warmup: [
      {
        title: 'Bodyweight Glute Bridges',
        duration: '2 min (2 × 12 reps)',
        cue: 'Drive through heels and pause 2 seconds at the top to wake up your glutes before lifting.',
      },
      {
        title: 'World’s Greatest Stretch + Leg Swings',
        duration: '2 min (5 each side)',
        cue: 'Open hip flexors and hamstrings smoothly.',
      },
      {
        title: 'Bodyweight Split Squat Practice',
        duration: '1 min (6 each leg)',
        cue: 'Find your comfortable foot distance in front of the bench before grabbing dumbbells.',
      },
    ],
    exercises: [
      {
        exerciseId: 'smith-hip-thrust',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'Chalk’s angled Smith machine makes hip thrust setup super quick—tap Swap if someone’s using it!',
        },
      },
      {
        exerciseId: 'db-bulgarian-split-squat',
        sets: 3,
        repsLabel: '8–10 each',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to 15–17.5 lbs on Chalk’s GPI rack—slight forward lean loads your glute cleanly.',
        },
      },
      {
        exerciseId: 'db-rdl',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to 25–30 lbs each hand—slide DBs close along your shins and feel the hamstring stretch.',
        },
      },
      {
        exerciseId: 'back-extension-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Accessory',
        coachNote: {
          kini: 'Star Trac 45° bench—turn toes out slightly, round upper back gently, and squeeze glutes hard!',
        },
      },
      {
        exerciseId: 'cable-glute-kickback',
        sets: 3,
        repsLabel: '12 each',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Accessory',
      },
      {
        exerciseId: 'hoist-ab-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
        coachNote: {
          kini: 'Chalk’s Hoist ROC-IT Ab Crunch—exhale hard and curl your ribcage down for crisp, toned abs!',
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
  {
    id: 'kini-2',
    owner: 'kini',
    dayNumber: 2,
    title: 'Upper Body Strength, Posture & Lower Abs',
    subtitle: 'DB Press · Lat Pulldown · Shoulder Press · Cybex Rear Delt · VKR Abs',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Balanced upper-body strength calibrated to your 25 lb DB Press, 60 lb Lat Pulldown, and 15–17.5 lb Shoulder Press—plus Chalk’s Cybex Rear Delt Fly, arm sculptors, and Captain’s Chair VKR lower abs.',
    warmup: [
      {
        title: 'Arm Circles + Wall Angels',
        duration: '2 min',
        cue: 'Warm up shoulders and open your upper back posture.',
      },
      {
        title: 'Resistance Band Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Wake up the muscles around your shoulder blades before pressing and pulling.',
      },
      {
        title: '1 Light Warm-Up Set of DB Chest Press',
        duration: '1 min',
        cue: '15 lb GPI dumbbells × 10 smooth reps to groove the motion.',
      },
    ],
    exercises: [
      {
        exerciseId: 'db-chest-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
        coachNote: {
          kini: 'Starting right at your 25 lb GPI dumbbells—controlled 2-second lower!',
        },
      },
      {
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Starting at 60 lbs on the Cable Jungle or Strive line—pull elbows straight down with a proud chest.',
        },
      },
      {
        exerciseId: 'seated-db-shoulder-press',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to 15–17.5 lbs each—keep elbows slightly forward of your body.',
        },
      },
      {
        exerciseId: 'seated-cable-row',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Accessory',
      },
      {
        exerciseId: 'cybex-pec-deck',
        sets: 2,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Accessory',
        coachNote: {
          kini: 'Face the pad on Chalk’s Cybex machine along the stairwell railing for posture-lifting Rear Delt Flyes!',
        },
      },
      {
        exerciseId: 'cable-tricep-pushdown',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Accessory',
      },
      {
        exerciseId: 'hanging-knee-raises',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Functional Core',
        coachNote: {
          kini: 'Use Chalk’s Captain’s Chair VKR across the L1 stairwell so your forearms stay supported—pure lower-ab burn!',
        },
      },
    ],
    cooldown: [
      {
        title: 'Chest & Front Shoulder Stretch',
        duration: '45 sec each side',
        cue: 'Rest forearm on a Chalk rack upright and gently turn away.',
      },
      {
        title: 'Thread the Needle Upper-Back Release',
        duration: '60 sec each side',
        cue: 'Melt upper-back and neck tension on a mat.',
      },
    ],
  },
  {
    id: 'kini-3',
    owner: 'kini',
    dayNumber: 3,
    title: 'DB & Bodyweight Cross-Training + Core Circuit',
    subtitle: 'Full-Body DB Circuit · Weighted Deep Abs · Optional StairMaster',
    focusTag: 'Cross-Training',
    estimatedMinutes: 50,
    summary:
      'High-energy dumbbell and bodyweight cross-training (no heavy sleds or assault bikes) packed with functional weighted ab toning and an optional 15-min easy StairMaster or Octane Elliptical finish.',
    warmup: [
      {
        title: 'March-in-Place + Arm Swings',
        duration: '2 min',
        cue: 'Gently raise your heart rate and loosen up shoulders and hips.',
      },
      {
        title: 'Bodyweight Squats + Inchworm Walkouts',
        duration: '2 min',
        cue: '10 smooth squats + 4 slow inchworms to prime full-body movement.',
      },
    ],
    exercises: [
      {
        exerciseId: 'db-goblet-squat-press',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'alternating-reverse-lunges',
        sets: 3,
        repsLabel: '16 total',
        targetReps: 16,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'incline-pushups',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'db-bent-over-row',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'weighted-dead-bugs',
        sets: 3,
        repsLabel: '14 total',
        targetReps: 14,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        exerciseId: 'db-plank-pull-throughs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        exerciseId: 'steady-stair-elliptical',
        sets: 1,
        repsLabel: '15 min easy',
        targetReps: 15,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          kini: 'Optional easy 15-min StairMaster StepMill, Octane Elliptical, or L1 Concept2 RowErg flush!',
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
  {
    id: 'kini-4',
    owner: 'kini',
    dayNumber: 4,
    title: 'Full-Body Sculpt, Obliques & Steady Cardio',
    subtitle: '45° Leg Press · Assisted Pull-Up · Oblique Carries · 20-Min Cardio',
    focusTag: 'Cross-Training',
    estimatedMinutes: 55,
    summary:
      'Total-body strength sculpt using Chalk’s 45° Leg Press, Incline DB Press, Assisted Pull-Up tower, and waist-cinching weighted obliques—paired with 20 min easy steady cardio on the Cardio Deck.',
    warmup: [
      {
        title: 'Hip Circles + Bodyweight Good Mornings',
        duration: '2 min',
        cue: '10 hip hinges and 10 wide hip circles to loosen up.',
      },
      {
        title: 'Plank to Downward Dog',
        duration: '2 min (8 slow transitions)',
        cue: 'Wakes up shoulders, abs, and calves all at once.',
      },
    ],
    exercises: [
      {
        exerciseId: 'leg-press-45',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Place feet slightly higher on Chalk’s 45° Leg Press sled to emphasize glutes & hamstrings!',
        },
      },
      {
        exerciseId: 'incline-db-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Primary',
      },
      {
        exerciseId: 'assisted-pullup-dip',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Chalk’s Assisted Pull-Up tower—awesome for building toward real pull-ups (or tap Swap for Single-Arm DB Row!).',
        },
      },
      {
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '12 each',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
        coachNote: {
          kini: 'Smooth diagonal rotation—amazing for toning obliques and waist definition.',
        },
      },
      {
        exerciseId: 'db-suitcase-carry',
        sets: 3,
        repsLabel: '35 sec each',
        targetReps: 35,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        exerciseId: 'db-walking-lunges',
        sets: 2,
        repsLabel: '16 steps',
        targetReps: 16,
        restSeconds: 60,
        tag: 'Accessory',
      },
      {
        exerciseId: 'steady-stair-elliptical',
        sets: 1,
        repsLabel: '20 min easy',
        targetReps: 20,
        restSeconds: 0,
        tag: 'Steady Cardio',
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
  {
    id: 'kini-5',
    owner: 'kini',
    dayNumber: 5,
    title: 'Easy Steady Run (30–60 Min)',
    subtitle: 'Relaxed Aerobic Pace (~10:15–10:45/mi) · Runner’s Mobility',
    focusTag: 'Cardio & Run',
    estimatedMinutes: 50,
    summary:
      'Your single weekly running day—purely easy, feel-good steady mileage (30 to 60 minutes) on Chalk’s Matrix / TRUE Z9 window treadmills or outdoors (McCarren Park / East River), tailored to your 9:45/mi half marathon.',
    warmup: [
      {
        title: '3-Min Easy Walk + Ankle Mobility',
        duration: '3 min',
        cue: 'Ease into movement before starting your steady jog.',
      },
      {
        title: 'Leg Swings & High-Knee March',
        duration: '2 min',
        cue: '10 swings each direction per leg to open up your stride.',
      },
    ],
    exercises: [
      {
        exerciseId: 'easy-steady-run',
        sets: 1,
        repsLabel: '30–60 min easy',
        targetReps: 40,
        restSeconds: 0,
        tag: 'Steady Cardio',
        coachNote: {
          kini: 'Settle into a relaxed ~10:15–10:45/mi conversational cruise—zero intervals, just pure rhythm!',
        },
      },
      {
        exerciseId: 'cable-pallof-press',
        sets: 2,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Functional Core',
        coachNote: {
          kini: 'Optional quick 5-min post-run core stability bonus if you’re inside Chalk.',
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

  // ===================== PARTNER ("TRAIN TOGETHER") SPECIALS =====================
  {
    id: 'partner-strength',
    owner: 'partner',
    dayNumber: 6,
    title: 'Partner Full-Body Strength & Weighted Abs',
    subtitle: 'Quick-Swap Chalk Pins & GPI Dumbbells · Hoist ROC-IT Abs',
    focusTag: 'Partner',
    estimatedMinutes: 55,
    summary:
      'Designed for working out side-by-side at Chalk—every station uses quick pin-loaded stacks (Cable Jungle, Hoist ROC-IT Ab Crunch) or GPI dumbbells so you can take turns smoothly without unloading barbells.',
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
        exerciseId: 'db-goblet-squat',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        exerciseId: 'db-chest-press',
        sets: 3,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        exerciseId: 'lat-pulldown',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Primary',
      },
      {
        exerciseId: 'db-rdl',
        sets: 3,
        repsLabel: '10',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
      },
      {
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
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
  {
    id: 'partner-circuit',
    owner: 'partner',
    dayNumber: 7,
    title: 'Partner DB Cross-Training & Functional Core',
    subtitle: 'Fun Side-by-Side GPI Dumbbell Circuit · Weighted Abs · Zero Heavy Sleds',
    focusTag: 'Partner',
    estimatedMinutes: 45,
    summary:
      'Grab two pairs of GPI dumbbells and a mat in Chalk’s functional studio! Fast, energizing cross-training rounds where Leighton and Kini each use their own calibrated dumbbells and log sets together.',
    warmup: [
      {
        title: 'Dynamic March + Bodyweight Squats',
        duration: '3 min',
        cue: 'Get warm and loose together before picking up dumbbells.',
      },
    ],
    exercises: [
      {
        exerciseId: 'db-goblet-squat-press',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'alternating-reverse-lunges',
        sets: 3,
        repsLabel: '16 total',
        targetReps: 16,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'db-renegade-rows',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'incline-pushups',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Circuit',
      },
      {
        exerciseId: 'db-plank-pull-throughs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
      {
        exerciseId: 'db-suitcase-carry',
        sets: 3,
        repsLabel: '35 sec each',
        targetReps: 35,
        restSeconds: 45,
        tag: 'Weighted Abs',
      },
    ],
    cooldown: [
      {
        title: 'Child’s Pose + Spinal Twist Stretch',
        duration: '3 min',
        cue: 'Catch your breath and stretch out your core, lats, and lower back.',
      },
    ],
  },
];

export function getTemplatesForProfile(profileId: ProfileId): WorkoutTemplate[] {
  return WORKOUT_TEMPLATES.filter((t) => t.owner === profileId).sort(
    (a, b) => a.dayNumber - b.dayNumber
  );
}

export function getPartnerTemplates(): WorkoutTemplate[] {
  return WORKOUT_TEMPLATES.filter((t) => t.owner === 'partner');
}

export function getTemplateById(id: string): WorkoutTemplate | undefined {
  return WORKOUT_TEMPLATES.find((t) => t.id === id);
}
