import { ChevronRight, PencilLine, Plus, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { EXTRA_DAYS } from '../data/days';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { musclesOf, repsLabel } from '../lib/coach';
import { plannedSets, suggestExtras } from '../lib/plan';
import { PROFILE_IDS, type PlannedItem, type SavedWorkout, type Who } from '../types';
import { Page, Section, Segmented, Sheet, Stepper, SwitchRow, Thumb, whoLabel } from '../ui/bits';
import { MiniFigure } from '../ui/Figure';
import { ExercisePicker } from './Picker';

const WhoPick: React.FC<{ value: Who; onChange: (w: Who) => void }> = ({ value, onChange }) => {
  const { state } = useGym();
  return (
    <Segmented
      label="Who is it for"
      value={value}
      options={[{ id: 'both' as Who, label: 'Both' }, ...PROFILE_IDS.map((p) => ({ id: p as Who, label: state.profiles[p].name }))]}
      onChange={onChange}
    />
  );
};

/** Push, pull and legs are always there. This adds anything on top of them. */
export const AddDaySheet: React.FC<{ week: string; onClose: () => void }> = ({ week, onClose }) => {
  const g = useGym();
  const { state, all, me } = g;
  const [who, setWho] = useState<Who>('both');
  const [every, setEvery] = useState(false);
  const figure = state.profiles[me].figure;
  const ideas = useMemo(() => suggestExtras(state, week, plannedSets(state, week, me)), [state, week, me]);
  const saved = Object.values(state.saved).sort((a, b) => a.title.localeCompare(b.title));

  const add = (make: (s: typeof state) => { state: typeof state; dayId: string }, title: string) => {
    let dayId = '';
    g.act((s) => {
      const r = make(s);
      dayId = r.dayId;
      return r.state;
    });
    onClose();
    g.push({ t: 'day', week, day: dayId });
    g.toast(every ? `${title} added every week` : `${title} added`);
  };
  const row = ({ kind, reason }: (typeof ideas)[number]) => {
    const def = EXTRA_DAYS[kind];
    return (
      <button key={kind} type="button" className="row" onClick={() => add((s) => A.addPreset(s, week, kind, who, every), def.title)}>
        <span className="fig">
          <MiniFigure figure={figure} muscles={def.show} />
        </span>
        <span className="main">
          <span className="title" style={{ display: 'block' }}>
            {def.title}
          </span>
          <span className="sub" style={{ display: 'block' }}>
            {reason ?? def.muscles}
          </span>
        </span>
        <Plus size={20} className="chev" aria-hidden="true" />
      </button>
    );
  };
  return (
    <Sheet title="Add a day" onClose={onClose} tall>
      <div className="block">
        <WhoPick value={who} onChange={setWho} />
      </div>
      <SwitchRow title="Repeat every week" on={every} onChange={setEvery} />
      <Section title="Good fits this week" />
      <div className="list">{ideas.slice(0, 3).map(row)}</div>
      <Section title="Your own" />
      <div className="list">
        <button
          type="button"
          className="row"
          onClick={() => {
            onClose();
            g.push({ t: 'build', week, who });
          }}
        >
          <span className="fig accent">
            <PencilLine size={22} />
          </span>
          <span className="main">
            <span className="title" style={{ display: 'block' }}>
              Build a custom day
            </span>
            <span className="sub" style={{ display: 'block' }}>
              Pick the exercises yourself
            </span>
          </span>
          <ChevronRight size={20} className="chev" aria-hidden="true" />
        </button>
        {saved.map((w) => (
          <button key={w.id} type="button" className="row" onClick={() => add((s) => A.addSaved(s, week, w, who, every), w.title)}>
            <span className="fig">
              <MiniFigure figure={figure} muscles={[...musclesOf(w.items.flatMap((it) => Object.values(it.ids).map((id) => all[id]))).primary]} />
            </span>
            <span className="main">
              <span className="title clip" style={{ display: 'block' }}>
                {w.title}
              </span>
              <span className="sub" style={{ display: 'block' }}>
                {w.items.length} {w.items.length === 1 ? 'exercise' : 'exercises'}
              </span>
            </span>
            <Plus size={20} className="chev" aria-hidden="true" />
          </button>
        ))}
      </div>
      <Section title="More" />
      <div className="list">{ideas.slice(3).map(row)}</div>
    </Sheet>
  );
};

/** Put together a day from the exercise library. */
export const BuildPage: React.FC<{ week: string; who: Who }> = ({ week, who: first }) => {
  const g = useGym();
  const { all } = g;
  const [title, setTitle] = useState('');
  const [who, setWho] = useState<Who>(first);
  const [items, setItems] = useState<Omit<PlannedItem, 'seed'>[]>([]);
  const [keep, setKeep] = useState(false);
  const [every, setEvery] = useState(false);
  const [adding, setAdding] = useState(false);

  const save = () => {
    const name = title.trim() || 'Custom day';
    const mine = items.map((it, i) => ({ ...A.itemFor(all, Object.values(it.ids)[0]!, (i + 1) * 10, who, it) }));
    let dayId = '';
    g.act((s) => {
      const saved: SavedWorkout = { id: A.newId('sv'), title: name, items: mine };
      const base = keep || every ? A.saveWorkout(s, saved) : s;
      const r = every ? A.addSaved(base, week, saved, who, true) : A.addCustom(base, week, name, mine, who);
      dayId = r.dayId;
      return r.state;
    });
    g.replace({ t: 'day', week, day: dayId });
    g.toast(every ? `${name} added every week` : `${name} added`);
  };

  return (
    <Page title="Custom day" onBack={g.back}>
      <div className="block" style={{ display: 'grid', gap: 12, paddingTop: 4 }}>
        <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name, like Shoulders and abs" aria-label="Name" maxLength={40} autoComplete="off" />
        <WhoPick value={who} onChange={setWho} />
      </div>
      <Section title="Exercises" />
      <div className="list inset">
        {items.map((it) => {
          const ex = all[Object.values(it.ids)[0]!];
          return (
            <div key={it.k} className="row end-icon">
              <Thumb exercise={ex} />
              <span className="main">
                <span className="title" style={{ display: 'block' }}>
                  {ex?.name}
                </span>
                <span className="sub num" style={{ display: 'block' }}>
                  {repsLabel(it, ex)}
                  {ex?.type.endsWith('reps') && !ex.eachSide ? ' reps' : ''}
                </span>
              </span>
              <Stepper value={String(it.sets)} label="sets" onStep={(d) => setItems(items.map((x) => (x.k === it.k ? { ...x, sets: Math.min(10, Math.max(1, x.sets + d)) } : x)))} />
              <button type="button" className="icon quiet" onClick={() => setItems(items.filter((x) => x.k !== it.k))} aria-label={`Remove ${ex?.name}`}>
                <X size={18} />
              </button>
            </div>
          );
        })}
        <button type="button" className="row" onClick={() => setAdding(true)}>
          <span className="icon accent">
            <Plus size={24} />
          </span>
          <span className="main title accent">Add exercises</span>
        </button>
      </div>
      <div className="list" style={{ marginTop: 16, borderTop: '1px solid var(--line)' }}>
        <SwitchRow title="Save it to use again" on={keep || every} onChange={setKeep} />
        <SwitchRow title="Repeat every week" on={every} onChange={setEvery} />
      </div>
      <div className="block" style={{ paddingTop: 16 }}>
        <button type="button" className="btn primary wide" disabled={!items.length} onClick={save}>
          Add for {whoLabel(who, g.state.profiles)}
        </button>
      </div>
      {adding && (
        <ExercisePicker
          title="Add exercises"
          multiple
          onClose={() => setAdding(false)}
          onPick={(ids) => {
            setItems([...items, ...ids.map((id, i) => A.itemFor(all, id, (items.length + i + 1) * 10, 'both'))]);
            setAdding(false);
          }}
        />
      )}
    </Page>
  );
};
