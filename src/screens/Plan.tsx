import { ChevronLeft, ChevronRight, Plus, Settings, Shuffle } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { dayDef } from '../data/days';
import type { Muscle } from '../data/muscles';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { formatSet, musclesOf, pastLogs, repsLabel, suggest, usesWeight, num } from '../lib/coach';
import { addWeeks, ago, dateKey, duration, weekDays, weekLabel } from '../lib/dates';
import { buildWeek, estimateMinutes, itemsFor, setCounts, weekList } from '../lib/plan';
import { finishedDay, fullWeekStreak, inWeek } from '../lib/stats';
import { partnerOf, PROFILE_IDS, type AppState, type Exercise, type PlannedDay, type PlannedItem, type ProfileId } from '../types';
import { Mark, PersonDot, Row, Section, Thumb, useNow } from '../ui/bits';
import { BodyMap, MiniFigure } from '../ui/Figure';
import { AddDaySheet } from './AddDay';
import { SyncButton, SyncSheet } from './Sync';
import { WhoSheet } from './Who';

export const dayMuscles = (day: PlannedDay, pid: ProfileId, all: Record<string, Exercise>): Muscle[] =>
  dayDef(day.kind)?.show ?? [...musclesOf(itemsFor(day, pid).map((it) => all[it.ids[pid]!])).primary];

/** "T-Bar Row, Lat Pulldown and 4 more" */
export function exerciseSummary(day: PlannedDay, pid: ProfileId, all: Record<string, Exercise>): string {
  const names = itemsFor(day, pid).map((it) => (all[it.ids[pid]!]?.name ?? '').replace(/ \(.*\)$/, ''));
  if (!names.length) return 'No exercises yet';
  if (names.length <= 2) return names.join(' and ');
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

export function dayState(state: AppState, week: string, day: PlannedDay, pid: ProfileId): 'none' | 'active' | 'done' {
  if (state.logs[A.logKey(week, day.id, pid)]) return 'active';
  return finishedDay(state.history, week, day.id, pid) ? 'done' : 'none';
}

const weekday = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'long' });

const forPerson = (day: PlannedDay, pid: ProfileId) => day.who === 'both' || day.who === pid;

/** What the plan asks for, in the units of the exercise: "4 sets of 6-8, 165 lb" */
export function targetLine(state: AppState, pid: ProfileId, it: PlannedItem, ex: Exercise | undefined, sets: number): string {
  if (!ex) return '';
  const reps = repsLabel(it, ex);
  const base = ex.type.startsWith('cardio') ? reps : `${sets} × ${reps}`;
  if (!usesWeight(ex)) return base;
  const { w } = suggest(state, pid, ex, it.reps);
  return `${base}, ${ex.assisted ? `${num(w)} lb help` : `${num(w)} lb`}`;
}

export const PlanScreen: React.FC = () => {
  const g = useGym();
  const { state, all, me, week } = g;
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const shown = addWeeks(week, offset);
  const now = useNow(60_000);
  const partner = partnerOf(me);
  const profile = state.profiles[me];

  const plan = useMemo(() => state.weeks[shown] ?? (offset > 0 ? buildWeek(state, shown) : undefined), [state, shown, offset]);
  const days = weekList(plan).filter((d) => forPerson(d, me) || forPerson(d, partner));
  const mine = days.filter((d) => forPerson(d, me));
  const next = mine.find((d) => dayState(state, shown, d, me) === 'active') ?? mine.find((d) => dayState(state, shown, d, me) === 'none');
  const others = offset === 0 ? days.filter((d) => d !== next) : days;
  const streak = useMemo(() => fullWeekStreak(state.history, me), [state.history, me]);

  const theirLog = Object.entries(state.logs).find(([k]) => A.parseLogKey(k).pid === partner);
  const theirs = theirLog ? A.parseLogKey(theirLog[0]) : null;
  const theirDay = theirs ? state.weeks[theirs.weekKey]?.days[theirs.dayId] : undefined;
  const latest = useMemo(
    () => state.history.filter((w) => w.profileId === partner).reduce<(typeof state.history)[number] | null>((a, b) => (!a || b.date > a.date ? b : a), null),
    [state.history, partner]
  );

  return (
    <>
      <header className="top">
        <button type="button" className="icon" onClick={() => setSwitching(true)} aria-label={`${profile.name}. Switch person`}>
          <Mark profile={profile} big />
        </button>
        <span className="grow" />
        <SyncButton onClick={() => setSyncing(true)} />
        <button type="button" className="icon quiet" onClick={() => g.push({ t: 'settings' })} aria-label="Settings">
          <Settings size={22} />
        </button>
      </header>

      <div className="head" style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="h1">{offset === 0 ? 'This week' : offset === 1 ? 'Next week' : offset === -1 ? 'Last week' : weekLabel(shown)}</h1>
          <p className="sub">
            {weekLabel(shown)}
            {offset === 0 && streak > 1 ? `, ${streak} full weeks in a row` : ''}
          </p>
        </div>
        <div className="pager">
          <button type="button" className="icon quiet" onClick={() => setOffset(offset - 1)} disabled={offset <= -8} aria-label="Previous week">
            <ChevronLeft size={24} />
          </button>
          <button type="button" className="icon quiet" onClick={() => setOffset(offset + 1)} disabled={offset >= 1} aria-label="Next week">
            <ChevronRight size={24} />
          </button>
        </div>
      </div>

      <WeekStrip week={shown} now={now} />

      {offset === 0 && theirDay && theirLog && (
        <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
          <Row
            left={<Mark profile={state.profiles[partner]} state="active" />}
            title={`${state.profiles[partner].name} is doing ${theirDay.title}`}
            sub={theirProgress(theirLog[1].sets, theirDay, partner, all)}
            chevron
            onClick={() => g.push({ t: 'workout', week: theirs!.weekKey, day: theirs!.dayId, who: partner })}
          />
        </div>
      )}

      {offset === 0 && (next ? <UpNext day={next} week={shown} /> : <AllDone onAdd={() => setAdding(true)} />)}

      {offset === 0 ? <Section title={next ? 'Also this week' : 'Done this week'} /> : <div style={{ height: 8 }} />}
      {offset === 1 && !state.weeks[shown] && <p className="block sub" style={{ paddingBottom: 8 }}>A preview. It adjusts to what you do this week.</p>}
      <div className="list">
        {others.map((d) => (
          <DayRow key={d.id} day={d} week={shown} preview={!state.weeks[shown]} />
        ))}
        {!days.length && offset < 0 && <PastWeek week={shown} />}
        {offset >= 0 && state.weeks[shown] && (offset > 0 || next) && (
          <button type="button" className="row" onClick={() => setAdding(true)}>
            <span className="fig accent">
              <Plus size={24} />
            </span>
            <span className="main title accent">Add a day</span>
          </button>
        )}
      </div>

      {offset === 0 && !theirDay && latest && now - new Date(latest.date).getTime() < 7 * 86_400_000 && (
        <>
          <Section title={state.profiles[partner].name} />
          <div className="list">
            <Row
              left={<Mark profile={state.profiles[partner]} state="done" />}
              title={`${latest.templateTitle}, ${ago(new Date(latest.date).getTime(), now)}`}
              sub={`${duration(latest.durationMinutes)}, ${latest.exercises.length} ${latest.exercises.length === 1 ? 'exercise' : 'exercises'}`}
              chevron
              onClick={() => g.push({ t: 'entry', id: latest.id })}
            />
          </div>
        </>
      )}

      {adding && <AddDaySheet week={shown} onClose={() => setAdding(false)} />}
      {switching && <WhoSheet onClose={() => setSwitching(false)} />}
      {syncing && <SyncSheet onClose={() => setSyncing(false)} />}
    </>
  );
};

function theirProgress(sets: Record<string, { done?: boolean; type: string; w: number; r: number; o: number }[]>, day: PlannedDay, pid: ProfileId, all: Record<string, Exercise>): string {
  let done = 0;
  let total = 0;
  let last = '';
  for (const it of itemsFor(day, pid)) {
    const ex = all[it.ids[pid]!];
    for (const r of sets[it.k] ?? []) {
      if (r.type === 'w') continue;
      total++;
      if (r.done) {
        done++;
        if (ex) last = `${ex.name.replace(/ \(.*\)$/, '')} ${formatSet(ex, r)}`;
      }
    }
  }
  return `${done} of ${total} sets${last ? `, ${last}` : ''}`;
}

const WeekStrip: React.FC<{ week: string; now: number }> = ({ week, now }) => {
  const { state } = useGym();
  const today = dateKey(new Date(now));
  const trained = useMemo(() => {
    const m = new Map<string, Set<ProfileId>>();
    for (const w of inWeek(state.history, week)) {
      const k = dateKey(new Date(w.date));
      if (!m.has(k)) m.set(k, new Set());
      m.get(k)!.add(w.profileId);
    }
    return m;
  }, [state.history, week]);
  return (
    <ol className="week">
      {weekDays(week).map((k, i) => {
        const who = trained.get(k);
        const names = PROFILE_IDS.filter((p) => who?.has(p)).map((p) => state.profiles[p].name);
        return (
          <li key={k} className={`${k === today ? 'today ' : ''}${who ? 'trained' : ''}`} aria-current={k === today ? 'date' : undefined}>
            <span className="dow" aria-hidden="true">
              {'MTWTFSS'[i]}
            </span>
            <span className="date">{Number(k.slice(8))}</span>
            <span className="dots">
              {PROFILE_IDS.filter((p) => who?.has(p)).map((p) => (
                <PersonDot key={p} profile={state.profiles[p]} />
              ))}
            </span>
            {names.length > 0 && <span className="sr">{names.join(' and ')} trained</span>}
          </li>
        );
      })}
    </ol>
  );
};

const UpNext: React.FC<{ day: PlannedDay; week: string }> = ({ day, week }) => {
  const g = useGym();
  const { state, all, me } = g;
  const [today] = useState(() => new Date());
  const active = dayState(state, week, day, me) === 'active';
  const items = itemsFor(day, me);
  const counts = setCounts(day, me, today, state.settings.weekdaySets);
  const sets = [...counts.values()].reduce((a, b) => a + b, 0);
  const full = items.reduce((n, it) => n + it.sets, 0);
  const locked = A.lockedItems(state, week, day.id).size > 0;
  const muscles = dayMuscles(day, me, all);
  // "New" means nothing when everything is.
  const veteran = state.history.some((w) => w.profileId === me);

  const start = () => {
    g.act((s) => A.beginWorkout(s, week, day.id, me));
    g.push({ t: 'workout', week, day: day.id });
  };
  return (
    <section aria-label={`Up next: ${day.title}`} style={{ borderTop: '1px solid var(--line)' }}>
      <div className="next">
        <div className="words">
          <h2 className={`name${day.title.length > 9 ? ' long' : ''}`}>{day.title}</h2>
          <p className="sub">{dayDef(day.kind)?.muscles ?? 'Your own mix'}</p>
          <p className="sub num">
            {items.length} exercises, {sets} sets, ~{duration(estimateMinutes(day, me, counts, all))}
          </p>
          {sets < full && <p className="sub">Shorter for a weekday</p>}
        </div>
        <div className="figs">
          <BodyMap figure={state.profiles[me].figure} primary={muscles} />
        </div>
      </div>
      <div className="block pair">
        <button type="button" className="btn primary" onClick={start}>
          {active ? 'Continue workout' : 'Start workout'}
        </button>
        {day.kind !== 'custom' && (
          <button
            type="button"
            className="btn square"
            aria-label={`Shuffle ${day.title} exercises`}
            onClick={() => {
              const before = state;
              g.act((s) => A.shuffleDay(s, week, day.id));
              g.toast(locked ? 'New exercises. Logged ones stayed.' : 'New exercises', {
                action: { label: 'Undo', run: () => g.act((s) => A.undoDay(s, before, week, day.id)) },
              });
            }}
          >
            <Shuffle size={20} />
          </button>
        )}
        <button type="button" className="btn" style={{ flex: 'none' }} onClick={() => g.push({ t: 'day', week, day: day.id })}>
          Edit
        </button>
      </div>
      <div className="list inset" style={{ marginTop: 8 }}>
        {items.map((it) => {
          const ex = all[it.ids[me]!];
          return (
            <button key={it.k} type="button" className="row" onClick={() => ex && g.push({ t: 'exercise', id: ex.id })}>
              <Thumb exercise={ex} />
              <span className="main">
                <span className="title" style={{ display: 'block' }}>
                  {ex?.name ?? 'Exercise'}
                </span>
                <span className="sub num clip" style={{ display: 'block' }}>
                  {targetLine(state, me, it, ex, counts.get(it.k) ?? it.sets)}
                </span>
              </span>
              {ex && veteran && !pastLogs(state.history, me, ex.id).length && <span className="end small">New</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
};

const AllDone: React.FC<{ onAdd: () => void }> = ({ onAdd }) => (
  <div className="block" style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
    <h2 className="h1">Push, pull and legs are done</h2>
    <p className="sub" style={{ margin: '4px 0 16px' }}>
      New exercises arrive on Monday. Want one more this week?
    </p>
    <button type="button" className="btn primary wide" onClick={onAdd}>
      <Plus size={20} /> Add a day
    </button>
  </div>
);

const DayRow: React.FC<{ day: PlannedDay; week: string; preview?: boolean }> = ({ day, week, preview }) => {
  const g = useGym();
  const { state, all, me } = g;
  const pid = forPerson(day, me) ? me : partnerOf(me);
  const done = finishedDay(state.history, week, day.id, me);
  const people = PROFILE_IDS.filter((p) => forPerson(day, p));
  const muscles = useMemo(() => dayMuscles(day, pid, all), [day, pid, all]);
  const open = () => (done ? g.push({ t: 'entry', id: done.id }) : g.push({ t: 'day', week, day: day.id }));
  const body = (
    <>
      <span className="fig">
        <MiniFigure figure={state.profiles[me].figure} muscles={muscles} />
      </span>
      <span className="main">
        <span className="title clip" style={{ display: 'block' }}>
          {day.title}
        </span>
        <span className="sub clip" style={{ display: 'block' }}>
          {done ? `${duration(done.durationMinutes)}, ${week === g.week ? ago(new Date(done.date).getTime()) : weekday(done.date)}` : exerciseSummary(day, pid, all)}
        </span>
      </span>
      {!preview && (
        <span className="end marks">
          {people.map((p) => (
            <Mark key={p} profile={state.profiles[p]} state={dayState(state, week, day, p)} />
          ))}
        </span>
      )}
    </>
  );
  return preview ? (
    <div className="row">{body}</div>
  ) : (
    <button type="button" className="row" onClick={open}>
      {body}
    </button>
  );
};

/** Weeks from before the shared plan, or older than the plans we keep: show what was done. */
const PastWeek: React.FC<{ week: string }> = ({ week }) => {
  const g = useGym();
  const list = inWeek(g.state.history, week).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!list.length) return <p className="empty">Nothing logged this week.</p>;
  return (
    <>
      {list.map((w) => (
        <Row
          key={w.id}
          left={<Mark profile={g.state.profiles[w.profileId]} state="done" />}
          title={w.templateTitle}
          sub={`${duration(w.durationMinutes)}, ${weekday(w.date)}`}
          chevron
          onClick={() => g.push({ t: 'entry', id: w.id })}
        />
      ))}
    </>
  );
};
