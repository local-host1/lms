import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Home,
  LogOut,
  Palette,
  QrCode,
  Search,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  getStudentOverallPerformance,
  getSyllabusStats,
  todayISO,
} from '../../utils/grading';
import { AvatarBadge, BottomSheet, ProgressRing } from '../ui/Primitives';
import { VisualStyleSettings } from '../VisualStyleSettings';
import { TeacherAttendanceTab } from './TeacherAttendanceTab';
import { TeacherSyllabusTab } from './TeacherSyllabusTab';
import { TeacherProgressTab } from './TeacherProgressTab';
import { StudentQRModal } from './StudentQRModal';

type TeacherTab = 'today' | 'attendance' | 'syllabus' | 'progress' | 'qr';

export const TeacherPortal: React.FC = () => {
  const { db, activeTeacherId, activeClassId, setActiveClassId, setRole } = useApp();
  const [tab, setTab] = useState<TeacherTab>('today');
  const [qrStudentId, setQrStudentId] = useState<string | null>(null);
  const [qrSearch, setQrSearch] = useState('');
  const [showVisualSettings, setShowVisualSettings] = useState(false);

  const teacher = db.teachers.find((t) => t.id === activeTeacherId) || db.teachers[0];
  const currentClass = db.classes.find((c) => c.id === activeClassId) || db.classes[0];
  const classId = currentClass?.id || '';

  const classStudents = db.students
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));
  const classSubjects = db.subjects.filter((s) => s.classId === classId);
  const todayAtt = db.attendance.find((a) => a.classId === classId && a.date === todayISO());

  // Compute average syllabus completion across subjects
  const syllabusPercents = classSubjects.map((sub) =>
    getSyllabusStats(db.syllabusItems.filter((i) => i.subjectId === sub.id)).percent
  );
  const avgSyllabusPct =
    syllabusPercents.length > 0
      ? Math.round(syllabusPercents.reduce((a, b) => a + b, 0) / syllabusPercents.length)
      : 0;

  // Class average score
  const studentAvgs = classStudents
    .map((s) => getStudentOverallPerformance(s.id, classId, db.assessments, db.school.gradeBands))
    .filter((p) => p.count > 0);
  const classAvgPct =
    studentAvgs.length > 0
      ? Math.round(studentAvgs.reduce((a, b) => a + b.avgPercent, 0) / studentAvgs.length)
      : 0;

  const filteredQrStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(qrSearch.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(qrSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen max-w-lg mx-auto flex flex-col pb-24">
      {/* Top Sticky Bar with Class Selector */}
      <header
        className="sticky top-0 z-30 px-4 py-3 flex items-center justify-between gap-2 border-b backdrop-blur-md no-print"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface-bg) 90%, transparent)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <AvatarBadge name={teacher?.name || 'Teacher'} color={teacher?.avatarColor} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold truncate" style={{ color: 'var(--text-muted)' }}>
              {teacher?.name || 'Teacher'}
            </p>
            {db.classes.length > 0 ? (
              <select
                value={classId}
                onChange={(e) => setActiveClassId(e.target.value)}
                className="font-extrabold text-sm bg-transparent outline-none max-w-full cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                {db.classes.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-bold text-sm">No Classes</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setShowVisualSettings(true)}
            className="w-9 h-9 rounded-xl flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--surface-border)',
              color: 'var(--accent)',
            }}
            aria-label="Visual Style Settings"
          >
            <Palette size={17} />
          </button>
          <button
            onClick={() => setRole('welcome')}
            className="px-2.5 h-9 rounded-xl text-xs font-semibold flex items-center gap-1 border"
            style={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--surface-border)',
              color: 'var(--text-secondary)',
            }}
          >
            <LogOut size={14} /> Exit
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 space-y-4">
        {tab === 'today' && (
          <>
            {/* Class Snapshot Hero Card */}
            <div className="cp-card flex items-center justify-between gap-4">
              <div className="space-y-1">
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent)' }}
                >
                  {currentClass?.name || 'Class Overview'}
                </span>
                <h2 className="text-lg font-extrabold leading-tight">
                  {classStudents.length} Students · {classSubjects.length} Subjects
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Class Avg: <strong>{classAvgPct}%</strong> · Syllabus: <strong>{avgSyllabusPct}%</strong>
                </p>
              </div>
              <ProgressRing
                percent={avgSyllabusPct}
                size={74}
                strokeWidth={7}
                label={`${avgSyllabusPct}%`}
                sublabel="Syllabus"
              />
            </div>

            {/* Today's Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setTab('attendance')}
                className="cp-card text-left space-y-2 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CalendarCheck size={19} />
                  </div>
                  {todayAtt && <CheckCircle2 size={16} className="text-emerald-500" />}
                </div>
                <div>
                  <p className="font-bold text-sm">Today's Attendance</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {todayAtt ? 'Recorded · Tap to edit' : 'Not taken yet · 1-tap'}
                  </p>
                </div>
              </button>

              <button
                onClick={() => setTab('qr')}
                className="cp-card text-left space-y-2 active:scale-[0.98]"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  <QrCode size={19} />
                </div>
                <div>
                  <p className="font-bold text-sm">Show Student QR</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Offline sync for parents
                  </p>
                </div>
              </button>
            </div>

            {/* Subject Syllabus Snapshot */}
            <div className="cp-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Subject Syllabus Progress</h3>
                <button
                  onClick={() => setTab('syllabus')}
                  className="text-xs font-bold"
                  style={{ color: 'var(--accent)' }}
                >
                  Manage →
                </button>
              </div>
              <div className="space-y-2.5">
                {classSubjects.map((sub) => {
                  const st = getSyllabusStats(db.syllabusItems.filter((i) => i.subjectId === sub.id));
                  return (
                    <div key={sub.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                          {sub.name}
                        </span>
                        <span className="font-extrabold">{st.percent}%</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${st.percent}%`, backgroundColor: sub.color }}
                        />
                      </div>
                      <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        Current: {st.currentTopic}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'attendance' && <TeacherAttendanceTab classId={classId} />}
        {tab === 'syllabus' && <TeacherSyllabusTab classId={classId} />}
        {tab === 'progress' && (
          <TeacherProgressTab
            classId={classId}
            teacherId={teacher?.id || 'tch-1'}
            onShowQR={(id) => setQrStudentId(id)}
          />
        )}

        {tab === 'qr' && (
          <div className="space-y-3.5">
            <div className="cp-card space-y-2">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <QrCode size={18} style={{ color: 'var(--accent)' }} />
                Student Offline QR Hub
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tap any student below to display their live, 100% offline QR snapshot. Students or parents scan it with ClassPulse to view updated progress locally.
              </p>
              <div className="relative pt-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 mt-0.5"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  value={qrSearch}
                  onChange={(e) => setQrSearch(e.target.value)}
                  className="cp-input pl-9 text-xs"
                  placeholder="Search student name or roll number..."
                />
              </div>
            </div>

            <div className="space-y-2">
              {filteredQrStudents.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setQrStudentId(st.id)}
                  className="cp-card w-full text-left flex items-center justify-between gap-3 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge name={st.name} color={st.avatarColor} />
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">
                        {st.name} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>#{st.rollNo}</span>
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        Parent: {st.parentName}
                      </p>
                    </div>
                  </div>
                  <div
                    className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0"
                    style={{ backgroundColor: 'var(--accent)', color: '#ffffff' }}
                  >
                    <QrCode size={15} /> Show QR
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Android 5-Tab Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t pb-safe backdrop-blur-md no-print"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface-card) 94%, transparent)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 px-1 py-1.5">
          {(
            [
              { id: 'today', label: 'Today', icon: Home },
              { id: 'attendance', label: 'Attend.', icon: CalendarCheck },
              { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
              { id: 'progress', label: 'Progress', icon: BarChart3 },
              { id: 'qr', label: 'QR Hub', icon: QrCode },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl"
                style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <div
                  className="px-2.5 py-1 rounded-full transition-colors"
                  style={{ backgroundColor: active ? 'var(--accent-soft)' : 'transparent' }}
                >
                  <Icon size={19} />
                </div>
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Student QR Modal */}
      <StudentQRModal studentId={qrStudentId} onClose={() => setQrStudentId(null)} />

      {/* Visual Style Settings Sheet */}
      <BottomSheet
        open={showVisualSettings}
        onClose={() => setShowVisualSettings(false)}
        title="Settings · Visual Style"
        subtitle="Applies instantly across all screens"
      >
        <VisualStyleSettings />
      </BottomSheet>
    </div>
  );
};
