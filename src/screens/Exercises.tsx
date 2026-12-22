import { ExternalLink, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { gifFor, thumbFor, videoSearchUrl } from '../data/media';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { bests, formatSet, pastLogs, RECORD_LABEL, type RecordKind } from '../lib/coach';
import { dayName, shortDate } from '../lib/dates';
import { METRIC_LABEL, METRIC_UNIT, metricsFor, series, type Metric } from '../lib/stats';
import { PROFILE_IDS, type Exercise, type ProfileId } from '../types';
import { Page, Row, Section, Segmented } from '../ui/bits';
import { LineChart } from '../ui/Chart';
import { BodyMap } from '../ui/Figure';
import { CreateExercise, equipmentOf, ExerciseRow, muscleNames, SearchField, useLibrary, useRecent } from './Picker';

export const ExercisesScreen: React.FC = () => {
  const g = useGym();
  const lib = useLibrary();
  const recent = useRecent(g.me, 5);
  const [creating, setCreating] = useState(false);
  const open = (ex: Exercise) => g.push({ t: 'exercise', id: ex.id });
  return (
    <>
      <div className="head" style={{ paddingTop: 'calc(var(--top) + 16px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 className="h1">Exercises</h1>
        <button type="button" className="link" onClick={() => setCreating(true)}>
          <Plus size={20} /> Create
        </button>
      </div>
      <div className="block">
        <SearchField value={lib.query} onChange={lib.setQuery} />
      </div>
      {lib.filters}
      {!lib.filtered && recent.length > 0 && (
        <>
          <Section title="Recent" />
          <div className="list inset">
            {recent.map((ex) => (
              <ExerciseRow key={ex.id} ex={ex} onClick={() => open(ex)} right={<Last ex={ex} />} />
            ))}
          </div>
        </>
      )}
      {!lib.filtered && <Section title="All exercises" />}
      <div className="list inset">
        {lib.list.map((ex) => (
          <ExerciseRow key={ex.id} ex={ex} onClick={() => open(ex)} />
        ))}
      </div>
      {!lib.list.length && <p className="empty">Nothing matches. Try another word, or create it.</p>}
      {creating && (
        <CreateExercise
          name={lib.query}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            g.push({ t: 'exercise', id });
          }}
        />
      )}
    </>
  );
};

const Last: React.FC<{ ex: Exercise }> = ({ ex }) => {
  const { state, me } = useGym();
  const past = pastLogs(state.history, me, ex.id)[0];
  return past ? <span className="end small">{dayName(past.date)}</span> : null;
};

type Tab = 'summary' | 'history' | 'how';

export const ExercisePage: React.FC<{ id: string; who?: ProfileId }> = ({ id, who }) => {
  const g = useGym();
  const { state, all, me } = g;
  const ex = all[id];
  const [pid, setPid] = useState<ProfileId>(who ?? me);
  const seen = pastLogs(state.history, pid, id).length > 0;
  const [tab, setTab] = useState<Tab>(seen || !ex?.cues.length ? 'summary' : 'how');
  if (!ex) {
    return (
      <Page title="Exercise" onBack={g.back}>
        <p className="empty">This exercise was deleted.</p>
      </Page>
    );
  }
  const gif = gifFor(ex.id);
  const profile = state.profiles[pid];
  return (
    <Page title={ex.name} large onBack={g.back}>
      <div data-accent={profile.accent}>
        {gif ? (
          <>
            <div className="media">
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet={thumbFor(ex.id)!} />
                <img src={gif} alt={`${ex.name}, shown step by step`} width={240} height={240} decoding="async" />
              </picture>
            </div>
            <p className="block small" style={{ paddingTop: 8, color: 'var(--text-3)' }}>
              Animation ©{' '}
              <a href="https://gymvisual.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                Gym visual
              </a>
            </p>
          </>
        ) : (
          <div className="media map">
            <div className="figs">
              <BodyMap figure={profile.figure} primary={ex.primary} secondary={ex.secondary} label={`Works ${muscleNames(ex.primary).toLowerCase()}`} />
            </div>
          </div>
        )}
        <div className="head" style={{ paddingTop: 12 }}>
          <h1 className="h2">{ex.name}</h1>
          <p className="sub">
            {muscleNames(ex.primary)}
            {ex.secondary.length > 0 && `. Also ${muscleNames(ex.secondary).toLowerCase()}`}
          </p>
          <p className="sub">{equipmentOf(ex)}</p>
        </div>
        <div className="subtabs" role="tablist" aria-label="Exercise details">
          {(
            [
              ['summary', 'Summary'],
              ['history', 'History'],
              ['how', 'How to'],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button key={t} type="button" role="tab" id={`tab-${t}`} aria-controls="tab-panel" aria-selected={t === tab} onClick={() => setTab(t)}>
              {label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
          {tab !== 'how' && (
            <div className="block" style={{ paddingTop: 16, paddingBottom: 8 }}>
              <Segmented label="Whose numbers" value={pid} options={PROFILE_IDS.map((p) => ({ id: p, label: state.profiles[p].name }))} onChange={setPid} />
            </div>
          )}
          {tab === 'summary' && <Summary ex={ex} pid={pid} />}
          {tab === 'history' && <Past ex={ex} pid={pid} />}
          {tab === 'how' && <HowTo ex={ex} />}
        </div>
      </div>
    </Page>
  );
};

const Summary: React.FC<{ ex: Exercise; pid: ProfileId }> = ({ ex, pid }) => {
  const g = useGym();
  const { state } = g;
  const metrics = metricsFor(ex);
  const [picked, setMetric] = useState<Metric>(metrics[0]);
  const metric = metrics.includes(picked) ? picked : metrics[0];
  const points = useMemo(() => series(state.history, pid, ex, metric), [state.history, pid, ex, metric]);
  const best = bests(state.history, pid, ex);
  const name = state.profiles[pid].name;
  const pref = state.profiles[pid].exercisePreferences[ex.id];
  return (
    <>
      {points.length ? (
        <>
          <LineChart points={points} unit={METRIC_UNIT[metric]} label={METRIC_LABEL[metric]} />
          {metrics.length > 1 && (
            <div className="block" style={{ paddingTop: 12 }}>
              <Segmented label="Chart" value={metric} options={metrics.map((m) => ({ id: m, label: METRIC_LABEL[m] }))} onChange={setMetric} />
            </div>
          )}
        </>
      ) : (
        <p className="empty">{name} has not logged this one yet. The chart starts with the first set.</p>
      )}
      {Object.keys(best).length > 0 && (
        <>
          <Section title="Records" />
          <div className="list">
            {(Object.entries(best) as [RecordKind, NonNullable<(typeof best)[RecordKind]>][]).map(([k, b]) => (
              <Row
                key={k}
                plain
                title={RECORD_LABEL[k]}
                sub={shortDate(b.date)}
                right={<span className="gold strong num">{k === 'e1rm' ? `${Math.round(b.value)} lb` : k === 'volume' ? `${Math.round(b.value)} lb` : b.label}</span>}
              />
            ))}
          </div>
        </>
      )}
      <Section title={`How often for ${name}`} />
      <div className="block">
        <Segmented
          label="How often this comes up"
          value={pref ?? 'normal'}
          options={[
            { id: 'liked', label: 'More' },
            { id: 'normal', label: 'Normal' },
            { id: 'disliked', label: 'Never' },
          ]}
          onChange={(v) => g.act((s) => A.setPreference(s, pid, ex.id, v === 'normal' ? undefined : (v as 'liked' | 'disliked')))}
        />
        <p className="sub" style={{ paddingTop: 8 }}>
          {pref === 'disliked' ? 'It will not be picked again.' : pref === 'liked' ? 'It comes back around sooner.' : 'It comes up in turn with the others.'}
        </p>
      </div>
      {ex.isCustom && (
        <div className="list" style={{ marginTop: 20, borderTop: '1px solid var(--line)' }}>
          <Row
            plain
            tone="bad"
            title="Delete this exercise"
            sub="Sets you logged stay in your history"
            onClick={() => {
              g.act((s) => A.deleteExercise(s, ex.id));
              g.back();
              g.toast(`${ex.name} deleted`, { action: { label: 'Undo', run: () => g.act((s) => A.saveExercise(s, ex)) } });
            }}
          />
        </div>
      )}
    </>
  );
};

const Past: React.FC<{ ex: Exercise; pid: ProfileId }> = ({ ex, pid }) => {
  const g = useGym();
  const logs = pastLogs(g.state.history, pid, ex.id);
  if (!logs.length) return <p className="empty">Nothing logged yet.</p>;
  return (
    <div className="list">
      {logs.slice(0, 40).map(({ date, workoutId, log }) => (
        <button key={`${workoutId}-${date}`} type="button" className="row" onClick={() => g.push({ t: 'entry', id: workoutId })}>
          <span className="main">
            <span className="title" style={{ display: 'block' }}>
              {shortDate(date)}
            </span>
            <span className="sub num" style={{ display: 'block' }}>
              {log.sets
                .filter((s) => s.completed && s.type !== 'w')
                .map((s) => formatSet(ex, { w: s.weight, r: s.reps, mi: s.distanceMiles }))
                .join(', ')}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
};

const HowTo: React.FC<{ ex: Exercise }> = ({ ex }) => (
  <>
    {ex.cues.length > 0 && (
      <ol className="howto" style={{ paddingTop: 12 }}>
        {ex.cues.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
    )}
    <div className="block" style={{ paddingTop: 8 }}>
      <a className="link" style={{ textDecoration: 'none' }} href={videoSearchUrl(ex.name)} target="_blank" rel="noopener noreferrer">
        Watch a video on YouTube <ExternalLink size={16} />
      </a>
    </div>
  </>
);
