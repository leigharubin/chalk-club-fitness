import React from 'react';
import { useGym } from '../gym';
import { clock } from '../lib/dates';
import { useNow } from './bits';

/** The countdown docked under the sets: a rest, a timed set, or the moment a rest is over. */
export const RestBar: React.FC<{ slim?: boolean }> = ({ slim }) => {
  const { rest, setRest, endHold } = useGym();
  const now = useNow(250, Boolean(rest && !rest.over));
  if (!rest) return null;
  const cls = `rest${slim ? ' slim' : ''}`;
  if (rest.over) {
    return (
      <div className={`${cls} over`} role="status">
        <span className="h2">Rest is over</span>
        <button type="button" className="btn" onClick={() => setRest(null)}>
          OK
        </button>
      </div>
    );
  }
  const left = Math.max(0, rest.endsAt - now) / 1000;
  const track = (
    <div className="track" aria-hidden="true">
      <div style={{ transform: `scaleX(${Math.min(1, left / rest.total)})` }} />
    </div>
  );
  if (rest.hold) {
    return (
      <div className={`${cls} hold`} role="timer" aria-label={rest.label}>
        {track}
        <button type="button" className="btn" onClick={() => setRest(null)}>
          Cancel
        </button>
        <span className="clock">
          {clock(Math.ceil(left))}
          <span className="sub">{rest.label}</span>
        </span>
        <button type="button" className="btn primary" onClick={endHold}>
          Done
        </button>
      </div>
    );
  }
  const shift = (s: number) => {
    const endsAt = rest.endsAt + s * 1000;
    setRest(endsAt <= Date.now() ? null : { ...rest, endsAt, total: Math.max(rest.total, (endsAt - Date.now()) / 1000) });
  };
  return (
    <div className={cls} role="timer" aria-label={`Rest after ${rest.label}`}>
      {track}
      <button type="button" className="btn" onClick={() => shift(-15)} aria-label="15 seconds less">
        -15
      </button>
      <span className="clock">{clock(Math.ceil(left))}</span>
      <button type="button" className="btn" onClick={() => shift(15)} aria-label="15 seconds more">
        +15
      </button>
      <button type="button" className="btn primary" onClick={() => setRest(null)}>
        Skip
      </button>
    </div>
  );
};
