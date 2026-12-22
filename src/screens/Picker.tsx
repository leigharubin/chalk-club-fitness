import { ChevronDown, Check, Plus, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { EQUIPMENT_FILTERS, EQUIPMENT_LABEL, GYM_EQUIPMENT } from '../data/equipment';
import { GROUP_LABEL, GROUPS, MUSCLE_GROUP, MUSCLE_LABEL, type Muscle, type MuscleGroup } from '../data/muscles';
import { useGym } from '../gym';
import { historyIndex } from '../lib/coach';
import { alternatives } from '../lib/plan';
import { newId, saveExercise } from '../lib/actions';
import type { Exercise, LoggingType, PlannedDay, PlannedItem, ProfileId } from '../types';
import { Section, Sheet, Thumb } from '../ui/bits';

/** What you hold or sit on. The name says it best, as in "Hip Thrust (Barbell)", wherever in the gym it is done. */
export function equipmentOf(ex: Exercise): string {
  const named = /\(([^)]+)\)$/.exec(ex.name)?.[1].toLowerCase();
  const hit = EQUIPMENT_FILTERS.find((f) => f.toLowerCase() === named);
  if (hit) return hit;
  return ex.id === 'pull-up' || ex.id === 'hanging-leg-raise' || ex.id === 'bench-dip' ? 'Floor' : (EQUIPMENT_LABEL[ex.equipmentId] ?? 'Other');
}

/** "Upper back, lats" */
export const muscleNames = (list: Muscle[]): string => list.map((m, i) => (i ? MUSCLE_LABEL[m].toLowerCase() : MUSCLE_LABEL[m])).join(', ');

export const musclesLine = (ex: Exercise): string => muscleNames(ex.primary);

export const SearchField: React.FC<{ value: string; onChange: (v: string) => void; autoFocus?: boolean }> = ({ value, onChange, autoFocus }) => (
  <div className="search">
    <Search size={20} />
    <input type="search" className="field" placeholder="Search exercises" aria-label="Search exercises" value={value} onChange={(e) => onChange(e.target.value)} autoFocus={autoFocus} enterKeyHint="search" autoComplete="off" />
    {value && (
      <button type="button" className="icon" onClick={() => onChange('')} aria-label="Clear search">
        <X size={18} />
      </button>
    )}
  </div>
);

export function useLibrary(): {
  query: string;
  setQuery: (q: string) => void;
  filters: React.ReactNode;
  list: Exercise[];
  filtered: boolean;
} {
  const { all } = useGym();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const [equipment, setEquipment] = useState('');
  const list = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return Object.values(all)
      .filter((e) => !muscle || e.primary.some((m) => MUSCLE_GROUP[m] === muscle))
      .filter((e) => !equipment || equipmentOf(e) === equipment)
      .filter((e) => {
        if (!words.length) return true;
        const text = `${e.name} ${e.primary.map((m) => `${MUSCLE_LABEL[m]} ${GROUP_LABEL[MUSCLE_GROUP[m]]}`).join(' ')} ${equipmentOf(e)}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [all, query, muscle, equipment]);
  const filters = (
    <div className="block pair" style={{ paddingTop: 8, paddingBottom: 8 }}>
      <Pick label="Muscle" value={muscle} onChange={(v) => setMuscle(v as MuscleGroup | '')} options={[['', 'All muscles'], ...GROUPS.map((x) => [x, GROUP_LABEL[x]] as [string, string])]} />
      <Pick label="Equipment" value={equipment} onChange={setEquipment} options={[['', 'All equipment'], ...EQUIPMENT_FILTERS.map((x) => [x, x] as [string, string])]} />
    </div>
  );
  return { query, setQuery, filters, list, filtered: Boolean(query || muscle || equipment) };
}

export const Pick: React.FC<{ label: string; value: string; options: [string, string][]; onChange: (v: string) => void }> = ({ label, value, options, onChange }) => (
  <span className="pick">
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
    <ChevronDown size={18} />
  </span>
);

/** Exercises this person did most recently. */
export function useRecent(pid: ProfileId, max: number): Exercise[] {
  const { state, all } = useGym();
  return useMemo(
    () =>
      [...historyIndex(state.history)[pid]]
        .map(([id, logs]) => [all[id], logs[0].date] as const)
        .filter(([e]) => e)
        .sort((a, b) => (a[1] < b[1] ? 1 : -1))
        .slice(0, max)
        .map(([e]) => e),
    [state.history, all, pid, max]
  );
}

export const ExerciseRow: React.FC<{ ex: Exercise; picked?: boolean; onClick: () => void; right?: React.ReactNode }> = ({ ex, picked, onClick, right }) => (
  <button type="button" className="row" onClick={onClick} aria-pressed={picked}>
    <Thumb exercise={ex} />
    <span className="main">
      <span className="title" style={{ display: 'block' }}>
        {ex.name}
      </span>
      <span className="sub" style={{ display: 'block' }}>
        {musclesLine(ex)}
      </span>
    </span>
    {right}
    {picked && (
      <span className="mark done" aria-hidden="true">
        <Check size={14} strokeWidth={3} />
      </span>
    )}
  </button>
);

/** Choose exercises from the library: one (swap) or several (add). */
export const ExercisePicker: React.FC<{
  title: string;
  multiple?: boolean;
  swap?: { day: PlannedDay; week: string; item: PlannedItem; pid: ProfileId };
  top?: React.ReactNode;
  onClose: () => void;
  onPick: (ids: string[]) => void;
}> = ({ title, multiple, swap, top, onClose, onPick }) => {
  const g = useGym();
  const lib = useLibrary();
  const [picked, setPicked] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const recent = useRecent(g.me, 8);
  const ideas = useMemo(() => (swap ? alternatives(g.state, swap.week, swap.day, swap.item, swap.pid).slice(0, 8) : []), [g.state, swap]);
  const choose = (id: string) => {
    if (!multiple) return onPick([id]);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const suggested = swap ? ideas : recent;
  return (
    <>
      <Sheet
        title={title}
        onClose={onClose}
        tall
        footer={
          multiple && picked.length > 0 ? (
            <button type="button" className="btn primary wide" onClick={() => onPick(picked)}>
              Add {picked.length} {picked.length === 1 ? 'exercise' : 'exercises'}
            </button>
          ) : undefined
        }
      >
        {top}
        <div className="block">
          <SearchField value={lib.query} onChange={lib.setQuery} />
        </div>
        {lib.filters}
        {!lib.filtered && suggested.length > 0 && (
          <>
            <Section title={swap ? 'Good replacements' : 'Recent'} />
            <div className="list inset">
              {suggested.map((ex) => (
                <ExerciseRow key={ex.id} ex={ex} picked={picked.includes(ex.id)} onClick={() => choose(ex.id)} />
              ))}
            </div>
            <Section title="All exercises" />
          </>
        )}
        <div className="list inset">
          {lib.list.map((ex) => (
            <ExerciseRow key={ex.id} ex={ex} picked={picked.includes(ex.id)} onClick={() => choose(ex.id)} />
          ))}
        </div>
        {!lib.list.length && <p className="empty">Nothing matches. Try another word, or create it.</p>}
        <div className="block" style={{ paddingTop: 12 }}>
          <button type="button" className="link" onClick={() => setCreating(true)}>
            <Plus size={20} /> Create an exercise
          </button>
        </div>
      </Sheet>
      {creating && (
        <CreateExercise
          name={lib.query}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            choose(id);
          }}
        />
      )}
    </>
  );
};

const TYPE_LABEL: [LoggingType, string][] = [
  ['weight_reps', 'Weight and reps'],
  ['bodyweight_reps', 'Reps only'],
  ['time', 'Time'],
  ['weight_time', 'Weight and time'],
  ['cardio_steady', 'Cardio minutes'],
];

export const CreateExercise: React.FC<{ name?: string; onClose: () => void; onCreated: (id: string) => void }> = ({ name = '', onClose, onCreated }) => {
  const g = useGym();
  const [title, setTitle] = useState(name);
  const [muscle, setMuscle] = useState<Muscle>('chest');
  const [equipment, setEquipment] = useState('dumbbells');
  const [type, setType] = useState<LoggingType>('weight_reps');
  const [weights, setWeights] = useState<Record<ProfileId, string>>({ leighton: '', kini: '' });
  const weighted = type === 'weight_reps' || type === 'weight_time';
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const id = newId('c-');
    const ex: Exercise = {
      id,
      name: title.trim(),
      equipmentId: equipment,
      primary: [muscle],
      secondary: [],
      type,
      rest: type === 'cardio_steady' ? 0 : 75,
      inc: equipment === 'dumbbells' ? 2.5 : weighted ? 5 : 0,
      start: { leighton: Number(weights.leighton) || 0, kini: Number(weights.kini) || 0 },
      cues: [],
      isCustom: true,
    };
    if (equipment === 'dumbbells') ex.pair = true;
    g.act((s) => saveExercise(s, ex));
    onCreated(id);
  };
  return (
    <Sheet title="Create an exercise" onClose={onClose}>
      <form className="block" onSubmit={save}>
        <label className="label" htmlFor="ce-name" style={{ paddingTop: 0 }}>
          Name
        </label>
        <input id="ce-name" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Landmine Press" autoFocus />
        <span className="label">Main muscle</span>
        <Pick label="Main muscle" value={muscle} onChange={(v) => setMuscle(v as Muscle)} options={Object.entries(MUSCLE_LABEL)} />
        <span className="label">Equipment</span>
        <Pick label="Equipment" value={equipment} onChange={setEquipment} options={GYM_EQUIPMENT.map((e) => [e.id, e.name])} />
        <span className="label">What you log</span>
        <Pick label="What you log" value={type} onChange={(v) => setType(v as LoggingType)} options={TYPE_LABEL} />
        {weighted && (
          <>
            <span className="label">Starting weight, lb</span>
            <div className="pair">
              {(['leighton', 'kini'] as const).map((p) => (
                <input
                  key={p}
                  className="field"
                  inputMode="decimal"
                  aria-label={`${g.state.profiles[p].name}'s starting weight`}
                  placeholder={g.state.profiles[p].name}
                  value={weights[p]}
                  onChange={(e) => setWeights((w) => ({ ...w, [p]: e.target.value.replace(/[^\d.]/g, '') }))}
                />
              ))}
            </div>
          </>
        )}
        <button type="submit" className="btn primary wide" style={{ marginTop: 20 }} disabled={!title.trim()}>
          Save exercise
        </button>
      </form>
    </Sheet>
  );
};
