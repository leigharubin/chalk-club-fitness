/** Weeks start on Monday, in the phone's local time. A week is named by its Monday, `YYYY-MM-DD`. */

export const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local noon, so adding days never trips over daylight saving. */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function weekKeyOf(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateKey(d);
}

export const addWeeks = (weekKey: string, n: number): string => addDays(weekKey, n * 7);

/** Whole weeks since a fixed Monday; consecutive weeks differ by exactly one. */
export function weekIndex(weekKey: string): number {
  const [y, m, d] = weekKey.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2024, 0, 1)) / (7 * DAY_MS));
}

export const weekDays = (weekKey: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(weekKey, i));

export const isWeekday = (d: Date): boolean => d.getDay() >= 1 && d.getDay() <= 5;

const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });

/** "Dec 21 to 27", "Dec 28 to Jan 3" */
export function weekLabel(weekKey: string): string {
  const a = fromKey(weekKey);
  const b = fromKey(addDays(weekKey, 6));
  return a.getMonth() === b.getMonth()
    ? `${month(a)} ${a.getDate()} to ${b.getDate()}`
    : `${month(a)} ${a.getDate()} to ${month(b)} ${b.getDate()}`;
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-US', opts);
}

/** "Today", "Yesterday", "Monday", "Dec 4" */
export function dayName(iso: string, now: Date = new Date()): string {
  const days = Math.round((fromKey(dateKey(now)).getTime() - fromKey(dateKey(new Date(iso))).getTime()) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });
  return shortDate(iso);
}

/** "just now", "4 min ago", "3 hr ago", "yesterday", then a day name. For use inside a sentence. */
export function ago(ms: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 12 * 3600) return `${Math.round(s / 3600)} hr ago`;
  return dayName(new Date(ms).toISOString(), new Date(now)).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase());
}

/** "48 min", "1 hr 5 min" */
export function duration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`;
}

/** 83 -> "1:23" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
