import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { SyncStatus } from './lib/sync/engine';
import type { SyncConfig } from './lib/sync/config';
import type { Timer, Timers } from './lib/timer';
import type { AppState, Exercise, ProfileId } from './types';

export type Tab = 'plan' | 'history' | 'exercises' | 'stats';

/** Full-screen pages that stack on top of the current tab. */
export type PageSpec =
  | { t: 'day'; week: string; day: string }
  | { t: 'workout'; week: string; day: string; who?: ProfileId }
  | { t: 'summary'; ids: string[] }
  | { t: 'exercise'; id: string; who?: ProfileId }
  | { t: 'entry'; id: string }
  | { t: 'build'; week: string; who: 'both' | ProfileId }
  | { t: 'settings' };

export interface Gym {
  state: AppState;
  all: Record<string, Exercise>;
  me: ProfileId;
  /** This week's Monday. */
  week: string;
  /** Change the shared state. Runs right away, on the newest state, and returns the result. */
  act: (fn: (s: AppState) => AppState) => AppState;
  push: (p: PageSpec) => void;
  back: () => void;
  replace: (p: PageSpec) => void;
  setTab: (t: Tab) => void;
  toast: (text: ReactNode, opts?: { action?: { label: string; run: () => void }; ms?: number }) => void;
  timers: Timers;
  setTimer: (pid: ProfileId, r: Timer | null) => void;
  /** Stop a person's timed set early and log the time held. */
  endHold: (pid: ProfileId) => void;
  sync: { status: SyncStatus; config: SyncConfig; refresh: () => void; lock: () => void; saveUrl: (url: string) => void };
  /** Set when a newer version is downloaded and waiting. */
  update: (() => void) | null;
  replaceState: (s: AppState) => void;
}

export const GymContext = createContext<Gym | null>(null);

export function useGym(): Gym {
  const g = useContext(GymContext);
  if (!g) throw new Error('useGym outside provider');
  return g;
}

/**
 * A stack of pages tied to browser history, so the phone's back gesture closes the top page instead
 * of leaving the app.
 */
export function usePages(initial: PageSpec[]): { stack: PageSpec[]; push: (p: PageSpec) => void; back: () => void; replace: (p: PageSpec) => void } {
  const [stack, setStack] = useState<PageSpec[]>(initial);
  const depth = useRef(initial.length);

  useEffect(() => {
    window.history.replaceState({ gym: 0 }, '');
    for (let i = 1; i <= depth.current; i++) window.history.pushState({ gym: i }, '');
    const onPop = (e: PopStateEvent) => {
      const d = Math.min(depth.current, Number((e.state as { gym?: number } | null)?.gym ?? 0));
      depth.current = d;
      setStack((s) => s.slice(0, d));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((p: PageSpec) => {
    depth.current++;
    window.history.pushState({ gym: depth.current }, '');
    setStack((s) => [...s, p]);
  }, []);
  const back = useCallback(() => {
    if (depth.current > 0) window.history.back();
  }, []);
  const replace = useCallback((p: PageSpec) => setStack((s) => [...s.slice(0, -1), p]), []);
  return { stack, push, back, replace };
}
