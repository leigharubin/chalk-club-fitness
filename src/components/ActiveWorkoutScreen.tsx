import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  GitFork,
  Info,
  MapPin,
  PlayCircle,
  Plus,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { getPairedTemplatesForDay, getTemplateById } from '../data/workouts';
import { ExerciseDemoViewer } from './ExerciseDemoViewer';
import { ReplaceExerciseSheet } from './ReplaceExerciseSheet';
import {
  ActiveExerciseState,
  ActiveSession,
  CompletedWorkout,
  DifficultyRating,
  Exercise,
  ExercisePreference,
  LoggedSet,
  ProfileId,
  ProfileSettings,
} from '../types';
import {
  adaptRemainingSets,
  buildPrefilledSets,
  getAllExercises,
  getLiveRecommendation,
} from '../utils/coach';
import { preloadExerciseGifs } from '../utils/gifPreloader';
import {
  applySetFieldChange,
  formatNumericDisplay,
  removeSet,
  restoreSet,
  sanitizeNumericInput,
  SetEditableField,
} from '../utils/setEditing';

const UNDO_DELETE_MS = 6000;

interface NumericSetInputProps {
  value: number | undefined;
  allowDecimal?: boolean;
  onValueChange: (value: number) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Numeric set field that never leaves a stale leading 0 in front of what you type:
 * a 0 value renders as an empty field with a "0" placeholder, the current value is
 * selected on focus (so typing replaces it), and redundant leading zeros are stripped.
 * Keeps a local draft while focused so intermediate input like "2." works for decimals.
 */
const NumericSetInput: React.FC<NumericSetInputProps> = ({
  value,
  allowDecimal = false,
  onValueChange,
  ariaLabel,
  className = 'set-input',
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? formatNumericDisplay(value);

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      pattern={allowDecimal ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}
      autoComplete="off"
      enterKeyHint="done"
      placeholder="0"
      className={className}
      value={display}
      aria-label={ariaLabel}
      onFocus={(e) => {
        setDraft(formatNumericDisplay(value));
        const el = e.currentTarget;
        // Select after the focus/mouseup settles so mobile Safari keeps the selection
        window.requestAnimationFrame(() => {
          if (document.activeElement === el) {
            el.setSelectionRange(0, el.value.length);
          }
        });
      }}
      onChange={(e) => {
        const { text, value: next } = sanitizeNumericInput(e.target.value, allowDecimal);
        setDraft(text);
        if (next !== value) onValueChange(next);
      }}
      onBlur={() => setDraft(null)}
    />
  );
};

interface PendingSetUndo {
  sessionId: string;
  instanceId: string;
  profileId: ProfileId;
  set: LoggedSet;
  index: number;
}

interface ActiveWorkoutScreenProps {
  session: ActiveSession | null;
  activeProfile: ProfileId;
  profiles: Record<ProfileId, ProfileSettings>;
  history: CompletedWorkout[];
  disabledEquipmentIds: string[];
  customExercises: Record<string, Exercise>;
  onUpdateSession: (next: ActiveSession) => void;
  onFinishSession: () => void;
  onDiscardSession: () => void;
  onStartRestTimer: (seconds: number, exerciseName: string) => void;
  onGoToToday: () => void;
  onCreateExercise: (exercise: Exercise) => void;
  onSetExerciseOverride: (templateId: string, slot: number, exerciseId: string | null) => void;
  onSetExercisePreference: (
    profileId: ProfileId,
    exerciseId: string,
    preference: ExercisePreference | undefined
  ) => void;
}

const RATING_OPTIONS: { value: DifficultyRating; label: string }[] = [
  { value: 'too_easy', label: 'Too Easy' },
  { value: 'just_right', label: 'Just Right' },
  { value: 'tough', label: 'Tough' },
  { value: 'too_heavy', label: 'Too Heavy' },
];

const RUN_LOCATIONS: Array<NonNullable<ActiveSession['runLocation']>> = [
  'Gym Treadmill',
  'McCarren Park / Outdoor',
  'East River Waterfront',
];

function getExerciseIdForProfile(exState: ActiveExerciseState, profileId: ProfileId): string {
  return exState.exerciseIdByProfile?.[profileId] || exState.exerciseId;
}

function getRepsLabelForProfile(exState: ActiveExerciseState, profileId: ProfileId): string {
  return exState.repsLabelByProfile?.[profileId] || exState.repsLabel;
}

function getTargetRepsForProfile(exState: ActiveExerciseState, profileId: ProfileId): number {
  return exState.targetRepsByProfile?.[profileId] ?? exState.targetReps;
}

export const ActiveWorkoutScreen: React.FC<ActiveWorkoutScreenProps> = ({
  session,
  activeProfile,
  profiles,
  history,
  disabledEquipmentIds,
  customExercises,
  onUpdateSession,
  onFinishSession,
  onDiscardSession,
  onStartRestTimer,
  onGoToToday,
  onCreateExercise,
  onSetExerciseOverride,
  onSetExercisePreference,
}) => {
  const allExercises = getAllExercises(customExercises);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [warmupOpen, setWarmupOpen] = useState(true);
  const [cooldownOpen, setCooldownOpen] = useState(false);
  const [expandedCoachIds, setExpandedCoachIds] = useState<Record<string, boolean>>({});
  const [cardProfileMap, setCardProfileMap] = useState<Record<string, ProfileId>>({});
  const [swapTarget, setSwapTarget] = useState<{ instanceId: string; profileId: ProfileId } | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pendingUndo, setPendingUndo] = useState<PendingSetUndo | null>(null);

  // Auto-dismiss the "Set removed · Undo" bar
  useEffect(() => {
    if (!pendingUndo) return;
    const id = window.setTimeout(() => setPendingUndo(null), UNDO_DELETE_MS);
    return () => window.clearTimeout(id);
  }, [pendingUndo]);

  useEffect(() => {
    if (!session) return;
    const update = () => {
      const diffMs = Date.now() - new Date(session.startedAt).getTime();
      setElapsedMinutes(Math.max(1, Math.round(diffMs / 60000)));
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [session]);

  // Preload GIFs for all exercises in the current active workout so demos open instantly
  const sessionExerciseKey = session
    ? session.exercises
        .flatMap((ex) => [
          ex.exerciseId,
          ex.exerciseIdByProfile?.leighton || '',
          ex.exerciseIdByProfile?.kini || '',
        ])
        .filter(Boolean)
        .join(',')
    : '';

  useEffect(() => {
    if (!sessionExerciseKey) return;
    return preloadExerciseGifs(sessionExerciseKey.split(','), { includeSecondary: true });
  }, [sessionExerciseKey]);

  if (!session) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '36px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            background: 'var(--accent-soft)',
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Flame size={28} />
        </div>
        <h2 className="section-title" style={{ fontSize: 20 }}>
          No Workout Running Yet
        </h2>
        <p className="small muted" style={{ maxWidth: 300, margin: 0 }}>
          Head to <strong>Today</strong> to launch Day 1—together or solo!
        </p>
        <button className="btn-primary" style={{ maxWidth: 240, marginTop: 6 }} onClick={onGoToToday}>
          Pick Today’s Workout
        </button>
      </div>
    );
  }

  const template = getTemplateById(session.templateId);

  // Filter out solo-only cards belonging to the other person if currently in Solo Mode
  const visibleExercises = session.exercises.filter((ex) => {
    if (!session.isPartnerMode && ex.onlyProfile && ex.onlyProfile !== session.primaryProfile) {
      return false;
    }
    return true;
  });

  // Calculate overall progress across active participants
  let totalSets = 0;
  let completedSets = 0;
  for (const ex of visibleExercises) {
    const activeForCard = ex.onlyProfile
      ? session.participants.filter((p) => p === ex.onlyProfile)
      : session.participants;
    for (const p of activeForCard) {
      const sets = ex.setsByProfile[p] || [];
      totalSets += sets.length;
      completedSets += sets.filter((s) => s.completed).length;
    }
  }
  const progressPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  const togglePartnerMode = () => {
    const nextIsPartner = !session.isPartnerMode;
    const nextParticipants: ProfileId[] = nextIsPartner
      ? session.primaryProfile === 'leighton'
        ? ['leighton', 'kini']
        : ['kini', 'leighton']
      : [session.primaryProfile];
    onUpdateSession({
      ...session,
      isPartnerMode: nextIsPartner,
      participants: nextParticipants,
    });
  };

  const getViewingProfile = (exState: ActiveExerciseState): ProfileId => {
    if (exState.onlyProfile) return exState.onlyProfile;
    if (!session.isPartnerMode) return session.primaryProfile;
    return cardProfileMap[exState.instanceId] || activeProfile;
  };

  const updateExercise = (
    instanceId: string,
    updater: (ex: ActiveExerciseState) => ActiveExerciseState
  ) => {
    onUpdateSession({
      ...session,
      exercises: session.exercises.map((e) => (e.instanceId === instanceId ? updater(e) : e)),
    });
  };

  const handleSetFieldChange = (
    instanceId: string,
    profileId: ProfileId,
    setId: string,
    field: SetEditableField,
    value: number | string
  ) => {
    // Weight / reps edits also flow into this person's later, not-yet-completed sets
    updateExercise(instanceId, (ex) => ({
      ...ex,
      setsByProfile: {
        ...ex.setsByProfile,
        [profileId]: applySetFieldChange(ex.setsByProfile[profileId] || [], setId, field, value),
      },
    }));
  };

  const handleDeleteSet = (exState: ActiveExerciseState, profileId: ProfileId, setId: string) => {
    const result = removeSet(exState.setsByProfile[profileId] || [], setId);
    if (!result) return; // never remove the last remaining set
    updateExercise(exState.instanceId, (ex) => ({
      ...ex,
      setsByProfile: {
        ...ex.setsByProfile,
        [profileId]: result.sets,
      },
    }));
    setPendingUndo({
      sessionId: session.id,
      instanceId: exState.instanceId,
      profileId,
      set: result.removed,
      index: result.index,
    });
  };

  const handleUndoDeleteSet = () => {
    if (!pendingUndo || pendingUndo.sessionId !== session.id) {
      setPendingUndo(null);
      return;
    }
    const { instanceId, profileId, set, index } = pendingUndo;
    updateExercise(instanceId, (ex) => ({
      ...ex,
      setsByProfile: {
        ...ex.setsByProfile,
        [profileId]: restoreSet(ex.setsByProfile[profileId] || [], set, index),
      },
    }));
    setPendingUndo(null);
  };

  const handleToggleSetComplete = (
    exState: ActiveExerciseState,
    profileId: ProfileId,
    setId: string
  ) => {
    const exId = getExerciseIdForProfile(exState, profileId);
    const exDef = allExercises[exId];
    const targetSet = exState.setsByProfile[profileId].find((s) => s.id === setId);
    const becomingComplete = targetSet ? !targetSet.completed : false;

    updateExercise(exState.instanceId, (ex) => {
      const prevSets = ex.setsByProfile[profileId] || [];
      const toggled = prevSets.map((s) =>
        s.id === setId ? { ...s, completed: !s.completed } : s
      );
      // When a set is logged off-plan, re-target untouched remaining sets. Only on check (not
      // uncheck) so an accidental uncheck never rewrites values the user typed/cascaded.
      const nextSets =
        exDef && becomingComplete
          ? adaptRemainingSets(
              exDef,
              profiles[profileId],
              getTargetRepsForProfile(ex, profileId),
              history,
              prevSets,
              toggled
            )
          : toggled;
      return {
        ...ex,
        setsByProfile: {
          ...ex.setsByProfile,
          [profileId]: nextSets,
        },
      };
    });

    if (becomingComplete && exState.restSeconds > 0 && exDef) {
      onStartRestTimer(exState.restSeconds, exDef.name);
    }
  };

  const handleAddSet = (exState: ActiveExerciseState, profileId: ProfileId) => {
    const current = exState.setsByProfile[profileId];
    const last = current[current.length - 1];
    const exId = getExerciseIdForProfile(exState, profileId);
    const targetReps = getTargetRepsForProfile(exState, profileId);
    updateExercise(exState.instanceId, (ex) => ({
      ...ex,
      setsByProfile: {
        ...ex.setsByProfile,
        [profileId]: [
          ...current,
          {
            id: `${exId}-${profileId}-extra-${Date.now()}`,
            weight: last?.weight ?? 0,
            reps: last?.reps ?? targetReps,
            distanceMiles: last?.distanceMiles,
            paceNote: last?.paceNote,
            completed: false,
          },
        ],
      },
    }));
  };

  const handleRateExercise = (
    instanceId: string,
    profileId: ProfileId,
    rating: DifficultyRating
  ) => {
    updateExercise(instanceId, (ex) => ({
      ...ex,
      ratingByProfile: {
        ...ex.ratingByProfile,
        [profileId]: ex.ratingByProfile[profileId] === rating ? undefined : rating,
      },
    }));
  };

  const handleSwapExercise = (
    instanceId: string,
    forProfile: ProfileId,
    newExerciseId: string,
    options: { swapBoth: boolean; saveToPlan: boolean },
    createdExercise?: Exercise
  ) => {
    const newEx = createdExercise || allExercises[newExerciseId];
    if (!newEx) return;

    const targetExState = session.exercises.find((e) => e.instanceId === instanceId);
    const swapBoth =
      options.swapBoth && session.isPartnerMode && !targetExState?.onlyProfile;

    updateExercise(instanceId, (ex) => {
      if (swapBoth) {
        const setCountL = ex.setsByProfile.leighton.length || 3;
        const setCountK = ex.setsByProfile.kini.length || 3;
        return {
          ...ex,
          exerciseId: newEx.id,
          exerciseIdByProfile: { leighton: newEx.id, kini: newEx.id },
          isDiverged: false,
          restSeconds: newEx.defaultRestSeconds,
          coachNote: undefined,
          setsByProfile: {
            leighton: buildPrefilledSets(
              newEx,
              profiles.leighton,
              setCountL,
              getTargetRepsForProfile(ex, 'leighton'),
              history
            ),
            kini: buildPrefilledSets(
              newEx,
              profiles.kini,
              setCountK,
              getTargetRepsForProfile(ex, 'kini'),
              history
            ),
          },
          ratingByProfile: {},
        };
      }

      const nextByProfile = {
        leighton: getExerciseIdForProfile(ex, 'leighton'),
        kini: getExerciseIdForProfile(ex, 'kini'),
        [forProfile]: newEx.id,
      };
      const setCount = ex.setsByProfile[forProfile].length || 3;
      return {
        ...ex,
        exerciseId: forProfile === session.primaryProfile ? newEx.id : ex.exerciseId,
        exerciseIdByProfile: nextByProfile,
        isDiverged: !ex.onlyProfile && nextByProfile.leighton !== nextByProfile.kini,
        coachNote: ex.coachNote
          ? { ...ex.coachNote, [forProfile]: undefined }
          : undefined,
        setsByProfile: {
          ...ex.setsByProfile,
          [forProfile]: buildPrefilledSets(
            newEx,
            profiles[forProfile],
            setCount,
            getTargetRepsForProfile(ex, forProfile),
            history
          ),
        },
        ratingByProfile: {
          ...ex.ratingByProfile,
          [forProfile]: undefined,
        },
      };
    });

    if (options.saveToPlan && targetExState) {
      const slot =
        targetExState.syncSlot ??
        session.exercises.findIndex((e) => e.instanceId === instanceId) + 1;
      const paired =
        template && template.owner !== 'partner'
          ? getPairedTemplatesForDay(template.dayNumber)
          : {};
      if (paired.leighton && paired.kini) {
        if (swapBoth) {
          onSetExerciseOverride(paired.leighton.id, slot, newEx.id);
          onSetExerciseOverride(paired.kini.id, slot, newEx.id);
        } else {
          const targetTplId =
            forProfile === 'leighton' ? paired.leighton.id : paired.kini.id;
          onSetExerciseOverride(targetTplId, slot, newEx.id);
        }
      } else {
        onSetExerciseOverride(session.templateId, slot, newEx.id);
      }
    }

    setSwapTarget(null);
    // A swap rebuilds this card's sets, so an older "undo delete" no longer applies
    setPendingUndo((prev) => (prev?.instanceId === instanceId ? null : prev));
  };

  const swapTargetExState = swapTarget
    ? session.exercises.find((e) => e.instanceId === swapTarget.instanceId)
    : null;
  const swapCurrentExId =
    swapTargetExState && swapTarget
      ? getExerciseIdForProfile(swapTargetExState, swapTarget.profileId)
      : null;
  const swapCurrentExercise = swapCurrentExId ? allExercises[swapCurrentExId] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Active Session Sticky Summary Card */}
      <div className={`hero-card ${session.isPartnerMode ? 'partner-glow' : ''}`} style={{ padding: 15 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className={`pill ${session.isPartnerMode ? 'pill-partner' : 'pill-accent'}`}>
                {session.isPartnerMode ? (
                  <>
                    <Users size={11} /> Synced Partner Mode
                  </>
                ) : (
                  <>{profiles[session.primaryProfile].name} · Solo</>
                )}
              </span>
              {session.dayNumber && session.dayNumber <= 5 && (
                <span className="pill">Day {session.dayNumber} of 5</span>
              )}
              <span className="pill tabular">
                <Clock size={11} /> {elapsedMinutes} min
              </span>
            </div>
            <h2 className="section-title" style={{ fontSize: 19 }}>
              {session.templateTitle}
            </h2>
          </div>

          <button
            className="btn-secondary"
            style={{ minHeight: 34, padding: '6px 10px', fontSize: 11, flexShrink: 0 }}
            onClick={togglePartnerMode}
            title="Toggle Partner Mode"
          >
            <Users size={13} />
            {session.isPartnerMode ? 'Solo' : '+ Partner'}
          </button>
        </div>

        {/* Live Progress Bar */}
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
            <span className="xsmall muted" style={{ fontWeight: 600 }}>
              Session Progress
            </span>
            <span className="xsmall tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>
              {completedSets} / {totalSets} sets ({progressPct}%)
            </span>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Run location selector if Easy Run day */}
        {session.focusTag === 'Cardio & Run' && (
          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {RUN_LOCATIONS.map((loc) => {
              const active = session.runLocation === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  className={`pill ${active ? 'pill-accent' : ''}`}
                  style={{
                    padding: '6px 10px',
                    cursor: 'pointer',
                    borderColor: active ? 'var(--accent)' : undefined,
                  }}
                  onClick={() => onUpdateSession({ ...session, runLocation: loc })}
                >
                  <MapPin size={11} /> {loc}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tailored Warm-Up Checklist */}
      {template && template.warmup.length > 0 && (
        <div className="card" style={{ padding: 14 }}>
          <button
            type="button"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
            onClick={() => setWarmupOpen((v) => !v)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={17} color="var(--warn)" />
              <span style={{ fontWeight: 700, fontSize: 14 }}>
                Shared Warm-Up
              </span>
              <span className="pill" style={{ fontSize: 10 }}>
                {session.warmupDone.filter(Boolean).length}/{template.warmup.length}
              </span>
            </div>
            {warmupOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {warmupOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              {template.warmup.map((step, i) => {
                const done = session.warmupDone[i];
                return (
                  <button
                    key={step.title}
                    type="button"
                    className={`guided-step ${done ? 'done' : ''}`}
                    onClick={() => {
                      const next = [...session.warmupDone];
                      next[i] = !next[i];
                      onUpdateSession({ ...session, warmupDone: next });
                    }}
                  >
                    <div
                      className={`check-btn ${done ? 'done' : ''}`}
                      style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, marginTop: 1 }}
                    >
                      {done && <Check size={14} strokeWidth={3} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{step.title}</span>
                        <span className="xsmall muted" style={{ flexShrink: 0 }}>{step.duration}</span>
                      </div>
                      <div className="xsmall muted" style={{ marginTop: 2 }}>
                        {step.cue}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Exercise Cards */}
      {visibleExercises.map((exState, index) => {
        const viewingProfileId = getViewingProfile(exState);
        const viewingProfile = profiles[viewingProfileId];
        const viewingExId = getExerciseIdForProfile(exState, viewingProfileId);
        const exDef = allExercises[viewingExId];
        if (!exDef) return null;

        const leightonExDef = allExercises[getExerciseIdForProfile(exState, 'leighton')];
        const kiniExDef = allExercises[getExerciseIdForProfile(exState, 'kini')];
        const viewingPref = viewingProfile.exercisePreferences?.[exDef.id];

        const viewingSets = exState.setsByProfile[viewingProfileId] || [];
        const viewingRating = exState.ratingByProfile[viewingProfileId];
        const viewingRepsLabel = getRepsLabelForProfile(exState, viewingProfileId);
        const viewingTargetReps = getTargetRepsForProfile(exState, viewingProfileId);
        const viewingTag = exState.tagByProfile?.[viewingProfileId] || exState.tag;
        const canDeleteSets = viewingSets.length > 1;
        const cardUndo =
          pendingUndo &&
          pendingUndo.sessionId === session.id &&
          pendingUndo.instanceId === exState.instanceId
            ? pendingUndo
            : null;

        const renderDeleteSetButton = (setId: string, setNumber: number) =>
          canDeleteSets ? (
            <button
              type="button"
              className="set-delete-btn"
              onClick={() => handleDeleteSet(exState, viewingProfileId, setId)}
              aria-label={`Delete set ${setNumber}`}
              title={`Delete set ${setNumber}`}
            >
              <X size={13} strokeWidth={2.5} />
            </button>
          ) : (
            <span className="set-delete-placeholder" aria-hidden="true" />
          );

        // Live guidance: re-bases remaining-set targets on what's been logged this session
        const rec = getLiveRecommendation(
          exDef,
          viewingProfile,
          viewingTargetReps,
          history,
          viewingSets,
          viewingRating
        );
        const coachExpanded = expandedCoachIds[exState.instanceId] ?? false;

        const activeParticipantsForCard = exState.onlyProfile
          ? session.participants.filter((p) => p === exState.onlyProfile)
          : session.participants;

        const allParticipantsDone = activeParticipantsForCard.every((p) => {
          const sList = exState.setsByProfile[p] || [];
          return sList.length > 0 && sList.every((s) => s.completed);
        });

        const leightonDoneCount = (exState.setsByProfile.leighton || []).filter((s) => s.completed).length;
        const leightonTotalCount = (exState.setsByProfile.leighton || []).length;
        const kiniDoneCount = (exState.setsByProfile.kini || []).filter((s) => s.completed).length;
        const kiniTotalCount = (exState.setsByProfile.kini || []).length;

        const isCardioRun = exDef.loggingType === 'cardio_run';
        const isCardioSteady = exDef.loggingType === 'cardio_steady';
        const isBodyweight = exDef.loggingType === 'bodyweight_reps';
        const isTimedWeight = exDef.loggingType === 'weight_time';

        return (
          <div
            key={exState.instanceId}
            className={`exercise-card ${allParticipantsDone ? 'all-done' : ''}`}
          >
            {/* Header Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                  <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                    #{index + 1}
                  </span>

                  {/* Partner sync status pill */}
                  {session.isPartnerMode && (
                    exState.onlyProfile ? (
                      <span
                        className={`pill ${exState.onlyProfile === 'kini' ? 'pill-coral' : 'pill-lime'}`}
                        style={{ fontSize: 10, padding: '2px 8px' }}
                      >
                        {exState.onlyProfile === 'kini' ? 'Kini Only' : 'Leighton Only'}
                      </span>
                    ) : exState.isDiverged ? (
                      <span className="pill" style={{ fontSize: 10, padding: '2px 8px' }}>
                        <GitFork size={10} /> Split Station
                      </span>
                    ) : (
                      <span className="pill pill-partner" style={{ fontSize: 10, padding: '2px 8px' }}>
                        <Users size={10} /> Together
                      </span>
                    )
                  )}

                  {viewingTag && (
                    <span
                      className={`pill ${
                        viewingTag === 'Weighted Abs' || viewingTag === 'Functional Core'
                          ? 'pill-accent'
                          : ''
                      }`}
                      style={{ fontSize: 10, padding: '2px 8px' }}
                    >
                      {viewingTag === 'Weighted Abs' || viewingTag === 'Functional Core' ? '🔥 ' : ''}
                      {viewingTag}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  style={{
                    textAlign: 'left',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: 0,
                  }}
                  onClick={() =>
                    setExpandedCoachIds((prev) => ({
                      ...prev,
                      [exState.instanceId]: !coachExpanded,
                    }))
                  }
                >
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 17,
                      fontWeight: 700,
                      margin: 0,
                      lineHeight: 1.25,
                    }}
                  >
                    {exDef.name}
                  </h3>
                  <PlayCircle size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
                </button>

                {/* Subtle split station pairing hint */}
                {session.isPartnerMode && exState.isDiverged && leightonExDef && kiniExDef && (
                  <div className="xsmall muted" style={{ marginTop: 3 }}>
                    {viewingProfileId === 'leighton'
                      ? `Meanwhile Kini does: ${kiniExDef.name}`
                      : `Meanwhile Leighton does: ${leightonExDef.name}`}
                  </div>
                )}

                <div
                  className="xsmall muted"
                  style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}
                >
                  <MapPin size={12} color="var(--accent)" />
                  <span>{exDef.gymZone}</span>
                </div>
              </div>

              {/* Like / Dislike + Replace Exercise Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <button
                  type="button"
                  aria-label={`Like ${exDef.name} (show more often)`}
                  title="Like (show more often)"
                  onClick={() =>
                    onSetExercisePreference(
                      viewingProfileId,
                      exDef.id,
                      viewingPref === 'liked' ? undefined : 'liked'
                    )
                  }
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background:
                      viewingPref === 'liked' ? 'var(--success-soft)' : 'var(--surface-2)',
                    border: `1px solid ${
                      viewingPref === 'liked' ? 'var(--success)' : 'var(--border)'
                    }`,
                    color: viewingPref === 'liked' ? 'var(--success)' : 'var(--text-muted)',
                  }}
                >
                  <ThumbsUp size={13} />
                </button>
                <button
                  type="button"
                  aria-label={`Dislike ${exDef.name} (show less often)`}
                  title="Dislike (auto-swap in future workouts)"
                  onClick={() =>
                    onSetExercisePreference(
                      viewingProfileId,
                      exDef.id,
                      viewingPref === 'disliked' ? undefined : 'disliked'
                    )
                  }
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background:
                      viewingPref === 'disliked' ? 'var(--danger-soft)' : 'var(--surface-2)',
                    border: `1px solid ${
                      viewingPref === 'disliked' ? 'var(--danger)' : 'var(--border)'
                    }`,
                    color: viewingPref === 'disliked' ? 'var(--danger)' : 'var(--text-muted)',
                  }}
                >
                  <ThumbsDown size={13} />
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: 32, padding: '5px 9px', fontSize: 11 }}
                  onClick={() =>
                    setSwapTarget({ instanceId: exState.instanceId, profileId: viewingProfileId })
                  }
                >
                  <ArrowLeftRight size={12} /> Replace
                </button>
              </div>
            </div>

            {viewingPref === 'disliked' && (
              <div
                className="xsmall"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontWeight: 600,
                }}
              >
                <span>Disliked for {viewingProfile.name} — auto-swapped next time.</span>
                <button
                  type="button"
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--danger)',
                    textDecoration: 'underline',
                    flexShrink: 0,
                  }}
                  onClick={() =>
                    setSwapTarget({ instanceId: exState.instanceId, profileId: viewingProfileId })
                  }
                >
                  Replace now
                </button>
              </div>
            )}

            {/* Partner Mode Inside-Card Switcher (hidden on solo-only finishers) */}
            {session.isPartnerMode && !exState.onlyProfile && (
              <div className="partner-tab-bar">
                <button
                  type="button"
                  className={`partner-tab ${viewingProfileId === 'leighton' ? 'active-leighton' : ''}`}
                  onClick={() =>
                    setCardProfileMap((prev) => ({ ...prev, [exState.instanceId]: 'leighton' }))
                  }
                >
                  <span>Leighton</span>
                  <span className="tabular" style={{ opacity: 0.85 }}>
                    {leightonDoneCount}/{leightonTotalCount}
                  </span>
                </button>
                <button
                  type="button"
                  className={`partner-tab ${viewingProfileId === 'kini' ? 'active-kini' : ''}`}
                  onClick={() =>
                    setCardProfileMap((prev) => ({ ...prev, [exState.instanceId]: 'kini' }))
                  }
                >
                  <span>Kini</span>
                  <span className="tabular" style={{ opacity: 0.85 }}>
                    {kiniDoneCount}/{kiniTotalCount}
                  </span>
                </button>
              </div>
            )}

            {/* Smart Coach Progression Banner + Expandable Form GIF & Guide */}
            <div className="coach-drawer">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    className={`pill ${
                      rec.progressionTone === 'up'
                        ? 'pill-up'
                        : rec.progressionTone === 'down'
                        ? 'pill-down'
                        : 'pill-accent'
                    }`}
                    style={{ fontSize: 10 }}
                  >
                    <Sparkles size={10} /> {rec.progressionLabel}
                  </span>
                  <span className="xsmall muted" style={{ fontWeight: 600 }}>
                    Target: {viewingRepsLabel}
                  </span>
                </div>

                <button
                  type="button"
                  className="xsmall"
                  style={{
                    color: 'var(--accent)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                  onClick={() =>
                    setExpandedCoachIds((prev) => ({
                      ...prev,
                      [exState.instanceId]: !coachExpanded,
                    }))
                  }
                >
                  {coachExpanded ? <Info size={13} /> : <PlayCircle size={13} />}
                  {coachExpanded ? 'Hide Demo' : 'Form GIF & Guide'}
                </button>
              </div>

              {rec.lastSummary && (
                <div className="xsmall" style={{ fontWeight: 600 }}>
                  {rec.lastSummary}
                </div>
              )}

              <div className="xsmall muted">
                {rec.adjusted ? rec.coachTip : exState.coachNote?.[viewingProfileId] || rec.coachTip}
              </div>

              {!rec.adjusted && rec.nextTimeSummary && (
                <div className="xsmall muted" style={{ fontWeight: 600 }}>
                  {rec.nextTimeSummary}
                </div>
              )}

              {coachExpanded && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <ExerciseDemoViewer
                    exerciseId={exDef.id}
                    exerciseName={exDef.name}
                    compact
                  />

                  <div>
                    <div className="xsmall" style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 2 }}>
                      Why this is in {viewingProfile.name}’s workout:
                    </div>
                    <div className="xsmall muted">{exDef.why[viewingProfileId]}</div>
                  </div>

                  <div>
                    <div className="xsmall" style={{ fontWeight: 700, marginBottom: 4 }}>
                      Setup & Form Cues ({exDef.weightUnitNote}):
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {exDef.setupTips.map((tip, i) => (
                        <li key={i} className="xsmall muted">
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Set Logger Table */}
            {isCardioRun ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {viewingSets.map((s, setIdx) => (
                  <div
                    key={s.id}
                    className="card-subtle"
                    style={{
                      background: s.completed ? 'var(--success-soft)' : 'var(--surface-2)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: canDeleteSets ? '1fr 1fr 44px 28px' : '1fr 1fr 44px',
                        gap: 8,
                        alignItems: 'end',
                      }}
                    >
                      <div>
                        <label className="xsmall muted" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                          Minutes
                        </label>
                        <NumericSetInput
                          value={s.reps}
                          onValueChange={(v) =>
                            handleSetFieldChange(exState.instanceId, viewingProfileId, s.id, 'reps', v)
                          }
                          ariaLabel={`Run ${setIdx + 1} minutes`}
                        />
                      </div>
                      <div>
                        <label className="xsmall muted" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                          Miles
                        </label>
                        <NumericSetInput
                          value={s.distanceMiles}
                          allowDecimal
                          onValueChange={(v) =>
                            handleSetFieldChange(exState.instanceId, viewingProfileId, s.id, 'distanceMiles', v)
                          }
                          ariaLabel={`Run ${setIdx + 1} miles`}
                        />
                      </div>
                      <button
                        type="button"
                        className={`check-btn ${s.completed ? 'done' : ''}`}
                        onClick={() => handleToggleSetComplete(exState, viewingProfileId, s.id)}
                        aria-label="Complete run"
                      >
                        <Check size={18} strokeWidth={3} />
                      </button>
                      {canDeleteSets && renderDeleteSetButton(s.id, setIdx + 1)}
                    </div>
                    <div>
                      <label className="xsmall muted" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                        Pace / Feel Note
                      </label>
                      <input
                        type="text"
                        className="text-input"
                        placeholder="e.g., 10:25/mi easy cruise"
                        value={s.paceNote ?? ''}
                        onChange={(e) =>
                          handleSetFieldChange(
                            exState.instanceId,
                            viewingProfileId,
                            s.id,
                            'paceNote',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : isCardioSteady ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {viewingSets.map((s, setIdx) => (
                  <div
                    key={s.id}
                    className="card-subtle"
                    style={{
                      background: s.completed ? 'var(--success-soft)' : 'var(--surface-2)',
                      display: 'grid',
                      gridTemplateColumns: canDeleteSets ? '90px 1fr 44px 28px' : '90px 1fr 44px',
                      gap: 8,
                      alignItems: 'end',
                    }}
                  >
                    <div>
                      <label className="xsmall muted" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                        Minutes
                      </label>
                      <NumericSetInput
                        value={s.reps}
                        onValueChange={(v) =>
                          handleSetFieldChange(exState.instanceId, viewingProfileId, s.id, 'reps', v)
                        }
                        ariaLabel={`Cardio ${setIdx + 1} minutes`}
                      />
                    </div>
                    <div>
                      <label className="xsmall muted" style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                        Machine &amp; Level
                      </label>
                      <input
                        type="text"
                        className="text-input"
                        style={{ height: 40 }}
                        placeholder="e.g., Stair Climber Lv 6"
                        value={s.paceNote ?? ''}
                        onChange={(e) =>
                          handleSetFieldChange(
                            exState.instanceId,
                            viewingProfileId,
                            s.id,
                            'paceNote',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className={`check-btn ${s.completed ? 'done' : ''}`}
                      onClick={() => handleToggleSetComplete(exState, viewingProfileId, s.id)}
                      aria-label="Complete cardio"
                    >
                      <Check size={18} strokeWidth={3} />
                    </button>
                    {canDeleteSets && renderDeleteSetButton(s.id, setIdx + 1)}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="set-grid-header">
                  <span>Set</span>
                  <span style={{ textAlign: 'center' }}>
                    {isBodyweight
                      ? 'Load'
                      : exDef.id === 'assisted-pullup-dip'
                      ? 'Assist (lbs)'
                      : `Lbs (${exDef.weightUnitNote.includes('per dumbbell') ? 'per DB' : 'total'})`}
                  </span>
                  <span style={{ textAlign: 'center' }}>
                    {isTimedWeight ? 'Seconds' : 'Reps'}
                  </span>
                  <span style={{ textAlign: 'center' }}>Done</span>
                  <span aria-hidden="true" />
                </div>

                {viewingSets.map((s, setIdx) => (
                  <div key={s.id} className={`set-row ${s.completed ? 'completed' : ''}`}>
                    <div className="set-num tabular">{setIdx + 1}</div>
                    {isBodyweight ? (
                      <div
                        className="set-input"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          color: 'var(--text-muted)',
                        }}
                      >
                        Bodyweight
                      </div>
                    ) : (
                      <NumericSetInput
                        value={s.weight}
                        allowDecimal
                        onValueChange={(v) =>
                          handleSetFieldChange(exState.instanceId, viewingProfileId, s.id, 'weight', v)
                        }
                        ariaLabel={`Set ${setIdx + 1} weight`}
                      />
                    )}
                    <NumericSetInput
                      value={s.reps}
                      onValueChange={(v) =>
                        handleSetFieldChange(exState.instanceId, viewingProfileId, s.id, 'reps', v)
                      }
                      ariaLabel={`Set ${setIdx + 1} ${isTimedWeight ? 'seconds' : 'reps'}`}
                    />
                    <button
                      type="button"
                      className={`check-btn ${s.completed ? 'done' : ''}`}
                      onClick={() => handleToggleSetComplete(exState, viewingProfileId, s.id)}
                      aria-label={`Complete set ${setIdx + 1}`}
                    >
                      <Check size={18} strokeWidth={3} />
                    </button>
                    {renderDeleteSetButton(s.id, setIdx + 1)}
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: 12, padding: '6px 8px' }}
                    onClick={() => handleAddSet(exState, viewingProfileId)}
                  >
                    <Plus size={14} /> Add Set
                  </button>
                  {exState.restSeconds > 0 && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ fontSize: 12, padding: '6px 8px' }}
                      onClick={() => onStartRestTimer(exState.restSeconds, exDef.name)}
                    >
                      <Clock size={13} /> Rest {exState.restSeconds}s
                    </button>
                  )}
                </div>
              </div>
            )}

            {cardUndo && (
              <div className="set-undo-bar" role="status">
                <span>
                  Set {cardUndo.index + 1} removed
                  {session.isPartnerMode ? ` for ${profiles[cardUndo.profileId].name}` : ''}
                </span>
                <button type="button" className="set-undo-btn" onClick={handleUndoDeleteSet}>
                  <Undo2 size={13} /> Undo
                </button>
              </div>
            )}

            {/* How Hard Did That Feel? Smart Progression Feedback */}
            <div style={{ paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <div className="xsmall muted" style={{ fontWeight: 600, marginBottom: 6 }}>
                How did that feel for {viewingProfile.name}? (Guides next workout’s weight)
              </div>
              <div className="rating-row">
                {RATING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`rating-pill ${viewingRating === opt.value ? 'selected' : ''}`}
                    onClick={() => handleRateExercise(exState.instanceId, viewingProfileId, opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      {/* Tailored Cool-Down Stretch Guide */}
      {template && template.cooldown.length > 0 && (
        <div className="card" style={{ padding: 14 }}>
          <button
            type="button"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
            onClick={() => setCooldownOpen((v) => !v)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Wind size={17} color="var(--success)" />
              <span style={{ fontWeight: 700, fontSize: 14 }}>
                Cool-Down Stretch Guide
              </span>
              <span className="pill" style={{ fontSize: 10 }}>
                {session.cooldownDone.filter(Boolean).length}/{template.cooldown.length}
              </span>
            </div>
            {cooldownOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {cooldownOpen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
              {template.cooldown.map((step, i) => {
                const done = session.cooldownDone[i];
                return (
                  <button
                    key={step.title}
                    type="button"
                    className={`guided-step ${done ? 'done' : ''}`}
                    onClick={() => {
                      const next = [...session.cooldownDone];
                      next[i] = !next[i];
                      onUpdateSession({ ...session, cooldownDone: next });
                    }}
                  >
                    <div
                      className={`check-btn ${done ? 'done' : ''}`}
                      style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, marginTop: 1 }}
                    >
                      {done && <Check size={14} strokeWidth={3} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{step.title}</span>
                        <span className="xsmall muted" style={{ flexShrink: 0 }}>{step.duration}</span>
                      </div>
                      <div className="xsmall muted" style={{ marginTop: 2 }}>
                        {step.cue}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Session Notes & Finish / Discard Actions */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label className="xsmall muted" style={{ fontWeight: 700 }}>
          Workout Note (Optional)
        </label>
        <textarea
          className="text-area"
          rows={2}
          placeholder="How did energy, form, or today’s session feel?"
          value={session.sessionNote}
          onChange={(e) => onUpdateSession({ ...session, sessionNote: e.target.value })}
        />

        <button
          className={`btn-primary ${session.isPartnerMode ? 'partner-btn' : ''}`}
          onClick={onFinishSession}
        >
          <Trophy size={17} />
          {session.isPartnerMode
            ? 'Finish & Save for Both Leighton & Kini'
            : `Finish & Save ${profiles[session.primaryProfile].name}’s Workout`}
        </button>

        {!confirmDiscard ? (
          <button
            className="btn-ghost"
            style={{ justifyContent: 'center', color: 'var(--danger)' }}
            onClick={() => setConfirmDiscard(true)}
          >
            <Trash2 size={14} /> Cancel Workout
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                setConfirmDiscard(false);
                onDiscardSession();
              }}
            >
              Yes, Discard Session
            </button>
            <button
              className="btn-secondary"
              style={{ flex: 1 }}
              onClick={() => setConfirmDiscard(false)}
            >
              Keep Going
            </button>
          </div>
        )}
      </div>

      {/* Replace Exercise Bottom Sheet (Browse Pre-Loaded or Create New) */}
      {swapTarget && swapTargetExState && swapCurrentExercise && (
        <ReplaceExerciseSheet
          currentExercise={swapCurrentExercise}
          allExercises={allExercises}
          customExercises={customExercises}
          disabledEquipmentIds={disabledEquipmentIds}
          profiles={profiles}
          targetProfileId={swapTarget.profileId}
          targetRepsByProfile={{
            leighton: getTargetRepsForProfile(swapTargetExState, 'leighton'),
            kini: getTargetRepsForProfile(swapTargetExState, 'kini'),
          }}
          history={history}
          isPartnerMode={session.isPartnerMode}
          defaultSwapBoth={
            session.isPartnerMode &&
            !swapTargetExState.isDiverged &&
            !swapTargetExState.onlyProfile
          }
          allowPartnerScopeToggle={session.isPartnerMode && !swapTargetExState.onlyProfile}
          allowSaveToPlan={true}
          planLabel={
            session.dayNumber && session.dayNumber <= 5
              ? `Day ${session.dayNumber} workouts`
              : 'sessions of this workout'
          }
          onCreateExercise={(created) => {
            onCreateExercise(created);
          }}
          onSelectExercise={(newExId, opts, created) => {
            handleSwapExercise(
              swapTargetExState.instanceId,
              swapTarget.profileId,
              newExId,
              opts,
              created
            );
          }}
          onClose={() => setSwapTarget(null)}
        />
      )}
    </div>
  );
};
