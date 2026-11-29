import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  Flame,
  Sparkles,
  TrendingUp,
  Users,
  Trash2,
} from 'lucide-react';
import { CompletedWorkout, Exercise, ProfileId, ProfileSettings } from '../types';
import {
  formatRatingLabel,
  getCalendarGrid,
  getPersonalRecords,
  getProfileHistory,
  getStrengthSeries,
  getWeeklyStreak,
} from '../utils/coach';

interface ProgressScreenProps {
  activeProfile: ProfileId;
  profiles: Record<ProfileId, ProfileSettings>;
  history: CompletedWorkout[];
  customExercises: Record<string, Exercise>;
  hasSampleData: boolean;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onDeleteWorkout: (workoutId: string) => void;
}

export const ProgressScreen: React.FC<ProgressScreenProps> = ({
  activeProfile,
  profiles,
  history,
  customExercises,
  hasSampleData,
  onLoadSampleData,
  onClearSampleData,
  onDeleteWorkout,
}) => {
  const profile = profiles[activeProfile];
  const profileHistory = useMemo(
    () => getProfileHistory(history, activeProfile),
    [history, activeProfile]
  );
  const streak = useMemo(
    () => getWeeklyStreak(history, activeProfile),
    [history, activeProfile]
  );
  const prs = useMemo(
    () => getPersonalRecords(history, activeProfile, customExercises),
    [history, activeProfile, customExercises]
  );
  const calendarCells = useMemo(
    () => getCalendarGrid(history, activeProfile, 28),
    [history, activeProfile]
  );

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);

  const activeChartExerciseId =
    selectedExerciseId && prs.some((p) => p.exerciseId === selectedExerciseId)
      ? selectedExerciseId
      : prs[0]?.exerciseId || '';

  const chartSeries = useMemo(
    () =>
      activeChartExerciseId
        ? getStrengthSeries(history, activeProfile, activeChartExerciseId)
        : [],
    [history, activeProfile, activeChartExerciseId]
  );

  const weightDelta =
    chartSeries.length >= 2
      ? Number((chartSeries[chartSeries.length - 1].weight - chartSeries[0].weight).toFixed(1))
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          <div className="section-kicker">{profile.name}’s Progress</div>
          <h1 className="section-title" style={{ fontSize: 24, marginTop: 2 }}>
            Strength & History
          </h1>
        </div>
        {hasSampleData && (
          <button
            className="btn-secondary"
            style={{ minHeight: 34, padding: '6px 10px', fontSize: 11 }}
            onClick={onClearSampleData}
          >
            Clear Sample Data
          </button>
        )}
      </div>

      {/* 3-Tile Consistency Summary */}
      <div className="stat-grid">
        <div className="stat-tile">
          <span className="xsmall muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Flame size={12} color="var(--accent)" /> Streak
          </span>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {streak.currentWeeks}w
          </div>
          <span className="xsmall muted" style={{ fontSize: 11 }}>
            active weeks
          </span>
        </div>

        <div className="stat-tile">
          <span className="xsmall muted">This Week</span>
          <div className="stat-value">{streak.thisWeekCount}</div>
          <span className="xsmall muted" style={{ fontSize: 11 }}>
            workouts
          </span>
        </div>

        <div className="stat-tile">
          <span className="xsmall muted">All-Time</span>
          <div className="stat-value">{streak.totalWorkouts}</div>
          <span className="xsmall muted" style={{ fontSize: 11 }}>
            logged
          </span>
        </div>
      </div>

      {/* Empty State with Optional 1-Tap Sample Preview */}
      {profileHistory.length === 0 && (
        <div className="hero-card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <Sparkles size={26} color="var(--accent)" />
          <h3 className="section-title" style={{ fontSize: 18 }}>
            Ready for Day 1!
          </h3>
          <p className="small muted" style={{ margin: 0, maxWidth: 320 }}>
            Once {profile.name} finishes a workout, your weekly streak, strength charts, and Personal Records will light up right here.
          </p>
          <button
            className="btn-secondary"
            style={{ marginTop: 4 }}
            onClick={onLoadSampleData}
          >
            <Sparkles size={14} /> Preview with 3 Weeks of Sample Data
          </button>
        </div>
      )}

      {/* 28-Day Visual Calendar */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Calendar size={16} color="var(--accent)" />
            <h3 className="section-title" style={{ fontSize: 16 }}>
              Last 28 Days
            </h3>
          </div>
          <span className="xsmall muted">
            {calendarCells.filter((c) => c.workouts.length > 0).length} active days
          </span>
        </div>

        <div className="calendar-grid">
          {calendarCells.map((cell) => {
            const hasW = cell.workouts.length > 0;
            const hasPartner = cell.workouts.some((w) => w.wasPartnerMode);
            return (
              <div
                key={cell.dateKey}
                className={`cal-cell ${hasW ? 'has-workout' : ''} ${cell.isToday ? 'is-today' : ''}`}
                title={
                  hasW
                    ? `${cell.dateKey}: ${cell.workouts.map((w) => w.templateTitle).join(', ')}`
                    : cell.dateKey
                }
              >
                <span className="tabular">{cell.dayNum}</span>
                {hasPartner && (
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: 'var(--bg)',
                      position: 'absolute',
                      bottom: 3,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Strength Progression Chart */}
      {prs.length > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="section-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <TrendingUp size={16} color="var(--accent)" />
              <h3 className="section-title" style={{ fontSize: 16 }}>
                Strength Progression
              </h3>
            </div>
            {chartSeries.length >= 2 && (
              <span className={`pill ${weightDelta >= 0 ? 'pill-up' : 'pill-down'}`}>
                {weightDelta >= 0 ? `+${weightDelta}` : weightDelta} lbs
              </span>
            )}
          </div>

          <select
            className="chart-select"
            value={activeChartExerciseId}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            aria-label="Choose exercise to chart"
          >
            {prs.map((pr) => (
              <option key={pr.exerciseId} value={pr.exerciseId}>
                {pr.exerciseName} (Best: {pr.bestWeight} lbs)
              </option>
            ))}
          </select>

          {chartSeries.length === 1 ? (
            <div className="card-subtle" style={{ textAlign: 'center', padding: 18 }}>
              <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>
                {chartSeries[0].weight} lbs × {chartSeries[0].reps}
              </div>
              <div className="xsmall muted" style={{ marginTop: 4 }}>
                Logged on {chartSeries[0].label} — log this lift one more time to draw your upward trend line!
              </div>
            </div>
          ) : chartSeries.length >= 2 ? (
            <StrengthSvgChart points={chartSeries} />
          ) : null}
        </div>
      )}

      {/* Personal Records Trophy Board */}
      {prs.length > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="section-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Award size={16} color="var(--accent)" />
              <h3 className="section-title" style={{ fontSize: 16 }}>
                Personal Records
              </h3>
            </div>
            <span className="xsmall muted">{prs.length} tracked lifts</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {prs.slice(0, 8).map((pr) => (
              <div
                key={pr.exerciseId}
                className="card-subtle"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{pr.exerciseName}</div>
                  <div className="xsmall muted" style={{ fontSize: 11 }}>
                    {new Date(pr.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {pr.unitNote}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="tabular" style={{ fontWeight: 800, fontSize: 15, color: 'var(--accent)' }}>
                    {pr.bestWeight} lbs
                  </div>
                  <div className="xsmall muted tabular" style={{ fontSize: 11 }}>
                    × {pr.repsAtBest} reps
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Workout History List */}
      {profileHistory.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="section-title" style={{ fontSize: 17 }}>
            Workout History
          </h3>
          {profileHistory.map((w) => {
            const expanded = expandedWorkoutId === w.id;
            const totalCompletedSets = w.exercises.reduce(
              (sum, e) => sum + e.sets.filter((s) => s.completed).length,
              0
            );
            return (
              <div key={w.id} className="card" style={{ padding: 14 }}>
                <button
                  type="button"
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                  }}
                  onClick={() => setExpandedWorkoutId(expanded ? null : w.id)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="xsmall muted" style={{ fontWeight: 700 }}>
                        {new Date(w.date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                        {w.durationMinutes} min
                      </span>
                      {w.wasPartnerMode && (
                        <span className="pill pill-partner" style={{ fontSize: 10, padding: '2px 7px' }}>
                          <Users size={10} /> With {w.partnerName || 'Partner'}
                        </span>
                      )}
                      {w.isSample && (
                        <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                          Sample
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{w.templateTitle}</div>
                    <div className="xsmall muted" style={{ marginTop: 2 }}>
                      {w.exercises.length} exercises · {totalCompletedSets} completed sets
                      {w.runLocation ? ` · ${w.runLocation}` : ''}
                    </div>
                  </div>
                  {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {expanded && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {w.sessionNote && (
                      <div className="card-subtle xsmall" style={{ fontStyle: 'italic' }}>
                        “{w.sessionNote}”
                      </div>
                    )}
                    {w.exercises.map((ex) => {
                      const doneSets = ex.sets.filter((s) => s.completed);
                      return (
                        <div key={ex.exerciseId} className="card-subtle" style={{ padding: '9px 11px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 700, fontSize: 13 }}>{ex.exerciseName}</span>
                            {ex.rating && (
                              <span className="pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                                {formatRatingLabel(ex.rating)}
                              </span>
                            )}
                          </div>
                          <div className="xsmall muted tabular" style={{ marginTop: 4 }}>
                            {ex.loggingType === 'cardio_run'
                              ? doneSets
                                  .map(
                                    (s) =>
                                      `${s.reps} min · ${s.distanceMiles ?? 0} mi${s.paceNote ? ` (${s.paceNote})` : ''}`
                                  )
                                  .join(' | ')
                              : ex.loggingType === 'cardio_steady'
                              ? doneSets
                                  .map((s) => `${s.reps} min${s.paceNote ? ` · ${s.paceNote}` : ''}`)
                                  .join(' | ')
                              : ex.loggingType === 'bodyweight_reps'
                              ? doneSets.map((s, i) => `S${i + 1}: ${s.reps} reps`).join(' · ')
                              : doneSets
                                  .map(
                                    (s) =>
                                      `${s.weight}×${s.reps}${ex.loggingType === 'weight_time' ? 's' : ''}`
                                  )
                                  .join(' · ')}
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ color: 'var(--danger)', alignSelf: 'flex-end', fontSize: 12 }}
                      onClick={() => onDeleteWorkout(w.id)}
                    >
                      <Trash2 size={13} /> Delete Log
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ChartProps {
  points: { label: string; weight: number; reps: number }[];
}

const StrengthSvgChart: React.FC<ChartProps> = ({ points }) => {
  const width = 340;
  const height = 148;
  const padX = 28;
  const padTop = 24;
  const padBottom = 26;

  const weights = points.map((p) => p.weight);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const range = Math.max(5, maxW - minW);
  const chartMin = Math.max(0, minW - range * 0.25);
  const chartMax = maxW + range * 0.25;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      padTop + ((chartMax - p.weight) / Math.max(1, chartMax - chartMin)) * (height - padTop - padBottom);
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`;

  return (
    <div style={{ width: '100%', overflow: 'hidden' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="strengthGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal subtle guide lines */}
        <line
          x1={padX}
          y1={padTop}
          x2={width - padX}
          y2={padTop}
          stroke="var(--border)"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={height - padBottom}
          x2={width - padX}
          y2={height - padBottom}
          stroke="var(--border)"
        />

        {/* Gradient area + line */}
        <path d={areaPath} fill="url(#strengthGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Plotted points */}
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2.5" />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              fill="var(--text)"
              fontSize="11"
              fontWeight="700"
            >
              {c.weight}
            </text>
            <text
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="10"
              fontWeight="600"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};
