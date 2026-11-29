import React, { useState } from 'react';
import { MapPin, PlayCircle, Sparkles, X } from 'lucide-react';
import { EXERCISE_MEDIA } from '../data/exerciseMedia';
import { Exercise, ProfileId } from '../types';

interface ExerciseDemoViewerProps {
  exerciseId: string;
  exerciseName: string;
  compact?: boolean;
}

export const ExerciseDemoViewer: React.FC<ExerciseDemoViewerProps> = ({
  exerciseId,
  exerciseName,
  compact = false,
}) => {
  const media = EXERCISE_MEDIA[exerciseId];
  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (!media) return null;

  const activeUrl =
    activeIndex === 1 && media.secondaryGifUrl ? media.secondaryGifUrl : media.gifUrl;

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
            }}
          >
            Demo GIF needs a quick cellular/Wi-Fi signal to load—check the setup cues below!
          </div>
        ) : (
          <img
            key={activeUrl}
            src={activeUrl}
            alt={`${exerciseName} form demonstration`}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              display: loaded ? 'block' : 'none',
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
            }}
          >
            <button
              type="button"
              onClick={() => {
                setLoaded(false);
                setErrored(false);
                setActiveIndex(0);
              }}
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
              onClick={() => {
                setLoaded(false);
                setErrored(false);
                setActiveIndex(1);
              }}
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
  onClose: () => void;
}

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
  exercise,
  profileId,
  onClose,
}) => {
  const profileName = profileId === 'leighton' ? 'Leighton' : 'Kini';

  return (
    <div className="sheet-backdrop" onClick={onClose} style={{ zIndex: 75 }}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <span className="pill pill-accent" style={{ marginBottom: 6 }}>
              <Sparkles size={11} /> {exercise.muscleGroup}
            </span>
            <h3 className="section-title" style={{ fontSize: 19 }}>
              {exercise.name}
            </h3>
            <div
              className="xsmall muted"
              style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}
            >
              <MapPin size={12} color="var(--accent)" />
              <span>{exercise.chalkZone}</span>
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
              Chalk Setup & Form Cues ({exercise.weightUnitNote}):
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

        <button type="button" className="btn-primary" onClick={onClose}>
          Got It
        </button>
      </div>
    </div>
  );
};
