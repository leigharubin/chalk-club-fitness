import { Check } from 'lucide-react';
import React from 'react';
import { useGym } from '../gym';
import { PROFILE_IDS, type AppState, type ProfileId } from '../types';
import { Mark, Row, Sheet } from '../ui/bits';

/** Change whose phone this is. */
export const WhoSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const g = useGym();
  return (
    <Sheet title="Whose phone is this?" onClose={onClose}>
      <div className="list">
        {PROFILE_IDS.map((p) => (
          <Row
            key={p}
            left={<Mark profile={g.state.profiles[p]} big />}
            title={g.state.profiles[p].name}
            right={p === g.me ? <Check size={20} className="accent" aria-label="Current" /> : undefined}
            onClick={() => {
              g.act((s) => ({ ...s, activeProfile: p }));
              onClose();
            }}
          />
        ))}
      </div>
      <p className="block sub" style={{ paddingTop: 12 }}>
        This only changes this phone.
      </p>
    </Sheet>
  );
};

/** Asked once, the first time a phone is unlocked. */
export const WhoScreen: React.FC<{ state: AppState; onPick: (p: ProfileId) => void }> = ({ state, onPick }) => (
  <main className="lock">
    <h1 className="h1">Whose phone is this?</h1>
    <p className="sub" style={{ margin: '8px 0 24px' }}>
      Your sets and colors show first here. You can change it later.
    </p>
    <div style={{ display: 'grid', gap: 12 }}>
      {PROFILE_IDS.map((p) => (
        <button key={p} type="button" className="btn primary wide" data-accent={state.profiles[p].accent} onClick={() => onPick(p)}>
          {state.profiles[p].name}
        </button>
      ))}
    </div>
  </main>
);
