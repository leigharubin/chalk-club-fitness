import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Dumbbell,
  Home,
  Moon,
  Settings,
  Sun,
  Trophy,
  Users,
} from 'lucide-react';
import { ActiveWorkoutScreen } from './components/ActiveWorkoutScreen';
import { LockScreen } from './components/LockScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { RestTimer } from './components/RestTimer';
import { SettingsScreen } from './components/SettingsScreen';
import { TodayScreen } from './components/TodayScreen';
import { generateSampleHistory } from './data/sampleData';
import { getTemplatesForProfile } from './data/workouts';
import {
  ActiveSession,
  AppState,
  CompletedExerciseLog,
  CompletedWorkout,
  Exercise,
  ExercisePreference,
  ProfileId,
  ProfileSettings,
  ThemeMode,
  WorkoutTemplate,
} from './types';
import { createActiveSession, getAllExercises, getOverrideKey } from './utils/coach';
import { getDefaultAppState, loadAppState, saveAppState } from './utils/storage';
import {
  DEFAULT_SYNC_DB_URL,
  SYNC_OFF_STATUS,
  SyncConfig,
  SyncEngine,
  SyncStatus,
  forgetSyncRoomState,
  isSyncConfigUsable,
  loadSyncConfig,
  saveSyncConfig,
} from './utils/sync';

type TabId = 'today' | 'workout' | 'progress' | 'settings';

interface TimerState {
  remaining: number;
  total: number;
  exerciseName: string;
}

interface FinishSummary {
  title: string;
  durationMinutes: number;
  wasPartnerMode: boolean;
  savedForNames: string[];
  totalSetsCompleted: number;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [restTimer, setRestTimer] = useState<TimerState | null>(null);
  const [finishSummary, setFinishSummary] = useState<FinishSummary | null>(null);
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(SYNC_OFF_STATUS);
  const syncRef = useRef<SyncEngine | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist state to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Live sync engine (only when configured + enabled on this device)
  useEffect(() => {
    if (!isSyncConfigUsable(syncConfig)) {
      setSyncStatus(SYNC_OFF_STATUS);
      return;
    }
    const engine = new SyncEngine({
      config: syncConfig,
      getDefaults: getDefaultAppState,
      onRemoteChange: () => setState((prev) => engine.rebuild(prev)),
      onStatus: setSyncStatus,
    });
    syncRef.current = engine;
    engine.start(stateRef.current);
    setState((prev) => engine.rebuild(prev));
    return () => {
      engine.stop();
      if (syncRef.current === engine) syncRef.current = null;
    };
  }, [syncConfig]);

  // Every committed local change goes to the sync engine (no-op for remote-applied changes)
  useEffect(() => {
    syncRef.current?.ingestLocal(state);
  }, [state]);

  // Switching profile on this phone may join a partner session started on the other phone
  useEffect(() => {
    const engine = syncRef.current;
    if (engine) setState((prev) => engine.rebuild(prev));
  }, [state.activeProfile]);

  const handleSaveSyncConfig = (next: SyncConfig) => {
    saveSyncConfig(next);
    setSyncConfig(next);
  };

  const handleUnlocked = (room: string, dbUrl: string) => {
    handleSaveSyncConfig({
      enabled: true,
      dbUrl: dbUrl || DEFAULT_SYNC_DB_URL,
      room,
      auth: '',
    });
  };

  const handleLockApp = () => {
    handleSaveSyncConfig({
      enabled: false,
      dbUrl: syncConfig.dbUrl || DEFAULT_SYNC_DB_URL,
      room: '',
      auth: '',
    });
  };

  const handleSyncNow = () => {
    syncRef.current?.reconnect();
  };

  // Apply theme & active profile color attributes to HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-profile', state.activeProfile);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#0f0f12' : '#f6f5f0');
    }
  }, [state.theme, state.activeProfile]);

  const handleSetProfile = (profileId: ProfileId) => {
    setState((prev) => ({ ...prev, activeProfile: profileId }));
  };

  const handleToggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleSetTheme = (theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const handleStartWorkout = (template: WorkoutTemplate, isPartnerMode: boolean) => {
    const newSession = createActiveSession(
      template,
      state.activeProfile,
      isPartnerMode,
      state.profiles,
      state.history,
      state.disabledEquipmentIds,
      state.customExercises,
      state.exerciseOverrides
    );
    setState((prev) => ({ ...prev, activeSession: newSession }));
    setActiveTab('workout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSession = (nextSession: ActiveSession) => {
    setState((prev) => ({ ...prev, activeSession: nextSession }));
  };

  const handleFinishSession = () => {
    const session = state.activeSession;
    if (!session) return;

    const durationMinutes = Math.max(
      1,
      Math.round((Date.now() - new Date(session.startedAt).getTime()) / 60000)
    );
    const finishedAt = new Date().toISOString();

    const newCompletedWorkouts: CompletedWorkout[] = [];
    const nextProfiles = { ...state.profiles };
    let grandTotalCompletedSets = 0;

    const allExercises = getAllExercises(state.customExercises);
    for (const participantId of session.participants) {
      const exerciseLogs: CompletedExerciseLog[] = session.exercises
        .filter((exState) => !exState.onlyProfile || exState.onlyProfile === participantId)
        .map((exState) => {
          const exId = exState.exerciseIdByProfile?.[participantId] || exState.exerciseId;
          const exDef = allExercises[exId];
          const sets = exState.setsByProfile[participantId] || [];
          const anyChecked = sets.some((s) => s.completed);
          const normalizedSets = anyChecked
            ? sets
            : sets.map((s) => ({ ...s, completed: true }));
          grandTotalCompletedSets += normalizedSets.filter((s) => s.completed).length;

          return {
            exerciseId: exId,
            exerciseName: exDef?.name || exId,
            category: exDef?.category || 'strength',
            loggingType: exDef?.loggingType || 'weight_reps',
            sets: normalizedSets,
            rating: exState.ratingByProfile[participantId],
            note: exState.notesByProfile[participantId],
          };
        });

      const partnerId: ProfileId = participantId === 'leighton' ? 'kini' : 'leighton';

      newCompletedWorkouts.push({
        // Deterministic per session+person, so if both phones tap Finish on a shared
        // (synced) session the entries merge instead of duplicating.
        id: `workout-${participantId}-${session.id}`,
        profileId: participantId,
        templateId: session.templateId,
        templateTitle: session.templateTitle,
        focusTag: session.focusTag,
        date: finishedAt,
        durationMinutes,
        wasPartnerMode: session.isPartnerMode,
        partnerName: session.isPartnerMode ? state.profiles[partnerId].name : undefined,
        exercises: exerciseLogs,
        sessionNote: session.sessionNote.trim() || undefined,
        runLocation: session.runLocation,
      });

      // Advance this participant's flexible 5-day rotation pointer (stays in sync across Leighton & Kini!)
      const rotation = getTemplatesForProfile(participantId);
      const matchedIdx =
        session.dayNumber && session.dayNumber >= 1 && session.dayNumber <= rotation.length
          ? session.dayNumber - 1
          : rotation.findIndex((t) => t.id === session.templateId);
      const currentIdx = nextProfiles[participantId].nextRotationIndex;
      const nextIdx =
        matchedIdx >= 0
          ? (matchedIdx + 1) % rotation.length
          : (currentIdx + 1) % rotation.length;

      nextProfiles[participantId] = {
        ...nextProfiles[participantId],
        nextRotationIndex: nextIdx,
      };
    }

    const newIds = new Set(newCompletedWorkouts.map((w) => w.id));
    setState((prev) => ({
      ...prev,
      profiles: nextProfiles,
      history: [...newCompletedWorkouts, ...prev.history.filter((w) => !newIds.has(w.id))],
      activeSession: null,
    }));
    setRestTimer(null);
    setFinishSummary({
      title: session.templateTitle,
      durationMinutes,
      wasPartnerMode: session.isPartnerMode,
      savedForNames: session.participants.map((p) => state.profiles[p].name),
      totalSetsCompleted: grandTotalCompletedSets,
    });
    setActiveTab('progress');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDiscardSession = () => {
    setState((prev) => ({ ...prev, activeSession: null }));
    setRestTimer(null);
    setActiveTab('today');
  };

  const handleStartRestTimer = useCallback((seconds: number, exerciseName: string) => {
    setRestTimer({ remaining: seconds, total: seconds, exerciseName });
  }, []);

  const handleTimerTick = useCallback(() => {
    setRestTimer((prev) => {
      if (!prev) return null;
      return { ...prev, remaining: Math.max(0, prev.remaining - 1) };
    });
  }, []);

  const handleAddRestSeconds = useCallback((delta: number) => {
    setRestTimer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        remaining: Math.max(0, prev.remaining + delta),
        total: Math.max(prev.total, prev.remaining + delta),
      };
    });
  }, []);

  const handleUpdateProfile = (profileId: ProfileId, updates: Partial<ProfileSettings>) => {
    setState((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [profileId]: {
          ...prev.profiles[profileId],
          ...updates,
        },
      },
    }));
  };

  const handleToggleEquipment = (equipmentId: string) => {
    setState((prev) => {
      const exists = prev.disabledEquipmentIds.includes(equipmentId);
      return {
        ...prev,
        disabledEquipmentIds: exists
          ? prev.disabledEquipmentIds.filter((id) => id !== equipmentId)
          : [...prev.disabledEquipmentIds, equipmentId],
      };
    });
  };

  const handleCreateExercise = (exercise: Exercise) => {
    setState((prev) => ({
      ...prev,
      customExercises: {
        ...prev.customExercises,
        [exercise.id]: exercise,
      },
    }));
  };

  const handleDeleteCustomExercise = (exerciseId: string) => {
    setState((prev) => {
      const nextCustom = { ...prev.customExercises };
      delete nextCustom[exerciseId];
      const nextOverrides: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev.exerciseOverrides)) {
        if (v !== exerciseId) nextOverrides[k] = v;
      }
      return {
        ...prev,
        customExercises: nextCustom,
        exerciseOverrides: nextOverrides,
      };
    });
  };

  const handleSetExercisePreference = (
    profileId: ProfileId,
    exerciseId: string,
    preference: ExercisePreference | undefined
  ) => {
    setState((prev) => {
      const currentPrefs = { ...(prev.profiles[profileId].exercisePreferences || {}) };
      if (!preference) {
        delete currentPrefs[exerciseId];
      } else {
        currentPrefs[exerciseId] = preference;
      }
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [profileId]: {
            ...prev.profiles[profileId],
            exercisePreferences: currentPrefs,
          },
        },
      };
    });
  };

  const handleSetExerciseOverride = (
    templateId: string,
    slot: number,
    exerciseId: string | null
  ) => {
    const key = getOverrideKey(templateId, slot);
    setState((prev) => {
      const nextOverrides = { ...prev.exerciseOverrides };
      if (!exerciseId) {
        delete nextOverrides[key];
      } else {
        nextOverrides[key] = exerciseId;
      }
      return {
        ...prev,
        exerciseOverrides: nextOverrides,
      };
    });
  };

  const handleClearAllOverrides = () => {
    setState((prev) => ({ ...prev, exerciseOverrides: {} }));
  };

  const handleLoadSampleData = () => {
    setState((prev) => {
      const withoutOldSamples = prev.history.filter((w) => !w.isSample);
      return {
        ...prev,
        history: [...withoutOldSamples, ...generateSampleHistory()],
        hasSampleData: true,
      };
    });
  };

  const handleClearSampleData = () => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((w) => !w.isSample),
      hasSampleData: false,
    }));
  };

  const handleDeleteWorkout = (workoutId: string) => {
    setState((prev) => {
      const nextHistory = prev.history.filter((w) => w.id !== workoutId);
      return {
        ...prev,
        history: nextHistory,
        hasSampleData: nextHistory.some((w) => w.isSample),
      };
    });
  };

  const handleImportState = (nextState: AppState) => {
    if (!syncRef.current) forgetSyncRoomState();
    setState(nextState);
  };

  const handleResetAll = () => {
    if (!syncRef.current) forgetSyncRoomState();
    setState(getDefaultAppState());
    setRestTimer(null);
    setActiveTab('today');
  };

  if (!isSyncConfigUsable(syncConfig)) {
    return (
      <LockScreen
        dbUrl={syncConfig.dbUrl || DEFAULT_SYNC_DB_URL}
        onUnlocked={handleUnlocked}
      />
    );
  }

  return (
    <div className="app-shell">
      <div className="app-glow" />

      {/* Top Sticky Bar */}
      <header className="top-header">
        <div className="brand-block">
          <div className="brand-title">
            <span className="brand-dot" />
            GYM CLUB
          </div>
          <div className="brand-sub">
            Leighton & Kini
            {syncStatus.kind !== 'off' && (
              <span
                title={`Live sync: ${syncStatus.kind}${syncStatus.pending ? ` (${syncStatus.pending} pending)` : ''}`}
                aria-label={`Live sync ${syncStatus.kind}`}
                style={{
                  display: 'inline-block',
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  background:
                    syncStatus.kind === 'connected'
                      ? 'var(--success)'
                      : syncStatus.kind === 'error'
                        ? 'var(--danger)'
                        : 'var(--warn)',
                }}
              />
            )}
          </div>
        </div>

        <div className="header-right">
          <div className="profile-switcher" role="group" aria-label="Switch profile">
            <button
              type="button"
              className={`profile-pill ${state.activeProfile === 'leighton' ? 'active-leighton' : ''}`}
              onClick={() => handleSetProfile('leighton')}
            >
              Leighton
            </button>
            <button
              type="button"
              className={`profile-pill ${state.activeProfile === 'kini' ? 'active-kini' : ''}`}
              onClick={() => handleSetProfile('kini')}
            >
              Kini
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={handleToggleTheme}
            aria-label={state.theme === 'dark' ? 'Switch to Bright Studio Light Mode' : 'Switch to Dark Mode'}
            title={state.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {activeTab === 'today' && (
          <TodayScreen
            activeProfile={state.activeProfile}
            profiles={state.profiles}
            history={state.history}
            activeSession={state.activeSession}
            disabledEquipmentIds={state.disabledEquipmentIds}
            customExercises={state.customExercises}
            exerciseOverrides={state.exerciseOverrides}
            onStartWorkout={handleStartWorkout}
            onResumeWorkout={() => setActiveTab('workout')}
            onCreateExercise={handleCreateExercise}
            onSetExerciseOverride={handleSetExerciseOverride}
            onSetExercisePreference={handleSetExercisePreference}
          />
        )}

        {activeTab === 'workout' && (
          <ActiveWorkoutScreen
            session={state.activeSession}
            activeProfile={state.activeProfile}
            profiles={state.profiles}
            history={state.history}
            disabledEquipmentIds={state.disabledEquipmentIds}
            customExercises={state.customExercises}
            onUpdateSession={handleUpdateSession}
            onFinishSession={handleFinishSession}
            onDiscardSession={handleDiscardSession}
            onStartRestTimer={handleStartRestTimer}
            onGoToToday={() => setActiveTab('today')}
            onCreateExercise={handleCreateExercise}
            onSetExerciseOverride={handleSetExerciseOverride}
            onSetExercisePreference={handleSetExercisePreference}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressScreen
            activeProfile={state.activeProfile}
            profiles={state.profiles}
            history={state.history}
            customExercises={state.customExercises}
            hasSampleData={state.hasSampleData}
            onLoadSampleData={handleLoadSampleData}
            onClearSampleData={handleClearSampleData}
            onDeleteWorkout={handleDeleteWorkout}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            state={state}
            onUpdateProfile={handleUpdateProfile}
            onToggleEquipment={handleToggleEquipment}
            onSetTheme={handleSetTheme}
            onSetExercisePreference={handleSetExercisePreference}
            onDeleteCustomExercise={handleDeleteCustomExercise}
            onClearAllOverrides={handleClearAllOverrides}
            onLoadSampleData={handleLoadSampleData}
            onClearSampleData={handleClearSampleData}
            onImportState={handleImportState}
            onResetAll={handleResetAll}
            syncConfig={syncConfig}
            syncStatus={syncStatus}
            onSaveSyncConfig={handleSaveSyncConfig}
            onSyncNow={handleSyncNow}
            onLockApp={handleLockApp}
          />
        )}
      </main>

      {/* Floating Rest Timer */}
      {restTimer && (
        <RestTimer
          remainingSeconds={restTimer.remaining}
          totalSeconds={restTimer.total}
          exerciseName={restTimer.exerciseName}
          onAddSeconds={handleAddRestSeconds}
          onDismiss={() => setRestTimer(null)}
          onTick={handleTimerTick}
        />
      )}

      {/* Celebratory Workout Complete Modal */}
      {finishSummary && (
        <div className="sheet-backdrop" onClick={() => setFinishSummary(null)}>
          <div className="sheet-panel" style={{ textAlign: 'center', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 20,
                background: finishSummary.wasPartnerMode
                  ? 'linear-gradient(135deg, var(--lime), var(--coral))'
                  : 'var(--accent)',
                color: '#111114',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trophy size={30} />
            </div>

            <div>
              <h3 className="section-title" style={{ fontSize: 22 }}>
                Workout Crushed!
              </h3>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                {finishSummary.title}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="pill pill-accent">
                <CheckCircle2 size={12} /> {finishSummary.totalSetsCompleted} sets logged
              </span>
              <span className="pill">{finishSummary.durationMinutes} min</span>
              {finishSummary.wasPartnerMode && (
                <span className="pill pill-partner">
                  <Users size={12} /> Saved to Leighton & Kini!
                </span>
              )}
            </div>

            <p className="xsmall muted" style={{ margin: '2px 0 4px', maxWidth: 320 }}>
              Your smart coach has updated your next rotation and dialed in next session’s weights based on your feedback.
            </p>

            <button className="btn-primary" onClick={() => setFinishSummary(null)}>
              View Progress & PRs
            </button>
          </div>
        </div>
      )}

      {/* Sticky Bottom Navigation Bar */}
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-item ${activeTab === 'today' ? 'active' : ''}`}
          onClick={() => setActiveTab('today')}
        >
          <Home size={20} />
          <span>Today</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'workout' ? 'active' : ''}`}
          onClick={() => setActiveTab('workout')}
        >
          <Dumbbell size={20} />
          <span>Workout</span>
          {state.activeSession && <span className="nav-badge-dot" />}
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'progress' ? 'active' : ''}`}
          onClick={() => setActiveTab('progress')}
        >
          <BarChart3 size={20} />
          <span>Progress</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={20} />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
