import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
  ThumbsUp,
  Users,
  GitFork,
  PlayCircle,
} from 'lucide-react';
import {
  getPairedTemplatesForDay,
  getPartnerTemplates,
  getTemplatesForProfile,
} from '../data/workouts';
import {
  ActiveSession,
  CompletedWorkout,
  Exercise,
  ExercisePreference,
  PrescribedExercise,
  ProfileId,
  ProfileSettings,
  WorkoutTemplate,
} from '../types';
import {
  getAllExercises,
  getWeeklyStreak,
  resolveExerciseForProfile,
  ResolvedExerciseResult,
} from '../utils/coach';
import { preloadExerciseGifs } from '../utils/gifPreloader';
import { ExerciseDetailSheet } from './ExerciseDemoViewer';
import { ReplaceExerciseSheet } from './ReplaceExerciseSheet';

interface TodayScreenProps {
  activeProfile: ProfileId;
  profiles: Record<ProfileId, ProfileSettings>;
  history: CompletedWorkout[];
  activeSession: ActiveSession | null;
  disabledEquipmentIds: string[];
  customExercises: Record<string, Exercise>;
  exerciseOverrides: Record<string, string>;
  onStartWorkout: (template: WorkoutTemplate, isPartnerMode: boolean) => void;
  onResumeWorkout: () => void;
  onCreateExercise: (exercise: Exercise) => void;
  onSetExerciseOverride: (templateId: string, slot: number, exerciseId: string | null) => void;
  onSetExercisePreference: (
    profileId: ProfileId,
    exerciseId: string,
    preference: ExercisePreference | undefined
  ) => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  activeProfile,
  profiles,
  history,
  activeSession,
  disabledEquipmentIds,
  customExercises,
  exerciseOverrides,
  onStartWorkout,
  onResumeWorkout,
  onCreateExercise,
  onSetExerciseOverride,
  onSetExercisePreference,
}) => {
  // Default to Train Together (Partner Mode) since Leighton & Kini train together and only diverge where needed
  const [partnerMode, setPartnerMode] = useState(true);
  const [previewTemplate, setPreviewTemplate] = useState<WorkoutTemplate | null>(null);
  const [detailExercise, setDetailExercise] = useState<{
    exercise: Exercise;
    profileId: ProfileId;
    replaceContext?: {
      templateId: string;
      slot: number;
      isShared: boolean;
      targetRepsByProfile: Record<ProfileId, number>;
      pairedLeightonTemplateId?: string;
      pairedKiniTemplateId?: string;
    };
  } | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<{
    exercise: Exercise;
    profileId: ProfileId;
    templateId: string;
    slot: number;
    isShared: boolean;
    targetRepsByProfile: Record<ProfileId, number>;
    pairedLeightonTemplateId?: string;
    pairedKiniTemplateId?: string;
  } | null>(null);

  const allExercises = getAllExercises(customExercises);
  const leightonCompletedCount = history.filter((w) => w.profileId === 'leighton').length;
  const kiniCompletedCount = history.filter((w) => w.profileId === 'kini').length;

  const resolveTemplateExercises = (tpl: WorkoutTemplate, profId: ProfileId) => {
    const used = new Set<string>();
    const count = profId === 'leighton' ? leightonCompletedCount : kiniCompletedCount;
    return tpl.exercises.map((item, idx) => {
      const slot = item.syncSlot ?? idx + 1;
      const res = resolveExerciseForProfile({
        templateId: tpl.id,
        slot,
        prescribedExerciseId: item.exerciseId,
        profile: profiles[profId],
        disabledEquipmentIds,
        customExercises,
        exerciseOverrides,
        completedWorkoutCount: count,
        usedExerciseIds: used,
      });
      used.add(res.exercise.id);
      return { slot, item, resolved: res };
    });
  };

  const getSyncStatsForDay = (dayNumber: number): { shared: number; split: number } | null => {
    const { leighton, kini } = getPairedTemplatesForDay(dayNumber);
    if (!leighton || !kini) return null;
    const lList = resolveTemplateExercises(leighton, 'leighton');
    const kList = resolveTemplateExercises(kini, 'kini');
    const slots = Array.from(
      new Set([...lList.map((e) => e.slot), ...kList.map((e) => e.slot)])
    );
    let shared = 0;
    let split = 0;
    for (const slot of slots) {
      const l = lList.find((e) => e.slot === slot);
      const k = kList.find((e) => e.slot === slot);
      if (l && k && l.resolved.exercise.id === k.resolved.exercise.id) {
        shared += 1;
      } else {
        split += 1;
      }
    }
    return { shared, split };
  };

  const profile = profiles[activeProfile];
  const otherProfile = profiles[activeProfile === 'leighton' ? 'kini' : 'leighton'];
  const rotation = getTemplatesForProfile(activeProfile);
  const partnerSpecials = getPartnerTemplates();
  const nextIndex = profile.nextRotationIndex % rotation.length;
  const recommendedWorkout = rotation[nextIndex];
  const recommendedResolved = resolveTemplateExercises(recommendedWorkout, activeProfile);
  const streak = getWeeklyStreak(history, activeProfile);

  const isDayOneKickoff = streak.totalWorkouts === 0 && recommendedWorkout.dayNumber === 1;
  const recommendedSync = getSyncStatsForDay(recommendedWorkout.dayNumber);

  type PreviewRow = {
    slot: number;
    l?: PrescribedExercise;
    lResolved?: ResolvedExerciseResult;
    lTemplateId?: string;
    k?: PrescribedExercise;
    kResolved?: ResolvedExerciseResult;
    kTemplateId?: string;
    single?: PrescribedExercise;
    singleResolved?: ResolvedExerciseResult;
    singleTemplateId?: string;
  };

  // Build preview rows (paired when Partner Mode is ON and template is a Day 1-5 synced workout)
  const previewRows: PreviewRow[] = (() => {
    if (!previewTemplate) return [];
    const paired =
      partnerMode && previewTemplate.owner !== 'partner'
        ? getPairedTemplatesForDay(previewTemplate.dayNumber)
        : {};

    if (paired.leighton && paired.kini) {
      const lList = resolveTemplateExercises(paired.leighton, 'leighton');
      const kList = resolveTemplateExercises(paired.kini, 'kini');
      const slots = Array.from(
        new Set([...lList.map((e) => e.slot), ...kList.map((e) => e.slot)])
      ).sort((a, b) => a - b);

      return slots.map((slot) => {
        const lEntry = lList.find((e) => e.slot === slot);
        const kEntry = kList.find((e) => e.slot === slot);
        return {
          slot,
          l: lEntry?.item,
          lResolved: lEntry?.resolved,
          lTemplateId: paired.leighton!.id,
          k: kEntry?.item,
          kResolved: kEntry?.resolved,
          kTemplateId: paired.kini!.id,
        };
      });
    }

    const singleList = resolveTemplateExercises(previewTemplate, activeProfile);
    return singleList.map((entry) => ({
      slot: entry.slot,
      l: previewTemplate.owner === 'kini' ? undefined : entry.item,
      k: previewTemplate.owner === 'leighton' ? undefined : entry.item,
      single: entry.item,
      singleResolved: entry.resolved,
      singleTemplateId: previewTemplate.id,
    }));
  })();

  // Idle-preload the top 5 recommended exercise highlight GIFs on the Today card
  const recommendedHighlightKey = recommendedResolved
    .slice(0, 5)
    .map((entry) => entry.resolved.exercise.id)
    .join(',');

  useEffect(() => {
    if (!recommendedHighlightKey) return;
    return preloadExerciseGifs(recommendedHighlightKey.split(','));
  }, [recommendedHighlightKey]);

  // When a workout preview sheet opens, warm its exercise GIFs immediately
  const previewExerciseKey = previewRows
    .flatMap((row) => [
      row.singleResolved?.exercise.id,
      row.lResolved?.exercise.id,
      row.kResolved?.exercise.id,
    ])
    .filter((id): id is string => Boolean(id))
    .join(',');

  useEffect(() => {
    if (!previewExerciseKey) return;
    return preloadExerciseGifs(previewExerciseKey.split(','), { immediate: true });
  }, [previewExerciseKey]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Greeting + Quick Consistency Pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div className="section-kicker" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Dumbbell size={11} /> 5-Day Training Program
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              margin: '4px 0 2px',
            }}
          >
            {partnerMode ? 'Leighton & Kini' : `Hey ${profile.name}`}
          </h1>
          <p className="xsmall muted" style={{ margin: 0 }}>
            {partnerMode
              ? 'Synced 5-Day Program · Diverge only where goals differ'
              : profile.tagline}
          </p>
        </div>

        <div
          className="card-subtle"
          style={{
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <Flame size={18} color="var(--accent)" />
          <div>
            <div className="tabular" style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1 }}>
              {streak.thisWeekCount} <span className="xsmall muted" style={{ fontWeight: 600 }}>this wk</span>
            </div>
            <div className="xsmall muted" style={{ fontSize: 10 }}>
              {streak.currentWeeks}w streak
            </div>
          </div>
        </div>
      </div>

      {/* Resume Active Session Banner */}
      {activeSession && (
        <div
          className="card"
          style={{
            borderColor: 'var(--accent)',
            background: 'var(--accent-soft)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: 14,
          }}
        >
          <div>
            <div className="xsmall" style={{ fontWeight: 800, color: 'var(--accent)' }}>
              WORKOUT IN PROGRESS
            </div>
            <div style={{ fontWeight: 700, fontSize: 14, marginTop: 2 }}>
              {activeSession.templateTitle}
            </div>
            <div className="xsmall muted">
              {activeSession.isPartnerMode
                ? 'Train Together Mode (Leighton + Kini)'
                : `Solo · ${profiles[activeSession.primaryProfile].name}`}
            </div>
          </div>
          <button
            className="btn-primary"
            style={{ width: 'auto', minHeight: 40, padding: '8px 14px', fontSize: 13 }}
            onClick={onResumeWorkout}
          >
            Resume <ChevronRight size={15} />
          </button>
        </div>
      )}

      {/* Train Together (Partner Mode) Toggle */}
      <button
        type="button"
        className={`partner-toggle-row ${partnerMode ? 'active' : ''}`}
        onClick={() => setPartnerMode((v) => !v)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, textAlign: 'left' }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: partnerMode
                ? 'linear-gradient(135deg, var(--lime), var(--coral))'
                : 'var(--surface-2)',
              color: partnerMode ? '#111114' : 'var(--text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Users size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              Train Together (Partner Mode)
            </div>
            <div className="xsmall muted">
              {partnerMode
                ? 'Synced! Shared stations + auto split-stations where your goals differ.'
                : `Solo ${profile.name} view. Toggle on whenever you’re lifting with ${otherProfile.name}.`}
            </div>
          </div>
        </div>

        <div className={`switch-track ${partnerMode ? 'on' : ''}`}>
          <div className="switch-thumb" />
        </div>
      </button>

      {/* Recommended Next Workout Hero Card */}
      <div className={`hero-card ${partnerMode ? 'partner-glow' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span className={`pill ${partnerMode ? 'pill-partner' : 'pill-accent'}`}>
            <Sparkles size={12} />
            {isDayOneKickoff
              ? 'Program Starts Today · Day 1'
              : partnerMode
              ? `Synced Together · Day ${recommendedWorkout.dayNumber} of 5`
              : `Recommended · Day ${recommendedWorkout.dayNumber} of 5`}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {partnerMode && recommendedSync && (
              <span className="pill" style={{ fontSize: 10 }}>
                {recommendedSync.shared} together · {recommendedSync.split} split
              </span>
            )}
            <span className="pill">
              <Clock size={11} /> ~{recommendedWorkout.estimatedMinutes} min
            </span>
          </div>
        </div>

        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            margin: '0 0 6px',
            lineHeight: 1.2,
          }}
        >
          {recommendedWorkout.title}
        </h2>
        <p className="small muted" style={{ margin: '0 0 12px' }}>
          {recommendedWorkout.summary}
        </p>

        {/* Quick Exercise Highlights (tap any to see form GIF, like/dislike, or replace!) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {recommendedResolved.slice(0, 5).map((entry) => {
            const ex = entry.resolved.exercise;
            const pref = profile.exercisePreferences?.[ex.id];
            const paired = getPairedTemplatesForDay(recommendedWorkout.dayNumber);
            const isSharedSlot = Boolean(
              partnerMode &&
                paired.leighton &&
                paired.kini &&
                paired.leighton.exercises.find((e, i) => (e.syncSlot ?? i + 1) === entry.slot) &&
                paired.kini.exercises.find((e, i) => (e.syncSlot ?? i + 1) === entry.slot)
            );
            return (
              <button
                key={`${entry.slot}-${ex.id}`}
                type="button"
                className="pill"
                style={{ fontSize: 11, cursor: 'pointer' }}
                onClick={() =>
                  setDetailExercise({
                    exercise: ex,
                    profileId: activeProfile,
                    replaceContext: {
                      templateId: recommendedWorkout.id,
                      slot: entry.slot,
                      isShared: isSharedSlot,
                      targetRepsByProfile: {
                        leighton: entry.item.targetReps,
                        kini: entry.item.targetReps,
                      },
                      pairedLeightonTemplateId: paired.leighton?.id,
                      pairedKiniTemplateId: paired.kini?.id,
                    },
                  })
                }
              >
                <PlayCircle size={11} color="var(--accent)" />
                {ex.name}
                {pref === 'liked' && <ThumbsUp size={10} color="var(--success)" />}
              </button>
            );
          })}
          {recommendedWorkout.exercises.length > 5 && (
            <button
              type="button"
              className="pill"
              style={{ cursor: 'pointer' }}
              onClick={() => setPreviewTemplate(recommendedWorkout)}
            >
              +{recommendedWorkout.exercises.length - 5} more
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn-primary ${partnerMode ? 'partner-btn' : ''}`}
            onClick={() => onStartWorkout(recommendedWorkout, partnerMode)}
          >
            <Play size={16} fill="currentColor" />
            {isDayOneKickoff && partnerMode
              ? 'Start Day 1 Together'
              : partnerMode
              ? `Start Day ${recommendedWorkout.dayNumber} Together`
              : `Start ${profile.name}’s Day ${recommendedWorkout.dayNumber}`}
          </button>
          <button
            className="btn-secondary"
            style={{ flexShrink: 0 }}
            onClick={() => setPreviewTemplate(recommendedWorkout)}
          >
            Preview
          </button>
        </div>
      </div>

      {/* Synced 5-Day Flexible Rotation */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="section-header">
          <div>
            <h3 className="section-title">Synced 5-Day Rotation</h3>
            <p className="xsmall muted" style={{ margin: '2px 0 0' }}>
              Every day matches up for Leighton & Kini—tap any day to preview shared & split stations
            </p>
          </div>
        </div>

        {rotation.map((tpl, idx) => {
          const isNext = idx === nextIndex;
          const syncStats = getSyncStatsForDay(tpl.dayNumber);
          return (
            <button
              key={tpl.id}
              type="button"
              className={`rotation-card ${isNext ? 'recommended' : ''}`}
              onClick={() => setPreviewTemplate(tpl)}
            >
              <div className={`day-badge ${isNext ? 'is-next' : ''}`}>
                <span style={{ fontSize: 9, opacity: 0.75, lineHeight: 1 }}>DAY</span>
                <span>{tpl.dayNumber}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{tpl.title}</span>
                  {isNext && (
                    <span className="pill pill-accent" style={{ fontSize: 10, padding: '2px 7px' }}>
                      {isDayOneKickoff ? 'Today' : 'Next'}
                    </span>
                  )}
                </div>
                <div className="xsmall muted" style={{ marginTop: 2 }}>
                  {tpl.subtitle}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                    {tpl.focusTag}
                  </span>
                  {syncStats && (
                    <span className="pill pill-partner" style={{ fontSize: 10, padding: '2px 7px' }}>
                      {syncStats.split === 0
                        ? '100% Together'
                        : `${syncStats.shared} Together · ${syncStats.split} Split`}
                    </span>
                  )}
                  <span className="xsmall muted">~{tpl.estimatedMinutes}m</span>
                </div>
              </div>
              <ChevronRight size={18} color="var(--text-subtle)" />
            </button>
          );
        })}

        {/* Bonus Quick Express Together */}
        {partnerSpecials.length > 0 && (
          <>
            <div className="section-header" style={{ marginTop: 8 }}>
              <div>
                <h3 className="section-title">Express Bonus</h3>
                <p className="xsmall muted" style={{ margin: '2px 0 0' }}>
                  Short on time? 100% identical quick-pin gym stations
                </p>
              </div>
            </div>
            {partnerSpecials.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="rotation-card"
                onClick={() => setPreviewTemplate(tpl)}
              >
                <div
                  className="day-badge"
                  style={{
                    background: 'linear-gradient(135deg, var(--lime-soft), var(--coral-soft))',
                    color: 'var(--text)',
                  }}
                >
                  <Users size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{tpl.title}</div>
                  <div className="xsmall muted" style={{ marginTop: 2 }}>
                    {tpl.subtitle}
                  </div>
                </div>
                <ChevronRight size={18} color="var(--text-subtle)" />
              </button>
            ))}
          </>
        )}
      </div>

      {/* Preview Workout Bottom Sheet */}
      {previewTemplate && (
        <div className="sheet-backdrop" onClick={() => setPreviewTemplate(null)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <span className={`pill ${partnerMode ? 'pill-partner' : 'pill-accent'}`} style={{ marginBottom: 6 }}>
                  {previewTemplate.owner === 'partner'
                    ? 'Express Partner Workout'
                    : `Day ${previewTemplate.dayNumber} · ${previewTemplate.focusTag}`}
                </span>
                <h3 className="section-title" style={{ fontSize: 20 }}>
                  {previewTemplate.title}
                </h3>
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  {previewTemplate.summary}
                </p>
              </div>
            </div>

            <div className="divider" />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="xsmall muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Warm-Up ({previewTemplate.warmup.length} steps) · Tap Any Move for Form GIF
              </div>

              {previewRows.map((row, idx) => {
                // Paired Partner Mode view
                if (partnerMode && previewTemplate.owner !== 'partner') {
                  const lEx = row.lResolved?.exercise;
                  const kEx = row.kResolved?.exercise;
                  const isShared = Boolean(lEx && kEx && lEx.id === kEx.id);
                  const isSolo = !lEx || !kEx;

                  if (isShared && lEx && row.l && row.k) {
                    const reasonBadge =
                      row.lResolved?.reason === 'override' || row.kResolved?.reason === 'override'
                        ? 'Replaced'
                        : row.lResolved?.reason === 'liked_boost' ||
                          row.kResolved?.reason === 'liked_boost'
                        ? 'Liked Boost'
                        : row.lResolved?.reason === 'disliked_swap' ||
                          row.kResolved?.reason === 'disliked_swap'
                        ? 'Auto-Swapped'
                        : null;

                    const sharedReplaceCtx = {
                      templateId: activeProfile === 'leighton' ? row.lTemplateId! : row.kTemplateId!,
                      slot: row.slot,
                      isShared: true,
                      targetRepsByProfile: {
                        leighton: row.l.targetReps,
                        kini: row.k.targetReps,
                      },
                      pairedLeightonTemplateId: row.lTemplateId,
                      pairedKiniTemplateId: row.kTemplateId,
                    };

                    return (
                      <div
                        key={row.slot}
                        className="card-subtle"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          width: '100%',
                        }}
                      >
                        <button
                          type="button"
                          style={{ flex: 1, textAlign: 'left', minWidth: 0 }}
                          onClick={() =>
                            setDetailExercise({
                              exercise: lEx,
                              profileId: activeProfile,
                              replaceContext: sharedReplaceCtx,
                            })
                          }
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2, flexWrap: 'wrap' }}>
                            <span className="pill pill-partner" style={{ fontSize: 10, padding: '1px 6px' }}>
                              Together
                            </span>
                            <span style={{ fontWeight: 700, fontSize: 13 }}>
                              {idx + 1}. {lEx.name}
                            </span>
                            <PlayCircle size={13} color="var(--accent)" />
                            {reasonBadge && (
                              <span className="pill pill-accent" style={{ fontSize: 9.5, padding: '1px 6px' }}>
                                {reasonBadge}
                              </span>
                            )}
                          </div>
                          <div className="xsmall muted">{lEx.gymZone}</div>
                        </button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                          <div style={{ textAlign: 'right' }}>
                            <div className="xsmall tabular" style={{ fontWeight: 700, color: 'var(--lime)' }}>
                              L: {row.l.sets}×{row.l.repsLabel}
                            </div>
                            <div className="xsmall tabular" style={{ fontWeight: 700, color: 'var(--coral)' }}>
                              K: {row.k.sets}×{row.k.repsLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 30, height: 30, borderRadius: 9 }}
                            aria-label={`Replace ${lEx.name}`}
                            title="Replace exercise"
                            onClick={() =>
                              setReplaceTarget({
                                exercise: lEx,
                                profileId: activeProfile,
                                ...sharedReplaceCtx,
                              })
                            }
                          >
                            <ArrowLeftRight size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={row.slot}
                      className="card-subtle"
                      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="pill" style={{ fontSize: 10, padding: '1px 7px' }}>
                          <GitFork size={10} /> {isSolo ? (kEx ? 'Kini Only' : 'Leighton Only') : 'Split Station'}
                        </span>
                        <span className="xsmall muted">Station #{idx + 1}</span>
                      </div>
                      {lEx && row.l && row.lTemplateId && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              flex: 1,
                              minWidth: 0,
                              textAlign: 'left',
                            }}
                            onClick={() =>
                              setDetailExercise({
                                exercise: lEx,
                                profileId: 'leighton',
                                replaceContext: {
                                  templateId: row.lTemplateId!,
                                  slot: row.slot,
                                  isShared: false,
                                  targetRepsByProfile: {
                                    leighton: row.l!.targetReps,
                                    kini: row.k?.targetReps ?? row.l!.targetReps,
                                  },
                                  pairedLeightonTemplateId: row.lTemplateId,
                                  pairedKiniTemplateId: row.kTemplateId,
                                },
                              })
                            }
                          >
                            <span className="xsmall" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                              <PlayCircle size={13} color="var(--lime)" style={{ flexShrink: 0 }} />
                              <span>
                                <span style={{ color: 'var(--lime)' }}>Leighton:</span> {lEx.name}
                              </span>
                            </span>
                            <span className="xsmall muted tabular" style={{ flexShrink: 0 }}>
                              {row.l.sets}×{row.l.repsLabel}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0 }}
                            aria-label={`Replace Leighton's ${lEx.name}`}
                            title="Replace Leighton's exercise"
                            onClick={() =>
                              setReplaceTarget({
                                exercise: lEx,
                                profileId: 'leighton',
                                templateId: row.lTemplateId!,
                                slot: row.slot,
                                isShared: false,
                                targetRepsByProfile: {
                                  leighton: row.l!.targetReps,
                                  kini: row.k?.targetReps ?? row.l!.targetReps,
                                },
                                pairedLeightonTemplateId: row.lTemplateId,
                                pairedKiniTemplateId: row.kTemplateId,
                              })
                            }
                          >
                            <ArrowLeftRight size={12} />
                          </button>
                        </div>
                      )}
                      {kEx && row.k && row.kTemplateId && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              flex: 1,
                              minWidth: 0,
                              textAlign: 'left',
                            }}
                            onClick={() =>
                              setDetailExercise({
                                exercise: kEx,
                                profileId: 'kini',
                                replaceContext: {
                                  templateId: row.kTemplateId!,
                                  slot: row.slot,
                                  isShared: false,
                                  targetRepsByProfile: {
                                    leighton: row.l?.targetReps ?? row.k!.targetReps,
                                    kini: row.k!.targetReps,
                                  },
                                  pairedLeightonTemplateId: row.lTemplateId,
                                  pairedKiniTemplateId: row.kTemplateId,
                                },
                              })
                            }
                          >
                            <span className="xsmall" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                              <PlayCircle size={13} color="var(--coral)" style={{ flexShrink: 0 }} />
                              <span>
                                <span style={{ color: 'var(--coral)' }}>Kini:</span> {kEx.name}
                              </span>
                            </span>
                            <span className="xsmall muted tabular" style={{ flexShrink: 0 }}>
                              {row.k.sets}×{row.k.repsLabel}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0 }}
                            aria-label={`Replace Kini's ${kEx.name}`}
                            title="Replace Kini's exercise"
                            onClick={() =>
                              setReplaceTarget({
                                exercise: kEx,
                                profileId: 'kini',
                                templateId: row.kTemplateId!,
                                slot: row.slot,
                                isShared: false,
                                targetRepsByProfile: {
                                  leighton: row.l?.targetReps ?? row.k!.targetReps,
                                  kini: row.k!.targetReps,
                                },
                                pairedLeightonTemplateId: row.lTemplateId,
                                pairedKiniTemplateId: row.kTemplateId,
                              })
                            }
                          >
                            <ArrowLeftRight size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                // Single-profile preview view
                const item = row.single || row.l || row.k;
                const ex = row.singleResolved?.exercise;
                if (!item || !ex) return null;
                const singleReplaceCtx = {
                  templateId: row.singleTemplateId || previewTemplate.id,
                  slot: row.slot,
                  isShared: false,
                  targetRepsByProfile: {
                    leighton: item.targetReps,
                    kini: item.targetReps,
                  },
                };
                return (
                  <div
                    key={`${ex.id}-${idx}`}
                    className="card-subtle"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                    }}
                  >
                    <button
                      type="button"
                      style={{ flex: 1, textAlign: 'left', minWidth: 0 }}
                      onClick={() =>
                        setDetailExercise({
                          exercise: ex,
                          profileId: activeProfile,
                          replaceContext: singleReplaceCtx,
                        })
                      }
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>
                          {idx + 1}. {ex.name}
                        </span>
                        <PlayCircle size={13} color="var(--accent)" />
                      </div>
                      <div className="xsmall muted" style={{ marginTop: 2 }}>
                        {ex.gymZone}
                      </div>
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div className="tabular" style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)' }}>
                          {item.sets} × {item.repsLabel}
                        </div>
                        {item.tag && (
                          <div className="xsmall muted" style={{ fontSize: 10 }}>
                            {item.tag}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 30, height: 30, borderRadius: 9 }}
                        aria-label={`Replace ${ex.name}`}
                        title="Replace exercise"
                        onClick={() =>
                          setReplaceTarget({
                            exercise: ex,
                            profileId: activeProfile,
                            ...singleReplaceCtx,
                          })
                        }
                      >
                        <ArrowLeftRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button
                className={`btn-primary ${partnerMode || previewTemplate.owner === 'partner' ? 'partner-btn' : ''}`}
                onClick={() => {
                  const usePartner = partnerMode || previewTemplate.owner === 'partner';
                  onStartWorkout(previewTemplate, usePartner);
                  setPreviewTemplate(null);
                }}
              >
                <Dumbbell size={16} />
                {partnerMode || previewTemplate.owner === 'partner'
                  ? `Start Day ${previewTemplate.dayNumber <= 5 ? previewTemplate.dayNumber : ''} Together (Leighton + Kini)`
                  : `Start Solo (${profile.name})`}
              </button>

              {previewTemplate.owner !== 'partner' && (
                <button
                  className="btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    onStartWorkout(previewTemplate, !partnerMode);
                    setPreviewTemplate(null);
                  }}
                >
                  <Users size={15} />{' '}
                  {partnerMode
                    ? `Just ${profile.name} Today (Solo Mode)`
                    : 'Start This Workout Together (Partner Mode)'}
                </button>
              )}

              <button
                className="btn-ghost"
                style={{ justifyContent: 'center' }}
                onClick={() => setPreviewTemplate(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Demo GIF Modal */}
      {detailExercise && (
        <ExerciseDetailSheet
          exercise={detailExercise.exercise}
          profileId={detailExercise.profileId}
          preference={profiles[detailExercise.profileId].exercisePreferences?.[detailExercise.exercise.id]}
          onSetPreference={(pref) =>
            onSetExercisePreference(detailExercise.profileId, detailExercise.exercise.id, pref)
          }
          onRequestReplace={
            detailExercise.replaceContext
              ? () => {
                  const ctx = detailExercise.replaceContext!;
                  setReplaceTarget({
                    exercise: detailExercise.exercise,
                    profileId: detailExercise.profileId,
                    ...ctx,
                  });
                  setDetailExercise(null);
                }
              : undefined
          }
          onClose={() => setDetailExercise(null)}
        />
      )}

      {/* Replace Exercise Modal (from Today Preview / Detail) */}
      {replaceTarget && (
        <ReplaceExerciseSheet
          currentExercise={replaceTarget.exercise}
          allExercises={allExercises}
          customExercises={customExercises}
          disabledEquipmentIds={disabledEquipmentIds}
          profiles={profiles}
          targetProfileId={replaceTarget.profileId}
          targetRepsByProfile={replaceTarget.targetRepsByProfile}
          history={history}
          isPartnerMode={partnerMode}
          defaultSwapBoth={replaceTarget.isShared}
          allowPartnerScopeToggle={
            partnerMode &&
            Boolean(replaceTarget.pairedLeightonTemplateId && replaceTarget.pairedKiniTemplateId)
          }
          allowSaveToPlan={false}
          onCreateExercise={onCreateExercise}
          onSelectExercise={(newExId, opts) => {
            if (
              opts.swapBoth &&
              replaceTarget.pairedLeightonTemplateId &&
              replaceTarget.pairedKiniTemplateId
            ) {
              onSetExerciseOverride(replaceTarget.pairedLeightonTemplateId, replaceTarget.slot, newExId);
              onSetExerciseOverride(replaceTarget.pairedKiniTemplateId, replaceTarget.slot, newExId);
            } else {
              onSetExerciseOverride(replaceTarget.templateId, replaceTarget.slot, newExId);
            }
            setReplaceTarget(null);
          }}
          onClose={() => setReplaceTarget(null)}
        />
      )}
    </div>
  );
};
