import React, { useMemo, useState } from 'react';
import { big, num } from '../lib/coach';
import { shortDate, weekLabel } from '../lib/dates';
import type { Point } from '../lib/stats';

const W = 358;
const H = 180;
const LEFT = 40;
const BOTTOM = 24;
const TOP = 12;

/** Round tick values that cover the data. */
function ticks(min: number, max: number): number[] {
  const span = Math.max(max - min, max * 0.1, 1);
  const raw = span / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const from = Math.max(0, Math.floor((min - span * 0.1) / step) * step);
  const out: number[] = [];
  for (let v = from; ; v += step) {
    out.push(v);
    if (v >= max) return out;
  }
}

/** Progress over time. Tap or hover to read a point. */
export const LineChart: React.FC<{ points: Point[]; unit: string; label: string }> = ({ points, unit, label }) => {
  const [pick, setPick] = useState<number | null>(null);
  const shown = points.slice(-24);
  const { xs, ys, ts } = useMemo(() => {
    const vals = shown.map((p) => p.value);
    const t = ticks(Math.min(...vals), Math.max(...vals));
    const lo = t[0];
    const hi = t[t.length - 1];
    const t0 = new Date(shown[0]?.date ?? 0).getTime();
    const t1 = new Date(shown[shown.length - 1]?.date ?? 0).getTime();
    const x = shown.map((p) => (t1 === t0 ? (LEFT + W) / 2 : LEFT + 8 + ((new Date(p.date).getTime() - t0) / (t1 - t0)) * (W - LEFT - 16)));
    const y = (v: number) => TOP + (1 - (v - lo) / (hi - lo || 1)) * (H - TOP - BOTTOM);
    return { xs: x, ys: vals.map(y), ts: t.map((v) => [v, y(v)] as const) };
  }, [shown]);
  if (!shown.length) return null;
  const at = pick === null || pick >= shown.length ? shown.length - 1 : pick;
  const nearest = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setPick(xs.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(xs[b] - x) ? i : b), 0));
  };
  const last = shown.length - 1;
  return (
    <div className="chart">
      <p>
        <span className="h2 num">
          {big(shown[at].value) === num(shown[at].value) ? num(shown[at].value) : shown[at].value >= 1000 ? big(shown[at].value) : num(shown[at].value)} {unit}
        </span>{' '}
        <span className="sub">{shortDate(shown[at].date)}</span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}: ${shown.length} sessions, latest ${num(shown[last].value)} ${unit}`}
        onPointerMove={nearest}
        onPointerDown={nearest}
        onPointerLeave={() => setPick(null)}
        style={{ touchAction: 'pan-y' }}
      >
        {ts.map(([v, y]) => (
          <g key={v}>
            <line className="grid" x1={LEFT} x2={W} y1={y} y2={y} />
            <text x={LEFT - 8} y={y + 4} textAnchor="end">
              {v >= 10000 ? `${num(v / 1000)}k` : num(v)}
            </text>
          </g>
        ))}
        {shown.length > 1 && <path className="path" d={xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('')} />}
        {xs.map((x, i) => (
          <circle key={i} className={`pt${i === at ? ' on' : ''}`} cx={x} cy={ys[i]} r={i === at ? 5 : 3} />
        ))}
        <text x={xs[0]} y={H - 4} textAnchor={last ? 'start' : 'middle'}>
          {shortDate(shown[0].date)}
        </text>
        {last > 0 && (
          <text x={xs[last]} y={H - 4} textAnchor="end">
            {shortDate(shown[last].date)}
          </text>
        )}
      </svg>
    </div>
  );
};

const BAR_H = 132;

/** One column per week. The current week is in color; tap a column to read it. */
export const WeekBars: React.FC<{ weeks: { key: string; value: number }[]; format: (n: number) => string; label: string }> = ({ weeks, format, label }) => {
  const [pick, setPick] = useState<number | null>(null);
  const last = weeks.length - 1;
  const at = pick ?? last;
  const top = Math.max(1, ...weeks.map((w) => w.value));
  const slot = W / weeks.length;
  return (
    <div className="chart">
      <p>
        <span className="h2 num">{format(weeks[at].value)}</span> <span className="sub">{at === last ? 'this week' : weekLabel(weeks[at].key)}</span>
      </p>
      <svg viewBox={`0 0 ${W} ${BAR_H + 24}`} role="img" aria-label={`${label} per week: ${weeks.map((w) => `${weekLabel(w.key)} ${format(w.value)}`).join(', ')}`} onPointerLeave={() => setPick(null)}>
        <line className="grid" x1={0} x2={W} y1={BAR_H} y2={BAR_H} />
        {weeks.map((w, i) => {
          const h = w.value ? Math.max(3, (w.value / top) * (BAR_H - 12)) : 0;
          return (
            <g key={w.key} onPointerEnter={() => setPick(i)} onPointerDown={() => setPick(i)}>
              <rect x={i * slot} y={0} width={slot} height={BAR_H + 24} fill="transparent" />
              {h > 0 && <path className={`col${i === at ? ' on' : ''}`} d={`M${i * slot + 6} ${BAR_H}v${-(h - 4)}q0 -4 4 -4h${slot - 20}q4 0 4 4v${h - 4}z`} />}
            </g>
          );
        })}
        <text x={slot / 2} y={BAR_H + 18} textAnchor="middle">
          {shortDate(`${weeks[0].key}T12:00:00`)}
        </text>
        <text x={W - slot / 2} y={BAR_H + 18} textAnchor="middle">
          {shortDate(`${weeks[last].key}T12:00:00`)}
        </text>
      </svg>
    </div>
  );
};
