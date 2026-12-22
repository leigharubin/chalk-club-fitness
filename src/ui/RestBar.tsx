import React from 'react';
import { useGym } from '../gym';
import { clock } from '../lib/dates';
import type { Timer } from '../lib/timer';
import type { ProfileId } from '../types';
import { PersonDot, useNow } from './bits';

/** The countdowns docked under the sets: one per person, for rests and timed holds. */
export const RestBar: React.FC<{
  pid: ProfileId;
  people: ProfileId[];
  slim?: boolean;
  onSwitch?: (p: ProfileId) => void;
}> = ({ pid, people, slim, onSwitch }) => {
  const { state, timers, setTimer, endHold } = useGym();
  const mine = timers[pid];
  const otherPid = people.find((p) => p !== pid);
  const theirs = otherPid ? timers[otherPid] : null;
  const ticking = Boolean((mine && !mine.over) || (theirs && !theirs.over));
  const now = useNow(250, ticking);
  if (!mine && !theirs) return null;

  const named = people.length > 1;
  const primaryPid = mine ? pid : otherPid!;
  const primary = (mine ?? theirs)!;
  const companionPid = mine && theirs && otherPid ? otherPid : null;
  const companion = companionPid ? theirs! : null;

  return (
    <>
      {companion && companionPid && (
        <CompanionStrip
          pid={companionPid}
          timer={companion}
          now={now}
          accent={state.profiles[companionPid].accent}
          name={state.profiles[companionPid].name}
          onSwitch={onSwitch}
          onDismiss={() => setTimer(companionPid, null)}
          onEndHold={() => endHold(companionPid)}
        />
      )}
      <PrimaryBar
        timer={primary}
        now={now}
        accent={state.profiles[primaryPid].accent}
        name={named ? state.profiles[primaryPid].name : undefined}
        slim={slim}
        onChange={(next) => setTimer(primaryPid, next)}
        onEndHold={() => endHold(primaryPid)}
      />
    </>
  );
};

const CompanionStrip: React.FC<{
  pid: ProfileId;
  timer: Timer;
  now: number;
  accent: string;
  name: string;
  onSwitch?: (p: ProfileId) => void;
  onDismiss: () => void;
  onEndHold: () => void;
}> = ({ pid, timer, now, accent, name, onSwitch, onDismiss, onEndHold }) => {
  const { state } = useGym();
  if (timer.over) {
    return (
      <div className="rest-other over" data-accent={accent} role="status">
        <button type="button" className="who-go" onClick={() => onSwitch?.(pid)}>
          <span className="clip strong">{name}&apos;s rest is over</span>
        </button>
        <button type="button" className="btn" onClick={onDismiss}>
          OK
        </button>
      </div>
    );
  }
  const left = Math.max(0, timer.endsAt - now) / 1000;
  return (
    <div className="rest-other" data-accent={accent} role="timer" aria-label={`${name}: ${timer.hold ? timer.label : `Rest after ${timer.label}`}`}>
      <div className="track" aria-hidden="true">
        <div style={{ transform: `scaleX(${Math.min(1, left / timer.total)})` }} />
      </div>
      <button type="button" className="who-go" onClick={() => onSwitch?.(pid)} aria-label={`Switch to ${name}`}>
        <PersonDot profile={state.profiles[pid]} />
        <span className="clip strong">{name}</span>
        {timer.hold && <span className="sub clip">{timer.label}</span>}
        <span className="clock num">{clock(Math.ceil(left))}</span>
      </button>
      {timer.hold ? (
        <button type="button" className="btn primary" onClick={onEndHold}>
          Done
        </button>
      ) : (
        <button type="button" className="btn" onClick={onDismiss} aria-label={`Skip ${name}'s rest`}>
          Skip
        </button>
      )}
    </div>
  );
};

const PrimaryBar: React.FC<{
  timer: Timer;
  now: number;
  accent: string;
  name?: string;
  slim?: boolean;
  onChange: (next: Timer | null) => void;
  onEndHold: () => void;
}> = ({ timer, now, accent, name, slim, onChange, onEndHold }) => {
  const cls = `rest${slim ? ' slim' : ''}${name ? ' named' : ''}`;
  if (timer.over) {
    return (
      <div className={`${cls} over`} data-accent={accent} role="status">
        <span className="h2">{name ? `${name}'s rest is over` : 'Rest is over'}</span>
        <button type="button" className="btn" onClick={() => onChange(null)}>
          OK
        </button>
      </div>
    );
  }
  const left = Math.max(0, timer.endsAt - now) / 1000;
  const track = (
    <div className="track" aria-hidden="true">
      <div style={{ transform: `scaleX(${Math.min(1, left / timer.total)})` }} />
    </div>
  );
  if (timer.hold) {
    const sub = name ? `${name}, ${timer.label.toLowerCase()}` : timer.label;
    return (
      <div className={`${cls} hold`} data-accent={accent} role="timer" aria-label={name ? `${name}, ${timer.label}` : timer.label}>
        {track}
        <button type="button" className="btn" onClick={() => onChange(null)}>
          Cancel
        </button>
        <span className="clock">
          {clock(Math.ceil(left))}
          <span className="sub">{sub}</span>
        </span>
        <button type="button" className="btn primary" onClick={onEndHold}>
          Done
        </button>
      </div>
    );
  }
  const shift = (s: number) => {
    const endsAt = timer.endsAt + s * 1000;
    onChange(endsAt <= Date.now() ? null : { ...timer, endsAt, total: Math.max(timer.total, (endsAt - Date.now()) / 1000) });
  };
  return (
    <div className={cls} data-accent={accent} role="timer" aria-label={name ? `${name}'s rest after ${timer.label}` : `Rest after ${timer.label}`}>
      {track}
      <button type="button" className="btn" onClick={() => shift(-15)} aria-label="15 seconds less">
        -15
      </button>
      <span className="clock">
        {clock(Math.ceil(left))}
        {name && <span className="sub">{name}</span>}
      </span>
      <button type="button" className="btn" onClick={() => shift(15)} aria-label="15 seconds more">
        +15
      </button>
      <button type="button" className="btn primary" onClick={() => onChange(null)}>
        Skip
      </button>
    </div>
  );
};
