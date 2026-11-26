import { ProfileId, ProfileSettings, WorkoutTemplate } from '../types';

export const INITIAL_PROFILES: Record<ProfileId, ProfileSettings> = {
  leighton: {
    id: 'leighton',
    name: 'Leighton',
    tagline: 'Off-Season Strength · Golf Speed & Flexibility',
    goalSummary:
      'Build heavy off-season strength, explosive rotational clubhead speed, thoracic/hip mobility, and weighted functional abs — with lighter cardio.',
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
      'Build lean strength in glutes, legs & upper body, tone with weighted & functional abs, enjoy DB/bodyweight cross-training, steady cardio, and 1 easy 30–60 min run.',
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
    subtitle: 'Heavy Pressing · Back Posture · Golf Chops · Weighted Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Anchor your off-season upper-body strength on Chalk’s lifting floor, then finish with explosive high-to-low golf chops and heavy weighted cable crunches.',
    warmup: [
      {
        title: 'Open-Book Thoracic Rotations',
        duration: '2 min (8 each side)',
        cue: 'Lie on your side on a mat, knees stacked at 90°, and sweep your top arm open across to the floor to unlock your golf backswing.',
      },
      {
        title: 'Band / Cable Shoulder Dislocates & Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Light tension—warm up rotator cuffs and squeeze shoulder blades together smoothly.',
      },
      {
        title: '2 Progressive Bench Warm-Up Sets',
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
        exerciseId: 'seated-cable-row',
        sets: 4,
        repsLabel: '8–10',
        targetReps: 10,
        restSeconds: 90,
        tag: 'Primary',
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
        exerciseId: 'single-arm-lat-pulldown',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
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
        exerciseId: 'weighted-cable-crunch',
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
        title: 'Doorway / Power Rack Chest & Shoulder Opener',
        duration: '60 sec each side',
        cue: 'Rest forearm against a rack upright and gently rotate away to open tight pecs.',
      },
      {
        title: 'Child’s Pose Lat Reach (Left & Right)',
        duration: '90 sec',
        cue: 'Walk both hands to one side on the mat and breathe deep into your ribcage and lats.',
      },
    ],
  },
  {
    id: 'leighton-2',
    owner: 'leighton',
    dayNumber: 2,
    title: 'Lower Strength, Hip Drive & Anti-Rotation Abs',
    subtitle: 'Squats · RDLs · Single-Leg Posting · Pallof & Lower Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'Build ground-reaction power for longer golf drives with heavy squats, posterior-chain hinge work, single-leg stability, and functional anti-rotation & lower abs.',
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
        cue: 'Bodyweight squats × 10, then 135 lbs × 5 crisp reps to groove depth.',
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
        exerciseId: 'seated-leg-curl',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Accessory',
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
          leighton: 'Go straight-leg raises for extra lower-ab challenge, keeping zero swing.',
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
        title: 'Half-Kneeling Couch / Hip Flexor Stretch',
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
    subtitle: 'Rotational Power · Hip Mobility · DB Circuit · Weighted Core',
    focusTag: 'Golf & Power',
    estimatedMinutes: 55,
    summary:
      'Athletic dumbbell & cable cross-training (zero heavy sleds or bikes) engineered to raise clubhead speed, unlock lateral hip mobility, and forge functional core strength.',
    warmup: [
      {
        title: 'Cat-Cow + Thread the Needle',
        duration: '2 min',
        cue: 'Mobilize upper back and shoulders before rotational speed work.',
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
        exerciseId: 'low-to-high-cable-lift',
        sets: 4,
        repsLabel: '8 each',
        targetReps: 8,
        restSeconds: 60,
        tag: 'Golf Power',
        coachNote: {
          leighton: 'Fast, crisp intent on the upward drive—think clearing your lead hip through impact.',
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
    subtitle: 'Heavy Deadlifts · Standing Press · Athletic Cable Work · Abs',
    focusTag: 'Strength',
    estimatedMinutes: 60,
    summary:
      'High-output full-body off-season strength session anchored by deadlifts, overhead pressing, split-stance cable chest presses, and deep functional core work.',
    warmup: [
      {
        title: 'Glute Bridges + Inchworms',
        duration: '2 min',
        cue: '12 slow glute bridges + 5 walking inchworms to wake up hamstrings and core.',
      },
      {
        title: 'Thoracic Foam Roll / Floor Extensions',
        duration: '2 min',
        cue: 'Open upper back before overhead pressing.',
      },
      {
        title: '2 Progressive Deadlift Warm-Up Sets',
        duration: '2 min',
        cue: '135 lbs × 6, then 185 lbs × 4 fast, crisp pulls.',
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
        exerciseId: 'cable-golf-chops',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Golf Power',
      },
      {
        exerciseId: 'weighted-dead-bugs',
        sets: 3,
        repsLabel: '12 total',
        targetReps: 12,
        restSeconds: 45,
        tag: 'Weighted Abs',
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
      'Your single weekly running day—purely easy and steady (no intervals) to keep your aerobic engine sharp and 18-hole walking stamina effortless without draining your heavy lifting.',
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
    subtitle: 'Hip Thrusts · Split Squats · RDLs · Weighted Cable Crunches',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Sculpt strong glutes and legs calibrated directly to your working weights (15–17.5 lb Split Squats, 25–30 lb DB RDLs), finishing with weighted cable crunches for crisp ab tone.',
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
        exerciseId: 'hip-thrust',
        sets: 3,
        repsLabel: '10–12',
        targetReps: 12,
        restSeconds: 90,
        tag: 'Primary',
      },
      {
        exerciseId: 'db-bulgarian-split-squat',
        sets: 3,
        repsLabel: '8–10 each',
        targetReps: 10,
        restSeconds: 75,
        tag: 'Primary',
        coachNote: {
          kini: 'Calibrated to 15–17.5 lbs each hand—slight forward lean loads your glute cleanly.',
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
        exerciseId: 'seated-leg-curl',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Accessory',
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
        exerciseId: 'weighted-cable-crunch',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 60,
        tag: 'Weighted Abs',
        coachNote: {
          kini: 'Curl your ribs down toward your hips without sitting back—amazing for sculpting toned abs!',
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
    subtitle: 'DB Chest Press · Lat Pulldown · Shoulder Press · Hanging Abs',
    focusTag: 'Strength',
    estimatedMinutes: 50,
    summary:
      'Balanced upper-body strength calibrated to your 25 lb DB Press, 60 lb Lat Pulldown, and 15–17.5 lb Shoulder Press—plus arm sculptors and functional lower abs.',
    warmup: [
      {
        title: 'Arm Circles + Wall Angels',
        duration: '2 min',
        cue: 'Warm up shoulders and open your upper back posture.',
      },
      {
        title: 'Scapular Push-Ups / Light Band Pull-Aparts',
        duration: '2 min (15 reps)',
        cue: 'Wake up the muscles around your shoulder blades before pressing and pulling.',
      },
      {
        title: '1 Light Warm-Up Set of DB Chest Press',
        duration: '1 min',
        cue: '15 lb dumbbells × 10 smooth reps to groove the motion.',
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
          kini: 'Starting right at your 25 lb dumbbells—controlled 2-second lower!',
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
          kini: 'Starting at 60 lbs—pull elbows straight down toward your ribs with a proud chest.',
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
        exerciseId: 'cable-tricep-pushdown',
        sets: 3,
        repsLabel: '12–15',
        targetReps: 15,
        restSeconds: 45,
        tag: 'Accessory',
      },
      {
        exerciseId: 'db-bicep-curls',
        sets: 2,
        repsLabel: '12 each',
        targetReps: 12,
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
    subtitle: 'Full-Body DB Circuit · Weighted Deep Abs · Optional Easy Cardio',
    focusTag: 'Cross-Training',
    estimatedMinutes: 50,
    summary:
      'High-energy dumbbell and bodyweight cross-training (no heavy sleds or assault bikes) packed with functional weighted ab toning and an optional 15-min easy cardio cooldown.',
    warmup: [
      {
        title: 'Jumping Jacks or March-in-Place + Arm Swings',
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
          kini: 'Optional easy 15-min Stair Climber, Elliptical, or Incline Walk flush to finish!',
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
    subtitle: 'Full-Body Tone · Oblique Woodchops & Carries · 20-Min Cardio',
    focusTag: 'Cross-Training',
    estimatedMinutes: 55,
    summary:
      'Total-body strength sculpt hitting legs, chest, back, and waist-cinching weighted obliques, paired with 20 minutes of easy steady Zone-2 cardio on Chalk’s cardio deck.',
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
        exerciseId: 'db-goblet-squat',
        sets: 3,
        repsLabel: '12',
        targetReps: 12,
        restSeconds: 60,
        tag: 'Primary',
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
        exerciseId: 'single-arm-db-row',
        sets: 3,
        repsLabel: '10 each',
        targetReps: 10,
        restSeconds: 60,
        tag: 'Primary',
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
      'Your single weekly running day—purely easy, feel-good steady mileage (30 to 60 minutes depending on your schedule) tailored to your 9:45/mi half marathon fitness.',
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
    subtitle: 'Shared Chalk Stations · Automatic Individual Weights for Both',
    focusTag: 'Partner',
    estimatedMinutes: 55,
    summary:
      'Designed for working out side-by-side at Chalk—every station uses easy-to-adjust dumbbells or pin-loaded cables so you can swap turns smoothly without unloading heavy barbells.',
    warmup: [
      {
        title: 'World’s Greatest Stretch Together',
        duration: '2 min (5 each side)',
        cue: 'Open hips, thoracic spine, and hamstrings side-by-side on the turf.',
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
        exerciseId: 'weighted-cable-crunch',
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
    subtitle: 'Fun Side-by-Side DB Circuit · Weighted Abs · Zero Heavy Sleds',
    focusTag: 'Partner',
    estimatedMinutes: 45,
    summary:
      'Grab two pairs of dumbbells and a mat! Fast, energizing cross-training rounds where Leighton and Kini each use their own calibrated dumbbells and log sets together.',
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
