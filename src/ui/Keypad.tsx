import { ChevronDown, Delete } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import { num } from '../lib/coach';
import { barWeight, platesPerSide } from '../lib/plates';
import type { Exercise } from '../types';

/** A number being typed. `draft` is null until the first key, so the old value stays visible until then. */
export interface PadValue {
  value: number;
  draft: string | null;
}

/** What the draft is worth right now. An emptied field keeps the old value. */
export const padNumber = ({ value, draft }: PadValue): number => {
  const n = draft === null || draft === '' || draft === '.' ? NaN : Number(draft);
  return Number.isFinite(n) ? n : value;
};

export const Keypad: React.FC<
  PadValue & {
    label: string;
    decimal: boolean;
    /** Text on the two step keys, such as "+5" and "-5". */
    up: string;
    down: string;
    /** The big key: on to the next number, or check the set off. */
    go: React.ReactNode;
    /** Set for bars and sleds, to show which plates to load. */
    loaded?: Exercise;
    /** Gets the draft as it is right now, so quick taps never work from an old one. */
    onDraft: (next: (draft: string | null) => string | null) => void;
    onStep: (dir: 1 | -1) => void;
    onGo: () => void;
    onClose: () => void;
  }
> = (p) => {
  const type = (ch: string) =>
    p.onDraft((draft) => {
      const cur = draft ?? '';
      if (ch === '.') return p.decimal && !cur.includes('.') ? `${cur || '0'}.` : draft;
      const next = cur === '0' ? ch : cur + ch;
      return /^\d{0,4}(\.\d{0,2})?$/.test(next) ? next : draft;
    });
  const erase = () => p.onDraft((draft) => (draft ?? num(p.value)).slice(0, -1));

  // Keyboards work too: on a laptop, or with one paired to the phone.
  const keys = useRef({ type, erase, p });
  keys.current = { type, erase, p };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.matches('input, textarea, select'))) return;
      const k = keys.current;
      if (/^[\d.]$/.test(e.key)) k.type(e.key);
      else if (e.key === 'Backspace') k.erase();
      else if (e.key === 'Enter') {
        // Enter on some other focused button presses that button.
        if (e.target instanceof HTMLButtonElement && !e.target.classList.contains('val')) return;
        k.p.onGo();
      }
      else if (e.key === 'ArrowUp') k.p.onStep(1);
      else if (e.key === 'ArrowDown') k.p.onStep(-1);
      else if (e.key === 'Escape') k.p.onClose();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const digit = (d: string) => (
    <button key={d} type="button" onClick={() => type(d)}>
      {d}
    </button>
  );
  return (
    <div role="group" aria-label={p.label}>
      {p.loaded && <Plates ex={p.loaded} total={padNumber(p)} />}
      <div className="keys">
        {['1', '2', '3'].map(digit)}
        <button type="button" className="side" onClick={p.onClose} aria-label="Close keypad">
          <ChevronDown size={24} />
        </button>
        {['4', '5', '6'].map(digit)}
        <button type="button" className="side" onClick={() => p.onStep(1)}>
          {p.up}
        </button>
        {['7', '8', '9'].map(digit)}
        <button type="button" className="side" onClick={() => p.onStep(-1)}>
          {p.down}
        </button>
        <button type="button" onClick={() => type('.')} disabled={!p.decimal} aria-label="Decimal point">
          .
        </button>
        {digit('0')}
        <button type="button" onClick={erase} aria-label="Delete">
          <Delete size={24} />
        </button>
        <button type="button" className="go" onClick={p.onGo}>
          {p.go}
        </button>
      </div>
    </div>
  );
};

/** Gym plate colors, with a height that follows the real sizes. */
const LOOK: Record<string, { h: number; fill: string; ink?: string }> = {
  45: { h: 52, fill: '#1f5fbf' },
  35: { h: 46, fill: '#e0b100', ink: '#111111' },
  25: { h: 38, fill: '#1c7a3c' },
  10: { h: 30, fill: '#d9d9de', ink: '#111111' },
  5: { h: 24, fill: '#5b5b63' },
  2.5: { h: 20, fill: '#5b5b63' },
};

const Plates: React.FC<{ ex: Exercise; total: number }> = ({ ex, total }) => {
  const bar = barWeight(ex);
  const { plates, left } = platesPerSide(total, bar);
  const text =
    total < bar
      ? `The bar alone is ${bar} lb`
      : !plates.length
        ? bar
          ? 'Just the bar'
          : 'No plates'
        : left
          ? `${num(total - left)} lb is the closest`
          : 'Each side';
  return (
    <div className="plates">
      <div className="bar" role="img" aria-label={plates.length ? `Plates on each side: ${plates.join(', ')}` : text}>
        {plates.slice(0, 7).map((w, i) => (
          <span key={i} className="plate num" style={{ height: LOOK[w].h, background: LOOK[w].fill, color: LOOK[w].ink }}>
            {w}
          </span>
        ))}
      </div>
      <span className="sub">{text}</span>
    </div>
  );
};
