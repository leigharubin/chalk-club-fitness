import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Dumbbell,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import { CHALK_EQUIPMENT } from '../data/equipment';
import { EXERCISES } from '../data/exercises';
import { AppState, ProfileId, ProfileSettings, ThemeMode } from '../types';
import { exportBackupJson, parseBackupJson } from '../utils/storage';

interface SettingsScreenProps {
  state: AppState;
  onUpdateProfile: (profileId: ProfileId, updates: Partial<ProfileSettings>) => void;
  onToggleEquipment: (equipmentId: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onImportState: (nextState: AppState) => void;
  onResetAll: () => void;
}

const BENCHMARK_LIFTS: Record<ProfileId, string[]> = {
  leighton: [
    'barbell-bench-press',
    'barbell-back-squat',
    'trap-bar-deadlift',
    'db-chest-press',
    'weighted-cable-crunch',
  ],
  kini: [
    'db-chest-press',
    'lat-pulldown',
    'seated-db-shoulder-press',
    'db-bulgarian-split-squat',
    'db-rdl',
    'weighted-cable-crunch',
  ],
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  state,
  onUpdateProfile,
  onToggleEquipment,
  onSetTheme,
  onLoadSampleData,
  onClearSampleData,
  onImportState,
  onResetAll,
}) => {
  const [editingProfileId, setEditingProfileId] = useState<ProfileId>(state.activeProfile);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const profile = state.profiles[editingProfileId];

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chalk-club-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Backup file downloaded! Keep it safe or share it to another phone.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBackupJson(String(reader.result || ''));
      if (parsed) {
        onImportState(parsed);
        flashStatus('Backup restored successfully!');
      } else {
        flashStatus('Could not read that backup file—please pick a valid Chalk Club backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div className="section-kicker">Chalk Club Settings</div>
        <h1 className="section-title" style={{ fontSize: 24, marginTop: 2 }}>
          Profiles & Gym Setup
        </h1>
      </div>

      {statusMessage && (
        <div
          className="card-subtle"
          style={{ borderColor: 'var(--success)', background: 'var(--success-soft)', fontSize: 13, fontWeight: 600 }}
        >
          {statusMessage}
        </div>
      )}

      {/* Theme Mode Selector */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Appearance</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className={state.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}
            style={{ minHeight: 42, fontSize: 13 }}
            onClick={() => onSetTheme('dark')}
          >
            <Moon size={15} /> Chalk Dark
          </button>
          <button
            type="button"
            className={state.theme === 'light' ? 'btn-primary' : 'btn-secondary'}
            style={{ minHeight: 42, fontSize: 13 }}
            onClick={() => onSetTheme('light')}
          >
            <Sun size={15} /> Bright Studio
          </button>
        </div>
      </div>

      {/* Profile Calibration Editor */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <User size={16} color="var(--accent)" />
            <span style={{ fontWeight: 700, fontSize: 15 }}>Profile Calibration</span>
          </div>

          <div className="profile-switcher">
            <button
              type="button"
              className={`profile-pill ${editingProfileId === 'leighton' ? 'active-leighton' : ''}`}
              onClick={() => setEditingProfileId('leighton')}
            >
              Leighton
            </button>
            <button
              type="button"
              className={`profile-pill ${editingProfileId === 'kini' ? 'active-kini' : ''}`}
              onClick={() => setEditingProfileId('kini')}
            >
              Kini
            </button>
          </div>
        </div>

        <div className="xsmall muted">
          {profile.experienceLabel} · Ideal workout ~{profile.idealMinutes} min
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label className="xsmall muted" style={{ fontWeight: 700 }}>
            Goals & Focus
          </label>
          <textarea
            className="text-area"
            rows={2}
            value={profile.goalSummary}
            onChange={(e) => onUpdateProfile(editingProfileId, { goalSummary: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label className="xsmall muted" style={{ fontWeight: 700 }}>
            Sore Spots / Coaching Notes
          </label>
          <input
            type="text"
            className="text-input"
            value={profile.soreSpotsNote}
            onChange={(e) => onUpdateProfile(editingProfileId, { soreSpotsNote: e.target.value })}
          />
        </div>

        <div className="divider" />

        <div>
          <div className="xsmall" style={{ fontWeight: 700, marginBottom: 4 }}>
            Day 1 Calibrated Starting Weights ({profile.name})
          </div>
          <div className="xsmall muted" style={{ marginBottom: 10 }}>
            Pre-loaded from your onboarding! Adjust anytime before logging your first set.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {BENCHMARK_LIFTS[editingProfileId].map((exId) => {
              const ex = EXERCISES[exId];
              if (!ex) return null;
              const val =
                typeof profile.customStartWeights[exId] === 'number'
                  ? profile.customStartWeights[exId]
                  : ex.baseWeight[editingProfileId];

              return (
                <div
                  key={exId}
                  className="card-subtle"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{ex.name}</div>
                    <div className="xsmall muted" style={{ fontSize: 11 }}>
                      {ex.weightUnitNote}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="number"
                      step="2.5"
                      className="set-input"
                      style={{ width: 72, height: 36 }}
                      value={val}
                      onChange={(e) =>
                        onUpdateProfile(editingProfileId, {
                          customStartWeights: {
                            ...profile.customStartWeights,
                            [exId]: Number(e.target.value),
                          },
                        })
                      }
                    />
                    <span className="xsmall muted">lbs</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chalk Gyms Williamsburg Equipment Manager */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Dumbbell size={16} color="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: 15 }}>Chalk Williamsburg Equipment</span>
        </div>
        <p className="xsmall muted" style={{ margin: 0 }}>
          Uncheck any machine if it’s out of order or you want to avoid it—the coach will automatically swap in another Chalk alternative!
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {CHALK_EQUIPMENT.map((eq) => {
            const enabled = !state.disabledEquipmentIds.includes(eq.id);
            return (
              <button
                key={eq.id}
                type="button"
                className="guided-step"
                style={{ opacity: enabled ? 1 : 0.55 }}
                onClick={() => onToggleEquipment(eq.id)}
              >
                <div
                  className={`check-btn ${enabled ? 'done' : ''}`}
                  style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, marginTop: 1 }}
                >
                  {enabled && <Check size={14} strokeWidth={3} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{eq.name}</div>
                  <div className="xsmall muted" style={{ fontSize: 11 }}>
                    {eq.zone}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sample Data Preview & Backup / Restore */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Preview & Data Backup</div>
        <p className="xsmall muted" style={{ margin: 0 }}>
          Everything saves automatically on your device—no logins required. Use Backup & Restore anytime you switch phones.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!state.hasSampleData ? (
            <button
              className="btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                onLoadSampleData();
                flashStatus('Loaded 3 weeks of sample history—check out the Progress tab!');
              }}
            >
              <Sparkles size={15} /> Preview Sample History (Charts & PRs)
            </button>
          ) : (
            <button
              className="btn-secondary"
              style={{ width: '100%' }}
              onClick={() => {
                onClearSampleData();
                flashStatus('Sample data cleared—ready for your real Chalk workouts!');
              }}
            >
              <RotateCcw size={15} /> Clear Sample Data & Start Fresh
            </button>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button className="btn-secondary" onClick={handleDownloadBackup}>
              <Download size={14} /> Save Backup
            </button>
            <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} /> Restore File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>

          {!confirmReset ? (
            <button
              className="btn-ghost"
              style={{ justifyContent: 'center', color: 'var(--danger)', marginTop: 4 }}
              onClick={() => setConfirmReset(true)}
            >
              Reset Entire App
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn-danger"
                style={{ flex: 1 }}
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  flashStatus('App reset to calibrated Day 1 defaults.');
                }}
              >
                Confirm Full Reset
              </button>
              <button
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
