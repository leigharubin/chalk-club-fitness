import React, { useState } from 'react';
import {
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
  Users,
  MapPin,
} from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import { getPartnerTemplates, getTemplatesForProfile } from '../data/workouts';
import {
  ActiveSession,
  CompletedWorkout,
  ProfileId,
  ProfileSettings,
  WorkoutTemplate,
} from '../types';
import { getWeeklyStreak } from '../utils/coach';

interface TodayScreenProps {
  activeProfile: ProfileId;
  profiles: Record<ProfileId, ProfileSettings>;
  history: CompletedWorkout[];
  activeSession: ActiveSession | null;
  onStartWorkout: (template: WorkoutTemplate, isPartnerMode: boolean) => void;
  onResumeWorkout: () => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  activeProfile,
  profiles,
  history,
  activeSession,
  onStartWorkout,
  onResumeWorkout,
}) => {
  const [partnerMode, setPartnerMode] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<WorkoutTemplate | null>(null);

  const profile = profiles[activeProfile];
  const otherProfile = profiles[activeProfile === 'leighton' ? 'kini' : 'leighton'];
  const rotation = getTemplatesForProfile(activeProfile);
  const partnerSpecials = getPartnerTemplates();
  const nextIndex = profile.nextRotationIndex % rotation.length;
  const recommendedWorkout = rotation[nextIndex];
  const streak = getWeeklyStreak(history, activeProfile);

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
            Hey {profile.name}
          </h1>
          <p className="xsmall muted" style={{ margin: 0 }}>
            {profile.tagline}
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
              {activeSession.isPartnerMode ? 'Train Together Mode (Leighton + Kini)' : `Solo · ${profiles[activeSession.primaryProfile].name}`}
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
                ? `Synced! Both Leighton & Kini’s weights will show on every set.`
                : `Working out with ${otherProfile.name} today? Sync to one workout with separate weights.`}
            </div>
          </div>
        </div>

        <div className={`switch-track ${partnerMode ? 'on' : ''}`}>
          <div className="switch-thumb" />
        </div>
      </button>

      {/* Recommended Next Workout Hero Card */}
      <div className={`hero-card ${partnerMode ? 'partner-glow' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <span className={`pill ${partnerMode ? 'pill-partner' : 'pill-accent'}`}>
            <Sparkles size={12} />
            {partnerMode ? 'Partner Ready · Next Up' : `Recommended · Day ${recommendedWorkout.dayNumber} of 5`}
          </span>
          <span className="pill">
            <Clock size={11} /> ~{recommendedWorkout.estimatedMinutes} min
          </span>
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

        {/* Quick Exercise Highlights */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {recommendedWorkout.exercises.slice(0, 5).map((item) => {
            const ex = EXERCISES[item.exerciseId];
            if (!ex) return null;
            return (
              <span key={item.exerciseId} className="pill" style={{ fontSize: 11 }}>
                {item.tag === 'Weighted Abs' || item.tag === 'Functional Core' ? '🔥 ' : ''}
                {ex.name}
              </span>
            );
          })}
          {recommendedWorkout.exercises.length > 5 && (
            <span className="pill">+{recommendedWorkout.exercises.length - 5} more</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn-primary ${partnerMode ? 'partner-btn' : ''}`}
            onClick={() => onStartWorkout(recommendedWorkout, partnerMode)}
          >
            <Play size={16} fill="currentColor" />
            {partnerMode ? 'Start Together (Leighton + Kini)' : `Start ${profile.name}’s Workout`}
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

      {/* Partner Specials when Partner Mode is active (or available anytime) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="section-header">
          <div>
            <h3 className="section-title">
              {partnerMode ? 'Built for Training Together' : 'Flexible 5-Day Rotation'}
            </h3>
            <p className="xsmall muted" style={{ margin: '2px 0 0' }}>
              {partnerMode
                ? 'Quick dumbbell & cable stations so you can swap turns seamlessly at Chalk'
                : 'Pick any workout whenever you go — zero guilt if you skip a day'}
            </p>
          </div>
        </div>

        {partnerMode &&
          partnerSpecials.map((tpl) => (
            <div key={tpl.id} className="rotation-card" style={{ borderColor: 'var(--border-strong)' }}>
              <div
                className="day-badge"
                style={{
                  background: 'linear-gradient(135deg, var(--lime), var(--coral))',
                  color: '#111114',
                  borderColor: 'transparent',
                }}
              >
                <Users size={16} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{tpl.title}</span>
                </div>
                <div className="xsmall muted" style={{ marginTop: 2 }}>
                  {tpl.subtitle}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <span className="xsmall muted">~{tpl.estimatedMinutes} min</span>
                  <span className="xsmall muted">·</span>
                  <span className="xsmall muted">{tpl.exercises.length} exercises</span>
                </div>
              </div>
              <button
                className="btn-secondary"
                style={{ padding: '8px 12px', minHeight: 36 }}
                onClick={() => setPreviewTemplate(tpl)}
              >
                Open
              </button>
            </div>
          ))}

        {partnerMode && (
          <div className="section-header" style={{ marginTop: 6 }}>
            <h3 className="section-title">{profile.name}’s 5-Day Plan (Syncable Together)</h3>
          </div>
        )}

        {rotation.map((tpl, idx) => {
          const isNext = idx === nextIndex;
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
                  {isNext && <span className="pill pill-accent" style={{ fontSize: 10, padding: '2px 7px' }}>Next</span>}
                </div>
                <div className="xsmall muted" style={{ marginTop: 2 }}>
                  {tpl.subtitle}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                    {tpl.focusTag}
                  </span>
                  <span className="xsmall muted">~{tpl.estimatedMinutes} min</span>
                  <span className="xsmall muted">· {tpl.exercises.length} moves</span>
                </div>
              </div>
              <ChevronRight size={18} color="var(--text-subtle)" />
            </button>
          );
        })}

        {!partnerMode && (
          <>
            <div className="section-header" style={{ marginTop: 8 }}>
              <div>
                <h3 className="section-title">Partner Specials</h3>
                <p className="xsmall muted" style={{ margin: '2px 0 0' }}>
                  Shared Chalk workouts built for Leighton + Kini side-by-side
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
                <span className="pill pill-accent" style={{ marginBottom: 6 }}>
                  {previewTemplate.owner === 'partner'
                    ? 'Partner Special'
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
                Warm-Up ({previewTemplate.warmup.length} quick steps) + Workout Plan
              </div>
              {previewTemplate.exercises.map((item, idx) => {
                const ex = EXERCISES[item.exerciseId];
                if (!ex) return null;
                return (
                  <div
                    key={`${item.exerciseId}-${idx}`}
                    className="card-subtle"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {idx + 1}. {ex.name}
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
                  ? 'Start Together (Leighton + Kini)'
                  : `Start Solo (${profile.name})`}
              </button>

              {previewTemplate.owner !== 'partner' && !partnerMode && (
                <button
                  className="btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    onStartWorkout(previewTemplate, true);
                    setPreviewTemplate(null);
                  }}
                >
                  <Users size={15} /> Start This Workout Together (Partner Mode)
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
    </div>
  );
};
