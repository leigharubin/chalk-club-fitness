import { Trophy } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { big, musclesOf, recordsByWorkout, RECORD_LABEL, workoutTotals } from '../lib/coach';
import { duration } from '../lib/dates';
import { itemsFor, weekList } from '../lib/plan';
import { byNewest, liveTotals } from '../lib/stats';
import { partnerOf, type CompletedWorkout, type PlannedDay, type ProfileId } from '../types';
import { Mark, Page, Row, Section, Sheet, SwitchRow, Thumb } from '../ui/bits';
import { BodyMap } from '../ui/Figure';
import { usesOwnPhone } from './Sync';

/** Save the workout. Each person has their own log, so finishing one never closes the other by surprise. */
export const FinishSheet: React.FC<{ week: string; day: PlannedDay; pid: ProfileId; onClose: () => void; onDiscard: () => void }> = ({ week, day, pid, onClose, onDiscard }) => {
  const g = useGym();
  const { state, all, me, sync } = g;
  const people = [pid, partnerOf(pid)]
    .map((p) => {
      const log = state.logs[A.logKey(week, day.id, p)];
      return { p, t: liveTotals(log, (k) => all[day.items[k]?.ids[p] ?? ''], itemsFor(day, p).map((it) => it.k)) };
    })
    .filter(({ t }) => t.done > 0);
  // Someone with their own phone finishes on it. If only one phone is in use, save for both.
  const [skip, setSkip] = useState<ProfileId[]>(() => (usesOwnPhone(sync.status, partnerOf(me), Date.now()) ? [partnerOf(me)].filter((p) => p !== pid) : []));
  const [note, setNote] = useState('');
  const saving = people.filter(({ p }) => !skip.includes(p));
  const left = saving.reduce((n, { t }) => n + t.total - t.done, 0);
  const name = (p: ProfileId) => state.profiles[p].name;

  if (!people.length) {
    return (
      <Sheet title="Nothing checked off yet" onClose={onClose}>
        <p className="block sub">Check off at least one set to save this workout.</p>
        <div className="block" style={{ paddingTop: 16, display: 'grid', gap: 8 }}>
          <button type="button" className="btn primary wide" onClick={onClose}>
            Keep going
          </button>
          <button type="button" className="btn wide bad" onClick={onDiscard}>
            Discard workout
          </button>
        </div>
      </Sheet>
    );
  }

  const save = () => {
    let saved: CompletedWorkout[] = [];
    g.act((s) => {
      const res = A.finishLogs(s, saving.map(({ p }) => A.logKey(week, day.id, p)), new Date(), note);
      saved = res.saved;
      return res.state;
    });
    saving.forEach(({ p }) => g.setTimer(p, null));
    g.replace({ t: 'summary', ids: saved.map((w) => w.id) });
  };

  return (
    <Sheet title={`Finish ${day.title}`} onClose={onClose}>
      <div className="list">
        {people.length > 1 ? (
          people.map(({ p, t }) => (
            <SwitchRow
              key={p}
              title={`Save for ${name(p)}`}
              sub={`${t.done} of ${t.total} sets${skip.includes(p) ? `. ${name(p)} can keep going` : ''}`}
              on={!skip.includes(p)}
              onChange={(on) => setSkip(on ? skip.filter((x) => x !== p) : [...skip, p])}
            />
          ))
        ) : (
          <Row plain title={`${people[0].t.done} of ${people[0].t.total} sets done`} sub={people[0].p === me ? undefined : `For ${name(people[0].p)}`} right={<span className="num">{big(people[0].t.volume)} lb</span>} />
        )}
      </div>
      <div className="block" style={{ paddingTop: 12, display: 'grid', gap: 8 }}>
        {left > 0 && (
          <p className="sub">
            {left} {left === 1 ? 'set is' : 'sets are'} not checked off and will not be saved.
          </p>
        )}
        <textarea className="field" placeholder="How did it go?" aria-label="Workout note" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="button" className="btn primary wide" disabled={!saving.length} onClick={save}>
          Save workout
        </button>
        <button type="button" className="btn wide" onClick={onClose}>
          Keep going
        </button>
      </div>
    </Sheet>
  );
};

export const Totals: React.FC<{ w: CompletedWorkout }> = ({ w }) => {
  const { all, state } = useGym();
  const t = workoutTotals(w, all);
  const records = recordsByWorkout(state.history, all).get(w.id)?.length ?? 0;
  return (
    <dl className="totals">
      <div>
        <dt>Time</dt>
        <dd>{duration(w.durationMinutes)}</dd>
      </div>
      {t.volume > 0 && (
        <div>
          <dt>Volume</dt>
          <dd>{big(t.volume)} lb</dd>
        </div>
      )}
      <div>
        <dt>Sets</dt>
        <dd>{t.sets}</dd>
      </div>
      {records > 0 && (
        <div>
          <dt>Records</dt>
          <dd className="gold">{records}</dd>
        </div>
      )}
    </dl>
  );
};

export const RecordRows: React.FC<{ w: CompletedWorkout }> = ({ w }) => {
  const g = useGym();
  const list = recordsByWorkout(g.state.history, g.all).get(w.id) ?? [];
  if (!list.length) return null;
  return (
    <>
      <Section title={list.length === 1 ? 'New record' : `${list.length} new records`} />
      <div className="list inset">
        {list.map((r) => (
          <Row
            key={r.exerciseId}
            left={<Thumb exercise={g.all[r.exerciseId]} />}
            title={g.all[r.exerciseId]?.name}
            sub={RECORD_LABEL[r.kind]}
            right={
              <span className="gold strong num" style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                <Trophy size={16} aria-hidden="true" /> {r.label}
              </span>
            }
            onClick={() => g.push({ t: 'exercise', id: r.exerciseId, who: w.profileId })}
          />
        ))}
      </div>
    </>
  );
};

/** Right after saving: what got done, what was a record, and what comes next. */
export const SummaryPage: React.FC<{ ids: string[] }> = ({ ids }) => {
  const g = useGym();
  const { state, all, me, week } = g;
  const list = ids.map((id) => state.history.find((w) => w.id === id)).filter((w): w is CompletedWorkout => Boolean(w));
  const next = weekList(state.weeks[week]).find((d) => (d.who === 'both' || d.who === me) && !state.logs[A.logKey(week, d.id, me)] && !state.history.some((w) => w.profileId === me && w.weekKey === week && w.dayId === d.id));
  return (
    <Page title="Workout saved" onBack={g.back}>
      {list.map((w) => (
        <Finished key={w.id} w={w} named={list.length > 1 || w.profileId !== me} />
      ))}
      {!list.length && <p className="empty">Saved.</p>}
      <Section title="Next" />
      <div className="list">
        {next ? (
          <Row title={next.title} sub={`${itemsFor(next, me).map((it) => all[it.ids[me]!]?.name.replace(/ \(.*\)$/, '')).slice(0, 3).join(', ')}`} chevron onClick={() => g.replace({ t: 'day', week, day: next.id })} />
        ) : (
          <Row plain title="That was the last one this week" sub="New exercises arrive on Monday." />
        )}
      </div>
      <div className="block" style={{ paddingTop: 20 }}>
        <button type="button" className="btn primary wide" onClick={g.back}>
          Done
        </button>
      </div>
    </Page>
  );
};

const Finished: React.FC<{ w: CompletedWorkout; named: boolean }> = ({ w, named }) => {
  const { state, all } = useGym();
  const profile = state.profiles[w.profileId];
  const { primary, secondary } = useMemo(() => musclesOf(w.exercises.map((e) => all[e.exerciseId])), [w, all]);
  const before = useMemo(
    () => state.history.filter((x) => x.profileId === w.profileId && x.id !== w.id && x.date < w.date && x.templateTitle === w.templateTitle).sort(byNewest)[0],
    [state.history, w]
  );
  const gain = before ? workoutTotals(w, all).volume - workoutTotals(before, all).volume : 0;
  return (
    <section className="finished" data-accent={profile.accent}>
      <div className="head">
        {named && (
          <p className="strong" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Mark profile={profile} state="done" /> {profile.name}
          </p>
        )}
        <h1 className="h1">{w.templateTitle} done</h1>
        {gain > 0 && <p className="sub">{big(gain)} lb more than last time</p>}
      </div>
      <Totals w={w} />
      <div className="bigfig">
        <BodyMap figure={profile.figure} primary={primary} secondary={secondary} lit label="Muscles you trained" />
      </div>
      <RecordRows w={w} />
    </section>
  );
};
