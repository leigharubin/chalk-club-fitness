import { ArrowLeft, Check, ChevronRight, Minus, Plus, X } from 'lucide-react';
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { gifFor, thumbFor } from '../data/media';
import type { Exercise, ProfileId, ProfileSettings } from '../types';

// ===================== Hooks =====================

/** The current time, refreshed on an interval while the page is visible. */
export function useNow(everyMs: number, on = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, everyMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [everyMs, on]);
  return now;
}

let locks = 0;
/** Stop the page behind an overlay from scrolling. */
export function useScrollLock(on = true): void {
  useLayoutEffect(() => {
    if (!on) return;
    locks++;
    document.documentElement.dataset.locked = '';
    return () => {
      if (--locks === 0) delete document.documentElement.dataset.locked;
    };
  }, [on]);
}

/** Focus the overlay when it opens, keep Tab inside it, close on Escape, and give focus back after. */
export function useOverlay(onClose: () => void): React.RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = document.activeElement as HTMLElement | null;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      // What opened it may be gone, such as a set that was just removed. Then stay inside the page below.
      const back = before?.isConnected ? before : [...document.querySelectorAll<HTMLElement>('[role="dialog"]')].filter((d) => d !== el).pop();
      back?.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}

// ===================== Layout =====================

/** A full-screen page. With `large`, the bar stays empty until the page's own heading scrolls under it. */
export const Page: React.FC<{ title: string; onBack: () => void; right?: React.ReactNode; large?: boolean; children: React.ReactNode }> = ({
  title,
  onBack,
  right,
  large,
  children,
}) => {
  const ref = useOverlay(onBack);
  const [under, setUnder] = useState(false);
  useScrollLock();
  const onScroll = () => {
    const h1 = ref.current?.querySelector('h1')?.getBoundingClientRect();
    const bar = ref.current?.querySelector('.top')?.getBoundingClientRect();
    if (h1 && bar) setUnder(h1.bottom < bar.bottom);
  };
  return (
    <div className="page" role="dialog" aria-label={title} tabIndex={-1} ref={ref} onScroll={large ? onScroll : undefined}>
      <div className="inner">
        <header className="top">
          <button type="button" className="icon" onClick={onBack} aria-label="Back">
            <ArrowLeft size={24} />
          </button>
          <span className="title clip" aria-hidden={large || undefined}>
            {(!large || under) && title}
          </span>
          {right ?? <span className="icon" aria-hidden="true" />}
        </header>
        {children}
      </div>
    </div>
  );
};

export const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; tall?: boolean }> = ({
  title,
  onClose,
  children,
  footer,
  tall,
}) => {
  const ref = useOverlay(onClose);
  useScrollLock();
  const id = useId();
  return (
    <div className="scrim" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref} style={tall ? { height: '92dvh' } : undefined}>
        <header>
          <h2 id={id} className="clip">
            {title}
          </h2>
          <button type="button" className="icon quiet" onClick={onClose} aria-label="Close">
            <X size={22} />
          </button>
        </header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
};

export const Section: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
  <div className="section">
    <h2>{title}</h2>
    {right}
  </div>
);

// ===================== Rows and controls =====================

export const Row: React.FC<{
  title: React.ReactNode;
  sub?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  tone?: 'bad' | 'accent';
  plain?: boolean;
  label?: string;
}> = ({ title, sub, left, right, onClick, chevron, tone, plain, label }) => {
  const body = (
    <>
      {left}
      <span className="main">
        <span className={`title${tone ? ` ${tone}` : ''}`} style={{ display: 'block' }}>
          {title}
        </span>
        {sub && (
          <span className="sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {(right || chevron) && (
        <span className="end">
          {right}
          {chevron && <ChevronRight size={20} className="chev" />}
        </span>
      )}
    </>
  );
  const cls = `row${plain ? ' plain' : ''}`;
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-label={label}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
};

export const SwitchRow: React.FC<{ title: string; sub?: string; on: boolean; onChange: (on: boolean) => void }> = ({ title, sub, on, onChange }) => (
  <button type="button" role="switch" aria-checked={on} className="row plain" onClick={() => onChange(!on)}>
    <span className="main">
      <span className="title" style={{ display: 'block' }}>
        {title}
      </span>
      {sub && (
        <span className="sub" style={{ display: 'block' }}>
          {sub}
        </span>
      )}
    </span>
    <span className="switch" aria-hidden="true" />
  </button>
);

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: React.ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Stepper: React.FC<{ value: string; label: string; onStep: (dir: 1 | -1) => void }> = ({ value, label, onStep }) => (
  <div className="stepper" role="group" aria-label={label}>
    <button type="button" className="icon" onClick={() => onStep(-1)} aria-label={`Less ${label}`}>
      <Minus size={18} />
    </button>
    <output aria-live="polite">{value}</output>
    <button type="button" className="icon" onClick={() => onStep(1)} aria-label={`More ${label}`}>
      <Plus size={18} />
    </button>
  </div>
);

export const Thumb: React.FC<{ exercise: Exercise | undefined; id?: string; large?: boolean; animate?: boolean }> = ({ exercise, id, large, animate }) => {
  const exId = id ?? exercise?.id;
  const gif = animate && exId ? gifFor(exId) : null;
  const still = (exId && thumbFor(exId)) || `./thumbs/m-${exercise?.primary[0] ?? 'abs'}.webp`;
  if (gif) {
    return (
      <picture className={`thumb${large ? ' large' : ''}`}>
        <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
        <img src={gif} alt="" width={44} height={44} loading="lazy" decoding="async" />
      </picture>
    );
  }
  return <img className={`thumb${large ? ' large' : ''}`} src={still} alt="" width={44} height={44} loading="lazy" decoding="async" />;
};

/** A person's initial. Filled with their color and checked when they are done. */
export const Mark: React.FC<{ profile: ProfileSettings; state?: 'none' | 'active' | 'done'; big?: boolean }> = ({ profile, state = 'none', big }) => (
  <span
    className={`mark${big ? ' big' : state === 'none' ? '' : ` ${state}`}`}
    data-accent={profile.accent}
    role={big ? undefined : 'img'}
    aria-hidden={big || undefined}
    aria-label={big ? undefined : `${profile.name}: ${state === 'done' ? 'done' : state === 'active' ? 'training now' : 'not done yet'}`}
  >
    {state === 'done' && !big ? <Check size={14} strokeWidth={3} /> : profile.name.charAt(0).toUpperCase()}
  </span>
);

export const PersonDot: React.FC<{ profile: ProfileSettings }> = ({ profile }) => <span className="dot" data-accent={profile.accent} />;

export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="empty">{children}</div>;

// ===================== Toasts =====================

export interface ToastSpec {
  id: number;
  text: React.ReactNode;
  action?: { label: string; run: () => void };
  ms: number;
}

export function useToasts(): { toast: ToastSpec | null; show: (text: React.ReactNode, opts?: { action?: ToastSpec['action']; ms?: number }) => void; hide: () => void } {
  const [toast, setToast] = useState<ToastSpec | null>(null);
  const next = useRef(1);
  const show = useCallback((text: React.ReactNode, opts?: { action?: ToastSpec['action']; ms?: number }) => {
    setToast({ id: next.current++, text, action: opts?.action, ms: opts?.ms ?? (opts?.action ? 6000 : 3200) });
  }, []);
  const hide = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), toast.ms);
    return () => window.clearTimeout(id);
  }, [toast]);
  return { toast, show, hide };
}

/** Always on the page, so screen readers announce what appears in it. `raised` clears the open-workout bar. */
export const Toasts: React.FC<{ toast: ToastSpec | null; onHide: () => void; raised?: boolean }> = ({ toast, onHide, raised }) => (
  <div role="status">
    {toast && (
      <div className={`toast${raised ? ' raised' : ''}`} key={toast.id}>
        <span>{toast.text}</span>
        {toast.action && (
          <button
            type="button"
            className="link"
            onClick={() => {
              toast.action!.run();
              onHide();
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
    )}
  </div>
);

export const whoLabel = (who: 'both' | ProfileId, profiles: Record<ProfileId, ProfileSettings>): string => (who === 'both' ? 'both of you' : profiles[who].name);
