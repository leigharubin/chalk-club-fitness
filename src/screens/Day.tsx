import { ArrowDown, ArrowUp, ChevronDown, EllipsisVertical, Link2, Link2Off, ListOrdered, Plus, Repeat2, Shuffle, Timer, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { dayDef, isCore, type GuideStep } from '../data/days';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { repsLabel } from '../lib/coach';
import { duration } from '../lib/dates';
import { dayItems, estimateMinutes, groupLabel, itemsFor, setCounts } from '../lib/plan';
import { partnerOf, type PlannedDay, type PlannedItem, type ProfileId, type Who } from '../types';
import { Page, Row, Section, Segmented, Sheet, Stepper, Thumb, whoLabel } from '../ui/bits';
import { BodyMap } from '../ui/Figure';
import { ExercisePicker } from './Picker';
import { dayMuscles, dayState } from './Plan';

/** One planned day: look it over, change it, start it. */
export const DayPage: React.FC<{ week: string; dayId: string }> = ({ week, dayId }) => {
  const g = useGym();
  const { state, all, me } = g;
  const day = state.weeks[week]?.days[dayId];
  const [menu, setMenu] = useState(false);
  const [item, setItem] = useState<string | null>(null);
  const [swap, setSwap] = useState<string | null>(null);
  const [adding, setAdding] = useState<Who | null>(null);
  const [today] = useState(() => new Date());

  if (!day) {
    return (
      <Page title="Workout" onBack={g.back}>
        <p className="empty">This day was removed from the plan.</p>
      </Page>
    );
  }
  const pid: ProfileId = day.who === 'both' ? me : day.who;
  const def = dayDef(day.kind);
  const items = dayItems(day);
  const counts = setCounts(day, pid, today, state.settings.weekdaySets);
  const sets = [...counts.values()].reduce((a, b) => a + b, 0);
  const status = dayState(state, week, day, me);
  const past = week < g.week && status !== 'active';
  const start = () => {
    g.act((s) => A.beginWorkout(s, week, dayId, pid));
    g.replace({ t: 'workout', week, day: dayId, who: pid });
  };

  return (
    <Page
      title={day.title}
      large
      onBack={g.back}
      right={
        past ? undefined : (
          <button type="button" className="icon" onClick={() => setMenu(true)} aria-label="Day options">
            <EllipsisVertical size={22} />
          </button>
        )
      }
    >
      <div className="next">
        <div className="words">
          <h1 className={`name${day.title.length > 9 ? ' long' : ''}`}>{day.title}</h1>
          <p className="sub">{def?.muscles ?? `For ${whoLabel(day.who, state.profiles)}`}</p>
          <p className="sub num">
            {itemsFor(day, pid).length} exercises, {sets} sets, ~{duration(estimateMinutes(day, pid, counts, all))}
          </p>
          {day.who !== 'both' && def && <p className="sub">{state.profiles[day.who].name} only</p>}
        </div>
        <div className="figs">
          <BodyMap figure={state.profiles[pid].figure} primary={dayMuscles(day, pid, all)} />
        </div>
      </div>
      {past ? (
        <p className="block sub">Not done that week.</p>
      ) : (
        <div className="block pair">
          <button type="button" className="btn primary" onClick={start} disabled={!items.length}>
            {status === 'active' ? 'Continue workout' : status === 'done' ? 'Do it again' : 'Start workout'}
          </button>
          {day.kind !== 'custom' && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                const before = state;
                g.act((s) => A.shuffleDay(s, week, dayId));
                g.toast('New exercises', { action: { label: 'Undo', run: () => g.act((s) => A.undoDay(s, before, week, dayId)) } });
              }}
            >
              <Shuffle size={18} /> Shuffle
            </button>
          )}
        </div>
      )}

      <Section title="Exercises" />
      <div className="list inset">
        {items.map((it, i) => (
          <DayItem
            key={it.k}
            it={it}
            pid={pid}
            sets={it.ids[pid] ? (counts.get(it.k) ?? it.sets) : it.sets}
            group={groupLabel(items, it)?.text}
            joined={Boolean(it.ss && items[i + 1]?.ss === it.ss)}
            onOpen={(id) => g.push({ t: 'exercise', id })}
            onMenu={past ? undefined : () => setItem(it.k)}
          />
        ))}
        {!past && (
          <button type="button" className="row" onClick={() => setAdding(day.who)}>
            <span className="icon accent">
              <Plus size={24} />
            </span>
            <span className="main title accent">Add exercise</span>
          </button>
        )}
      </div>

      {def && def.warmup.length > 0 && <Guide title="Warm up" steps={def.warmup} />}
      {def && def.cooldown.length > 0 && <Guide title="Cool down" steps={def.cooldown} />}

      {menu && <DayMenu day={day} week={week} onClose={() => setMenu(false)} />}
      {item && (
        <ItemMenu
          day={day}
          week={week}
          k={item}
          pid={pid}
          onClose={() => setItem(null)}
          onSwap={() => {
            setSwap(item);
            setItem(null);
          }}
        />
      )}
      {swap && <SwapSheet day={day} week={week} k={swap} pid={pid} onClose={() => setSwap(null)} />}
      {adding && (
        <ExercisePicker
          title="Add exercises"
          multiple
          top={
            day.who === 'both' && (
              <div className="block" style={{ paddingBottom: 12 }}>
                <Segmented
                  label="Add for"
                  value={adding}
                  options={[
                    { id: 'both' as Who, label: 'For both' },
                    { id: me as Who, label: `Just ${state.profiles[me].name}` },
                  ]}
                  onChange={setAdding}
                />
              </div>
            )
          }
          onClose={() => setAdding(null)}
          onPick={(ids) => {
            g.act((s) => ids.reduce((acc, id) => A.addExercise(acc, week, dayId, id, adding), s));
            setAdding(null);
          }}
        />
      )}
    </Page>
  );
};

const DayItem: React.FC<{ it: PlannedItem; pid: ProfileId; sets: number; group?: string; joined: boolean; onOpen: (id: string) => void; onMenu?: () => void }> = ({ it, pid, sets, group, joined, onOpen, onMenu }) => {
  const { state, all } = useGym();
  const other = partnerOf(pid);
  const mine = it.ids[pid];
  const theirs = it.ids[other];
  const ex = all[(mine ?? theirs)!];
  const note = !mine ? `${state.profiles[other].name} only` : theirs && theirs !== mine ? `${state.profiles[other].name}: ${all[theirs]?.name}` : null;
  return (
    <div className="row end-icon">
      <button type="button" onClick={() => ex && onOpen(ex.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, minHeight: 44 }}>
        <Thumb exercise={ex} />
        <span className="main">
          <span className="title" style={{ display: 'block' }}>
            {ex?.name ?? 'Exercise'}
          </span>
          <span className="sub num" style={{ display: 'block' }}>
            {ex?.type.startsWith('cardio') ? repsLabel(it, ex) : `${sets} × ${repsLabel(it, ex)}`}
          </span>
          {group && (
            <span className="small" style={{ display: 'block', color: 'var(--drop)' }}>
              {group}
            </span>
          )}
          {note && (
            <span className="sub" style={{ display: 'block' }}>
              {note}
            </span>
          )}
        </span>
      </button>
      {joined && <Link2 size={16} style={{ color: 'var(--drop)' }} aria-hidden="true" />}
      {onMenu && (
        <button type="button" className="icon quiet" onClick={onMenu} aria-label={`Options for ${ex?.name}`}>
          <EllipsisVertical size={20} />
        </button>
      )}
    </div>
  );
};

export const Guide: React.FC<{ title: string; steps: GuideStep[]; open?: boolean }> = ({ title, steps, open }) => (
  <details className="guide" open={open}>
    <summary className="row">
      <span className="main title">{title}</span>
      <span className="end small">
        {steps.length} moves
        <ChevronDown size={20} className="chev" aria-hidden="true" />
      </span>
    </summary>
    <ul className="steps" style={{ paddingBottom: 12 }}>
      {steps.map((s) => (
        <li key={s.title}>
          <span>
            <span className="strong">{s.title}</span>
            <span className="sub" style={{ display: 'block' }}>
              {s.cue}
            </span>
          </span>
          <span className="time">{s.time}</span>
        </li>
      ))}
    </ul>
  </details>
);

const DayMenu: React.FC<{ day: PlannedDay; week: string; onClose: () => void }> = ({ day, week, onClose }) => {
  const g = useGym();
  const run = (fn: Parameters<typeof g.act>[0], after?: () => void) => () => {
    g.act(fn);
    onClose();
    after?.();
  };
  const core = isCore(day.kind);
  const other = partnerOf(g.me);
  const theirs = A.hasSets(g.state, week, day.id, other) ? g.state.profiles[other].name : null;
  return (
    <Sheet title={day.title} onClose={onClose}>
      <div className="list">
        <Row plain left={<ArrowUp size={20} />} title="Move earlier in the week" onClick={run((s) => A.moveDay(s, week, day.id, -1))} />
        <Row plain left={<ArrowDown size={20} />} title="Move later in the week" onClick={run((s) => A.moveDay(s, week, day.id, 1))} />
        {day.every && (
          <Row
            plain
            left={<Repeat2 size={20} />}
            title="Stop repeating every week"
            sub="It stays in this week"
            onClick={run((s) => A.stopRepeating(s, day.every!), () => g.toast('It will not repeat next week'))}
          />
        )}
        {!core && (
          <Row
            plain
            tone="bad"
            left={<Trash2 size={20} className="bad" />}
            title="Remove from this week"
            sub={theirs ? `Stays for ${theirs}, who has sets in it` : undefined}
            onClick={() => {
              const before = g.state;
              g.act((s) => A.removeDay(s, week, day.id, g.me));
              onClose();
              g.back();
              g.toast(`${day.title} removed`, { action: { label: 'Undo', run: () => g.act((s) => A.undoDay(s, before, week, day.id)) } });
            }}
          />
        )}
      </div>
      {core && <p className="block sub" style={{ paddingTop: 8 }}>Push, pull and legs are part of every week. Shuffle or swap to change what is in them.</p>}
    </Sheet>
  );
};

/** Things you can do with one exercise in a day. While training, `extra` holds the workout-only choices. */
export const ItemMenu: React.FC<{
  day: PlannedDay;
  week: string;
  k: string;
  pid: ProfileId;
  onClose: () => void;
  onSwap: () => void;
  extra?: React.ReactNode;
}> = ({ day, week, k, pid, onClose, onSwap, extra }) => {
  const g = useGym();
  const { state, all } = g;
  const it = day.items[k];
  if (!it) return null;
  const id = it.ids[pid] ?? Object.values(it.ids)[0]!;
  const ex = all[id];
  const list = itemsFor(day, pid);
  const at = list.findIndex((x) => x.k === k);
  const shared = Boolean(it.ids.leighton && it.ids.kini);
  const pref = state.profiles[pid].exercisePreferences[id];
  const run = (fn: Parameters<typeof g.act>[0]) => () => {
    g.act(fn);
    onClose();
  };
  const remove = (who: Who) => () => {
    const before = state;
    g.act((s) => A.removeExercise(s, week, day.id, k, who, pid));
    onClose();
    g.toast(`${ex?.name} removed`, { action: { label: 'Undo', run: () => g.act((s) => A.undoDay(s, before, week, day.id, k)) } });
  };
  return (
    <Sheet title={ex?.name ?? 'Exercise'} onClose={onClose}>
      <div className="list">
        {extra}
        <Row plain left={<Repeat2 size={20} />} title="Swap exercise" onClick={onSwap} />
        {!extra && (
          <div className="row plain">
            <ListOrdered size={20} />
            <span className="main title">Sets</span>
            <Stepper value={String(it.sets)} label="sets" onStep={(d) => g.act((s) => A.setPlannedSets(s, week, day.id, k, it.sets + d))} />
          </div>
        )}
        <div className="row plain">
          <Timer size={20} />
          <span className="main title">Rest</span>
          <Stepper value={it.rest ? `${Math.floor(it.rest / 60)}:${String(it.rest % 60).padStart(2, '0')}` : 'Off'} label="rest" onStep={(d) => g.act((s) => A.setRest(s, week, day.id, k, Math.max(0, Math.min(600, it.rest + d * 15))))} />
        </div>
        {(it.ss || at < list.length - 1) && (
          <Row
            plain
            left={it.ss ? <Link2Off size={20} /> : <Link2 size={20} />}
            title={it.ss ? 'Take out of superset' : 'Superset with next exercise'}
            onClick={run((s) => A.toggleSuperset(s, week, day.id, k))}
          />
        )}
        {at > 0 && <Row plain left={<ArrowUp size={20} />} title="Move up" onClick={run((s) => A.moveExercise(s, week, day.id, k, -1, pid))} />}
        {at >= 0 && at < list.length - 1 && <Row plain left={<ArrowDown size={20} />} title="Move down" onClick={run((s) => A.moveExercise(s, week, day.id, k, 1, pid))} />}
      </div>
      <div className="block" style={{ paddingTop: 16 }}>
        <p className="sub" style={{ paddingBottom: 8 }}>
          How often should this come up for {state.profiles[pid].name}?
        </p>
        <Segmented
          label="How often"
          value={pref ?? 'normal'}
          options={[
            { id: 'liked', label: 'More' },
            { id: 'normal', label: 'Normal' },
            { id: 'disliked', label: 'Never' },
          ]}
          onChange={(v) => g.act((s) => A.setPreference(s, pid, id, v === 'normal' ? undefined : (v as 'liked' | 'disliked')))}
        />
      </div>
      <div className="list" style={{ marginTop: 16, borderTop: '1px solid var(--line)' }}>
        {shared ? <Row plain tone="bad" title={`Remove for ${state.profiles[pid].name}`} onClick={remove(pid)} /> : <Row plain tone="bad" title="Remove" onClick={remove('both')} />}
        {/* The other person's sets are theirs: once some are checked off, only your own side can go. */}
        {shared && !A.hasSets(state, week, day.id, partnerOf(pid), k) && <Row plain tone="bad" title="Remove for both of you" onClick={remove('both')} />}
      </div>
    </Sheet>
  );
};

export const SwapSheet: React.FC<{ day: PlannedDay; week: string; k: string; pid: ProfileId; onClose: () => void }> = ({ day, week, k, pid, onClose }) => {
  const g = useGym();
  const it = day.items[k];
  const both = Boolean(it?.ids.leighton && it.ids.kini);
  const other = partnerOf(pid);
  const theirs = A.hasSets(g.state, week, day.id, other, k);
  const [who, setWho] = useState<Who>(both && !theirs && it.ids.leighton === it.ids.kini ? 'both' : pid);
  if (!it) return null;
  const from = g.all[it.ids[pid] ?? Object.values(it.ids)[0]!];
  return (
    <ExercisePicker
      title={`Swap ${from?.name ?? 'exercise'}`}
      swap={{ day, week, item: it, pid }}
      top={
        both && theirs ? (
          <p className="block sub" style={{ paddingBottom: 12 }}>
            For {g.state.profiles[pid].name}. {g.state.profiles[other].name} has already done sets of it.
          </p>
        ) : both ? (
          <div className="block" style={{ paddingBottom: 12 }}>
            <Segmented
              label="Swap for"
              value={who}
              options={[
                { id: 'both', label: 'For both' },
                { id: pid, label: `Just ${g.state.profiles[pid].name}` },
              ]}
              onChange={setWho}
            />
          </div>
        ) : undefined
      }
      onClose={onClose}
      onPick={([id]) => {
        const before = g.state;
        const after = g.act((s) => A.swapExercise(s, week, day.id, k, both && !theirs ? who : pid, id, pid));
        onClose();
        g.toast(`Swapped for ${A.nameOf(after, id)}`, { action: { label: 'Undo', run: () => g.act((s) => A.undoDay(s, before, week, day.id, k)) } });
      }}
    />
  );
};
