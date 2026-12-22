import { Cloud, CloudOff, Lock, RefreshCw } from 'lucide-react';
import React, { useState } from 'react';
import { useGym } from '../gym';
import { ago } from '../lib/dates';
import type { Peer, SyncStatus } from '../lib/sync/engine';
import { BUILD, isNewer } from '../lib/update';
import { partnerOf, type ProfileId } from '../types';
import { Row, Sheet, useNow } from '../ui/bits';

/** The other phones signed in as someone, most recently seen first. */
const phonesOf = (status: SyncStatus, who: ProfileId): Peer[] => status.peers.filter((p) => p.who === who).sort((a, b) => b.seen - a.seen);

/** Someone's own phone has the app open right now. Phones check in every 45 seconds. */
export const isHere = (status: SyncStatus, who: ProfileId, now: number): boolean => phonesOf(status, who).some((p) => !p.away && now - p.seen < 100_000);

/** Someone has used their own phone recently, so they are probably logging for themselves. */
export const usesOwnPhone = (status: SyncStatus, who: ProfileId, now: number): boolean => phonesOf(status, who).some((p) => now - p.seen < 90 * 60_000);

const changes = (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`;

export function syncText(status: SyncStatus): { short: string; long: string } {
  const waiting = status.pending ? ` ${changes(status.pending)} saved on this phone will send by ${status.pending === 1 ? 'itself' : 'themselves'}.` : '';
  switch (status.kind) {
    case 'live':
      return { short: 'Live', long: 'Live. Anything either of you changes shows up on both phones right away.' };
    case 'connecting':
      return { short: 'Catching up', long: `Catching up with the other phone.${waiting}` };
    case 'offline':
      return { short: status.pending ? `Offline, ${status.pending} to send` : 'Offline', long: `No connection. Keep going, everything is saved here.${waiting}` };
    case 'denied':
      return { short: 'Locked out', long: 'The password was changed. Lock this phone and unlock it with the new one.' };
    case 'error':
      return { short: 'Not syncing', long: status.message ?? `Something went wrong. It keeps trying.${waiting}` };
    default:
      return { short: 'Off', long: 'Sync is off on this phone.' };
  }
}

/** Quiet while everything works, words when it does not. */
export const SyncButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { sync } = useGym();
  const { short } = syncText(sync.status);
  const live = sync.status.kind === 'live';
  const wait = sync.status.kind === 'connecting';
  return (
    <button type="button" className={live ? 'icon quiet' : 'link'} style={live ? undefined : { color: wait ? 'var(--text-2)' : 'var(--bad)', fontSize: 14 }} onClick={onClick} aria-label={`Sync: ${short}`}>
      {live ? <Cloud size={22} /> : wait ? <RefreshCw size={16} /> : <CloudOff size={18} />}
      {!live && short}
    </button>
  );
};

/** "Dec 22, 3:45 PM" from a build id */
export function buildName(build: string): string {
  const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/.exec(build);
  if (!m) return build || 'unknown';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])));
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const SyncSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const g = useGym();
  const { status, refresh, lock } = g.sync;
  const now = useNow(5000);
  const partner = partnerOf(g.me);
  const name = g.state.profiles[partner].name;
  const phone = phonesOf(status, partner)[0];
  const [sure, setSure] = useState(false);
  return (
    <Sheet title="Sync" onClose={onClose}>
      <p className="block sub" role="status">
        {syncText(status).long}
      </p>
      <div className="list" style={{ marginTop: 12 }}>
        <Row plain title="Last update" right={<span>{status.syncedAt ? ago(status.syncedAt, now) : 'Not yet'}</span>} />
        <Row
          plain
          title={`${name}'s phone`}
          sub={phone ? (isNewer(BUILD, phone.build) || !phone.build ? 'On an older version. It updates when it is next opened.' : undefined) : `Shows up here once ${name} opens this version.`}
          right={phone && <span>{isHere(status, partner, now) ? 'Open now' : ago(phone.seen, now)}</span>}
        />
        <Row plain title="This version" right={<span>{BUILD === 'dev' ? 'Development' : buildName(BUILD)}</span>} />
        {g.update && <Row title="New version ready" sub="Installs after your workout, or right now" right={<span className="accent strong">Restart</span>} onClick={g.update} />}
      </div>
      <div className="block" style={{ paddingTop: 16, display: 'grid', gap: 8 }}>
        <button type="button" className="btn wide" onClick={refresh}>
          <RefreshCw size={18} /> Check for changes now
        </button>
        <button type="button" className="btn wide bad" onClick={() => (sure ? lock() : setSure(true))}>
          <Lock size={18} /> {sure ? 'Tap again to lock' : 'Lock this phone'}
        </button>
      </div>
    </Sheet>
  );
};
