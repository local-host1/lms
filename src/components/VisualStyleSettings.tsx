import React from 'react';
import { Check, Moon, Palette, Sparkles, Sun, Monitor, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { AccentColor, ScoreDisplayMode, ThemeMode, VisualStyle } from '../types/models';
import { ProgressRing, ScoreBadges } from './ui/Primitives';

const STYLE_OPTIONS: Array<{
  id: VisualStyle;
  title: string;
  desc: string;
  badge: string;
}> = [
  {
    id: 'material',
    title: 'Material You',
    desc: 'Modern soft cards, rounded corners & balanced spacing.',
    badge: 'Default',
  },
  {
    id: 'playful',
    title: 'Colorful & Playful',
    desc: 'Vibrant accents, bubbly cards & friendly visual energy.',
    badge: 'Kids & Parents',
  },
  {
    id: 'minimal',
    title: 'Minimal & Compact',
    desc: 'Crisp borders, tight density for rapid teacher workflows.',
    badge: 'High Density',
  },
];

const ACCENTS: Array<{ id: AccentColor; label: string; swatch: string }> = [
  { id: 'indigo', label: 'Indigo', swatch: '#4f46e5' },
  { id: 'emerald', label: 'Emerald', swatch: '#059669' },
  { id: 'amber', label: 'Amber', swatch: '#d97706' },
  { id: 'rose', label: 'Rose', swatch: '#e11d48' },
  { id: 'sky', label: 'Sky', swatch: '#0284c7' },
];

const SCORE_MODES: Array<{ id: ScoreDisplayMode; label: string; sample: string }> = [
  { id: 'all', label: 'Show All (Marks + Grade + Mastery)', sample: '88% · A · Mastered' },
  { id: 'marks', label: 'Marks & Percentage Only', sample: '44/50 (88%)' },
  { id: 'grade', label: 'Letter Grade Focus', sample: 'A · 88%' },
  { id: 'mastery', label: 'Skill Mastery Focus', sample: 'Mastered · A' },
];

export const VisualStyleSettings: React.FC = () => {
  const { db, updatePreferences } = useApp();
  const prefs = db.preferences;

  return (
    <div className="space-y-4">
      {/* Live Interactive Preview Card */}
      <div className="cp-card">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
            <Sparkles size={14} /> Live Style Preview
          </span>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-muted)' }}>
            {prefs.visualStyle} · {prefs.themeMode}
          </span>
        </div>
        <div className="flex items-center gap-3.5">
          <ProgressRing percent={88} size={68} strokeWidth={7} label="88%" sublabel="Avg" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
              Mathematics · Grade 8-A
            </p>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Current: Parallelograms & Rhombus
            </p>
            <div className="mt-2">
              <ScoreBadges
                percent={88}
                grade="A"
                mastery="mastered"
                marksText="44/50"
                displayMode={prefs.scoreDisplay}
                compact
              />
            </div>
          </div>
        </div>
      </div>

      {/* Visual Style Selector */}
      <div className="cp-card">
        <h3 className="font-bold text-sm flex items-center gap-2 mb-3">
          <Palette size={16} style={{ color: 'var(--accent)' }} />
          Visual Style
        </h3>
        <div className="space-y-2.5">
          {STYLE_OPTIONS.map((opt) => {
            const active = prefs.visualStyle === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => updatePreferences({ visualStyle: opt.id })}
                className="w-full text-left p-3 rounded-2xl border transition-all flex items-start justify-between gap-3"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--surface-border)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {opt.title}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/70 dark:bg-black/30" style={{ color: 'var(--text-secondary)' }}>
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    {opt.desc}
                  </p>
                </div>
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    border: active ? 'none' : '1.5px solid var(--surface-border)',
                    color: '#fff',
                  }}
                >
                  {active && <Check size={14} />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme Mode & Accent */}
      <div className="cp-card space-y-4">
        <div>
          <h4 className="font-bold text-sm mb-2.5">Theme Mode</h4>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'Auto', icon: Monitor },
              ] as Array<{ id: ThemeMode; label: string; icon: React.FC<{ size?: number }> }>
            ).map((m) => {
              const Icon = m.icon;
              const active = prefs.themeMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => updatePreferences({ themeMode: m.id })}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold text-xs border transition-all"
                  style={{
                    borderColor: active ? 'var(--accent)' : 'var(--surface-border)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon size={15} />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-sm mb-2.5">Accent Color</h4>
          <div className="flex items-center justify-between gap-2">
            {ACCENTS.map((a) => {
              const active = prefs.accentColor === a.id;
              return (
                <button
                  key={a.id}
                  onClick={() => updatePreferences({ accentColor: a.id })}
                  className="flex flex-col items-center gap-1.5 flex-1 py-2 rounded-xl border transition-all"
                  style={{
                    borderColor: active ? a.swatch : 'transparent',
                    backgroundColor: active ? 'var(--surface-elevated)' : 'transparent',
                  }}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: a.swatch }}
                  >
                    {active && <Check size={14} />}
                  </span>
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {a.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Score Display Preference */}
      <div className="cp-card">
        <h3 className="font-bold text-sm flex items-center gap-2 mb-3">
          <SlidersHorizontal size={16} style={{ color: 'var(--accent)' }} />
          Grading & Progress Display
        </h3>
        <div className="space-y-2">
          {SCORE_MODES.map((mode) => {
            const active = prefs.scoreDisplay === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => updatePreferences({ scoreDisplay: mode.id })}
                className="w-full text-left px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--surface-border)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                }}
              >
                <div>
                  <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {mode.label}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {mode.sample}
                  </p>
                </div>
                {active && <Check size={16} style={{ color: 'var(--accent)' }} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
