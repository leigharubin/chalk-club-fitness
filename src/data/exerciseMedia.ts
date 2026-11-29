const GIF_BASE = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/';

export interface ExerciseDemoMedia {
  gifUrl: string;
  secondaryGifUrl?: string;
  caption?: string;
}

export const EXERCISE_MEDIA: Record<string, ExerciseDemoMedia> = {
  // ================= UPPER PUSH =================
  'barbell-bench-press': {
    gifUrl: `${GIF_BASE}videos/0025-EIeI8Vf.gif`,
    caption: 'Control 2 sec down to mid-chest, drive smoothly up',
  },
  'db-chest-press': {
    gifUrl: `${GIF_BASE}videos/0289-SpYC0Kp.gif`,
    caption: 'Elbows at ~45° angle, full chest stretch at the bottom',
  },
  'incline-db-press': {
    gifUrl: `${GIF_BASE}videos/0314-ns0SIbU.gif`,
    caption: '30° bench angle, press cleanly over upper chest',
  },
  'cable-chest-press': {
    gifUrl: `${GIF_BASE}videos/0227-Pr9Rhf4.gif`,
    secondaryGifUrl: `${GIF_BASE}videos/0151-7xI5MXA.gif`,
    caption: 'Staggered split stance, brace core tight as you press forward',
  },
  'machine-chest-press': {
    gifUrl: `${GIF_BASE}videos/0577-T0yTjgW.gif`,
    caption: 'Handles aligned with mid-chest, smooth controlled lockout',
  },
  'cybex-pec-deck': {
    gifUrl: `${GIF_BASE}videos/0602-myfUsKf.gif`,
    secondaryGifUrl: `${GIF_BASE}videos/0596-v3xmPAR.gif`,
    caption: 'Face the pad for Rear Delt Fly (posture) or outward for Chest Fly',
  },
  'seated-db-shoulder-press': {
    gifUrl: `${GIF_BASE}videos/0405-znQUdHY.gif`,
    caption: 'Elbows slightly forward, press smoothly overhead to straight arms',
  },
  'standing-db-overhead-press': {
    gifUrl: `${GIF_BASE}videos/0426-A6wtbuL.gif`,
    caption: 'Squeeze glutes & brace ribs down—no lower-back arch',
  },
  'db-lateral-raises': {
    gifUrl: `${GIF_BASE}videos/0334-DsgkuIt.gif`,
    caption: 'Lift to shoulder height, pause briefly, lower slowly',
  },

  // ================= UPPER PULL =================
  'chest-supported-tbar-row': {
    gifUrl: `${GIF_BASE}videos/0606-aaXr7ld.gif`,
    caption: 'Chest firmly on pad, pull elbows back and squeeze shoulder blades',
  },
  'plate-loaded-high-row': {
    gifUrl: `${GIF_BASE}videos/0581-nZZZy9m.gif`,
    secondaryGifUrl: `${GIF_BASE}videos/0579-7F1DVzn.gif`,
    caption: 'Full lat stretch at the top, drive elbows down toward ribs',
  },
  'lat-pulldown': {
    gifUrl: `${GIF_BASE}videos/0198-RVwzP10.gif`,
    caption: 'Proud chest, pull elbows straight down toward your pockets',
  },
  'assisted-pullup-dip': {
    gifUrl: `${GIF_BASE}videos/0017-kiJ4Z2K.gif`,
    caption: 'Pull chest tall toward hands with full range of motion',
  },
  'single-arm-lat-pulldown': {
    gifUrl: `${GIF_BASE}videos/3563-U5INZY6.gif`,
    caption: 'Pull elbow smoothly to hip, rotating palm inward',
  },
  'seated-cable-row': {
    gifUrl: `${GIF_BASE}videos/0861-fUBheHs.gif`,
    caption: 'Sit tall, pull handle to lower ribs without rocking backward',
  },
  'single-arm-db-row': {
    gifUrl: `${GIF_BASE}videos/0292-C0MA9bC.gif`,
    caption: 'Row dumbbell back toward hip pocket keeping torso level',
  },
  'db-bent-over-row': {
    gifUrl: `${GIF_BASE}videos/0293-BJ0Hz5L.gif`,
    caption: 'Flat back, 45° hip hinge, squeeze shoulder blades at the top',
  },
  'cable-face-pulls': {
    gifUrl: `${GIF_BASE}videos/0203-wqNPGCg.gif`,
    caption: 'Pull rope apart toward forehead & ears, pause 1 sec at squeeze',
  },
  'cable-tricep-pushdown': {
    gifUrl: `${GIF_BASE}videos/0200-dU605di.gif`,
    caption: 'Keep elbows pinned to ribs, spread rope ends apart at the bottom',
  },
  'db-bicep-curls': {
    gifUrl: `${GIF_BASE}videos/0285-BU15nH4.gif`,
    caption: 'Elbows quiet at sides, 2-second slow lower for maximum tone',
  },

  // ================= LOWER BODY =================
  'barbell-back-squat': {
    gifUrl: `${GIF_BASE}videos/0043-qXTaZnJ.gif`,
    caption: 'Big belly brace, knees track over toes, drive through full foot',
  },
  'leg-press-45': {
    gifUrl: `${GIF_BASE}videos/0739-10Z2DXU.gif`,
    caption: 'Keep lower back glued to pad—higher feet = extra glutes',
  },
  'trap-bar-deadlift': {
    gifUrl: `${GIF_BASE}videos/0032-ila4NZS.gif`,
    caption: 'Pull slack out of bar, brace core, drive feet through floor',
  },
  'barbell-rdl': {
    gifUrl: `${GIF_BASE}videos/0085-wQ2c4XD.gif`,
    caption: 'Soft knees, push hips straight back keeping bar close to thighs',
  },
  'db-rdl': {
    gifUrl: `${GIF_BASE}videos/1459-rR0LJzx.gif`,
    caption: 'Slide dumbbells close along shins to a crisp hamstring stretch',
  },
  'back-extension-45': {
    gifUrl: `${GIF_BASE}videos/0489-zhMwOwE.gif`,
    caption: 'Hinge cleanly from hips and squeeze glutes hard at the top',
  },
  'smith-hip-thrust': {
    gifUrl: `${GIF_BASE}videos/1409-qKBpF7I.gif`,
    caption: 'Vertical shins at lockout, chin tucked, 1-sec glute squeeze',
  },
  'hip-thrust': {
    gifUrl: `${GIF_BASE}videos/1409-qKBpF7I.gif`,
    caption: 'Drive through heels, pause 1 full second squeezing glutes',
  },
  'db-bulgarian-split-squat': {
    gifUrl: `${GIF_BASE}videos/0410-qx4fgX7.gif`,
    caption: 'Slight forward torso lean loads front glute—drive through front heel',
  },
  'db-goblet-squat': {
    gifUrl: `${GIF_BASE}videos/1760-yn8yg1r.gif`,
    caption: 'Cup weight tight at chest, sit smoothly between knees',
  },
  'seated-leg-curl': {
    gifUrl: `${GIF_BASE}videos/0599-Zg3XY7P.gif`,
    caption: 'Curl all the way back, pause 1 sec, control 2 sec return',
  },
  'leg-extension-machine': {
    gifUrl: `${GIF_BASE}videos/0585-my33uHU.gif`,
    caption: 'Extend smoothly, squeeze quads at top, lower with control',
  },
  'cable-glute-kickback': {
    gifUrl: `${GIF_BASE}videos/0228-Kpajagk.gif`,
    caption: 'Brace core (no lower-back arch) and drive heel smoothly back',
  },
  'db-walking-lunges': {
    gifUrl: `${GIF_BASE}videos/0336-RRWFUcw.gif`,
    caption: 'Smooth strides, hover back knee softly, drive through front foot',
  },

  // ================= WEIGHTED & FUNCTIONAL ABS + GOLF POWER =================
  'hoist-ab-crunch': {
    gifUrl: `${GIF_BASE}videos/1452-Wgaz7pm.gif`,
    caption: 'Exhale hard and curl ribcage down toward hips smoothly',
  },
  'weighted-cable-crunch': {
    gifUrl: `${GIF_BASE}videos/0175-WW95auq.gif`,
    caption: 'Lock hips still—curl ribs down toward pelvis like an accordion',
  },
  'decline-weighted-crunch': {
    gifUrl: `${GIF_BASE}videos/3670-EZeDVzO.gif`,
    caption: 'Keep abs engaged through the lower—never arch lower back',
  },
  'hanging-knee-raises': {
    gifUrl: `${GIF_BASE}videos/2963-weoDEpH.gif`,
    secondaryGifUrl: `${GIF_BASE}videos/0472-I3tsCnC.gif`,
    caption: 'Tuck tailbone under at top—zero swinging momentum',
  },
  'med-ball-rotational-slam': {
    gifUrl: `${GIF_BASE}videos/1354-oHg8eop.gif`,
    caption: 'Coil trail hip, then fire hips first for explosive golf speed',
  },
  'cable-golf-chops': {
    gifUrl: `${GIF_BASE}videos/0862-fhZQPlV.gif`,
    caption: 'Rotate crisply from hips & ribcage diagonally across your body',
  },
  'low-to-high-cable-lift': {
    gifUrl: `${GIF_BASE}videos/0243-aVs3BR3.gif`,
    caption: 'Drive from outside hip smoothly upward across your chest',
  },
  'cable-pallof-press': {
    gifUrl: `${GIF_BASE}videos/0979-9pa4H5m.gif`,
    caption: 'Press straight out and resist rotation for 2 full seconds',
  },
  'weighted-dead-bugs': {
    gifUrl: `${GIF_BASE}videos/0276-iny3m5y.gif`,
    caption: 'Glue lower back into mat while holding DB straight overhead',
  },
  'db-plank-pull-throughs': {
    gifUrl: `${GIF_BASE}videos/3239-h1ezqSu.gif`,
    caption: 'Freeze hips parallel to floor as you drag dumbbell side to side',
  },
  'db-suitcase-carry': {
    gifUrl: `${GIF_BASE}videos/2133-qPEzJjA.gif`,
    caption: 'Hold weight in ONE hand only—walk tall without leaning sideways',
  },

  // ================= DB & BODYWEIGHT CROSS-TRAINING =================
  'db-goblet-squat-press': {
    gifUrl: `${GIF_BASE}videos/0550-yWxMvB5.gif`,
    caption: 'Smooth squat right into an athletic overhead drive',
  },
  'single-arm-db-thruster': {
    gifUrl: `${GIF_BASE}videos/0550-yWxMvB5.gif`,
    caption: 'Single-arm rack—explode upward from squat to overhead lockout',
  },
  'goblet-cossack-squat': {
    gifUrl: `${GIF_BASE}videos/3643-GWoKnIm.gif`,
    caption: 'Shift hips smoothly side-to-side to open golf & runner hips',
  },
  'alternating-reverse-lunges': {
    gifUrl: `${GIF_BASE}videos/0381-SSsBDwB.gif`,
    caption: 'Step smoothly back, keep front shin steady, alternate legs',
  },
  'incline-pushups': {
    gifUrl: `${GIF_BASE}videos/0493-B1EVP9F.gif`,
    caption: 'Straight body line from head to heels, elbows at ~45°',
  },
  'db-renegade-rows': {
    gifUrl: `${GIF_BASE}videos/0521-b9kqlBy.gif`,
    caption: 'Wide feet for stability—row cleanly without twisting your hips',
  },

  // ================= EASY STEADY CARDIO & RUNNING =================
  'easy-steady-run': {
    gifUrl: `${GIF_BASE}videos/0684-y5p0H8a.gif`,
    caption: 'Relaxed conversational pace—zero stressful intervals',
  },
  'steady-stair-elliptical': {
    gifUrl: `${GIF_BASE}videos/2311-j9Q5crt.gif`,
    secondaryGifUrl: `${GIF_BASE}videos/2141-rjtuP6X.gif`,
    caption: 'Tall posture on StairMaster StepMill or Octane Elliptical (Zone 2)',
  },
};
