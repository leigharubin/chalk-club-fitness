import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Dumbbell,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { GYM_EQUIPMENT } from '../data/equipment';
import { AppState, ExercisePreference, ProfileId, ProfileSettings, ThemeMode } from '../types';
import { getAllExercises } from '../utils/coach';
import { exportBackupJson, parseBackupJson } from '../utils/storage';
import {
  DEFAULT_SYNC_DB_URL,
  SyncConfig,
  SyncStatus,
  normalizeDbUrl,
  validateSyncConfig,
} from '../utils/sync';

interface SettingsScreenProps {
  state: AppState;
  onUpdateProfile: (profileId: ProfileId, updates: Partial<ProfileSettings>) => void;
  onToggleEquipment: (equipmentId: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onSetExercisePreference: (
    profileId: ProfileId,
    exerciseId: string,
    preference: ExercisePreference | undefined
  ) => void;
  onDeleteCustomExercise: (exerciseId: string) => void;
  onClearAllOverrides: () => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onImportState: (nextState: AppState) => void;
  onResetAll: () => void;
  syncConfig: SyncConfig;
  syncStatus: SyncStatus;
  onSaveSyncConfig: (config: SyncConfig) => void;
  onSyncNow: () => void;
  onLockApp: () => void;
}

const SYNC_STATUS_LABEL: Record<SyncStatus['kind'], string> = {
  off: 'Off',
  connecting: 'Connecting…',
  connected: 'Connected',
  offline: 'Offline',
  error: 'Error',
};

const SYNC_STATUS_COLOR: Record<SyncStatus['kind'], string> = {
  off: 'var(--muted, #888)',
  connecting: 'var(--warn)',
  connected: 'var(--success)',
  offline: 'var(--warn)',
  error: 'var(--danger)',
};

const LiveSyncCard: React.FC<{
  config: SyncConfig;
  status: SyncStatus;
  onSave: (config: SyncConfig) => void;
  onSyncNow: () => void;
  onLockApp: () => void;
}> = ({ config, status, onSave, onSyncNow, onLockApp }) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dbUrl, setDbUrl] = useState(config.dbUrl || DEFAULT_SYNC_DB_URL);
  const [formError, setFormError] = useState<string | null>(null);

  const normalizedDraftUrl = normalizeDbUrl(dbUrl);
  const dirty = normalizedDraftUrl !== normalizeDbUrl(config.dbUrl || DEFAULT_SYNC_DB_URL);

  const handleSaveAdvanced = () => {
    const draft: SyncConfig = {
      ...config,
      enabled: true,
      dbUrl: normalizedDraftUrl,
    };
    const err = validateSyncConfig(draft);
    setFormError(err);
    if (!err) onSave(draft);
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Wifi size={16} color="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: 15 }}>Live Sync</span>
        </div>
        <span
          className="pill"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11 }}
          aria-live="polite"
        >
          <span
            style={{ width: 8, height: 8, borderRadius: '50%', background: SYNC_STATUS_COLOR[status.kind] }}
          />
          {SYNC_STATUS_LABEL[status.kind]}
          {status.pending > 0 && status.kind !== 'off' ? ` · ${status.pending} to send` : ''}
        </span>
      </div>
      <p className="xsmall muted" style={{ margin: 0 }}>
        Always-on sync across every phone unlocked with your Gym Club password. Sets, history, and
        profile updates stay in sync automatically; theme and active profile stay per-phone.
      </p>

      {(formError || (status.kind === 'error' && status.message)) && (
        <div className="xsmall" style={{ color: 'var(--danger)', fontWeight: 600 }}>
          {formError || status.message}
        </div>
      )}
      {!formError && status.kind !== 'error' && status.message && config.enabled && (
        <div className="xsmall muted">{status.message}</div>
      )}
      {config.enabled && status.lastSyncedAt && (
        <div className="xsmall muted">Last synced: {new Date(status.lastSyncedAt).toLocaleTimeString()}</div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          type="button"
          className="btn-primary"
          style={{ minHeight: 42, fontSize: 13 }}
          disabled={!config.enabled}
          onClick={onSyncNow}
        >
          <RefreshCw size={14} /> Sync Now
        </button>
        <button
          type="button"
          className="btn-secondary"
          style={{ minHeight: 42, fontSize: 13 }}
          onClick={onLockApp}
        >
          <Lock size={14} /> Lock App
        </button>
      </div>

      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        style={{
          background: 'transparent',
          border: 'none',
          padding: '2px 0 0',
          color: 'var(--muted, #888)',
          fontSize: 12,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          width: '100%',
        }}
      >
        <span>Advanced database settings</span>
        {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showAdvanced && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="xsmall muted" style={{ fontWeight: 700 }}>
            Firebase Realtime Database URL
            <input
              type="url"
              className="text-input"
              placeholder={DEFAULT_SYNC_DB_URL}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={dbUrl}
              onChange={(e) => setDbUrl(e.target.value)}
              style={{ marginTop: 4 }}
            />
          </label>
          {dirty && (
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: 38, fontSize: 12 }}
              onClick={handleSaveAdvanced}
            >
              Save Database URL
            </button>
          )}
        </div>
      )}
    </div>
  );
};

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
  onSetExercisePreference,
  onDeleteCustomExercise,
  onClearAllOverrides,
  onLoadSampleData,
  onClearSampleData,
  onImportState,
  onResetAll,
  syncConfig,
  syncStatus,
  onSaveSyncConfig,
  onSyncNow,
  onLockApp,
}) => {
  const [editingProfileId, setEditingProfileId] = useState<ProfileId>(state.activeProfile);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const profile = state.profiles[editingProfileId];
  const allExercises = getAllExercises(state.customExercises);
  const profilePrefs = profile.exercisePreferences || {};
  const likedIds = Object.entries(profilePrefs)
    .filter(([, p]) => p === 'liked')
    .map(([id]) => id);
  const dislikedIds = Object.entries(profilePrefs)
    .filter(([, p]) => p === 'disliked')
    .map(([id]) => id);
  const customList = Object.values(state.customExercises || {});
  const overrideCount = Object.keys(state.exerciseOverrides || {}).length;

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
    a.download = `gym-club-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
        flashStatus('Could not read that backup file—please pick a valid Gym Club backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div className="section-kicker">Gym Club Settings</div>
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
            <Moon size={15} /> Dark Mode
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

      {/* Live Sync between phones */}
      <LiveSyncCard
        config={syncConfig}
        status={syncStatus}
        onSave={onSaveSyncConfig}
        onSyncNow={onSyncNow}
        onLockApp={onLockApp}
      />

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
              const ex = allExercises[exId];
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

      {/* Exercise Preferences, Custom Moves & Saved Swaps */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ThumbsUp size={15} color="var(--accent)" />
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              {profile.name}’s Exercise Preferences
            </span>
          </div>
          {overrideCount > 0 && (
            <button
              type="button"
              className="xsmall"
              style={{ color: 'var(--accent)', fontWeight: 700 }}
              onClick={() => {
                onClearAllOverrides();
                flashStatus('Reset saved plan replacements back to defaults.');
              }}
            >
              Reset {overrideCount} saved swap{overrideCount === 1 ? '' : 's'}
            </button>
          )}
        </div>
        <p className="xsmall muted" style={{ margin: 0 }}>
          Liked exercises are boosted in future sessions; disliked ones are automatically swapped out. Tap any chip below to clear it.
        </p>

        {likedIds.length === 0 && dislikedIds.length === 0 ? (
          <div className="card-subtle xsmall muted">
            No likes or dislikes saved for {profile.name} yet—tap 👍 or 👎 on any exercise during a workout or preview!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {likedIds.length > 0 && (
              <div>
                <div className="xsmall" style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 5 }}>
                  Liked · Show More ({likedIds.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {likedIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="pill"
                      style={{
                        cursor: 'pointer',
                        background: 'var(--success-soft)',
                        borderColor: 'var(--success)',
                        color: 'var(--success)',
                        fontSize: 11,
                      }}
                      onClick={() => onSetExercisePreference(editingProfileId, id, undefined)}
                    >
                      <ThumbsUp size={10} /> {allExercises[id]?.name || id} <X size={10} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {dislikedIds.length > 0 && (
              <div>
                <div className="xsmall" style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 5 }}>
                  Disliked · Auto-Swap ({dislikedIds.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {dislikedIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="pill"
                      style={{
                        cursor: 'pointer',
                        background: 'var(--danger-soft)',
                        borderColor: 'var(--danger)',
                        color: 'var(--danger)',
                        fontSize: 11,
                      }}
                      onClick={() => onSetExercisePreference(editingProfileId, id, undefined)}
                    >
                      <ThumbsDown size={10} /> {allExercises[id]?.name || id} <X size={10} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {customList.length > 0 && (
          <>
            <div className="divider" />
            <div>
              <div className="xsmall" style={{ fontWeight: 700, marginBottom: 6 }}>
                Custom Exercises ({customList.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {customList.map((ex) => (
                  <div
                    key={ex.id}
                    className="card-subtle"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{ex.name}</div>
                      <div className="xsmall muted">
                        {ex.muscleGroup} · {ex.gymZone}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete custom exercise ${ex.name}`}
                      style={{ width: 30, height: 30, color: 'var(--danger)' }}
                      onClick={() => {
                        onDeleteCustomExercise(ex.id);
                        flashStatus(`Removed custom exercise "${ex.name}".`);
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Gym Equipment Manager */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Dumbbell size={16} color="var(--accent)" />
          <span style={{ fontWeight: 700, fontSize: 15 }}>Gym Equipment</span>
        </div>
        <p className="xsmall muted" style={{ margin: 0 }}>
          Uncheck any machine if it’s unavailable or you want to avoid it—the coach will automatically swap in another alternative!
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GYM_EQUIPMENT.map((eq) => {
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
                flashStatus('Sample data cleared—ready for your real workouts!');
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
            <>
            {syncConfig.enabled && (
              <div className="xsmall" style={{ color: 'var(--danger)', fontWeight: 600 }}>
                Live sync is on: a reset also resets the shared data on the other phone. Turn sync off
                first to reset only this phone.
              </div>
            )}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};
