import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  MapPin,
  PlayCircle,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { EXERCISE_MEDIA, getGifFallbackUrl } from '../data/exerciseMedia';
import { Exercise, ExercisePreference, ProfileId } from '../types';
import { isGifLoaded, markGifLoaded, preloadGifUrl } from '../utils/gifPreloader';

interface ExerciseDemoViewerProps {
  exerciseId: string;
  exerciseName: string;
  compact?: boolean;
}

export const ExerciseDemoViewer: React.FC<ExerciseDemoViewerProps> = (props) => {
  if (!EXERCISE_MEDIA[props.exerciseId]) return null;
  return <ExerciseDemoViewerInner key={props.exerciseId} {...props} />;
};

const ExerciseDemoViewerInner: React.FC<ExerciseDemoViewerProps> = ({
  exerciseId,
  exerciseName,
  compact = false,
}) => {
  const media = EXERCISE_MEDIA[exerciseId];
  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [useFallback, setUseFallback] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const primaryUrl = media
    ? activeIndex === 1 && media.secondaryGifUrl
      ? media.secondaryGifUrl
      : media.gifUrl
    : '';
  const fallbackUrl = primaryUrl ? getGifFallbackUrl(primaryUrl) : null;
  const activeUrl = useFallback && fallbackUrl ? fallbackUrl : primaryUrl;

  const [loaded, setLoaded] = useState(() => (activeUrl ? isGifLoaded(activeUrl) : false));
  const [errored, setErrored] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Sync load/error flags whenever the resolved image URL or retry attempt changes
  useLayoutEffect(() => {
    if (!activeUrl) return;
    setErrored(false);
    const img = imgRef.current;
    if (isGifLoaded(activeUrl) || (img && img.complete && img.naturalWidth > 0)) {
      markGifLoaded(activeUrl);
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [activeUrl, retryCount]);

  // Warm the secondary demo GIF in the background so toggling Demo 1 <-> Demo 2 is instant
  useEffect(() => {
    if (media?.secondaryGifUrl) {
      void preloadGifUrl(media.secondaryGifUrl);
    }
  }, [media?.secondaryGifUrl]);

  if (!media) return null;

  const handleLoad = () => {
    markGifLoaded(activeUrl);
    setLoaded(true);
    setErrored(false);
  };

  const handleError = () => {
    if (!useFallback && fallbackUrl) {
      setUseFallback(true);
      setLoaded(false);
      return;
    }
    setLoaded(false);
    setErrored(true);
  };

  const handleRetry = () => {
    setUseFallback(false);
    setErrored(false);
    setLoaded(false);
    setRetryCount((c) => c + 1);
  };

  const handleSelectDemo = (nextIndex: 0 | 1) => {
    if (nextIndex === activeIndex) return;
    setUseFallback(false);
    setErrored(false);
    setActiveIndex(nextIndex);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: compact ? 185 : 220,
          borderRadius: 14,
          background: '#ffffff',
          border: '1px solid var(--border-strong)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {!loaded && !errored && (
          <div
            className="xsmall"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#5a5a66',
              fontWeight: 600,
              background: '#f6f5f0',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          >
            Loading movement demo…
          </div>
        )}

        {errored ? (
          <div
            className="xsmall"
            style={{
              padding: 16,
              textAlign: 'center',
              color: '#5a5a66',
              fontWeight: 600,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span>
              Demo GIF couldn’t load right now—check your connection or follow the setup cues below.
            </span>
            <button
              type="button"
              onClick={handleRetry}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 999,
                background: '#111114',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <RefreshCw size={12} /> Retry GIF
            </button>
          </div>
        ) : (
          <img
            ref={imgRef}
            key={`${activeUrl}-${retryCount}`}
            src={activeUrl}
            alt={`${exerciseName} form demonstration`}
            loading="eager"
            decoding="async"
            onLoad={handleLoad}
            onError={handleError}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              display: 'block',
              opacity: loaded ? 1 : 0,
              transition: 'opacity 140ms ease',
            }}
          />
        )}

        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            padding: '3px 8px',
            borderRadius: 999,
            background: 'rgba(15, 15, 18, 0.78)',
            color: '#f7f7f5',
            fontSize: 10,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            letterSpacing: '0.03em',
            zIndex: 2,
          }}
        >
          <PlayCircle size={11} /> FORM GIF
        </div>

        {media.secondaryGifUrl && (
          <div
            style={{
              position: 'absolute',
              bottom: 8,
              right: 8,
              display: 'flex',
              gap: 4,
              background: 'rgba(15, 15, 18, 0.8)',
              padding: 3,
              borderRadius: 999,
              zIndex: 2,
            }}
          >
            <button
              type="button"
              onClick={() => handleSelectDemo(0)}
              style={{
                padding: '3px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                background: activeIndex === 0 ? '#ffffff' : 'transparent',
                color: activeIndex === 0 ? '#111114' : '#e4e4e7',
              }}
            >
              Demo 1
            </button>
            <button
              type="button"
              onClick={() => handleSelectDemo(1)}
              style={{
                padding: '3px 8px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 700,
                background: activeIndex === 1 ? '#ffffff' : 'transparent',
                color: activeIndex === 1 ? '#111114' : '#e4e4e7',
              }}
            >
              Demo 2
            </button>
          </div>
        )}
      </div>

      {media.caption && (
        <div
          className="xsmall"
          style={{
            fontWeight: 600,
            color: 'var(--text-muted)',
            textAlign: 'center',
          }}
        >
          {media.caption}
        </div>
      )}
    </div>
  );
};

interface ExerciseDetailSheetProps {
  exercise: Exercise;
  profileId: ProfileId;
  preference?: ExercisePreference;
  onSetPreference?: (pref: ExercisePreference | undefined) => void;
  onRequestReplace?: () => void;
  onClose: () => void;
}

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
  exercise,
  profileId,
  preference,
  onSetPreference,
  onRequestReplace,
  onClose,
}) => {
  const profileName = profileId === 'leighton' ? 'Leighton' : 'Kini';

  return (
    <div className="sheet-backdrop" onClick={onClose} style={{ zIndex: 75 }}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="pill pill-accent">
                <Sparkles size={11} /> {exercise.muscleGroup}
              </span>
              {exercise.isCustom && (
                <span className="pill" style={{ fontSize: 10 }}>
                  Custom
                </span>
              )}
            </div>
            <h3 className="section-title" style={{ fontSize: 19 }}>
              {exercise.name}
            </h3>
            <div
              className="xsmall muted"
              style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}
            >
              <MapPin size={12} color="var(--accent)" />
              <span>{exercise.gymZone}</span>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close exercise demo"
            style={{ flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        <ExerciseDemoViewer exerciseId={exercise.id} exerciseName={exercise.name} />

        {onSetPreference && (
          <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div className="xsmall" style={{ fontWeight: 700 }}>
                  How often should this appear for {profileName}?
                </div>
                <div className="xsmall muted" style={{ fontSize: 11 }}>
                  {preference === 'liked'
                    ? 'Liked — featured more often in future workouts.'
                    : preference === 'disliked'
                    ? 'Disliked — automatically swapped out in future workouts.'
                    : 'Like to see it more often, or Dislike to swap it out automatically.'}
                </div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  minHeight: 38,
                  fontSize: 12.5,
                  background: preference === 'liked' ? 'var(--success-soft)' : undefined,
                  borderColor: preference === 'liked' ? 'var(--success)' : undefined,
                  color: preference === 'liked' ? 'var(--success)' : undefined,
                }}
                onClick={() => onSetPreference(preference === 'liked' ? undefined : 'liked')}
              >
                <ThumbsUp size={14} /> {preference === 'liked' ? 'Liked' : 'Like · Show More'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  minHeight: 38,
                  fontSize: 12.5,
                  background: preference === 'disliked' ? 'var(--danger-soft)' : undefined,
                  borderColor: preference === 'disliked' ? 'var(--danger)' : undefined,
                  color: preference === 'disliked' ? 'var(--danger)' : undefined,
                }}
                onClick={() => onSetPreference(preference === 'disliked' ? undefined : 'disliked')}
              >
                <ThumbsDown size={14} /> {preference === 'disliked' ? 'Disliked' : 'Dislike · Show Less'}
              </button>
            </div>
          </div>
        )}

        <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <div className="xsmall" style={{ fontWeight: 700, color: 'var(--accent)', marginBottom: 2 }}>
              Why it’s in {profileName}’s plan:
            </div>
            <div className="xsmall muted">{exercise.why[profileId]}</div>
          </div>

          <div className="divider" />

          <div>
            <div className="xsmall" style={{ fontWeight: 700, marginBottom: 4 }}>
              Setup & Form Cues ({exercise.weightUnitNote}):
            </div>
            <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {exercise.setupTips.map((tip, i) => (
                <li key={i} className="xsmall muted">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {onRequestReplace && (
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1 }}
              onClick={onRequestReplace}
            >
              <ArrowLeftRight size={15} /> Replace
            </button>
          )}
          <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
