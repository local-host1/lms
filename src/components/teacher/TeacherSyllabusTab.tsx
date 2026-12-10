import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  FolderPlus,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { SyllabusItem, SyllabusMode, SyllabusStatus } from '../../types/models';
import { formatShortDate, getSyllabusStats } from '../../utils/grading';
import { BottomSheet } from '../ui/Primitives';

interface Props {
  classId: string;
}

const STATUS_META: Record<
  SyllabusStatus,
  { label: string; icon: React.FC<{ size?: number; className?: string }>; badge: string }
> = {
  not_started: {
    label: 'Not Started',
    icon: Circle,
    badge: 'bg-slate-200/80 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
  },
  in_progress: {
    label: 'In Progress',
    icon: Clock,
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
};

export const TeacherSyllabusTab: React.FC<Props> = ({ classId }) => {
  const {
    db,
    updateSubject,
    addSyllabusItem,
    cycleSyllabusStatus,
    deleteSyllabusItem,
  } = useApp();

  const subjects = db.subjects.filter((s) => s.classId === classId);
  const [activeSubjectId, setActiveSubjectId] = useState(subjects[0]?.id || '');

  useEffect(() => {
    if (!subjects.some((s) => s.id === activeSubjectId)) {
      setActiveSubjectId(subjects[0]?.id || '');
    }
  }, [classId, subjects, activeSubjectId]);

  const subject = subjects.find((s) => s.id === activeSubjectId);
  const items = db.syllabusItems
    .filter((i) => i.subjectId === activeSubjectId)
    .sort((a, b) => a.order - b.order);

  const stats = getSyllabusStats(items);

  // Add modal state
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLevel, setNewLevel] = useState<1 | 2 | 3>(1);
  const [newParentId, setNewParentId] = useState<string>('');
  const [newTargetDate, setNewTargetDate] = useState('');

  const openAddItem = (level: 1 | 2 | 3, parentId = '') => {
    setNewTitle('');
    setNewLevel(level);
    setNewParentId(parentId);
    setNewTargetDate('');
    setShowAdd(true);
  };

  const levelLabel = (mode: SyllabusMode, level: 1 | 2 | 3) => {
    if (mode === '3-level') return level === 1 ? 'Unit' : level === 2 ? 'Chapter' : 'Topic';
    if (mode === '2-level') return level === 1 ? 'Chapter' : 'Topic';
    return 'Checklist Item';
  };

  if (subjects.length === 0) {
    return (
      <div className="cp-card text-center py-8 text-xs" style={{ color: 'var(--text-muted)' }}>
        No subjects assigned to this class yet. Ask System Admin to add subjects.
      </div>
    );
  }

  const renderStatusButton = (item: SyllabusItem) => {
    const meta = STATUS_META[item.status];
    const Icon = meta.icon;
    return (
      <button
        onClick={() => cycleSyllabusStatus(item.id)}
        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 active:scale-95 transition-transform ${meta.badge}`}
        title="Tap to cycle status"
      >
        <Icon size={13} />
        {meta.label}
      </button>
    );
  };

  const level1Items = items.filter((i) => i.level === 1);
  const getChildren = (parentId: string) => items.filter((i) => i.parentId === parentId);

  return (
    <div className="space-y-3.5">
      {/* Subject Filter Strip */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {subjects.map((sub) => {
          const active = sub.id === activeSubjectId;
          return (
            <button
              key={sub.id}
              onClick={() => setActiveSubjectId(sub.id)}
              className="px-3.5 py-2 rounded-2xl text-xs font-bold whitespace-nowrap flex items-center gap-2 border shrink-0 transition-all"
              style={{
                backgroundColor: active ? sub.color : 'var(--surface-card)',
                borderColor: active ? sub.color : 'var(--surface-border)',
                color: active ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? '#ffffff' : sub.color }}
              />
              {sub.name}
            </button>
          );
        })}
      </div>

      {subject && (
        <>
          {/* Progress Header Card */}
          <div className="cp-card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-base">{subject.name} Syllabus</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {stats.completed} of {stats.total} topics completed · {stats.inProgress} in progress
                </p>
              </div>
              <span
                className="text-lg font-extrabold px-2.5 py-1 rounded-xl"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {stats.percent}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${stats.percent}%`, backgroundColor: subject.color }}
              />
            </div>

            {/* Mode Switcher (All 3 Syllabus Modes Supported!) */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-semibold flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                <Layers size={13} /> Structure:
              </span>
              <div className="flex gap-1">
                {(
                  [
                    { id: '3-level', label: 'Unit→Ch→Topic' },
                    { id: '2-level', label: 'Ch→Topic' },
                    { id: 'checklist', label: 'Checklist' },
                  ] as Array<{ id: SyllabusMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => updateSubject(subject.id, { syllabusMode: m.id })}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold border"
                    style={{
                      borderColor: subject.syllabusMode === m.id ? 'var(--accent)' : 'var(--surface-border)',
                      backgroundColor: subject.syllabusMode === m.id ? 'var(--accent-soft)' : 'transparent',
                      color: subject.syllabusMode === m.id ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Tap any status pill to cycle: Not Started → In Progress → Done
            </p>
            <button
              onClick={() => openAddItem(1, '')}
              className="cp-btn-primary px-3 py-1.5 text-xs flex items-center gap-1 shrink-0 min-h-[36px]"
            >
              <Plus size={14} /> Add {levelLabel(subject.syllabusMode, 1)}
            </button>
          </div>

          {/* Syllabus Tree / Checklist */}
          {items.length === 0 ? (
            <div className="cp-card text-center py-8 space-y-2">
              <p className="text-sm font-bold">Syllabus is empty</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Add your first {levelLabel(subject.syllabusMode, 1).toLowerCase()} to start tracking teaching progress.
              </p>
            </div>
          ) : subject.syllabusMode === 'checklist' ? (
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="cp-card-compact px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold ${item.status === 'completed' ? 'line-through opacity-65' : ''}`}
                    >
                      {item.title}
                    </p>
                    {item.targetDate && (
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        Target: {formatShortDate(item.targetDate)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {renderStatusButton(item)}
                    <button
                      onClick={() => deleteSyllabusItem(item.id)}
                      className="p-1.5 text-rose-500/70 hover:text-rose-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {level1Items.map((l1) => {
                const l2Children = getChildren(l1.id);
                return (
                  <div key={l1.id} className="cp-card space-y-2.5">
                    {/* Level 1 Header (Unit or Chapter) */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: subject.color }}
                        >
                          {levelLabel(subject.syllabusMode, 1)}
                        </span>
                        <h3 className="font-bold text-sm leading-snug">{l1.title}</h3>
                      </div>
                      <div className="flex items-center gap-1">
                        {renderStatusButton(l1)}
                        <button
                          onClick={() => openAddItem(2, l1.id)}
                          className="p-1.5 rounded-lg"
                          style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--accent)' }}
                          title={`Add ${levelLabel(subject.syllabusMode, 2)}`}
                        >
                          <FolderPlus size={14} />
                        </button>
                        <button
                          onClick={() => deleteSyllabusItem(l1.id)}
                          className="p-1.5 text-rose-500/70"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Level 2 Items */}
                    {l2Children.length > 0 && (
                      <div className="pl-3 border-l-2 space-y-2" style={{ borderColor: `${subject.color}40` }}>
                        {l2Children.map((l2) => {
                          const l3Children = getChildren(l2.id);
                          return (
                            <div key={l2.id} className="space-y-1.5">
                              <div
                                className="px-3 py-2 rounded-xl flex items-center justify-between gap-2"
                                style={{ backgroundColor: 'var(--surface-elevated)' }}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold truncate">{l2.title}</p>
                                  {l2.targetDate && (
                                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                      Target: {formatShortDate(l2.targetDate)}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  {renderStatusButton(l2)}
                                  {subject.syllabusMode === '3-level' && (
                                    <button
                                      onClick={() => openAddItem(3, l2.id)}
                                      className="p-1 rounded-lg"
                                      style={{ color: 'var(--accent)' }}
                                      title="Add Topic"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => deleteSyllabusItem(l2.id)}
                                    className="p-1 text-rose-500/70"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>

                              {/* Level 3 Topics (3-level mode) */}
                              {subject.syllabusMode === '3-level' && l3Children.length > 0 && (
                                <div className="pl-3 space-y-1">
                                  {l3Children.map((l3) => (
                                    <div
                                      key={l3.id}
                                      className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg border"
                                      style={{ borderColor: 'var(--surface-border)' }}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p
                                          className={`text-xs font-medium truncate ${
                                            l3.status === 'completed' ? 'line-through opacity-65' : ''
                                          }`}
                                        >
                                          {l3.title}
                                        </p>
                                        {l3.targetDate && (
                                          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                            Target: {formatShortDate(l3.targetDate)}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1">
                                        {renderStatusButton(l3)}
                                        <button
                                          onClick={() => deleteSyllabusItem(l3.id)}
                                          className="p-1 text-rose-500/70"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Add Syllabus Item Sheet */}
      {subject && (
        <BottomSheet
          open={showAdd}
          onClose={() => setShowAdd(false)}
          title={`Add ${levelLabel(subject.syllabusMode, newLevel)}`}
          subtitle={subject.name}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              addSyllabusItem({
                subjectId: subject.id,
                parentId: newParentId || undefined,
                level: newLevel,
                title: newTitle.trim(),
                status: 'not_started',
                targetDate: newTargetDate || undefined,
              });
              setShowAdd(false);
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="text-xs font-semibold block mb-1">Title</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="cp-input"
                placeholder={`Enter ${levelLabel(subject.syllabusMode, newLevel).toLowerCase()} name`}
                autoFocus
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Target Completion Date (optional)</label>
              <input
                type="date"
                value={newTargetDate}
                onChange={(e) => setNewTargetDate(e.target.value)}
                className="cp-input"
              />
            </div>
            <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
              Add to Syllabus
            </button>
          </form>
        </BottomSheet>
      )}
    </div>
  );
};
