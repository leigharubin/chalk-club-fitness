/** Small browser helpers: the rest-timer sound, keeping the screen on, and device-only preferences. */

let ctx: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from tap handlers. */
export function unlockSound(): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // No sound on this device.
  }
}

/** Rest is over: a buzz where the phone allows it, and two short tones loud enough for a gym. */
export function chime(sound = true): void {
  navigator.vibrate?.([150, 80, 150]);
  if (!sound || !ctx || ctx.state !== 'running') return;
  for (const [i, freq] of [784, 1047].entries()) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + i * 0.18;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.34);
  }
}

/** Keep the screen on until the returned function is called. A phone that stays awake also stays in sync. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let on = true;
  const get = async () => {
    if (!on || document.visibilityState !== 'visible' || lock) return;
    try {
      lock = await navigator.wakeLock?.request('screen');
      lock?.addEventListener('release', () => (lock = null));
      if (!on) void lock?.release();
    } catch {
      // Not supported, or the battery is low.
    }
  };
  void get();
  document.addEventListener('visibilitychange', get);
  return () => {
    on = false;
    document.removeEventListener('visibilitychange', get);
    void lock?.release();
  };
}

export interface DevicePrefs {
  /** Rest timer starts by itself when a set is checked off. */
  autoRest: boolean;
  sound: boolean;
  awake: boolean;
}

const PREFS_KEY = 'gym_club_device_v1';

export function loadPrefs(): DevicePrefs {
  const base: DevicePrefs = { autoRest: true, sound: true, awake: true };
  try {
    return { ...base, ...(JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<DevicePrefs>) };
  } catch {
    return base;
  }
}

export function savePrefs(p: DevicePrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // Keeps working until the app is closed.
  }
}

export function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked.
  }
}
