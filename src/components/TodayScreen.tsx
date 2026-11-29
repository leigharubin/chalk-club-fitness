import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
  Users,
  MapPin,
  GitFork,
  PlayCircle,
} from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import {
  getPairedTemplatesForDay,
  getPartnerTemplates,
  getTemplatesForProfile,
} from '../data/workouts';
import {
  ActiveSession,
  CompletedWorkout,
  Exercise,
  PrescribedExercise,
  ProfileId,
  ProfileSettings,
  WorkoutTemplate,
} from '../types';
import { getWeeklyStreak } from '../utils/coach';
import { preloadExerciseGifs } from '../utils/gifPreloader';
import { ExerciseDetailSheet } from './ExerciseDemoViewer';

interface TodayScreenProps {
  activeProfile: ProfileId;
  profiles: Record<ProfileId, ProfileSettings>;
  history: CompletedWorkout[];
  activeSession: ActiveSession | null;
  onStartWorkout: (template: WorkoutTemplate, isPartnerMode: boolean) => void;
  onResumeWorkout: () => void;
}

function getSyncStatsForDay(dayNumber: number): { shared: number; split: number } | null {
  const { leighton, kini } = getPairedTemplatesForDay(dayNumber);
  if (!leighton || !kini) return null;
  const slots = Array.from(
    new Set([
      ...leighton.exercises.map((e, i) => e.syncSlot ?? i + 1),
      ...kini.exercises.map((e, i) => e.syncSlot ?? i + 1),
    ])
  );
  let shared = 0;
  let split = 0;
  for (const slot of slots) {
    const l = leighton.exercises.find((e, i) => (e.syncSlot ?? i + 1) === slot);
    const k = kini.exercises.find((e, i) => (e.syncSlot ?? i + 1) === slot);
    if (l && k && l.exerciseId === k.exerciseId) {
      shared += 1;
    } else {
      split += 1;
    }
  }
  return { shared, split };
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  activeProfile,
  profiles,
  history,
  activeSession,
  onStartWorkout,
  onResumeWorkout,
}) => {
  // Default to Train Together (Partner Mode) since Leighton & Kini train together and only diverge where needed
  const [partnerMode, setPartnerMode] = useState(true);
  const [previewTemplate, setPreviewTemplate] = useState<WorkoutTemplate | null>(null);
  const [detailExercise, setDetailExercise] = useState<{
    exercise: Exercise;
    profileId: ProfileId;
  } | null>(null);

  const profile = profiles[activeProfile];
  const otherProfile = profiles[activeProfile === 'leighton' ? 'kini' : 'leighton'];
  const rotation = getTemplatesForProfile(activeProfile);
  const partnerSpecials = getPartnerTemplates();
  const nextIndex = profile.nextRotationIndex % rotation.length;
  const recommendedWorkout = rotation[nextIndex];
  const streak = getWeeklyStreak(history, activeProfile);

  const isDayOneKickoff = streak.totalWorkouts === 0 && recommendedWorkout.dayNumber === 1;
  const recommendedSync = getSyncStatsForDay(recommendedWorkout.dayNumber);

  type PreviewRow = {
    slot: number;
    l?: PrescribedExercise;
    k?: PrescribedExercise;
    single?: PrescribedExercise;
  };

  // Build preview rows (paired when Partner Mode is ON and template is a Day 1-5 synced workout)
  const previewRows: PreviewRow[] = (() => {
    if (!previewTemplate) return [];
    const paired =
      partnerMode && previewTemplate.owner !== 'partner'
        ? getPairedTemplatesForDay(previewTemplate.dayNumber)
        : {};

    if (paired.leighton && paired.kini) {
      const slots = Array.from(
        new Set([
          ...paired.leighton.exercises.map((e, i) => e.syncSlot ?? i + 1),
          ...paired.kini.exercises.map((e, i) => e.syncSlot ?? i + 1),
        ])
      ).sort((a, b) => a - b);

      return slots.map((slot) => {
        const l = paired.leighton!.exercises.find((e, i) => (e.syncSlot ?? i + 1) === slot);
        const k = paired.kini!.exercises.find((e, i) => (e.syncSlot ?? i + 1) === slot);
        return { slot, l, k };
      });
    }

    return previewTemplate.exercises.map((item, idx) => ({
      slot: idx + 1,
      l: previewTemplate.owner === 'kini' ? undefined : item,
      k: previewTemplate.owner === 'leighton' ? undefined : item,
      single: item,
    }));
  })();

  // Idle-preload the top 5 recommended exercise highlight GIFs on the Today card
  const recommendedHighlightKey = recommendedWorkout.exercises
    .slice(0, 5)
    .map((item) => item.exerciseId)
    .join(',');

  useEffect(() => {
    if (!recommendedHighlightKey) return;
    return preloadExerciseGifs(recommendedHighlightKey.split(','));
  }, [recommendedHighlightKey]);

  // When a workout preview sheet opens, warm its exercise GIFs immediately
  const previewExerciseKey = previewRows
    .flatMap((row) => [row.single?.exerciseId, row.l?.exerciseId, row.k?.exerciseId])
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
            <MapPin size={11} /> Chalk Gyms · 193 N 9th St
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
              ? 'Synced 5-Day Chalk Program · Diverge only where goals differ'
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
                ? 'Synced! Shared Chalk stations + auto split-stations where your goals differ.'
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

        {/* Quick Exercise Highlights (tap any to see form GIF!) */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {recommendedWorkout.exercises.slice(0, 5).map((item) => {
            const ex = EXERCISES[item.exerciseId];
            if (!ex) return null;
            return (
              <button
                key={item.exerciseId}
                type="button"
                className="pill"
                style={{ fontSize: 11, cursor: 'pointer' }}
                onClick={() => setDetailExercise({ exercise: ex, profileId: activeProfile })}
              >
                <PlayCircle size={11} color="var(--accent)" />
                {ex.name}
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
                  Short on time? 100% identical quick-pin Chalk stations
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
                  const lEx = row.l ? EXERCISES[row.l.exerciseId] : undefined;
                  const kEx = row.k ? EXERCISES[row.k.exerciseId] : undefined;
                  const isShared = lEx && kEx && lEx.id === kEx.id;
                  const isSolo = !lEx || !kEx;

                  if (isShared && lEx && row.l && row.k) {
                    return (
                      <button
                        key={row.slot}
                        type="button"
                        className="card-subtle"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                        onClick={() => setDetailExercise({ exercise: lEx, profileId: activeProfile })}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2, flexWrap: 'wrap' }}>
                            <span className="pill pill-partner" style={{ fontSize: 10, padding: '1px 6px' }}>
                              Together
                            </span>
                            <span style={{ fontWeight: 700, fontSize: 13 }}>
                              {idx + 1}. {lEx.name}
                            </span>
                            <PlayCircle size={13} color="var(--accent)" />
                          </div>
                          <div className="xsmall muted">{lEx.chalkZone}</div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="xsmall tabular" style={{ fontWeight: 700, color: 'var(--lime)' }}>
                            L: {row.l.sets}×{row.l.repsLabel}
                          </div>
                          <div className="xsmall tabular" style={{ fontWeight: 700, color: 'var(--coral)' }}>
                            K: {row.k.sets}×{row.k.repsLabel}
                          </div>
                        </div>
                      </button>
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
                      {lEx && row.l && (
                        <button
                          type="button"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            width: '100%',
                            textAlign: 'left',
                          }}
                          onClick={() => setDetailExercise({ exercise: lEx, profileId: 'leighton' })}
                        >
                          <span className="xsmall" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <PlayCircle size={13} color="var(--lime)" style={{ flexShrink: 0 }} />
                            <span>
                              <span style={{ color: 'var(--lime)' }}>Leighton:</span> {lEx.name}
                            </span>
                          </span>
                          <span className="xsmall muted tabular" style={{ flexShrink: 0 }}>
                            {row.l.sets}×{row.l.repsLabel}
                          </span>
                        </button>
                      )}
                      {kEx && row.k && (
                        <button
                          type="button"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            width: '100%',
                            textAlign: 'left',
                          }}
                          onClick={() => setDetailExercise({ exercise: kEx, profileId: 'kini' })}
                        >
                          <span className="xsmall" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <PlayCircle size={13} color="var(--coral)" style={{ flexShrink: 0 }} />
                            <span>
                              <span style={{ color: 'var(--coral)' }}>Kini:</span> {kEx.name}
                            </span>
                          </span>
                          <span className="xsmall muted tabular" style={{ flexShrink: 0 }}>
                            {row.k.sets}×{row.k.repsLabel}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                }

                // Single-profile preview view
                const item = 'single' in row && row.single ? row.single : row.l || row.k;
                if (!item) return null;
                const ex = EXERCISES[item.exerciseId];
                if (!ex) return null;
                return (
                  <button
                    key={`${item.exerciseId}-${idx}`}
                    type="button"
                    className="card-subtle"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                    onClick={() => setDetailExercise({ exercise: ex, profileId: activeProfile })}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span>
                          {idx + 1}. {ex.name}
                        </span>
                        <PlayCircle size={13} color="var(--accent)" />
                      </div>
                      <div className="xsmall muted" style={{ marginTop: 2 }}>
                        {ex.chalkZone}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="tabular" style={{ fontWeight: 700, fontSize: 12, color: 'var(--accent)' }}>
                        {item.sets} × {item.repsLabel}
                      </div>
                      {item.tag && (
                        <div className="xsmall muted" style={{ fontSize: 10 }}>
                          {item.tag}
                        </div>
                      )}
                    </div>
                  </button>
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
          onClose={() => setDetailExercise(null)}
        />
      )}
    </div>
  );
};
