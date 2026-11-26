import React, { useEffect, useRef } from 'react';
import { Timer, Plus, X, Volume2 } from 'lucide-react';

interface RestTimerProps {
  remainingSeconds: number;
  totalSeconds: number;
  exerciseName: string;
  onAddSeconds: (delta: number) => void;
  onDismiss: () => void;
  onTick: () => void;
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore audio restrictions
  }
}

export const RestTimer: React.FC<RestTimerProps> = ({
  remainingSeconds,
  totalSeconds,
  exerciseName,
  onAddSeconds,
  onDismiss,
  onTick,
}) => {
  const chimedRef = useRef(false);

  useEffect(() => {
    if (remainingSeconds <= 0) {
      if (!chimedRef.current) {
        chimedRef.current = true;
        playGentleChime();
        if (navigator.vibrate) {
          navigator.vibrate([120, 60, 120]);
        }
      }
      return;
    }
    chimedRef.current = false;
    const id = window.setInterval(onTick, 1000);
    return () => window.clearInterval(id);
  }, [remainingSeconds, onTick]);

  const mins = Math.floor(Math.max(0, remainingSeconds) / 60);
  const secs = Math.max(0, remainingSeconds) % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
  const pct = totalSeconds > 0 ? Math.min(100, ((totalSeconds - remainingSeconds) / totalSeconds) * 100) : 100;
  const isDone = remainingSeconds <= 0;

  return (
    <div className="rest-timer-bar" role="status" aria-live="polite">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isDone ? <Volume2 size={16} color="var(--success)" /> : <Timer size={16} color="var(--accent)" />}
          <span
            className="xsmall"
            style={{
              fontWeight: 700,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {isDone ? 'Rest complete — ready for next set!' : `Rest · ${exerciseName}`}
          </span>
        </div>
        <div className="progress-bar-track">
          <div
            className="progress-bar-fill"
            style={{
              width: `${pct}%`,
              background: isDone ? 'var(--success)' : 'var(--accent)',
            }}
          />
        </div>
      </div>

      <div className="timer-digits" style={{ color: isDone ? 'var(--success)' : 'var(--accent)' }}>
        {isDone ? 'GO!' : formatted}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {!isDone && (
          <button
            className="btn-secondary"
            style={{ minHeight: 34, padding: '4px 9px', fontSize: 12 }}
            onClick={() => onAddSeconds(15)}
            title="Add 15 seconds"
          >
            <Plus size={12} /> 15s
          </button>
        )}
        <button
          className="icon-btn"
          style={{ width: 34, height: 34 }}
          onClick={onDismiss}
          aria-label="Dismiss rest timer"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
