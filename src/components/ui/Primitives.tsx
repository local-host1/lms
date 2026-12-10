import React from 'react';
import { X } from 'lucide-react';
import type { MasteryLevel, ScoreDisplayMode } from '../../types/models';
import { MASTERY_META } from '../../utils/grading';

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}> = ({ percent, size = 84, strokeWidth = 8, color = 'var(--accent)', label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-elevated)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const AvatarBadge: React.FC<{
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ name, color = '#4f46e5', size = 'md' }) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold text-white shrink-0 shadow-xs`}
      style={{ backgroundColor: color }}
    >
      {initials || '?'}
    </div>
  );
};

export const ScoreBadges: React.FC<{
  percent: number | null;
  grade: string;
  mastery: MasteryLevel;
  marksText?: string;
  displayMode: ScoreDisplayMode;
  compact?: boolean;
}> = ({ percent, grade, mastery, marksText, displayMode, compact = false }) => {
  if (percent === null) {
    return (
      <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-muted)' }}>
        No scores yet
      </span>
    );
  }

  const m = MASTERY_META[mastery];
  const sz = compact ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  const marksPill = (
    <span
      key="marks"
      className={`${sz} rounded-full font-semibold`}
      style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
    >
      {marksText ? `${marksText} (${percent}%)` : `${percent}%`}
    </span>
  );

  const gradePill = (
    <span
      key="grade"
      className={`${sz} rounded-full font-bold`}
      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
    >
      {grade}
    </span>
  );

  const masteryPill = (
    <span key="mastery" className={`${sz} rounded-full font-semibold ${m.badgeBg}`}>
      {m.label}
    </span>
  );

  if (displayMode === 'marks') return <div className="flex flex-wrap items-center gap-1.5">{marksPill}</div>;
  if (displayMode === 'grade') return <div className="flex flex-wrap items-center gap-1.5">{gradePill}{marksPill}</div>;
  if (displayMode === 'mastery') return <div className="flex flex-wrap items-center gap-1.5">{masteryPill}{gradePill}</div>;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {marksPill}
      {gradePill}
      {masteryPill}
    </div>
  );
};

export const BottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fadeIn">
      <div className="fixed inset-0" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-[26px] sm:rounded-[24px] shadow-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--surface-border)' }}
      >
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div
          className="flex items-start justify-between gap-3 px-5 py-3 border-b"
          style={{ borderColor: 'var(--surface-border)' }}
        >
          <div>
            <h3 className="font-bold text-base leading-snug" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-secondary)' }}
          >
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-8">{children}</div>
      </div>
    </div>
  );
};

export const MiniTrendChart: React.FC<{
  points: Array<{ label: string; value: number }>;
  color?: string;
  height?: number;
}> = ({ points, color = 'var(--accent)', height = 110 }) => {
  if (points.length === 0) {
    return (
      <div className="h-24 flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Scan more daily snapshots to see progress trends.
      </div>
    );
  }

  const width = 300;
  const padX = 18;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2 - 14;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? width / 2 : padX + (i / (points.length - 1)) * innerW;
    const y = padY + innerH - (Math.max(0, Math.min(100, p.value)) / 100) * innerH;
    return { x, y, ...p };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaD =
    coords.length > 1
      ? `${pathD} L ${coords[coords.length - 1].x} ${padY + innerH} L ${coords[0].x} ${padY + innerH} Z`
      : '';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
      {[0, 50, 100].map((v) => {
        const y = padY + innerH - (v / 100) * innerH;
        return (
          <g key={v}>
            <line
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="var(--surface-border)"
              strokeDasharray="3 3"
            />
          </g>
        );
      })}
      {areaD && <path d={areaD} fill={color} opacity={0.12} />}
      {coords.length > 1 && (
        <path d={pathD} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {coords.map((c, i) => (
        <g key={i}>
          <circle cx={c.x} cy={c.y} r={4} fill="var(--surface-card)" stroke={color} strokeWidth={2.5} />
          <text
            x={c.x}
            y={c.y - 8}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill="var(--text-primary)"
          >
            {c.value}%
          </text>
          <text
            x={c.x}
            y={height - 2}
            textAnchor="middle"
            fontSize="8.5"
            fill="var(--text-muted)"
          >
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
