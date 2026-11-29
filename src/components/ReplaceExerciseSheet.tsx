import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Plus,
  Search,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import {
  CompletedWorkout,
  Exercise,
  ExerciseCategory,
  LoggingType,
  ProfileId,
  ProfileSettings,
} from '../types';
import { getAvailableSwaps, getRecommendationForExercise } from '../utils/coach';

type MuscleFilterId =
  | 'all'
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'quads'
  | 'glutes'
  | 'hamstrings'
  | 'core'
  | 'fullbody'
  | 'cardio'
  | 'custom';

type CoreMuscleId = Exclude<MuscleFilterId, 'all' | 'custom'>;

const MUSCLE_FILTERS: Array<{ id: CoreMuscleId; label: string }> = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back & Lats' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'arms', label: 'Arms' },
  { id: 'quads', label: 'Quads' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'core', label: 'Core & Abs' },
  { id: 'fullbody', label: 'Full Body' },
  { id: 'cardio', label: 'Cardio' },
];

const MUSCLE_LABEL_MAP: Record<CoreMuscleId, string> = Object.fromEntries(
  MUSCLE_FILTERS.map((m) => [m.id, m.label])
) as Record<CoreMuscleId, string>;

function matchMusclesInToken(token: string): CoreMuscleId[] {
  const t = token.toLowerCase();
  const hits: CoreMuscleId[] = [];
  if (/\b(chest|pec)\b/.test(t)) hits.push('chest');
  if (/\b(back|lats?|mid-back|upper back|lower back|posterior)\b/.test(t)) hits.push('back');
  if (/\b(shoulders?|delts?|rotator)\b/.test(t)) hits.push('shoulders');
  if (/\b(arms?|triceps?|biceps?|forearms?)\b/.test(t)) hits.push('arms');
  if (/\b(quads?|legs?)\b/.test(t)) hits.push('quads');
  if (/\b(glutes?|hips?|inner thighs?)\b/.test(t)) hits.push('glutes');
  if (/\b(hamstrings?)\b/.test(t)) hits.push('hamstrings');
  if (/\b(abs?|core|obliques?|rotational|golf|thoracic|spine)\b/.test(t)) hits.push('core');
  if (/\b(full body)\b/.test(t)) hits.push('fullbody');
  if (/\b(aerobic|endurance|cardio|low-impact|recovery)\b/.test(t)) hits.push('cardio');
  return hits;
}

function getTargetedMuscles(exercise: Exercise): CoreMuscleId[] {
  const ordered: CoreMuscleId[] = [];
  const add = (id: CoreMuscleId) => {
    if (!ordered.includes(id)) ordered.push(id);
  };

  const tokens = exercise.muscleGroup.split(/[·,/&]+/);
  for (const token of tokens) {
    for (const m of matchMusclesInToken(token)) {
      add(m);
    }
  }

  if (ordered.length === 0) {
    if (exercise.category === 'core') add('core');
    else if (exercise.category === 'cardio') add('cardio');
    else if (exercise.category === 'crosstraining') add('fullbody');
  }

  return ordered;
}

function getPrimaryTargetedMuscle(exercise: Exercise): MuscleFilterId {
  return getTargetedMuscles(exercise)[0] || 'all';
}

interface ReplaceExerciseSheetProps {
  currentExercise: Exercise;
  allExercises: Record<string, Exercise>;
  customExercises: Record<string, Exercise>;
  disabledEquipmentIds: string[];
  profiles: Record<ProfileId, ProfileSettings>;
  targetProfileId: ProfileId;
  targetRepsByProfile: Record<ProfileId, number>;
  history: CompletedWorkout[];
  isPartnerMode: boolean;
  defaultSwapBoth: boolean;
  allowPartnerScopeToggle: boolean;
  allowSaveToPlan?: boolean;
  planLabel?: string;
  onSelectExercise: (
    newExerciseId: string,
    options: { swapBoth: boolean; saveToPlan: boolean },
    createdExercise?: Exercise
  ) => void;
  onCreateExercise: (exercise: Exercise) => void;
  onClose: () => void;
}

const MUSCLE_PRESETS: Array<{ label: string; category: ExerciseCategory }> = [
  { label: 'Chest', category: 'strength' },
  { label: 'Back', category: 'strength' },
  { label: 'Shoulders', category: 'strength' },
  { label: 'Arms', category: 'strength' },
  { label: 'Legs & Glutes', category: 'strength' },
  { label: 'Core & Abs', category: 'core' },
  { label: 'Full Body', category: 'crosstraining' },
  { label: 'Cardio', category: 'cardio' },
];

const LOGGING_OPTIONS: Array<{ value: LoggingType; label: string; unitNote: string }> = [
  { value: 'weight_reps', label: 'Weight + Reps', unitNote: 'lbs' },
  { value: 'bodyweight_reps', label: 'Bodyweight', unitNote: 'bodyweight' },
  { value: 'weight_time', label: 'Weight + Time', unitNote: 'lbs · sec' },
  { value: 'cardio_steady', label: 'Steady Cardio', unitNote: 'minutes' },
];

export const ReplaceExerciseSheet: React.FC<ReplaceExerciseSheetProps> = ({
  currentExercise,
  allExercises,
  customExercises,
  disabledEquipmentIds,
  profiles,
  targetProfileId,
  targetRepsByProfile,
  history,
  isPartnerMode,
  defaultSwapBoth,
  allowPartnerScopeToggle,
  allowSaveToPlan = false,
  planLabel,
  onSelectExercise,
  onCreateExercise,
  onClose,
}) => {
  const initialMuscleFilter = useMemo(
    () => getPrimaryTargetedMuscle(currentExercise),
    [currentExercise]
  );

  const [mode, setMode] = useState<'browse' | 'create'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<MuscleFilterId>(initialMuscleFilter);
  const [swapBoth, setSwapBoth] = useState(defaultSwapBoth);
  const [saveToPlan, setSaveToPlan] = useState(false);

  // Create New Exercise form state
  const [newName, setNewName] = useState('');
  const [newMuscle, setNewMuscle] = useState(currentExercise.muscleGroup.split('·')[0].trim() || 'Full Body');
  const [newCategory, setNewCategory] = useState<ExerciseCategory>(currentExercise.category);
  const [newLoggingType, setNewLoggingType] = useState<LoggingType>(
    currentExercise.loggingType === 'cardio_run' ? 'cardio_steady' : currentExercise.loggingType
  );
  const [newWeightL, setNewWeightL] = useState(
    String(currentExercise.baseWeight.leighton || 25)
  );
  const [newWeightK, setNewWeightK] = useState(
    String(currentExercise.baseWeight.kini || 15)
  );
  const [newEquipmentNote, setNewEquipmentNote] = useState('');
  const [newCue, setNewCue] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const prefs = profiles[targetProfileId].exercisePreferences || {};
  const hasCustomExercises = Object.keys(customExercises).length > 0;

  const recommendedSwaps = useMemo(
    () =>
      getAvailableSwaps(
        currentExercise.id,
        disabledEquipmentIds,
        customExercises,
        prefs
      ),
    [currentExercise.id, disabledEquipmentIds, customExercises, prefs]
  );

  const recommendedIds = useMemo(
    () => new Set(recommendedSwaps.map((s) => s.id)),
    [recommendedSwaps]
  );

  const exerciseMusclesMap = useMemo(() => {
    const map = new Map<string, CoreMuscleId[]>();
    for (const ex of Object.values(allExercises)) {
      map.set(ex.id, getTargetedMuscles(ex));
    }
    return map;
  }, [allExercises]);

  const matchesSearch = (ex: Exercise, q: string) => {
    if (!q) return true;
    const muscles = exerciseMusclesMap.get(ex.id) || [];
    const muscleLabels = muscles.map((m) => MUSCLE_LABEL_MAP[m].toLowerCase()).join(' ');
    return (
      ex.name.toLowerCase().includes(q) ||
      ex.muscleGroup.toLowerCase().includes(q) ||
      muscleLabels.includes(q) ||
      ex.gymZone.toLowerCase().includes(q) ||
      ex.category.toLowerCase().includes(q)
    );
  };

  const sortedLibrary = useMemo(() => {
    const prefRank = (id: string) => {
      const p = prefs[id];
      if (p === 'liked') return 2;
      if (p === 'disliked') return 0;
      return 1;
    };

    const q = searchQuery.trim().toLowerCase();

    return Object.values(allExercises)
      .filter((ex) => {
        if (ex.id === currentExercise.id) return false;
        if (activeFilter === 'custom') {
          if (!ex.isCustom) return false;
        } else if (activeFilter !== 'all') {
          const muscles = exerciseMusclesMap.get(ex.id) || [];
          const isRecOnInitialMuscle =
            activeFilter === initialMuscleFilter && recommendedIds.has(ex.id);
          if (!muscles.includes(activeFilter) && !isRecOnInitialMuscle) return false;
        }
        return matchesSearch(ex, q);
      })
      .sort((a, b) => {
        // When filtering by a specific muscle, rank exercises where it is the PRIMARY target first
        if (activeFilter !== 'all' && activeFilter !== 'custom') {
          const aPrimary = (exerciseMusclesMap.get(a.id)?.[0] === activeFilter) ? 1 : 0;
          const bPrimary = (exerciseMusclesMap.get(b.id)?.[0] === activeFilter) ? 1 : 0;
          if (aPrimary !== bPrimary) return bPrimary - aPrimary;
        }
        const pDiff = prefRank(b.id) - prefRank(a.id);
        if (pDiff !== 0) return pDiff;
        if (Boolean(a.isCustom) !== Boolean(b.isCustom)) return a.isCustom ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [
    allExercises,
    currentExercise.id,
    activeFilter,
    initialMuscleFilter,
    recommendedIds,
    exerciseMusclesMap,
    searchQuery,
    prefs,
  ]);

  const allMusclesSearchCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || activeFilter === 'all') return 0;
    return Object.values(allExercises).filter(
      (ex) => ex.id !== currentExercise.id && matchesSearch(ex, q)
    ).length;
  }, [allExercises, currentExercise.id, searchQuery, activeFilter, exerciseMusclesMap]);

  const visibleRecommendedSwaps = useMemo(() => {
    if (searchQuery.trim() || activeFilter === 'custom') return [];
    if (activeFilter === 'all' || activeFilter === initialMuscleFilter) {
      return recommendedSwaps;
    }
    return recommendedSwaps.filter((ex) =>
      (exerciseMusclesMap.get(ex.id) || []).includes(activeFilter)
    );
  }, [searchQuery, activeFilter, initialMuscleFilter, recommendedSwaps, exerciseMusclesMap]);

  const showRecommendedSection = visibleRecommendedSwaps.length > 0;

  const otherExercises = useMemo(() => {
    if (!showRecommendedSection) return sortedLibrary;
    const shownRecIds = new Set(visibleRecommendedSwaps.map((r) => r.id));
    return sortedLibrary.filter((ex) => !shownRecIds.has(ex.id));
  }, [showRecommendedSection, sortedLibrary, visibleRecommendedSwaps]);

  // Put the current exercise's primary targeted muscle first among muscle pills for quick visibility
  const orderedMusclePills = useMemo(() => {
    const pills: Array<{ id: MuscleFilterId; label: string; isTarget?: boolean }> = [
      { id: 'all', label: 'All' },
    ];
    if (initialMuscleFilter !== 'all' && initialMuscleFilter !== 'custom') {
      pills.push({
        id: initialMuscleFilter,
        label: MUSCLE_LABEL_MAP[initialMuscleFilter],
        isTarget: true,
      });
    }
    for (const m of MUSCLE_FILTERS) {
      if (m.id !== initialMuscleFilter) {
        pills.push({ id: m.id, label: m.label });
      }
    }
    if (hasCustomExercises) {
      pills.push({ id: 'custom', label: 'Custom' });
    }
    return pills;
  }, [initialMuscleFilter, hasCustomExercises]);

  const showBothWeights = isPartnerMode && swapBoth;
  const usesWeight = newLoggingType === 'weight_reps' || newLoggingType === 'weight_time';

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setFormError('Please enter an exercise name.');
      return;
    }

    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const id = `custom-${slug || 'move'}-${Date.now().toString(36)}`;

    const weightL = usesWeight ? Math.max(0, Number(newWeightL) || 0) : 0;
    const weightK = usesWeight ? Math.max(0, Number(newWeightK) || 0) : 0;
    const unitNote =
      LOGGING_OPTIONS.find((opt) => opt.value === newLoggingType)?.unitNote || 'lbs';

    const zoneText = newEquipmentNote.trim() || 'Custom Exercise';
    const cueText =
      newCue.trim() || 'Control the tempo through a full, comfortable range of motion.';

    const created: Exercise = {
      id,
      name: trimmedName,
      equipmentId: 'custom',
      gymZone: zoneText,
      muscleGroup: newMuscle.trim() || 'Full Body',
      category: newCategory,
      loggingType: newLoggingType,
      defaultRestSeconds: newCategory === 'cardio' ? 0 : 75,
      weightUnitNote: unitNote,
      incrementLbs: 5,
      baseWeight: {
        leighton: weightL,
        kini: weightK,
      },
      setupTips: [cueText],
      why: {
        leighton: `Custom exercise added for ${newMuscle.trim() || 'your training plan'}.`,
        kini: `Custom exercise added for ${newMuscle.trim() || 'your training plan'}.`,
      },
      swaps: [currentExercise.id],
      isCustom: true,
    };

    onCreateExercise(created);
    onSelectExercise(created.id, { swapBoth, saveToPlan }, created);
  };

  const renderExerciseOption = (alt: Exercise) => {
    const recL = getRecommendationForExercise(
      alt,
      profiles.leighton,
      targetRepsByProfile.leighton,
      history
    );
    const recK = getRecommendationForExercise(
      alt,
      profiles.kini,
      targetRepsByProfile.kini,
      history
    );
    const pref = prefs[alt.id];
    const isDisabledEquip = disabledEquipmentIds.includes(alt.equipmentId);

    return (
      <button
        key={alt.id}
        type="button"
        className="rotation-card"
        style={{
          opacity: pref === 'disliked' || isDisabledEquip ? 0.65 : 1,
          padding: '10px 12px',
        }}
        onClick={() => onSelectExercise(alt.id, { swapBoth, saveToPlan })}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 13.5 }}>{alt.name}</span>
            {alt.isCustom && (
              <span className="pill pill-accent" style={{ fontSize: 9.5, padding: '1px 6px' }}>
                Custom
              </span>
            )}
            {pref === 'liked' && (
              <span
                className="pill"
                style={{
                  fontSize: 9.5,
                  padding: '1px 6px',
                  background: 'var(--success-soft)',
                  color: 'var(--success)',
                  borderColor: 'transparent',
                }}
              >
                <ThumbsUp size={9} /> Liked
              </span>
            )}
            {pref === 'disliked' && (
              <span
                className="pill"
                style={{
                  fontSize: 9.5,
                  padding: '1px 6px',
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  borderColor: 'transparent',
                }}
              >
                <ThumbsDown size={9} /> Disliked
              </span>
            )}
          </div>
          <div className="xsmall muted" style={{ marginTop: 2 }}>
            {alt.muscleGroup} · {alt.gymZone}
          </div>
          {alt.loggingType !== 'bodyweight_reps' &&
            alt.loggingType !== 'cardio_run' &&
            alt.loggingType !== 'cardio_steady' && (
              <div style={{ display: 'flex', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
                {(showBothWeights || targetProfileId === 'leighton') && (
                  <span className="pill pill-lime" style={{ fontSize: 10 }}>
                    Leighton: {recL.suggestedWeight} lbs
                  </span>
                )}
                {(showBothWeights || targetProfileId === 'kini') && (
                  <span className="pill pill-coral" style={{ fontSize: 10 }}>
                    Kini: {recK.suggestedWeight} lbs
                  </span>
                )}
              </div>
            )}
        </div>
        <ArrowLeftRight size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
      </button>
    );
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} style={{ zIndex: 80 }}>
      <div
        className="sheet-panel"
        style={{ maxHeight: '88vh', gap: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <span className="pill pill-accent" style={{ marginBottom: 6 }}>
              <ArrowLeftRight size={11} /> Replace Exercise
            </span>
            <h3 className="section-title" style={{ fontSize: 18 }}>
              Replacing: {currentExercise.name}
            </h3>
            <p className="xsmall muted" style={{ margin: '2px 0 0' }}>
              Pick any pre-loaded move or create your own custom exercise.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close replace exercise sheet"
            style={{ flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Partner Scope Toggle + Save to Plan Option */}
        {(allowPartnerScopeToggle || allowSaveToPlan) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {allowPartnerScopeToggle && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  padding: 3,
                  borderRadius: 12,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSwapBoth(true)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 9,
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    background: swapBoth ? 'var(--surface)' : 'transparent',
                    color: swapBoth ? 'var(--text)' : 'var(--text-muted)',
                    boxShadow: swapBoth ? 'var(--shadow-sm)' : 'none',
                  }}
                >
                  <Users size={12} /> Both Leighton & Kini
                </button>
                <button
                  type="button"
                  onClick={() => setSwapBoth(false)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 9,
                    fontSize: 11.5,
                    fontWeight: 700,
                    background: !swapBoth ? 'var(--surface)' : 'transparent',
                    color: !swapBoth ? 'var(--text)' : 'var(--text-muted)',
                    boxShadow: !swapBoth ? 'var(--shadow-sm)' : 'none',
                  }}
                >
                  Just {profiles[targetProfileId].name}
                </button>
              </div>
            )}

            {allowSaveToPlan && (
              <button
                type="button"
                onClick={() => setSaveToPlan((v) => !v)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 11,
                  background: saveToPlan ? 'var(--accent-soft)' : 'var(--surface-2)',
                  border: `1px solid ${saveToPlan ? 'var(--accent)' : 'var(--border)'}`,
                  textAlign: 'left',
                }}
              >
                <div
                  className={`check-btn ${saveToPlan ? 'done' : ''}`}
                  style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0 }}
                >
                  {saveToPlan && <Check size={12} strokeWidth={3} />}
                </div>
                <span className="xsmall" style={{ fontWeight: 600 }}>
                  Also save as default for future {planLabel || 'workouts on this day'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Mode Switcher: Browse Library vs Create New */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            type="button"
            className={mode === 'browse' ? 'btn-primary' : 'btn-secondary'}
            style={{ minHeight: 38, fontSize: 12.5, padding: '6px 10px' }}
            onClick={() => setMode('browse')}
          >
            <Search size={14} /> Pre-Loaded ({Object.keys(allExercises).length - 1})
          </button>
          <button
            type="button"
            className={mode === 'create' ? 'btn-primary' : 'btn-secondary'}
            style={{ minHeight: 38, fontSize: 12.5, padding: '6px 10px' }}
            onClick={() => setMode('create')}
          >
            <Plus size={14} /> Create New
          </button>
        </div>

        {mode === 'browse' ? (
          <>
            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                color="var(--text-subtle)"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                className="text-input"
                style={{ paddingLeft: 34, paddingRight: searchQuery ? 34 : 12 }}
                placeholder="Search by exercise, muscle, or equipment…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Targeted Muscle Filter Pills */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  className="xsmall muted"
                  style={{
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    fontSize: 10.5,
                  }}
                >
                  Filter by Targeted Muscle
                </span>
                {activeFilter !== 'all' && (
                  <button
                    type="button"
                    className="xsmall"
                    style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 11 }}
                    onClick={() => setActiveFilter('all')}
                  >
                    Show All ({Object.keys(allExercises).length - 1})
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {orderedMusclePills.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`pill ${activeFilter === tab.id ? 'pill-accent' : ''}`}
                    style={{
                      cursor: 'pointer',
                      padding: '5px 10px',
                      fontSize: 11,
                      borderColor: activeFilter === tab.id ? 'var(--accent)' : undefined,
                    }}
                    onClick={() => setActiveFilter(tab.id)}
                  >
                    {tab.label}
                    {tab.isTarget ? ' · Target' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise Results List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {showRecommendedSection && (
                <>
                  <div
                    className="xsmall muted"
                    style={{
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <Sparkles size={11} color="var(--accent)" /> Recommended Swaps
                  </div>
                  {visibleRecommendedSwaps.map(renderExerciseOption)}
                  {otherExercises.length > 0 && (
                    <div
                      className="xsmall muted"
                      style={{
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        marginTop: 6,
                      }}
                    >
                      {activeFilter === 'all'
                        ? `All Pre-Loaded Exercises (${otherExercises.length})`
                        : `More ${MUSCLE_LABEL_MAP[activeFilter as CoreMuscleId]} Exercises (${otherExercises.length})`}
                    </div>
                  )}
                </>
              )}

              {otherExercises.length > 0 ? (
                otherExercises.map(renderExerciseOption)
              ) : (
                !showRecommendedSection && (
                  <div className="card-subtle" style={{ textAlign: 'center', padding: 18 }}>
                    <div className="small" style={{ fontWeight: 700, marginBottom: 4 }}>
                      No matching exercises
                      {activeFilter !== 'all' && activeFilter !== 'custom'
                        ? ` for ${MUSCLE_LABEL_MAP[activeFilter]}`
                        : ''}
                    </div>
                    {allMusclesSearchCount > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ minHeight: 38, fontSize: 12.5 }}
                          onClick={() => setActiveFilter('all')}
                        >
                          Search All Muscles ({allMusclesSearchCount} match
                          {allMusclesSearchCount === 1 ? '' : 'es'})
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="xsmall muted" style={{ marginBottom: 10 }}>
                          Want to add “{searchQuery.trim() || 'this move'}” as a new custom exercise?
                        </div>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ minHeight: 38, fontSize: 12.5 }}
                          onClick={() => {
                            if (searchQuery.trim()) setNewName(searchQuery.trim());
                            setMode('create');
                          }}
                        >
                          <Plus size={14} /> Create “{searchQuery.trim() || 'New Exercise'}”
                        </button>
                      </>
                    )}
                  </div>
                )
              )}

              {searchQuery.trim() &&
                activeFilter !== 'all' &&
                sortedLibrary.length > 0 &&
                allMusclesSearchCount > sortedLibrary.length && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: 36, fontSize: 12, marginTop: 4 }}
                    onClick={() => setActiveFilter('all')}
                  >
                    Show all {allMusclesSearchCount} matches across all muscles
                  </button>
                )}
            </div>
          </>
        ) : (
          <form
            onSubmit={handleCreateSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            {formError && (
              <div
                className="xsmall"
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontWeight: 600,
                }}
              >
                {formError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <label className="xsmall muted" style={{ fontWeight: 700 }}>
                Exercise Name *
              </label>
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Hack Squat, Cable Fly, Farmer’s Walk"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (formError) setFormError(null);
                }}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="xsmall muted" style={{ fontWeight: 700 }}>
                Muscle Group / Focus
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {MUSCLE_PRESETS.map((preset) => {
                  const selected = newMuscle === preset.label;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      className={`pill ${selected ? 'pill-accent' : ''}`}
                      style={{
                        cursor: 'pointer',
                        padding: '4px 9px',
                        fontSize: 11,
                        borderColor: selected ? 'var(--accent)' : undefined,
                      }}
                      onClick={() => {
                        setNewMuscle(preset.label);
                        setNewCategory(preset.category);
                        if (preset.category === 'cardio') {
                          setNewLoggingType('cardio_steady');
                        } else if (newLoggingType === 'cardio_steady') {
                          setNewLoggingType('weight_reps');
                        }
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                className="text-input"
                placeholder="Or type custom muscle group…"
                value={newMuscle}
                onChange={(e) => setNewMuscle(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="xsmall muted" style={{ fontWeight: 700 }}>
                Tracking Style
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {LOGGING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={newLoggingType === opt.value ? 'btn-primary' : 'btn-secondary'}
                    style={{ minHeight: 36, fontSize: 12, padding: '6px 8px' }}
                    onClick={() => setNewLoggingType(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {usesWeight && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: showBothWeights ? '1fr 1fr' : '1fr',
                  gap: 8,
                }}
              >
                {(showBothWeights || targetProfileId === 'leighton') && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label className="xsmall muted" style={{ fontWeight: 700 }}>
                      {showBothWeights ? 'Leighton Start (lbs)' : 'Starting Weight (lbs)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="2.5"
                      className="text-input"
                      value={newWeightL}
                      onChange={(e) => setNewWeightL(e.target.value)}
                    />
                  </div>
                )}
                {(showBothWeights || targetProfileId === 'kini') && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label className="xsmall muted" style={{ fontWeight: 700 }}>
                      {showBothWeights ? 'Kini Start (lbs)' : 'Starting Weight (lbs)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="2.5"
                      className="text-input"
                      value={newWeightK}
                      onChange={(e) => setNewWeightK(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label className="xsmall muted" style={{ fontWeight: 700 }}>
                Equipment / Station (Optional)
              </label>
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Cable Machine, Dumbbells, Plate-Loaded"
                value={newEquipmentNote}
                onChange={(e) => setNewEquipmentNote(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label className="xsmall muted" style={{ fontWeight: 700 }}>
                Form Cue / Note (Optional)
              </label>
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Pause 1 sec at top, slow 2 sec lower"
                value={newCue}
                onChange={(e) => setNewCue(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary">
              <Plus size={16} /> Create & Replace Exercise
            </button>
          </form>
        )}

        <button
          type="button"
          className="btn-ghost"
          style={{ justifyContent: 'center' }}
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
