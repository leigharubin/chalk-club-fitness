import { ChevronLeft, ChevronRight, Clock, Dumbbell, EllipsisVertical, Repeat2, Trash2, Trophy } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { bestSetLabel, big, EFFORT_LABEL, formatSet, musclesOf, recordsByWorkout, workoutTotals } from '../lib/coach';
import { dateKey, dayName, duration, fromKey } from '../lib/dates';
import { byNewest, monthGrid } from '../lib/stats';
import { PROFILE_IDS, type CompletedWorkout, type ProfileId, type Who } from '../types';
import { Mark, Page, PersonDot, Row, Segmented, Sheet, Thumb } from '../ui/bits';
import { BodyMap } from '../ui/Figure';
import { RecordRows, Totals } from './Finish';

const PER_PAGE = 12;

const when = (iso: string) => `${dayName(iso)}, ${new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

export const HistoryScreen: React.FC = () => {
  const g = useGym();
  const { state } = g;
  const [who, setWho] = useState<Who>('both');
  const [day, setDay] = useState<string | null>(null);
  const [shown, setShown] = useState(PER_PAGE);
  const list = useMemo(() => state.history.filter((w) => who === 'both' || w.profileId === who).sort(byNewest), [state.history, who]);
  const feed = day ? list.filter((w) => dateKey(new Date(w.date)) === day) : list;
  return (
    <>
      <div className="head" style={{ paddingTop: 'calc(var(--top) + 16px)' }}>
        <h1 className="h1">History</h1>
      </div>
      <div className="block" style={{ paddingBottom: 12 }}>
        <Segmented
          label="Whose workouts"
          value={who}
          options={[{ id: 'both' as Who, label: 'Both' }, ...PROFILE_IDS.map((p) => ({ id: p as Who, label: state.profiles[p].name }))]}
          onChange={(v) => {
            setWho(v);
            setDay(null);
          }}
        />
      </div>
      <Calendar list={list} day={day} onDay={(d) => setDay(d === day ? null : d)} />
      <div className="section">
        <h2>{day ? fromKey(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : `${big(list.length)} ${list.length === 1 ? 'workout' : 'workouts'}`}</h2>
        {day && (
          <button type="button" className="link" onClick={() => setDay(null)}>
            Show all
          </button>
        )}
      </div>
      {feed.slice(0, day ? undefined : shown).map((w) => (
        <Entry key={w.id} w={w} />
      ))}
      {!list.length && <p className="empty">Finished workouts show up here, with every set.</p>}
      {!day && list.length > shown && (
        <div className="block" style={{ paddingTop: 8 }}>
          <button type="button" className="btn wide" onClick={() => setShown(shown + PER_PAGE)}>
            Show older
          </button>
        </div>
      )}
    </>
  );
};

const Calendar: React.FC<{ list: CompletedWorkout[]; day: string | null; onDay: (d: string) => void }> = ({ list, day, onDay }) => {
  const { state } = useGym();
  const today = new Date();
  const [offset, setOffset] = useState(0);
  const month = new Date(today.getFullYear(), today.getMonth() + offset, 1, 12);
  const byDay = useMemo(() => {
    const m = new Map<string, Set<ProfileId>>();
    for (const w of list) {
      const k = dateKey(new Date(w.date));
      m.set(k, (m.get(k) ?? new Set()).add(w.profileId));
    }
    return m;
  }, [list]);
  const cells = monthGrid(month.getFullYear(), month.getMonth());
  return (
    <section aria-label="Calendar">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px 0 16px' }}>
        <h2 className="h2">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
        <div className="pager">
          <button type="button" className="icon quiet" onClick={() => setOffset(offset - 1)} aria-label="Earlier month">
            <ChevronLeft size={24} />
          </button>
          <button type="button" className="icon quiet" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Later month">
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
      <div className="cal">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {cells.map((k, i) => {
          if (!k) return <span key={i} />;
          const people = byDay.get(k);
          const body = (
            <>
              <span>{Number(k.slice(8))}</span>
              <span className="dots">
                {PROFILE_IDS.filter((p) => people?.has(p)).map((p) => (
                  <PersonDot key={p} profile={state.profiles[p]} />
                ))}
              </span>
            </>
          );
          const cls = `cell${people ? ' has' : ''}${k === dateKey(today) ? ' today' : ''}`;
          return people ? (
            <button
              key={k}
              type="button"
              className={cls}
              aria-pressed={day === k}
              onClick={() => onDay(k)}
              aria-label={`${fromKey(k).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, ${PROFILE_IDS.filter((p) => people.has(p)).map((p) => state.profiles[p].name).join(' and ')}`}
            >
              {body}
            </button>
          ) : (
            <span key={k} className={cls}>
              {body}
            </span>
          );
        })}
      </div>
    </section>
  );
};

const Entry: React.FC<{ w: CompletedWorkout }> = ({ w }) => {
  const g = useGym();
  const { all, state } = g;
  const profile = state.profiles[w.profileId];
  const t = workoutTotals(w, all);
  const records = recordsByWorkout(state.history, all).get(w.id)?.length ?? 0;
  const top = w.exercises.length > 5 ? w.exercises.slice(0, 4) : w.exercises;
  return (
    <button type="button" className="entry" onClick={() => g.push({ t: 'entry', id: w.id })}>
      <span className="by">
        <Mark profile={profile} big />
        <span>
          <span className="strong" style={{ display: 'block' }}>
            {profile.name}
          </span>
          <span className="sub">{when(w.date)}</span>
        </span>
      </span>
      <span className="h2" style={{ display: 'block' }}>
        {w.templateTitle}
      </span>
      <span className="facts num">
        <span>
          <Clock size={14} aria-hidden="true" /> {duration(w.durationMinutes)}
        </span>
        {t.volume > 0 && (
          <span>
            <Dumbbell size={14} aria-hidden="true" /> {big(t.volume)} lb
          </span>
        )}
        {records > 0 && (
          <span className="gold">
            <Trophy size={14} aria-hidden="true" /> {records} {records === 1 ? 'record' : 'records'}
          </span>
        )}
      </span>
      <span className="lines">
        {top.map((e, i) => {
          const n = e.sets.filter((s) => s.completed && s.type !== 'w').length;
          return (
            <React.Fragment key={i}>
              <span className="clip">
                <span className="num">{n} ×</span> {all[e.exerciseId]?.name ?? e.exerciseName}
              </span>
              <span className="val">{bestSetLabel(all[e.exerciseId], e)}</span>
            </React.Fragment>
          );
        })}
        {top.length < w.exercises.length && <span className="sub">and {w.exercises.length - top.length} more</span>}
      </span>
    </button>
  );
};

/** One finished workout, with every set. */
export const EntryPage: React.FC<{ id: string }> = ({ id }) => {
  const g = useGym();
  const { state, all, week } = g;
  const w = state.history.find((x) => x.id === id);
  const [menu, setMenu] = useState(false);
  const muscles = useMemo(() => musclesOf((w?.exercises ?? []).map((e) => all[e.exerciseId])), [w, all]);
  if (!w) {
    return (
      <Page title="Workout" onBack={g.back}>
        <p className="empty">This workout was deleted.</p>
      </Page>
    );
  }
  const profile = state.profiles[w.profileId];
  const again = () => {
    let dayId = '';
    g.act((s) => {
      const r = A.repeatWorkout(s, w, week);
      dayId = r.dayId;
      return r.state;
    });
    setMenu(false);
    g.replace({ t: 'day', week, day: dayId });
    g.toast(`${w.templateTitle} added to this week`);
  };
  const remove = () => {
    g.act((s) => A.deleteWorkout(s, w.id));
    g.back();
    g.toast('Workout deleted', { action: { label: 'Undo', run: () => g.act((s) => (s.history.some((x) => x.id === w.id) ? s : { ...s, history: [w, ...s.history] })) } });
  };
  return (
    <Page
      title={w.templateTitle}
      large
      onBack={g.back}
      right={
        <button type="button" className="icon" onClick={() => setMenu(true)} aria-label="Workout options">
          <EllipsisVertical size={22} />
        </button>
      }
    >
      <div data-accent={profile.accent}>
        <div className="next" style={{ paddingBottom: 0 }}>
          <div className="words">
            <h1 className="h1">{w.templateTitle}</h1>
            <p className="sub">
              {profile.name}
              {w.wasPartnerMode && w.partnerName && ` with ${w.partnerName}`}
            </p>
            <p className="sub">{when(w.date)}</p>
            {w.runLocation && <p className="sub">{w.runLocation}</p>}
          </div>
          <div className="figs">
            <BodyMap figure={profile.figure} primary={muscles.primary} secondary={muscles.secondary} />
          </div>
        </div>
        <Totals w={w} />
        {w.sessionNote && <p className="block prose">{w.sessionNote}</p>}
        <RecordRows w={w} />
        <div className="section">
          <h2>Sets</h2>
        </div>
        {w.exercises.map((e, i) => (
          <Logged key={i} w={w} at={i} />
        ))}
      </div>
      {menu && (
        <Sheet title={w.templateTitle} onClose={() => setMenu(false)}>
          <div className="list">
            <Row plain left={<Repeat2 size={20} />} title="Do it again this week" sub="Adds the same exercises as an extra day" onClick={again} />
            <Row plain tone="bad" left={<Trash2 size={20} className="bad" />} title="Delete workout" sub="On both phones" onClick={remove} />
          </div>
        </Sheet>
      )}
    </Page>
  );
};

const Logged: React.FC<{ w: CompletedWorkout; at: number }> = ({ w, at }) => {
  const g = useGym();
  const e = w.exercises[at];
  const ex = g.all[e.exerciseId];
  const sets = e.sets.filter((s) => s.completed);
  let n = 0;
  return (
    <section className="logged">
      <button type="button" className="row" onClick={() => ex && g.push({ t: 'exercise', id: ex.id, who: w.profileId })} disabled={!ex}>
        <Thumb exercise={ex} id={e.exerciseId} />
        <span className="main">
          <span className="title accent" style={{ display: 'block' }}>
            {ex?.name ?? e.exerciseName}
          </span>
          {(e.rating || e.note) && (
            <span className="sub" style={{ display: 'block' }}>
              {[e.rating && `Felt ${EFFORT_LABEL[e.rating].toLowerCase()}`, e.note].filter(Boolean).join('. ')}
            </span>
          )}
        </span>
      </button>
      <ol className="done-sets num">
        {sets.map((s) => (
          <li key={s.id}>
            <span className={`kind ${s.type ?? 'n'}`}>{s.type === 'w' ? 'W' : s.type === 'd' ? 'D' : s.type === 'f' ? 'F' : ++n}</span>
            {formatSet(ex ?? { type: e.loggingType }, { w: s.weight, r: s.reps, mi: s.distanceMiles })}
          </li>
        ))}
      </ol>
    </section>
  );
};
