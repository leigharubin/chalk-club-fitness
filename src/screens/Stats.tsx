import React, { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { GROUP_LABEL, GROUPS, type MuscleGroup } from '../data/muscles';
import { useGym } from '../gym';
import { big, recordsByWorkout, RECORD_LABEL } from '../lib/coach';
import { duration, shortDate } from '../lib/dates';
import { byNewest, fullWeekStreak, liftTrends, recentGroups, recovery, weekHistory } from '../lib/stats';
import { PROFILE_IDS, type ProfileId } from '../types';
import { Row, Section, Segmented, Thumb } from '../ui/bits';
import { WeekBars } from '../ui/Chart';
import { Figure, levelsFromGroups } from '../ui/Figure';

type Measure = 'volume' | 'sets' | 'minutes';
const MEASURES: { id: Measure; label: string; format: (n: number) => string }[] = [
  { id: 'volume', label: 'Volume', format: (n) => `${big(n)} lb` },
  { id: 'sets', label: 'Sets', format: (n) => `${big(n)} sets` },
  { id: 'minutes', label: 'Time', format: duration },
];

export const StatsScreen: React.FC = () => {
  const g = useGym();
  const { state, all, me, week } = g;
  const [pid, setPid] = useState<ProfileId>(me);
  const [measure, setMeasure] = useState<Measure>('volume');
  const profile = state.profiles[pid];
  const slice = useMemo(() => ({ history: state.history, customExercises: state.customExercises }), [state.history, state.customExercises]);
  const weeks = useMemo(() => weekHistory(slice, pid, week, 8), [slice, pid, week]);
  const now = weeks[7].sum;
  const last = weeks[6].sum;
  const streak = useMemo(() => fullWeekStreak(state.history, pid), [state.history, pid]);
  const lifts = useMemo(() => liftTrends(slice, pid, 6), [slice, pid]);
  const records = useMemo(() => {
    const by = recordsByWorkout(state.history, all);
    return state.history
      .filter((w) => w.profileId === pid)
      .sort(byNewest)
      .flatMap((w) => (by.get(w.id) ?? []).map((r) => ({ ...r, date: w.date, workoutId: w.id })))
      .slice(0, 5);
  }, [state.history, all, pid]);
  const m = MEASURES.find((x) => x.id === measure)!;
  const trained = weeks.some((w) => w.sum.workouts > 0);

  return (
    <div data-accent={profile.accent}>
      <div className="head" style={{ paddingTop: 'calc(var(--top) + 16px)' }}>
        <h1 className="h1">Stats</h1>
        {streak > 1 && <p className="sub">{streak} weeks in a row with push, pull and legs</p>}
      </div>
      <div className="block" style={{ paddingBottom: 8 }}>
        <Segmented label="Whose stats" value={pid} options={PROFILE_IDS.map((p) => ({ id: p, label: state.profiles[p].name }))} onChange={setPid} />
      </div>

      <Section title="This week" />
      <dl className="totals two">
        <Total label="Workouts" value={String(now.workouts)} last={trained && String(last.workouts)} />
        <Total label="Sets" value={big(now.sets)} last={trained && big(last.sets)} />
        <Total label="Volume" value={`${big(now.volume)} lb`} last={trained && big(last.volume)} />
        <Total label="Time" value={duration(now.minutes)} last={trained && duration(last.minutes)} />
      </dl>

      <Section title="Last 8 weeks" />
      {trained ? (
        <>
          <WeekBars weeks={weeks.map((w) => ({ key: w.weekKey, value: w.sum[measure] }))} format={m.format} label={m.label} />
          <div className="block" style={{ paddingTop: 12 }}>
            <Segmented label="Chart" value={measure} options={MEASURES} onChange={setMeasure} />
          </div>
        </>
      ) : (
        <p className="empty" style={{ paddingTop: 0 }}>
          Nothing in the last eight weeks yet.
        </p>
      )}

      {lifts.length > 0 && (
        <>
          <Section title="Strongest lifts" />
          <div className="list inset">
            {lifts.map(({ ex, now: max, change }) => (
              <Row
                key={ex.id}
                left={<Thumb exercise={ex} />}
                title={ex.name}
                sub={change === null || Math.round(change) === 0 ? 'Estimated max' : `Estimated max, ${change > 0 ? 'up' : 'down'} ${Math.abs(Math.round(change))} lb in 8 weeks`}
                right={<span className="strong num" style={{ color: 'var(--text)' }}>{Math.round(max)} lb</span>}
                onClick={() => g.push({ t: 'exercise', id: ex.id, who: pid })}
              />
            ))}
          </div>
        </>
      )}

      {records.length > 0 && (
        <>
          <Section title="Latest records" />
          <div className="list inset">
            {records.map((r) => (
              <Row
                key={`${r.workoutId}-${r.exerciseId}`}
                left={<Thumb exercise={all[r.exerciseId]} />}
                title={all[r.exerciseId]?.name}
                sub={`${RECORD_LABEL[r.kind]}, ${shortDate(r.date)}`}
                right={
                  <span className="gold strong num" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Trophy size={16} aria-hidden="true" /> {r.label}
                  </span>
                }
                onClick={() => g.push({ t: 'entry', id: r.workoutId })}
              />
            ))}
          </div>
        </>
      )}

      <Muscles pid={pid} />
    </div>
  );
};

const Total: React.FC<{ label: string; value: string; last: string | false }> = ({ label, value, last }) => (
  <div>
    <dt>{label}</dt>
    <dd>{value}</dd>
    {last !== false && <dd className="was">{last} last week</dd>}
  </div>
);

/** Where the last seven days went, and what is ready to train again. */
const Muscles: React.FC<{ pid: ProfileId }> = ({ pid }) => {
  const { state } = useGym();
  const [view, setView] = useState<'sets' | 'rest'>('sets');
  const slice = { history: state.history, customExercises: state.customExercises };
  const sets = useMemo(() => recentGroups(slice, pid, 7), [state.history, state.customExercises, pid]);
  const fresh = useMemo(() => recovery(slice, pid), [state.history, state.customExercises, pid]);
  /** How much of the last workouts is still in the muscle, 0 to 100. */
  const tired = (g: MuscleGroup) => 100 - fresh[g];
  const level = (g: MuscleGroup) =>
    view === 'sets' ? (sets[g] >= 10 ? 3 : sets[g] >= 5 ? 2 : sets[g] > 0 ? 1 : 0) : tired(g) > 55 ? 3 : tired(g) > 25 ? 2 : tired(g) > 5 ? 1 : 0;
  const top = Math.max(12, ...GROUPS.map((g) => sets[g]));
  const figure = state.profiles[pid].figure;
  return (
    <>
      <Section title="Muscles" />
      <div className="block">
        <Segmented
          label="What to show"
          value={view}
          options={[
            { id: 'sets', label: 'Sets, last 7 days' },
            { id: 'rest', label: 'Needs rest' },
          ]}
          onChange={setView}
        />
      </div>
      <div className="bigfig" style={{ paddingTop: 20 }}>
        <Figure figure={figure} side="front" levels={levelsFromGroups('front', level)} label={view === 'sets' ? 'Muscles trained in the last 7 days' : 'Muscles that still need rest'} />
        <Figure figure={figure} side="back" levels={levelsFromGroups('back', level)} />
      </div>
      <ul className="bars">
        {GROUPS.map((g) => {
          const n = view === 'sets' ? Math.round(sets[g] * 2) / 2 : tired(g);
          return (
            <li key={g}>
              <span>{GROUP_LABEL[g]}</span>
              <span className="track" aria-hidden="true">
                <span style={{ display: 'block', width: `${view === 'sets' ? (n / top) * 100 : n}%` }} />
              </span>
              <span className="num">{view === 'sets' ? n : `${n}%`}</span>
            </li>
          );
        })}
      </ul>
      <p className="block sub" style={{ paddingTop: 8 }}>
        {view === 'sets' ? 'Helping muscles count as half a set.' : 'An estimate from your recent sets. 0% is ready to train hard again.'}
      </p>
    </>
  );
};
