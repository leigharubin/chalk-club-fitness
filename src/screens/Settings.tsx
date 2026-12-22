import { Check, Download, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { GYM_EQUIPMENT } from '../data/equipment';
import { useGym } from '../gym';
import * as A from '../lib/actions';
import { loadPrefs, savePrefs, type DevicePrefs } from '../lib/device';
import { extraTitle } from '../lib/plan';
import { exportBackup, getDefaultAppState, parseBackup } from '../lib/storage';
import { DEFAULT_SYNC_DB_URL, validateSyncConfig } from '../lib/sync/config';
import { BUILD } from '../lib/update';
import { ACCENTS, partnerOf, type AppState, type ThemeMode } from '../types';
import { Mark, Page, Row, Section, Segmented, Sheet, Stepper, SwitchRow, Thumb, whoLabel } from '../ui/bits';
import { MiniFigure } from '../ui/Figure';
import { buildName, SyncSheet, syncText } from './Sync';
import { WhoSheet } from './Who';

const MIN_SETS = 8;
const MAX_SETS = 30;

type Open = 'who' | 'sync' | 'equipment' | 'often' | 'server' | 'restore' | 'erase' | null;

export const SettingsPage: React.FC = () => {
  const g = useGym();
  const { state, me, all } = g;
  const profile = state.profiles[me];
  const other = state.profiles[partnerOf(me)];
  const [open, setOpen] = useState<Open>(null);
  const [prefs, setPrefs] = useState<DevicePrefs>(loadPrefs);
  const [backup, setBackup] = useState<AppState | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const limit = state.settings.weekdaySets;
  const pref = (patch: Partial<DevicePrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
  };
  const often = Object.entries(profile.exercisePreferences).filter(([id]) => all[id]);
  const recurring = Object.values(state.recurring);
  const saved = Object.values(state.saved);
  const custom = Object.values(state.customExercises);
  const off = state.disabledEquipmentIds.length;

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportBackup(state)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym-club-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const read = async (f: File | undefined) => {
    if (!f) return;
    const next = parseBackup(await f.text());
    if (file.current) file.current.value = '';
    if (!next) return g.toast('That file is not a Gym Club backup');
    setBackup(next);
    setOpen('restore');
  };

  return (
    <Page title="Settings" onBack={g.back}>
      <div className="list">
        <Row left={<Mark profile={profile} big />} title={`${profile.name}'s phone`} chevron onClick={() => setOpen('who')} />
        <div className="row plain">
          <span className="main title">Color</span>
          <span className="swatches" role="group" aria-label="Your color">
            {ACCENTS.map((a) => (
              <button key={a} type="button" data-accent={a} aria-pressed={profile.accent === a} disabled={other.accent === a} aria-label={other.accent === a ? `${a}, taken by ${other.name}` : a} onClick={() => g.act((s) => A.updateProfile(s, me, { accent: a }))}>
                {profile.accent === a && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
          </span>
        </div>
        <div className="row plain">
          <span className="main title">Body figure</span>
          <span className="figures" role="group" aria-label="Body figure">
            {(['a', 'b'] as const).map((f) => (
              <button key={f} type="button" aria-pressed={profile.figure === f} aria-label={`Figure ${f.toUpperCase()}`} onClick={() => g.act((s) => A.updateProfile(s, me, { figure: f }))}>
                <MiniFigure figure={f} muscles={['chest', 'quads', 'biceps']} />
              </button>
            ))}
          </span>
        </div>
      </div>

      <Section title="This phone" />
      <div className="block" style={{ paddingBottom: 8 }}>
        <Segmented
          label="Appearance"
          value={state.theme}
          options={[
            { id: 'dark' as ThemeMode, label: 'Dark' },
            { id: 'light' as ThemeMode, label: 'Light' },
            { id: 'system' as ThemeMode, label: 'Automatic' },
          ]}
          onChange={(theme) => g.act((s) => ({ ...s, theme }))}
        />
      </div>
      <div className="list">
        <SwitchRow title="Start rest timer after each set" on={prefs.autoRest} onChange={(autoRest) => pref({ autoRest })} />
        <SwitchRow title="Sound when rest is over" on={prefs.sound} onChange={(sound) => pref({ sound })} />
        <SwitchRow title="Keep the screen on in a workout" sub="The rest timer needs it on to ring" on={prefs.awake} onChange={(awake) => pref({ awake })} />
      </div>

      <Section title="Plan" />
      <div className="list">
        <div className="row plain">
          <span className="main">
            <span className="title" style={{ display: 'block' }}>
              Weekday set limit
            </span>
            <span className="sub" style={{ display: 'block' }}>
              Keeps Monday to Friday shorter
            </span>
          </span>
          <Stepper
            value={limit ? String(limit) : 'Off'}
            label="sets"
            onStep={(d) =>
              g.act((s) => {
                const cur = s.settings.weekdaySets;
                const next = cur === 0 ? (d < 0 ? MAX_SETS : 0) : cur + d > MAX_SETS ? 0 : Math.max(MIN_SETS, cur + d);
                return A.setWeekdaySets(s, next);
              })
            }
          />
        </div>
        <Row plain title="Equipment" sub={off ? `${off} turned off` : 'Everything in the gym is in use'} chevron onClick={() => setOpen('equipment')} />
        {often.length > 0 && <Row plain title={`How often, for ${profile.name}`} sub={`${often.length} ${often.length === 1 ? 'exercise' : 'exercises'} set to more or never`} chevron onClick={() => setOpen('often')} />}
        {recurring.map((r) => (
          <Row
            key={r.id}
            plain
            title={r.kind === 'custom' ? (state.saved[r.savedId ?? '']?.title ?? 'Custom day') : extraTitle(r.kind)}
            sub={`Every week, for ${whoLabel(r.who, state.profiles)}`}
            right={
              <button type="button" className="link" onClick={() => g.act((s) => A.stopRepeating(s, r.id))}>
                Stop
              </button>
            }
          />
        ))}
      </div>

      {(saved.length > 0 || custom.length > 0) && (
        <>
          <Section title="Yours" />
          <div className="list">
            {saved.map((w) => (
              <Row
                key={w.id}
                plain
                title={w.title}
                sub={`Saved day, ${w.items.length} ${w.items.length === 1 ? 'exercise' : 'exercises'}`}
                right={
                  <button
                    type="button"
                    className="link bad"
                    onClick={() => {
                      const before = g.state.recurring;
                      g.act((s) => A.deleteSaved(s, w.id));
                      g.toast(`${w.title} deleted`, { action: { label: 'Undo', run: () => g.act((s) => ({ ...A.saveWorkout(s, w), recurring: { ...before, ...s.recurring } })) } });
                    }}
                  >
                    Delete
                  </button>
                }
              />
            ))}
            {custom.map((ex) => (
              <Row key={ex.id} plain title={ex.name} sub="Your exercise" chevron onClick={() => g.push({ t: 'exercise', id: ex.id })} />
            ))}
          </div>
        </>
      )}

      <Section title="Sync and backup" />
      <div className="list">
        <Row plain title="Sync" right={<span>{syncText(g.sync.status).short}</span>} chevron onClick={() => setOpen('sync')} />
        <Row plain left={<Download size={20} />} title="Download a backup" onClick={download} />
        <Row plain left={<Upload size={20} />} title="Restore a backup" onClick={() => file.current?.click()} />
        <Row plain title="Sync server" sub={g.sync.config.dbUrl === DEFAULT_SYNC_DB_URL ? 'Standard' : g.sync.config.dbUrl} chevron onClick={() => setOpen('server')} />
        <Row plain tone="bad" title="Erase everything" onClick={() => setOpen('erase')} />
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void read(e.target.files?.[0])} />

      <Section title="About" />
      <div className="block sub prose" style={{ display: 'grid', gap: 8 }}>
        <p>Version {BUILD === 'dev' ? 'in development' : buildName(BUILD)}. New versions install by themselves.</p>
        <p>
          Exercise animations ©{' '}
          <a href="https://gymvisual.com/" target="_blank" rel="noopener noreferrer">
            Gym visual
          </a>
          . Body figure from{' '}
          <a href="https://github.com/HichamELBSI/react-native-body-highlighter" target="_blank" rel="noopener noreferrer">
            react-native-body-highlighter
          </a>{' '}
          (MIT). Icons from{' '}
          <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">
            Lucide
          </a>
          .
        </p>
      </div>

      {open === 'who' && <WhoSheet onClose={() => setOpen(null)} />}
      {open === 'sync' && <SyncSheet onClose={() => setOpen(null)} />}
      {open === 'equipment' && (
        <Sheet title="Equipment" onClose={() => setOpen(null)}>
          <p className="block sub" style={{ paddingBottom: 8 }}>
            Turn off anything the gym does not have. Days you have not started switch to something else.
          </p>
          <div className="list">
            {GYM_EQUIPMENT.map((e) => (
              <SwitchRow key={e.id} title={e.name} sub={e.detail} on={!state.disabledEquipmentIds.includes(e.id)} onChange={() => g.act((s) => A.toggleEquipment(s, e.id))} />
            ))}
          </div>
        </Sheet>
      )}
      {open === 'often' && (
        <Sheet title={`How often, for ${profile.name}`} onClose={() => setOpen(null)}>
          <div className="list inset">
            {often.map(([id, v]) => (
              <Row
                key={id}
                left={<Thumb exercise={all[id]} />}
                title={all[id].name}
                sub={v === 'liked' ? 'More often' : 'Never'}
                right={
                  <button type="button" className="link" onClick={() => g.act((s) => A.setPreference(s, me, id, undefined))}>
                    Reset
                  </button>
                }
              />
            ))}
          </div>
          {!often.length && <p className="empty">Everything is back to normal.</p>}
        </Sheet>
      )}
      {open === 'server' && <ServerSheet onClose={() => setOpen(null)} />}
      {open === 'restore' && backup && (
        <Sheet title="Restore this backup?" onClose={() => setOpen(null)}>
          <p className="block sub">
            It has {backup.history.length} {backup.history.length === 1 ? 'workout' : 'workouts'}. It replaces the plan and history on both phones, which have {state.history.length} now.
          </p>
          <div className="block" style={{ paddingTop: 16, display: 'grid', gap: 8 }}>
            <button
              type="button"
              className="btn primary wide"
              onClick={() => {
                const before = state;
                g.replaceState(backup);
                setOpen(null);
                g.toast('Backup restored', { action: { label: 'Undo', run: () => g.replaceState(before) }, ms: 12_000 });
              }}
            >
              Restore
            </button>
            <button type="button" className="btn wide" onClick={() => setOpen(null)}>
              Cancel
            </button>
          </div>
        </Sheet>
      )}
      {open === 'erase' && (
        <Sheet title="Erase everything?" onClose={() => setOpen(null)}>
          <p className="block sub">Deletes every workout, plan and custom exercise on both phones. Download a backup first if you might want them back.</p>
          <div className="block" style={{ paddingTop: 16, display: 'grid', gap: 8 }}>
            <button type="button" className="btn wide" onClick={download}>
              <Download size={18} /> Download a backup
            </button>
            <button
              type="button"
              className="btn danger wide"
              onClick={() => {
                const before = state;
                g.replaceState(getDefaultAppState());
                setOpen(null);
                g.toast('Everything was erased', { action: { label: 'Undo', run: () => g.replaceState(before) }, ms: 12_000 });
              }}
            >
              Erase everything
            </button>
          </div>
        </Sheet>
      )}
    </Page>
  );
};

const ServerSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { sync } = useGym();
  const [url, setUrl] = useState(sync.config.dbUrl);
  const [error, setError] = useState('');
  return (
    <Sheet title="Sync server" onClose={onClose}>
      <form
        className="block"
        style={{ display: 'grid', gap: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          const problem = validateSyncConfig({ ...sync.config, dbUrl: url });
          if (problem) return setError(problem);
          sync.saveUrl(url.trim());
          onClose();
        }}
      >
        <p className="sub">The Firebase database both phones use. Leave this alone unless you moved it.</p>
        <input className="field" type="url" inputMode="url" aria-label="Firebase database URL" value={url} onChange={(e) => setUrl(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        {error && (
          <p className="bad" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary wide">
          Save
        </button>
        {url !== DEFAULT_SYNC_DB_URL && (
          <button type="button" className="btn wide" onClick={() => setUrl(DEFAULT_SYNC_DB_URL)}>
            Use the standard one
          </button>
        )}
      </form>
    </Sheet>
  );
};
