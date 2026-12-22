import { Check, ChevronDown, CloudOff, EllipsisVertical, ExternalLink, Flame, Info, Play, PlayCircle, Plus, Timer, Trash2, Trophy } from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dayDef } from '../data/days';
import { gifFor, preloadGifs, thumbFor, videoSearchUrl } from '../data/media';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { big, EFFORT_LABEL, formatSet, liveRecords, musclesOf, num, pastLogs, previousFor, RECORD_LABEL, recordValue, repsLabel, stepLoad, suggest, usesWeight, type RecordKind } from '../lib/coach';
import { clock, duration } from '../lib/dates';
import { keepAwake, loadPrefs, unlockSound } from '../lib/device';
import { groupLabel, itemsFor, rangeFor } from '../lib/plan';
import { finishedDay, hasDone, liveTotals } from '../lib/stats';
import { hasAnyTimer, holdTimer, restTimer } from '../lib/timer';
import { partnerOf, type AppState, type Effort, type Exercise, type LoggedSet, type LogKey, type PlannedItem, type ProfileId, type SetRow, type SetType, type Who, type WorkoutLog } from '../types';
import { Page, PersonDot, Row, Segmented, Sheet, Thumb, useNow, useOverlay, useScrollLock } from '../ui/bits';
import { BodyMap } from '../ui/Figure';
import { Keypad, padNumber } from '../ui/Keypad';
import { RestBar } from '../ui/RestBar';
import { Guide, ItemMenu, SwapSheet } from './Day';
import { FinishSheet } from './Finish';
import { ExercisePicker, muscleNames } from './Picker';
import { isHere, syncText } from './Sync';

type FieldId = 'w' | 'r' | 'mi';
interface Field {
  id: FieldId;
  head: string;
  say: string;
}

/** The numbers an exercise is logged in, in the order you type them. */
function fieldsOf(ex: Exercise): Field[] {
  const load: Field = ex.assisted
    ? { id: 'w', head: 'lb help', say: 'Assistance in pounds' }
    : { id: 'w', head: ex.pair ? 'lb each' : 'lb', say: ex.pair ? 'Pounds per dumbbell' : 'Pounds' };
  const reps: Field = { id: 'r', head: ex.eachSide ? 'Each side' : 'Reps', say: ex.eachSide ? 'Reps on each side' : 'Reps' };
  const sec: Field = { id: 'r', head: 'Sec', say: 'Seconds' };
  const min: Field = { id: 'r', head: 'Min', say: 'Minutes' };
  switch (ex.type) {
    case 'weight_reps':
      return [load, reps];
    case 'weight_time':
      return [load, sec];
    case 'time':
      return [sec];
    case 'cardio_run':
      return [{ id: 'mi', head: 'Miles', say: 'Miles' }, min];
    case 'cardio_steady':
      return [min];
    default:
      return [reps];
  }
}

const valueOf = (row: SetRow, f: FieldId): number => (f === 'w' ? row.w : f === 'r' ? row.r : (row.mi ?? 0));

function stepValue(ex: Exercise, f: FieldId, v: number, dir: 1 | -1): number {
  if (f === 'w') return stepLoad(ex, v, ex.assisted ? (-dir as 1 | -1) : dir);
  if (f === 'mi') return Math.max(0, Math.round((v + dir * 0.1) * 100) / 100);
  return Math.max(1, v + dir * (ex.type === 'time' || ex.type === 'weight_time' ? 5 : 1));
}

const isOpen = (rows: SetRow[]) => rows.some((r) => !r.done && r.type !== 'w');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const blockId = (k: string) => `ex-${k}`;
const rowId = (k: string, id: string) => `set-${k}-${id}`;

interface Pad {
  k: string;
  id: string;
  f: FieldId;
  draft: string | null;
}

export const WorkoutPage: React.FC<{ week: string; dayId: string; who?: ProfileId }> = ({ week, dayId, who }) => {
  const g = useGym();
  const { state, all, me } = g;
  const day = state.weeks[week]?.days[dayId];
  const people = useMemo(() => [me, partnerOf(me)].filter((p) => !day || day.who === 'both' || day.who === p), [day, me]);
  const [picked, setPid] = useState<ProfileId>(who ?? me);
  const pid = people.includes(picked) ? picked : people[0];
  const profile = state.profiles[pid];
  const key = A.logKey(week, dayId, pid);
  const [opened] = useState(() => new Date());
  const [prefs] = useState(loadPrefs);

  const views = useMemo(
    () => Object.fromEntries(people.map((p) => [p, A.viewLog(state, week, dayId, p, opened)])) as Partial<Record<ProfileId, WorkoutLog | null>>,
    // Only the parts of the state a table is built from.
    [people, state.logs, state.weeks, state.history, state.customExercises, state.profiles, state.settings, week, dayId, opened]
  );
  const log = views[pid];
  const items = useMemo(() => (day ? itemsFor(day, pid) : []), [day, pid]);
  const rowsOf = (k: string): SetRow[] => A.sortRows(log?.sets[k] ?? []);

  const [pad, setPadState] = useState<Pad | null>(null);
  const padRef = useRef<Pad | null>(null);
  const setPad = (p: Pad | null) => {
    padRef.current = p;
    setPadState(p);
  };
  const [menu, setMenu] = useState<string | null>(null);
  const [swap, setSwap] = useState<string | null>(null);
  const [typing, setTyping] = useState<{ k: string; id: string } | null>(null);
  const [adding, setAdding] = useState<Who | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [openDemos, setOpenDemos] = useState<Record<string, boolean>>({});

  const scroller = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const didInit = useRef(false);
  const anchorRef = useRef<{ k: string; top: number } | null>(null);
  const page = useOverlay(() => (padRef.current ? closePad() : g.back()));
  useScrollLock();

  /** Every edit goes through here, so the first one also starts that person's log. */
  const edit = (fn: (s: AppState, key: LogKey) => AppState): AppState => g.act((s) => fn(A.startLog(s, week, dayId, pid), key));

  /** Save what has been typed so far. */
  const flush = () => {
    const p = padRef.current;
    if (!p || p.draft === null) return;
    const n = padNumber({ value: NaN, draft: p.draft });
    setPad({ ...p, draft: null });
    if (!Number.isNaN(n)) edit((s, k) => A.editSet(s, k, p.k, p.id, { [p.f]: n }));
  };
  const closePad = () => {
    flush();
    setPad(null);
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flushRef.current();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flushRef.current();
    };
  }, []);

  useEffect(() => (prefs.awake ? keepAwake() : undefined), [prefs.awake]);
  useEffect(() => {
    if (day) preloadGifs(Object.values(day.items).flatMap(A.idsOf));
  }, [day]);

  /** Bring an exercise to the top of the list. */
  const goTo = (k: string, smooth = true) => {
    const box = scroller.current;
    const el = document.getElementById(blockId(k));
    if (!box || !el) return;
    const top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTo({ top, behavior: smooth && !reducedMotion() ? 'smooth' : 'instant' });
  };

  /** First exercise currently visible in the scroll viewport. */
  const visibleItemKey = (): string | undefined => {
    const box = scroller.current;
    if (!box) return undefined;
    const boxTop = box.getBoundingClientRect().top;
    return items.find((it) => {
      const el = document.getElementById(blockId(it.k));
      return el && el.getBoundingClientRect().bottom > boxTop + 32;
    })?.k;
  };

  /** Switch between people while keeping the current exercise anchored in place on screen. */
  const switchPerson = (next: ProfileId, anchorKey?: string | null) => {
    if (next === pid) return;
    leaveField();
    closePad();
    const box = scroller.current;
    if (box && anchorKey !== null) {
      const k = anchorKey ?? visibleItemKey();
      const el = k ? document.getElementById(blockId(k)) : null;
      if (k && el) anchorRef.current = { k, top: el.getBoundingClientRect().top - box.getBoundingClientRect().top };
    }
    setPid(next);
  };

  // On open, jump to the first unfinished exercise. On a person switch, hold the tapped exercise still.
  useLayoutEffect(() => {
    if (!didInit.current) {
      didInit.current = true;
      if (!log || !items.some((it) => hasDone(log.sets[it.k]))) return;
      const next = items.find((it) => isOpen(log.sets[it.k] ?? []));
      if (next && next !== items[0]) goTo(next.k, false);
      return;
    }
    const anchor = anchorRef.current;
    anchorRef.current = null;
    const box = scroller.current;
    const el = anchor ? document.getElementById(blockId(anchor.k)) : null;
    if (anchor && box && el) {
      box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - anchor.top;
    }
  }, [pid]);

  // Keep the set being typed above the keypad.
  useLayoutEffect(() => {
    const box = scroller.current?.getBoundingClientRect();
    const cell = pad && document.getElementById(rowId(pad.k, pad.id))?.getBoundingClientRect();
    if (!box || !cell || !scroller.current) return;
    if (cell.bottom > box.bottom - 56) scroller.current.scrollTop += cell.bottom - box.bottom + 56;
    else if (cell.top < box.top) scroller.current.scrollTop -= box.top - cell.top + 56;
  }, [pad?.k, pad?.id]);

  // Messages sit above whatever is docked at the bottom.
  const hasTimers = hasAnyTimer(g.timers, people);
  const docked = Boolean(pad || hasTimers);
  useLayoutEffect(() => {
    const el = dock.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty('--dock-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--dock-h');
    };
  }, [docked]);

  if (!day || !log) {
    return (
      <Page title="Workout" onBack={g.back}>
        <p className="empty">This day was removed from the plan.</p>
      </Page>
    );
  }

  const real = state.logs[key];
  const done = !real ? finishedDay(state.history, week, dayId, pid) : undefined;
  const finishedPeople = Object.fromEntries(
    people.map((p) => [p, Boolean(!state.logs[A.logKey(week, dayId, p)] && finishedDay(state.history, week, dayId, p))])
  ) as Partial<Record<ProfileId, boolean>>;
  const exOf = (k: string): Exercise | undefined => all[day.items[k]?.ids[pid] ?? ''];
  const totals = liveTotals(log, exOf, items.map((it) => it.k));
  const def = dayDef(day.kind);

  /** After a set: next exercise of a superset, or a rest, or nothing when that was the last one. */
  const afterSet = (logNow: WorkoutLog, it: PlannedItem, row: SetRow) => {
    const rows = A.sortRows(logNow.sets[it.k] ?? []);
    const next = rows[rows.findIndex((r) => r.id === row.id) + 1];
    if (next?.type === 'd' && !next.done) return; // a drop set follows straight on
    const group = it.ss ? items.filter((x) => x.ss === it.ss) : [it];
    const later = group.slice(group.findIndex((x) => x.k === it.k) + 1).find((x) => isOpen(logNow.sets[x.k] ?? []));
    if (later && row.type !== 'w') return void requestAnimationFrame(() => goTo(later.k));
    if (!items.some((x) => isOpen(logNow.sets[x.k] ?? []))) return g.setTimer(pid, null);
    const rest = row.type === 'w' ? Math.min(60, it.rest) : it.rest;
    if (prefs.autoRest && rest > 0) g.setTimer(pid, restTimer(rest, exOf(it.k)?.name ?? ''));
    const first = group.find((x) => isOpen(logNow.sets[x.k] ?? []));
    if (group.length > 1 && first && first.k !== it.k) requestAnimationFrame(() => goTo(first.k));
  };

  const tick = (it: PlannedItem, row: SetRow) => {
    unlockSound();
    flush();
    if (padRef.current?.k === it.k && padRef.current.id === row.id) setPad(null);
    const s = edit((s0, k) => A.toggleSet(s0, k, it.k, row.id, !row.done));
    const logNow = s.logs[key];
    if (row.done || !logNow) return;
    const ex = exOf(it.k);
    const rows = A.sortRows(logNow.sets[it.k] ?? []);
    const now = rows.find((r) => r.id === row.id);
    const record = ex && now ? liveRecords(s.history, pid, ex, rows).get(row.id)?.[0] : undefined;
    if (ex && now && record && record !== 'volume') g.toast(<RecordText kind={record} text={recordValue(ex, record, now)} />, { ms: 4000 });
    afterSet(logNow, it, now ?? row);
  };

  /** Saves a note that is still being typed. */
  const leaveField = () => (document.activeElement as HTMLElement | null)?.blur();

  const open = (k: string, id: string, f: FieldId) => {
    unlockSound();
    flush();
    setPad({ k, id, f, draft: null });
  };

  /** Count down a timed set. It checks itself off at the end. */
  const hold = (it: PlannedItem, row: SetRow) => {
    const ex = exOf(it.k);
    if (!ex) return;
    unlockSound();
    closePad();
    const s = edit((s0) => s0);
    const seconds = s.logs[key]?.sets[it.k]?.find((r) => r.id === row.id)?.r ?? row.r;
    g.setTimer(pid, holdTimer({ week, day: dayId, pid, k: it.k, id: row.id, seconds, sides: ex.eachSide ? 2 : 1, rest: groupLabel(items, it)?.last === false ? 0 : it.rest }));
  };

  const padItem = pad ? items.find((it) => it.k === pad.k) : undefined;
  const padRow = pad ? rowsOf(pad.k).find((r) => r.id === pad.id) : undefined;
  const padEx = pad ? exOf(pad.k) : undefined;
  let keypad: React.ReactNode = null;
  if (pad && padItem && padRow && padEx) {
    const fields = fieldsOf(padEx);
    const at = fields.findIndex((f) => f.id === pad.f);
    const after = fields[at + 1];
    const value = valueOf(padRow, pad.f);
    const cur = padNumber({ value, draft: pad.draft });
    const by = (dir: 1 | -1) => Math.round((stepValue(padEx, pad.f, cur, dir) - cur) * 100) / 100;
    const sign = (n: number, dir: 1 | -1) => (n === 0 ? (dir > 0 ? '+' : '-') : n > 0 ? `+${num(n)}` : num(n));
    keypad = (
      <Keypad
        label={`${fields[at]?.say ?? ''}, ${padEx.name}`}
        value={value}
        draft={pad.draft}
        decimal={pad.f !== 'r'}
        up={sign(by(1), 1)}
        down={sign(by(-1), -1)}
        go={after ? 'Next' : padRow.done ? 'Done' : <Check size={26} strokeWidth={3} aria-label="Check off this set" />}
        loaded={pad.f === 'w' ? (padEx.load ? padEx : undefined) : undefined}
        onDraft={(next) => {
          const now = padRef.current;
          if (now) setPad({ ...now, draft: next(now.draft) });
        }}
        onStep={(dir) => {
          const n = stepValue(padEx, pad.f, cur, dir);
          setPad({ ...pad, draft: null });
          edit((s, k) => A.editSet(s, k, pad.k, pad.id, { [pad.f]: n }));
        }}
        onGo={() => {
          if (after) return open(pad.k, pad.id, after.id);
          if (padRow.done) return closePad();
          tick(padItem, padRow);
        }}
        onClose={closePad}
      />
    );
  }

  const discard = () => {
    leaveField();
    const before = g.act((s) => s).logs[key];
    g.act((s) => A.discardLog(s, key));
    g.setTimer(pid, null);
    g.back();
    if (before) g.toast('Workout discarded', { action: { label: 'Undo', run: () => g.act((s) => ({ ...s, logs: { ...s.logs, [key]: before } })) } });
  };

  return (
    <div className="page workout" role="dialog" aria-label={day.title} tabIndex={-1} ref={page} data-accent={profile.accent}>
      <div className="bar">
        <header className="top">
          <button type="button" className="icon" onClick={g.back} aria-label="Back to the plan. The workout keeps running.">
            <ChevronDown size={26} />
          </button>
          <h1 className="title clip">{day.title}</h1>
          {g.sync.status.kind !== 'live' && g.sync.status.kind !== 'connecting' && (
            <span className="offline">
              <CloudOff size={16} aria-hidden="true" /> {syncText(g.sync.status).short}
            </span>
          )}
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              leaveField();
              closePad();
              setFinishing(true);
            }}
          >
            Finish
          </button>
        </header>
        <div className="progress" aria-hidden="true">
          <div style={{ transform: `scaleX(${totals.total ? totals.done / totals.total : 0})` }} />
        </div>
      </div>

      <div className="scroll" ref={scroller}>
        <div>
          {!done && <LiveStats log={log} started={Boolean(real)} items={items} exOf={exOf} volume={totals.volume} done={totals.done} pid={pid} lifting={items.some((it) => exOf(it.k)?.type === 'weight_reps')} />}
          {people.length > 1 && (
            <PeopleSwitch
              week={week}
              dayId={dayId}
              people={people}
              pid={pid}
              views={views}
              onPick={(p) => switchPerson(p, null)}
            />
          )}

          {done ? (
            <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
              <Row title={`${profile.name} finished this one`} sub={duration(done.durationMinutes)} chevron onClick={() => g.push({ t: 'entry', id: done.id })} />
              <Row plain tone="accent" title="Do it again" onClick={() => edit((s) => s)} />
            </div>
          ) : (
            <>
              {def && def.warmup.length > 0 && <Guide title="Warm up" steps={def.warmup} />}
              {items.map((it, i) => (
                <ExerciseBlock
                  key={`${pid}-${it.k}-${it.ids[pid]}`}
                  it={it}
                  ex={exOf(it.k)}
                  pid={pid}
                  people={people}
                  views={views}
                  finishedPeople={finishedPeople}
                  rows={rowsOf(it.k)}
                  log={log}
                  pad={pad?.k === it.k ? pad : null}
                  first={!it.ss || items[i - 1]?.ss !== it.ss}
                  group={groupLabel(items, it)}
                  holding={g.timers[pid]?.hold?.k === it.k ? g.timers[pid]!.hold!.id : null}
                  demoOpen={Boolean(openDemos[it.k])}
                  onToggleDemo={() => setOpenDemos((d) => ({ ...d, [it.k]: !d[it.k] }))}
                  onSwitch={(p) => switchPerson(p, it.k)}
                  onHold={(row) => hold(it, row)}
                  onOpen={(id, f) => open(it.k, id, f)}
                  onTick={(row) => tick(it, row)}
                  onCopy={(row, prev) => edit((s, k) => A.editSet(s, k, it.k, row.id, prev.distanceMiles === undefined ? { w: prev.weight, r: prev.reps } : { r: prev.reps, mi: prev.distanceMiles }))}
                  onType={(id) => setTyping({ k: it.k, id })}
                  onMenu={() => {
                    closePad();
                    setMenu(it.k);
                  }}
                  onAdd={() => edit((s, k) => A.addSet(s, k, it.k))}
                  onNote={(text) => edit((s, k) => A.setNote(s, k, it.k, text))}
                  onEffort={(e) => edit((s, k) => A.setEffort(s, k, it.k, e))}
                />
              ))}
              <div className="block" style={{ borderTop: '1px solid var(--line)', paddingTop: 16, paddingBottom: 16 }}>
                <button type="button" className="btn wide" onClick={() => setAdding(pid)}>
                  <Plus size={20} /> Add exercise
                </button>
              </div>
              {def && def.cooldown.length > 0 && <Guide title="Cool down" steps={def.cooldown} />}
              {real && (
                <button type="button" className="row plain" style={{ borderTop: '1px solid var(--line)' }} onClick={discard}>
                  <span className="main title bad">Discard workout</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {(hasTimers || keypad) && (
        <div className="dock" ref={dock}>
          <div>
            <RestBar pid={pid} people={people} slim={Boolean(keypad)} onSwitch={(p) => switchPerson(p)} />
            {keypad}
          </div>
        </div>
      )}

      {menu && day.items[menu] && (
        <ItemMenu
          day={day}
          week={week}
          k={menu}
          pid={pid}
          onClose={() => setMenu(null)}
          onSwap={() => {
            setSwap(menu);
            setMenu(null);
          }}
          extra={<TrainingChoices ex={exOf(menu)} onHow={(id) => g.push({ t: 'exercise', id, who: pid })} onWarmup={(ex) => edit((s, k) => A.addWarmups(s, k, menu, ex))} onClose={() => setMenu(null)} />}
        />
      )}
      {swap && day.items[swap] && <SwapSheet day={day} week={week} k={swap} pid={pid} onClose={() => setSwap(null)} />}
      {typing && (
        <SetMenu
          rows={rowsOf(typing.k)}
          id={typing.id}
          onClose={() => setTyping(null)}
          onType={(t) => {
            edit((s, k) => A.setSetType(s, k, typing.k, typing.id, t));
            setTyping(null);
          }}
          onRemove={(row) => {
            const k = typing.k;
            edit((s, lk) => A.removeSet(s, lk, k, row.id));
            setTyping(null);
            g.toast('Set removed', { action: { label: 'Undo', run: () => edit((s, lk) => A.restoreSet(s, lk, k, row)) } });
          }}
        />
      )}
      {adding && (
        <ExercisePicker
          title="Add exercises"
          multiple
          top={
            people.length > 1 && (
              <div className="block" style={{ paddingBottom: 12 }}>
                <Segmented
                  label="Add for"
                  value={adding}
                  options={[
                    { id: pid as Who, label: `Just ${profile.name}` },
                    { id: 'both' as Who, label: 'For both' },
                  ]}
                  onChange={setAdding}
                />
              </div>
            )
          }
          onClose={() => setAdding(null)}
          onPick={(ids) => {
            edit((s) => ids.reduce((acc, id) => A.addExercise(acc, week, dayId, id, adding), s));
            setAdding(null);
          }}
        />
      )}
      {finishing && <FinishSheet week={week} day={day} pid={pid} onClose={() => setFinishing(false)} onDiscard={discard} />}
    </div>
  );
};

const RecordText: React.FC<{ kind: RecordKind; text: string }> = ({ kind, text }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
    <Trophy size={18} className="gold" aria-hidden="true" />
    <span>
      {RECORD_LABEL[kind]}: <span className="num strong">{text}</span>
    </span>
  </span>
);

/** Ticks on its own, so the rest of the page does not redraw every second. */
const LiveStats: React.FC<{ log: WorkoutLog; started: boolean; items: PlannedItem[]; exOf: (k: string) => Exercise | undefined; volume: number; done: number; pid: ProfileId; lifting: boolean }> = ({
  log,
  started,
  items,
  exOf,
  volume,
  done,
  pid,
  lifting,
}) => {
  const { state } = useGym();
  const now = useNow(1000, started);
  const worked = items.filter((it) => hasDone(log.sets[it.k])).map((it) => exOf(it.k));
  const { primary, secondary } = musclesOf(worked);
  return (
    <dl className="live">
      <div>
        <dt>Time</dt>
        <dd className="accent">{clock(started ? Math.max(0, now - new Date(log.startedAt).getTime()) / 1000 : 0)}</dd>
      </div>
      {lifting && (
        <div>
          <dt>Volume</dt>
          <dd>{big(volume)} lb</dd>
        </div>
      )}
      <div>
        <dt>Sets</dt>
        <dd>{done}</dd>
      </div>
      <div className="figs">
        <BodyMap figure={state.profiles[pid].figure} primary={primary} secondary={secondary} />
      </div>
    </dl>
  );
};

const PeopleSwitch: React.FC<{
  week: string;
  dayId: string;
  people: ProfileId[];
  pid: ProfileId;
  views: Partial<Record<ProfileId, WorkoutLog | null>>;
  onPick: (p: ProfileId) => void;
}> = ({ week, dayId, people, pid, views, onPick }) => {
  const { state, all, sync, me } = useGym();
  const now = useNow(15_000);
  const day = state.weeks[week].days[dayId];
  return (
    <div className="who">
      <div className="seg" role="group" aria-label="Whose sets to show">
        {people.map((p) => {
          const items = itemsFor(day, p);
          const t = liveTotals(views[p] ?? undefined, (k) => all[day.items[k].ids[p]!], items.map((it) => it.k));
          const finished = !state.logs[A.logKey(week, dayId, p)] && finishedDay(state.history, week, dayId, p);
          const here = p !== me && isHere(sync.status, p, now);
          return (
            <button key={p} type="button" aria-pressed={p === pid} onClick={() => onPick(p)}>
              {here && <span className="here" role="img" aria-label="On their phone now" />}
              <span className="clip">{state.profiles[p].name}</span>
              <span className="count">{finished ? 'Done' : `${t.done}/${t.total}`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ExerciseBlock: React.FC<{
  it: PlannedItem;
  ex: Exercise | undefined;
  pid: ProfileId;
  people: ProfileId[];
  views: Partial<Record<ProfileId, WorkoutLog | null>>;
  finishedPeople: Partial<Record<ProfileId, boolean>>;
  rows: SetRow[];
  log: WorkoutLog;
  pad: Pad | null;
  /** False for the second and later exercises of a superset. */
  first: boolean;
  group: ReturnType<typeof groupLabel>;
  /** The timed set being counted down right now. */
  holding: string | null;
  demoOpen: boolean;
  onToggleDemo: () => void;
  onSwitch: (p: ProfileId) => void;
  onHold: (row: SetRow) => void;
  onOpen: (id: string, f: FieldId) => void;
  onTick: (row: SetRow) => void;
  onCopy: (row: SetRow, prev: LoggedSet) => void;
  onType: (id: string) => void;
  onMenu: () => void;
  onAdd: () => void;
  onNote: (text: string) => void;
  onEffort: (e: Effort | undefined) => void;
}> = ({
  it,
  ex,
  pid,
  people,
  views,
  finishedPeople,
  rows,
  log,
  pad,
  first,
  group,
  holding,
  demoOpen,
  onToggleDemo,
  onSwitch,
  onHold,
  onOpen,
  onTick,
  onCopy,
  onType,
  onMenu,
  onAdd,
  onNote,
  onEffort,
}) => {
  const { state, all, push } = useGym();
  const { history, profiles, customExercises } = state;
  const range = ex ? rangeFor(ex, it.reps) : it.reps;
  const why = useMemo(() => (ex ? suggest({ history, profiles, customExercises }, pid, ex, range).why : ''), [ex, history, profiles, customExercises, pid, range[0], range[1]]);
  if (!ex) return null;
  const other = partnerOf(pid);
  const theirs = it.ids[other];
  const shared = people.length > 1 && Boolean(it.ids.leighton && it.ids.kini);
  const gif = gifFor(ex.id);
  const fields = fieldsOf(ex);
  const past = pastLogs(history, pid, ex.id)[0];
  const prev = previousFor(past, rows);
  const records = liveRecords(history, pid, ex, rows);
  const finished = rows.some((r) => r.type !== 'w') && !isOpen(rows);
  const timed = ex.type === 'time' || ex.type === 'weight_time';
  let n = 0;
  return (
    <section className={`ex${first ? '' : ' ss-prev'}`} id={blockId(it.k)} aria-label={ex.name}>
      {group && <p className="superset">{group.text}</p>}
      <header>
        <button
          type="button"
          className="thumb-btn"
          onClick={onToggleDemo}
          aria-expanded={demoOpen}
          aria-label={demoOpen ? `Hide ${gif ? 'form GIF' : 'form guide'} for ${ex.name}` : `Show ${gif ? 'form GIF' : 'form guide'} for ${ex.name}`}
        >
          <Thumb exercise={ex} animate={!demoOpen} />
        </button>
        <h2>
          <button type="button" className="name" onClick={() => push({ t: 'exercise', id: ex.id, who: pid })}>
            <span>{ex.name}</span>
          </button>
        </h2>
        <button type="button" className="icon quiet" onClick={onMenu} aria-label={`Options for ${ex.name}`}>
          <EllipsisVertical size={20} />
        </button>
      </header>
      {shared && (
        <div className="ex-who" role="group" aria-label={`Switch person on ${ex.name}`}>
          {people.map((p) => {
            const pRows = A.sortRows(views[p]?.sets[it.k] ?? []).filter((r) => r.type !== 'w');
            const pDone = pRows.filter((r) => r.done).length;
            const pTotal = pRows.length;
            const pFinished = Boolean(finishedPeople[p]);
            const allDone = !pFinished && pTotal > 0 && pDone === pTotal;
            return (
              <button key={p} type="button" data-accent={profiles[p].accent} aria-pressed={p === pid} onClick={() => onSwitch(p)}>
                <PersonDot profile={profiles[p]} />
                <span className="clip">{profiles[p].name}</span>
                <span className={`count num${allDone ? ' ok' : ''}`}>{pFinished ? 'Done' : `${pDone}/${pTotal}`}</span>
                {allDone && <Check size={14} strokeWidth={2.75} className="ok" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
      <div className="meta">
        {it.rest > 0 && group?.last !== false && (
          <button type="button" className="link" onClick={onMenu}>
            <Timer size={16} /> Rest {clock(it.rest)}
          </button>
        )}
        <button type="button" className="link" aria-expanded={demoOpen} onClick={onToggleDemo}>
          {gif ? <PlayCircle size={16} /> : <Info size={16} />}
          {demoOpen ? (gif ? 'Hide GIF' : 'Hide guide') : gif ? 'Form GIF' : 'Form guide'}
        </button>
        <span className="num">
          Aim for {repsLabel({ reps: range }, ex)}
          {(ex.type === 'weight_reps' || ex.type === 'bodyweight_reps') && !ex.eachSide && ' reps'}
        </span>
        <span className="why">{why}</span>
        {theirs && theirs !== ex.id && (
          <span className="why">
            {profiles[other].name}: {all[theirs]?.name}
          </span>
        )}
      </div>
      {demoOpen && (
        <div className="demo">
          {gif ? (
            <>
              <div className="demo-stage">
                <picture>
                  <source media="(prefers-reduced-motion: reduce)" srcSet={thumbFor(ex.id)!} />
                  <img src={gif} alt={`${ex.name}, shown step by step`} width={200} height={200} decoding="async" />
                </picture>
              </div>
              <p className="small credit">
                Animation ©{' '}
                <a href="https://gymvisual.com/" target="_blank" rel="noopener noreferrer">
                  Gym visual
                </a>
              </p>
            </>
          ) : (
            <div className="demo-map">
              <BodyMap figure={profiles[pid].figure} primary={ex.primary} secondary={ex.secondary} label={`Works ${muscleNames(ex.primary).toLowerCase()}`} />
            </div>
          )}
          {ex.cues.length > 0 && (
            <ol className="howto demo-cues">
              {ex.cues.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
          )}
          {!gif && (
            <a className="link small" style={{ textDecoration: 'none' }} href={videoSearchUrl(ex.name)} target="_blank" rel="noopener noreferrer">
              Watch a video on YouTube <ExternalLink size={15} />
            </a>
          )}
        </div>
      )}
      <NoteField value={log.notes[it.k] ?? ''} onSave={onNote} label={`Note for ${ex.name}`} />
      <table className="sets">
        <thead>
          <tr>
            <th scope="col">Set</th>
            <th scope="col" className="prev">
              Previous
            </th>
            {fields.map((f, i) => (
              <th key={f.id} scope="col" className={i === fields.length - 1 ? 'reps' : 'load'}>
                {f.head}
              </th>
            ))}
            <th scope="col" className="tick">
              <span className="sr">Done</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const label = row.type === 'w' ? 'W' : row.type === 'd' ? 'D' : row.type === 'f' ? 'F' : String(++n);
            if (row.type !== 'w' && row.type !== 'n') n++;
            const was = prev[i];
            const record = records.has(row.id);
            return (
              <tr key={row.id} id={rowId(it.k, row.id)} className={row.done ? 'is-done' : undefined}>
                <td>
                  <button type="button" className={`no ${row.type}`} onClick={() => onType(row.id)} aria-label={`Set ${i + 1}, ${TYPE_NAME[row.type]}. Change type or remove`}>
                    {label}
                  </button>
                </td>
                <td className={timed ? 'timed' : undefined}>
                  <button type="button" className="was" disabled={!was || row.done} onClick={() => was && onCopy(row, was)} aria-label={was ? `Last time ${formatSet(ex, { w: was.weight, r: was.reps, mi: was.distanceMiles })}. Use it` : 'No earlier set'}>
                    <span className="clip">{was ? formatSet(ex, { w: was.weight, r: was.reps, mi: was.distanceMiles }) : '-'}</span>
                    {record && <Trophy size={16} className="rec" aria-label="Record" />}
                  </button>
                  {timed && !row.done && (
                    <button type="button" className={`icon start${holding === row.id ? ' on' : ''}`} onClick={() => onHold(row)} aria-label={`Start a ${row.r} second timer for set ${i + 1}`}>
                      <Play size={18} fill="currentColor" />
                    </button>
                  )}
                </td>
                {fields.map((f) => {
                  const on = pad?.id === row.id && pad.f === f.id;
                  const v = valueOf(row, f.id);
                  return (
                    <td key={f.id}>
                      <button type="button" className={`val${row.seed ? ' hint' : ''}${on ? ' on' : ''}`} onClick={() => onOpen(row.id, f.id)} aria-label={`${f.say}, set ${i + 1}: ${num(v)}`} aria-pressed={on}>
                        {on && pad.draft !== null ? pad.draft || '\u00a0' : f.id === 'mi' && !v ? '-' : num(v)}
                      </button>
                    </td>
                  );
                })}
                <td>
                  <button type="button" className="tickbox" role="checkbox" aria-checked={Boolean(row.done)} onClick={() => onTick(row)} aria-label={`Set ${i + 1} done`}>
                    <span>
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.5 9.5 7.25 13 14.5 5" />
                      </svg>
                    </span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {finished && (
        <div className="effort" role="group" aria-label={`How did ${ex.name} feel?`}>
          <span>Felt</span>
          {(Object.entries(EFFORT_LABEL) as [Effort, string][]).map(([id, text]) => (
            <button key={id} type="button" aria-pressed={log.effort[it.k] === id} onClick={() => onEffort(log.effort[it.k] === id ? undefined : id)}>
              {text}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="btn add-set" onClick={onAdd}>
        <Plus size={18} /> Add set
      </button>
    </section>
  );
};

const TYPE_NAME: Record<SetType, string> = { n: 'normal', w: 'warm-up', d: 'drop set', f: 'to failure' };

/** Saves as you pause, so the other phone sees it without waiting for you to leave the field. */
const NoteField: React.FC<{ value: string; label: string; onSave: (text: string) => void }> = ({ value, label, onSave }) => {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setText(value);
  }
  const latest = useRef({ text, value, onSave });
  latest.current = { text, value, onSave };
  const save = () => {
    const l = latest.current;
    if (l.text.trim() !== l.value) {
      setSeen(l.text.trim());
      l.onSave(l.text.trim());
    }
  };
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => () => saveRef.current(), []);
  useEffect(() => {
    if (text.trim() === value) return;
    const id = window.setTimeout(() => saveRef.current(), 1200);
    return () => window.clearTimeout(id);
  }, [text, value]);
  // Grow with the text. Browsers with field-sizing do this on their own.
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (!box.current || CSS.supports('field-sizing', 'content')) return;
    box.current.style.height = 'auto';
    box.current.style.height = `${box.current.scrollHeight}px`;
  }, [text]);
  return <textarea ref={box} className="note" rows={1} placeholder="Add a note" aria-label={label} value={text} onChange={(e) => setText(e.target.value)} onBlur={save} />;
};

const TrainingChoices: React.FC<{ ex: Exercise | undefined; onHow: (id: string) => void; onWarmup: (ex: Exercise) => void; onClose: () => void }> = ({ ex, onHow, onWarmup, onClose }) =>
  ex ? (
    <>
      <Row
        plain
        left={<Info size={20} />}
        title="How to do it"
        onClick={() => {
          onClose();
          onHow(ex.id);
        }}
      />
      {usesWeight(ex) && ex.type === 'weight_reps' && !ex.assisted && (
        <Row
          plain
          left={<Flame size={20} />}
          title="Add warm-up sets"
          onClick={() => {
            onWarmup(ex);
            onClose();
          }}
        />
      )}
    </>
  ) : null;

const SetMenu: React.FC<{ rows: SetRow[]; id: string; onClose: () => void; onType: (t: SetType) => void; onRemove: (row: SetRow) => void }> = ({ rows, id, onClose, onType, onRemove }) => {
  const at = rows.findIndex((r) => r.id === id);
  const row = rows[at];
  if (!row) return null;
  const kinds: [SetType, string, string, string?][] = [
    ['n', String(at + 1), 'Normal set'],
    ['w', 'W', 'Warm-up', 'Not counted in volume or records'],
    ['d', 'D', 'Drop set', 'Lighter weight, no rest before it'],
    ['f', 'F', 'To failure'],
  ];
  return (
    <Sheet title={`Set ${at + 1}`} onClose={onClose}>
      <div className="list">
        {kinds.map(([t, mark, title, sub]) => (
          <button key={t} type="button" className="row plain" aria-pressed={row.type === t} onClick={() => onType(t)}>
            <span className={`kind ${t}`}>{mark}</span>
            <span className="main">
              <span className="title" style={{ display: 'block', fontWeight: row.type === t ? 600 : 400 }}>
                {title}
              </span>
              {sub && (
                <span className="sub" style={{ display: 'block' }}>
                  {sub}
                </span>
              )}
            </span>
          </button>
        ))}
        {rows.length > 1 && <Row plain tone="bad" left={<Trash2 size={20} className="bad" style={{ margin: '0 2px' }} />} title="Remove set" onClick={() => onRemove(row)} />}
      </div>
    </Sheet>
  );
};
