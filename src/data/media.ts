/**
 * Exercise animations. Media is © Gym visual (https://gymvisual.com/), credited in the app
 * under Settings and on each exercise. Only files already in public/gifs are used.
 * Exercises without an animation show the muscle figure instead.
 */
const FILES: Record<string, string> = {
  'barbell-bench-press': '0025-EIeI8Vf',
  'db-chest-press': '0289-SpYC0Kp',
  'incline-db-press': '0314-ns0SIbU',
  'machine-chest-press': '0577-T0yTjgW',
  'cable-chest-press': '0151-7xI5MXA',
  'cybex-pec-deck': '0596-v3xmPAR',
  'cable-fly': '0227-Pr9Rhf4',
  'incline-pushups': '0493-B1EVP9F',
  'seated-db-shoulder-press': '0405-znQUdHY',
  'standing-db-overhead-press': '0426-A6wtbuL',
  'db-lateral-raises': '0334-DsgkuIt',
  'cable-face-pulls': '0203-wqNPGCg',
  'reverse-pec-deck': '0602-myfUsKf',
  'cable-tricep-pushdown': '0200-dU605di',
  'chest-supported-tbar-row': '0606-aaXr7ld',
  'plate-loaded-high-row': '0581-nZZZy9m',
  'lat-pulldown': '0198-RVwzP10',
  'neutral-grip-pulldown': '0579-7F1DVzn',
  'assisted-pullup-dip': '0017-kiJ4Z2K',
  'single-arm-lat-pulldown': '3563-U5INZY6',
  'seated-cable-row': '0861-fUBheHs',
  'single-arm-db-row': '0292-C0MA9bC',
  'db-bent-over-row': '0293-BJ0Hz5L',
  'db-renegade-rows': '0521-b9kqlBy',
  'db-bicep-curls': '0285-BU15nH4',
  'barbell-back-squat': '0043-qXTaZnJ',
  'leg-press-45': '0739-10Z2DXU',
  'db-goblet-squat': '1760-yn8yg1r',
  'leg-extension-machine': '0585-my33uHU',
  'trap-bar-deadlift': '0032-ila4NZS',
  'barbell-rdl': '0085-wQ2c4XD',
  'db-rdl': '1459-rR0LJzx',
  'seated-leg-curl': '0599-Zg3XY7P',
  'back-extension-45': '0489-zhMwOwE',
  'smith-hip-thrust': '1409-qKBpF7I',
  'hip-thrust': '1409-qKBpF7I',
  'glute-bridge': '1409-qKBpF7I',
  'cable-glute-kickback': '0228-Kpajagk',
  'db-bulgarian-split-squat': '0410-qx4fgX7',
  'db-walking-lunges': '0336-RRWFUcw',
  'alternating-reverse-lunges': '0381-SSsBDwB',
  'goblet-cossack-squat': '3643-GWoKnIm',
  'hoist-ab-crunch': '1452-Wgaz7pm',
  'weighted-cable-crunch': '0175-WW95auq',
  'decline-weighted-crunch': '3670-EZeDVzO',
  'hanging-knee-raises': '2963-weoDEpH',
  'hanging-leg-raise': '0472-I3tsCnC',
  'weighted-dead-bugs': '0276-iny3m5y',
  'db-plank-pull-throughs': '3239-h1ezqSu',
  'cable-golf-chops': '0862-fhZQPlV',
  'low-to-high-cable-lift': '0243-aVs3BR3',
  'med-ball-rotational-slam': '1354-oHg8eop',
  'cable-pallof-press': '0979-9pa4H5m',
  'db-suitcase-carry': '2133-qPEzJjA',
  'db-goblet-squat-press': '0550-yWxMvB5',
  'single-arm-db-thruster': '0550-yWxMvB5',
  'easy-steady-run': '0684-y5p0H8a',
  'steady-stair-elliptical': '2311-j9Q5crt',
  'stair-climber': '2311-j9Q5crt',
  elliptical: '2141-rjtuP6X',
};

export const gifFor = (exerciseId: string): string | null =>
  FILES[exerciseId] ? `./gifs/${FILES[exerciseId]}.gif` : null;

export const thumbFor = (exerciseId: string): string | null =>
  FILES[exerciseId] ? `./thumbs/${FILES[exerciseId]}.webp` : null;

/** A how-to video search for any exercise, animated or not. */
export const videoSearchUrl = (name: string): string =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to ${name.replace(/[()]/g, '')} proper form`)}`;

const preloaded = new Set<string>();

/** Warm the browser and service-worker cache for a workout's GIFs. */
export function preloadGifs(exerciseIds: string[]): void {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  for (const id of exerciseIds) {
    const url = gifFor(id);
    if (!url || preloaded.has(url)) continue;
    preloaded.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
