import { CalendarDays, ChartNoAxesColumn, ChevronUp, Dumbbell, History, type LucideIcon } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GymContext, usePages, type Gym, type PageSpec, type Tab } from './gym';
import * as A from './lib/actions';
import { clock, weekKeyOf } from './lib/dates';
import { chime, loadPrefs, readJson, writeJson } from './lib/device';
import { allExercises, itemsFor } from './lib/plan';
import { liveTotals } from './lib/stats';
import { getDefaultAppState, hasSavedState, loadAppState, saveAppState, upkeep } from './lib/storage';
import { isSyncConfigUsable, loadSyncConfig, saveSyncConfig, type SyncConfig } from './lib/sync/config';
import { SYNC_OFF, SyncEngine, type SyncStatus } from './lib/sync/engine';
import { afterHold, LATE_MS, loadTimers, nextDeadline, OVER_MS, persistTimers, setPersonTimer, type Timer, type Timers } from './lib/timer';
import { BUILD, isNewer, startUpdates } from './lib/update';
import { BuildPage } from './screens/AddDay';
import { DayPage } from './screens/Day';
import { ExercisePage, ExercisesScreen } from './screens/Exercises';
import { SummaryPage } from './screens/Finish';
import { EntryPage, HistoryScreen } from './screens/History';
import { LockScreen } from './screens/Lock';
import { PlanScreen } from './screens/Plan';
import { SettingsPage } from './screens/Settings';
import { StatsScreen } from './screens/Stats';
import { WhoScreen } from './screens/Who';
import { WorkoutPage } from './screens/Workout';
import { partnerOf, PROFILE_IDS, type AppState, type LogKey, type ProfileId } from './types';
import { PersonDot, Toasts, useNow, useToasts } from './ui/bits';

const UI_KEY = 'gym_club_ui_v1';
const REST_KEY = 'gym_club_rest_v1';

type OpenWorkout = Extract<PageSpec, { t: 'workout' }>;
interface SavedUi {
  tab: Tab;
  workout: OpenWorkout | null;
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<SyncConfig>(loadSyncConfig);
  const [isNew, setIsNew] = useState(() => !hasSavedState());
  const save = (next: SyncConfig) => {
    saveSyncConfig(next);
    setConfig(next);
  };
  if (!isSyncConfigUsable(config)) return <LockScreen dbUrl={config.dbUrl} onUnlocked={(room) => save({ ...config, enabled: true, room, auth: '' })} />;
  if (isNew) {
    return (
      <WhoScreen
        state={getDefaultAppState()}
        onPick={(activeProfile) => {
          saveAppState({ ...getDefaultAppState(), activeProfile });
          setIsNew(false);
        }}
      />
    );
  }
  return <Club key={`${config.dbUrl}|${config.room}`} config={config} onConfig={save} />;
};

const TABS: { id: Tab; label: string; Icon: LucideIcon; Screen: React.FC }[] = [
  { id: 'plan', label: 'Plan', Icon: CalendarDays, Screen: PlanScreen },
  { id: 'history', label: 'History', Icon: History, Screen: HistoryScreen },
  { id: 'exercises', label: 'Exercises', Icon: Dumbbell, Screen: ExercisesScreen },
  { id: 'stats', label: 'Stats', Icon: ChartNoAxesColumn, Screen: StatsScreen },
];

const openLogs = (state: AppState, pid: ProfileId): LogKey[] =>
  Object.keys(state.logs)
    .filter((k) => A.parseLogKey(k).pid === pid)
    .sort((a, b) => (state.logs[a].startedAt < state.logs[b].startedAt ? 1 : -1));

/** The app once a phone is unlocked. Owns the shared state, sync and updates. */
const Club: React.FC<{ config: SyncConfig; onConfig: (c: SyncConfig) => void }> = ({ config, onConfig }) => {
  const [first] = useState(() => upkeep(loadAppState()));
  const [state, setState] = useState<AppState>(first.state);
  const latest = useRef(state);
  const engine = useRef<SyncEngine | null>(null);
  const [status, setStatus] = useState<SyncStatus>(SYNC_OFF);
  const { toast, show, hide } = useToasts();

  // ---------- State ----------

  const saveTimer = useRef(0);
  const saveNow = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = 0;
    saveAppState(latest.current);
  }, []);

  const act = useCallback<Gym['act']>(
    (fn) => {
      const next = fn(latest.current);
      if (next !== latest.current) {
        latest.current = next;
        setState(next);
        engine.current?.ingestLocal(next);
        if (!saveTimer.current) saveTimer.current = window.setTimeout(saveNow, 400);
      }
      return next;
    },
    [saveNow]
  );

  useEffect(() => {
    saveNow();
    const onHide = () => document.visibilityState === 'hidden' && saveNow();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveNow);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveNow);
      saveNow();
    };
  }, [saveNow]);

  // ---------- Housekeeping: new week, forgotten workouts ----------

  const [week, setWeek] = useState(() => weekKeyOf());
  const announce = useCallback(
    (closed: ReturnType<typeof upkeep>['closed']) => {
      if (closed.length) show(closed.length === 1 ? `${closed[0].templateTitle} was still open, so it was saved` : `${closed.length} workouts were still open, so they were saved`, { ms: 6000 });
    },
    [show]
  );
  useEffect(() => {
    announce(first.closed);
    const tend = () => {
      if (document.visibilityState !== 'visible') return;
      let closed: ReturnType<typeof upkeep>['closed'] = [];
      act((s) => {
        const res = upkeep(s);
        closed = res.closed;
        return res.state;
      });
      announce(closed);
      setWeek(weekKeyOf());
    };
    document.addEventListener('visibilitychange', tend);
    const id = window.setInterval(tend, 10 * 60_000);
    return () => {
      document.removeEventListener('visibilitychange', tend);
      window.clearInterval(id);
    };
  }, [act, announce, first]);

  // ---------- Pages ----------

  const [saved] = useState(() => readJson<SavedUi>(UI_KEY));
  const [tab, setTabState] = useState<Tab>(saved?.tab && TABS.some((t) => t.id === saved.tab) ? saved.tab : 'plan');
  const resume = saved?.workout && state.logs[A.logKey(saved.workout.week, saved.workout.day, state.activeProfile)] ? [saved.workout] : [];
  const { stack, push, back, replace } = usePages(resume);
  const setTab = useCallback((t: Tab) => {
    setTabState(t);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    writeJson(UI_KEY, { tab, workout: stack.find((p): p is OpenWorkout => p.t === 'workout') ?? null } satisfies SavedUi);
  }, [tab, stack]);

  // ---------- Sync ----------

  useEffect(() => {
    const e = new SyncEngine({
      config,
      getDefaults: getDefaultAppState,
      onRemoteChange: () => act((s) => e.rebuild(s)),
      onStatus: setStatus,
      who: latest.current.activeProfile,
      build: BUILD,
    });
    engine.current = e;
    e.start(latest.current);
    act((s) => e.rebuild(s));
    return () => {
      e.stop();
      engine.current = null;
    };
  }, [config, act]);
  const me = state.activeProfile;
  useEffect(() => engine.current?.setWho(me), [me]);

  // ---------- App updates ----------

  const [update, setUpdate] = useState<(() => void) | null>(null);
  const updates = useRef<ReturnType<typeof startUpdates> | null>(null);
  const open = useRef(stack);
  open.current = stack;
  useEffect(() => {
    const u = startUpdates({
      // Never reload in the middle of a workout, or of typing something.
      busy: () =>
        openLogs(latest.current, latest.current.activeProfile).length > 0 ||
        open.current.some((p) => p.t === 'workout' || p.t === 'build') ||
        document.querySelector('.scrim') !== null ||
        Boolean(document.activeElement?.matches('input, textarea')),
      onReady: (apply) => setUpdate(() => apply),
    });
    updates.current = u;
    return u.stop;
  }, []);
  const newestPeer = status.peers.reduce((b, p) => (p.build > b ? p.build : b), '');
  useEffect(() => {
    if (isNewer(newestPeer, BUILD)) updates.current?.check(); // the other phone already has a newer version
  }, [newestPeer]);

  // ---------- Rest and timed sets (one per person) ----------

  const [timers, setTimers] = useState<Timers>(() => loadTimers(readJson(REST_KEY), first.state.activeProfile));
  const timersRef = useRef(timers);
  timersRef.current = timers;

  const setTimer = useCallback((pid: ProfileId, next: Timer | null) => {
    setTimers((prev) => setPersonTimer(prev, pid, next));
  }, []);

  /** A timed set ended at `at`: on to the other side, or check it off and rest. */
  const holdEnded = useCallback(
    (pid: ProfileId, t: Timer, at: number) => {
      const h = t.hold!;
      const { next, did } = afterHold(t, at);
      if (did === undefined) return setTimer(pid, next);
      const key = A.logKey(h.week, h.day, h.pid);
      const log = act((s) => A.logHold(s, key, h.k, h.id, did)).logs[key];
      const more = Object.values(log?.sets ?? {}).some((rows) => rows.some((r) => !r.done && r.type !== 'w'));
      setTimer(pid, more && loadPrefs().autoRest ? next : null);
    },
    [act, setTimer]
  );

  useEffect(() => {
    writeJson(REST_KEY, persistTimers(timers));
    const soonest = nextDeadline(timers);
    if (soonest === null) return;
    const sweep = () => {
      const now = Date.now();
      const cur = timersRef.current;
      let ring = false;
      const doneHolds: { pid: ProfileId; t: Timer }[] = [];
      let next = cur;
      for (const p of PROFILE_IDS) {
        const t = cur[p];
        if (!t) continue;
        if (t.over) {
          if (now - (t.overAt ?? now) >= OVER_MS) next = setPersonTimer(next, p, null);
          continue;
        }
        if (now < t.endsAt) continue;
        // Woken up long after it ran out: no need to ring.
        const late = now - t.endsAt > LATE_MS;
        if (!late) ring = true;
        if (t.hold) doneHolds.push({ pid: p, t });
        else next = setPersonTimer(next, p, late ? null : { ...t, over: true, overAt: now });
      }
      if (ring) chime(loadPrefs().sound);
      if (next !== cur) setTimers(next);
      for (const { pid: p, t } of doneHolds) holdEnded(p, t, t.endsAt);
    };
    const id = window.setTimeout(sweep, Math.max(0, soonest - Date.now()));
    document.addEventListener('visibilitychange', sweep);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', sweep);
    };
  }, [timers, holdEnded]);

  // ---------- Looks ----------

  const accent = state.profiles[me].accent;
  useEffect(() => {
    const light = window.matchMedia('(prefers-color-scheme: light)');
    const paint = () => {
      const theme = state.theme === 'system' ? (light.matches ? 'light' : 'dark') : state.theme;
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.accent = accent;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#ffffff' : '#000000');
    };
    paint();
    light.addEventListener('change', paint);
    return () => light.removeEventListener('change', paint);
  }, [state.theme, accent]);

  const all = allExercises(state.customExercises);
  const gym = useMemo<Gym>(
    () => ({
      state,
      all,
      me,
      week,
      act,
      push,
      back,
      replace,
      setTab,
      toast: show,
      timers,
      setTimer,
      endHold: (p) => {
        const t = timersRef.current[p];
        if (t?.hold) holdEnded(p, t, Date.now());
      },
      sync: {
        status,
        config,
        refresh: () => {
          engine.current?.refresh();
          updates.current?.check();
        },
        lock: () => onConfig({ ...config, enabled: false, room: '', auth: '' }),
        saveUrl: (dbUrl) => onConfig({ ...config, dbUrl }),
      },
      update,
      replaceState: (next) => act((s) => upkeep({ ...next, activeProfile: s.activeProfile, theme: s.theme }).state),
    }),
    [state, all, me, week, act, push, back, replace, setTab, show, timers, setTimer, holdEnded, status, config, onConfig, update]
  );

  const Screen = TABS.find((t) => t.id === tab)!.Screen;
  const mine = openLogs(state, me)[0];
  const covered = stack.length > 0;
  return (
    <GymContext.Provider value={gym}>
      <Covered when={covered}>
        <main className={`app${mine ? ' with-dock' : ''}`}>
          {status.kind === 'denied' && (
            <button type="button" className="banner" onClick={gym.sync.lock}>
              The password was changed. Tap to unlock with the new one.
            </button>
          )}
          <Screen key={tab} />
        </main>
        {mine && <InProgress logKey={mine} />}
        <nav className="tabs" aria-label="Main">
          <div>
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" className="tab" aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}>
                <Icon size={22} />
                {label}
              </button>
            ))}
          </div>
        </nav>
      </Covered>
      {stack.map((p, i) => (
        <Covered key={`${i}-${pageKey(p)}`} when={i < stack.length - 1}>
          <PageView page={p} />
        </Covered>
      ))}
      <Toasts toast={toast} onHide={hide} raised={Boolean(mine) && !covered} />
    </GymContext.Provider>
  );
};

/** Keeps what is behind the top page out of reach of taps, Tab and screen readers. */
const Covered: React.FC<{ when: boolean; children: React.ReactNode }> = ({ when, children }) => <div {...(when ? { inert: '' } : {})}>{children}</div>;

const pageKey = (p: PageSpec): string => {
  switch (p.t) {
    case 'day':
    case 'workout':
      return `${p.t}-${p.week}-${p.day}`;
    case 'summary':
      return `summary-${p.ids.join()}`;
    case 'exercise':
    case 'entry':
      return `${p.t}-${p.id}`;
    default:
      return p.t;
  }
};

const PageView: React.FC<{ page: PageSpec }> = ({ page: p }) => {
  switch (p.t) {
    case 'day':
      return <DayPage week={p.week} dayId={p.day} />;
    case 'workout':
      return <WorkoutPage week={p.week} dayId={p.day} who={p.who} />;
    case 'summary':
      return <SummaryPage ids={p.ids} />;
    case 'exercise':
      return <ExercisePage id={p.id} who={p.who} />;
    case 'entry':
      return <EntryPage id={p.id} />;
    case 'build':
      return <BuildPage week={p.week} who={p.who} />;
    case 'settings':
      return <SettingsPage />;
  }
};

/** Your open workout, one tap away from any tab. */
const InProgress: React.FC<{ logKey: LogKey }> = ({ logKey }) => {
  const { state, all, timers, push } = React.useContext(GymContext)!;
  const now = useNow(1000);
  const { weekKey, dayId, pid } = A.parseLogKey(logKey);
  const day = state.weeks[weekKey]?.days[dayId];
  const log = state.logs[logKey];
  if (!day || !log) return null;
  const items = itemsFor(day, pid);
  const t = liveTotals(log, (k) => all[day.items[k]?.ids[pid] ?? ''], items.map((it) => it.k));
  const running = [pid, partnerOf(pid)]
    .map((p) => ({ p, timer: timers[p] }))
    .filter((x): x is { p: ProfileId; timer: Timer } => Boolean(x.timer && (x.timer.over || x.timer.endsAt > now)));
  const named = running.length > 1 || running.some((x) => x.p !== pid);
  return (
    <div className="mini">
      <button type="button" className="row" onClick={() => push({ t: 'workout', week: weekKey, day: dayId })} aria-label={`Back to ${day.title}`}>
        <span className="main">
          <span className="title clip" style={{ display: 'block' }}>
            {day.title}
          </span>
          <span className="sub num" style={{ display: 'block' }}>
            {clock((now - new Date(log.startedAt).getTime()) / 1000)}, {t.done} of {t.total} sets
          </span>
        </span>
        {running.length > 0 && (
          <span className="mini-timers">
            {running.map(({ p, timer }) => (
              <span key={p} className="mini-timer accent strong num" data-accent={state.profiles[p].accent}>
                {named && <PersonDot profile={state.profiles[p]} />}
                {timer.over
                  ? named
                    ? 'Done'
                    : 'Rest is over'
                  : named
                    ? clock(Math.ceil((timer.endsAt - now) / 1000))
                    : `${timer.hold ? timer.label : 'Rest'} ${clock(Math.ceil((timer.endsAt - now) / 1000))}`}
              </span>
            ))}
          </span>
        )}
        <ChevronUp size={22} className="chev" aria-hidden="true" />
      </button>
    </div>
  );
};
