import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Home,
  LogOut,
  MessageSquare,
  Palette,
  QrCode,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { StudentQRSnapshot } from '../../types/models';
import { formatShortDate, MASTERY_META } from '../../utils/grading';
import {
  AvatarBadge,
  BottomSheet,
  MiniTrendChart,
  ProgressRing,
  ScoreBadges,
} from '../ui/Primitives';
import { VisualStyleSettings } from '../VisualStyleSettings';
import { QRScannerView } from './QRScannerView';

type StudentTab = 'home' | 'subjects' | 'activity' | 'scan';

interface Props {
  initialTab?: StudentTab;
}

export const StudentParentPortal: React.FC<Props> = ({ initialTab = 'home' }) => {
  const {
    db,
    activeSyncedStudentId,
    setActiveSyncedStudentId,
    importScannedSnapshot,
    removeSyncedStudent,
    setRole,
  } = useApp();

  const [tab, setTab] = useState<StudentTab>(initialTab);
  const [showVisualSettings, setShowVisualSettings] = useState(false);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const syncedList = db.syncedStudents;
  const activeRecord =
    syncedList.find((s) => s.studentId === activeSyncedStudentId) || syncedList[0] || null;
  const snap = activeRecord?.latest || null;

  const handleDecoded = (decoded: StudentQRSnapshot) => {
    const res = importScannedSnapshot(decoded);
    setSyncBanner(
      `Updated ${res.studentName} offline · +${res.newAssessmentsCount} new grades, +${res.newNotesCount} notes`
    );
    setTab('home');
    setTimeout(() => setSyncBanner(null), 5000);
  };

  const lowestSubject = snap
    ? [...snap.subjects]
        .filter((s) => s.avgPercent !== null)
        .sort((a, b) => (a.avgPercent ?? 100) - (b.avgPercent ?? 100))[0]
    : null;

  const avgSyllabus = snap && snap.subjects.length > 0
    ? Math.round(snap.subjects.reduce((acc, s) => acc + s.syllabusPercent, 0) / snap.subjects.length)
    : 0;

  return (
    <div className="min-h-screen max-w-lg mx-auto flex flex-col pb-24">
      {/* Top Sticky Bar with Multi-Child Switcher */}
      <header
        className="sticky top-0 z-30 px-4 py-3 flex items-center justify-between gap-2 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface-bg) 90%, transparent)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {snap ? (
            <>
              <AvatarBadge name={snap.studentName} color="var(--accent)" size="sm" />
              <div className="min-w-0 flex-1">
                {syncedList.length > 1 ? (
                  <select
                    value={activeRecord?.studentId}
                    onChange={(e) => setActiveSyncedStudentId(e.target.value)}
                    className="font-extrabold text-sm bg-transparent outline-none max-w-full"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {syncedList.map((s) => (
                      <option key={s.studentId} value={s.studentId} className="text-slate-900">
                        {s.latest.studentName} ({s.latest.className})
                      </option>
                    ))}
                  </select>
                ) : (
                  <h1 className="font-extrabold text-sm truncate">{snap.studentName}</h1>
                )}
                <p className="text-[11px] truncate flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                  <Clock size={10} />
                  Synced{' '}
                  {new Date(activeRecord.lastSyncedAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </>
          ) : (
            <div>
              <h1 className="font-extrabold text-sm">Student & Parent View</h1>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Scan teacher QR to start
              </p>
            </div>
          )}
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
            <LogOut size={14} /> Home
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 space-y-4">
        {syncBanner && (
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 size={17} className="shrink-0" />
            <span>{syncBanner}</span>
          </div>
        )}

        {tab === 'scan' ? (
          <QRScannerView onSnapshotDecoded={handleDecoded} />
        ) : !snap || !activeRecord ? (
          <div className="cp-card text-center py-10 space-y-3">
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <QrCode size={28} />
            </div>
            <h2 className="font-extrabold text-base">No Student Synced Yet</h2>
            <p className="text-xs max-w-xs mx-auto" style={{ color: 'var(--text-muted)' }}>
              Scan the QR code provided by your teacher to save and view your student's progress offline.
            </p>
            <button onClick={() => setTab('scan')} className="cp-btn-primary px-5 py-3 text-xs">
              Open QR Scanner
            </button>
          </div>
        ) : (
          <>
            {/* HOME TAB */}
            {tab === 'home' && (
              <>
                {/* Main Progress Hero Card */}
                <div className="cp-card space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--accent)' }}
                      >
                        {snap.schoolName} · {snap.className}
                      </span>
                      <h2 className="text-lg font-extrabold truncate">{snap.studentName}</h2>
                      <ScoreBadges
                        percent={snap.overallPercent}
                        grade={snap.overallGrade}
                        mastery={snap.overallMastery}
                        displayMode={db.preferences.scoreDisplay}
                        compact
                      />
                    </div>
                    <ProgressRing
                      percent={snap.overallPercent}
                      size={78}
                      strokeWidth={7}
                      label={`${snap.overallPercent}%`}
                      sublabel={snap.overallGrade}
                    />
                  </div>

                  {/* Quick Metric Strip */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                    <div className="text-center p-2 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                      <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                        {snap.attendance.percent}%
                      </p>
                      <p className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Attendance
                      </p>
                    </div>
                    <div className="text-center p-2 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                      <p className="text-base font-extrabold" style={{ color: 'var(--accent)' }}>
                        {avgSyllabus}%
                      </p>
                      <p className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Syllabus Done
                      </p>
                    </div>
                    <div className="text-center p-2 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                      <p className="text-base font-extrabold">
                        {activeRecord.assessmentHistory.length}
                      </p>
                      <p className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Tests Logged
                      </p>
                    </div>
                  </div>
                </div>

                {/* Local Progress Trend Chart */}
                <div className="cp-card space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm">Learning Progress Trend</h3>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Saved locally
                    </span>
                  </div>
                  <MiniTrendChart
                    points={activeRecord.trendHistory.map((p) => ({
                      label: formatShortDate(p.date),
                      value: p.overallPercent,
                    }))}
                  />
                </div>

                {/* Needs Focus Callout */}
                {lowestSubject && (lowestSubject.avgPercent ?? 100) < 75 && (
                  <div
                    className="cp-card flex items-start gap-3"
                    style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.3)' }}
                  >
                    <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-bold text-amber-800 dark:text-amber-300">
                        Focus Area: {lowestSubject.name} ({lowestSubject.avgPercent}%)
                      </p>
                      <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Current topic: <strong>{lowestSubject.currentTopic}</strong>. Review upcoming exercises before the next quiz.
                      </p>
                    </div>
                  </div>
                )}

                {/* Latest Shared Teacher Note */}
                {activeRecord.notesHistory[0] && (
                  <div className="cp-card space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm flex items-center gap-1.5">
                        <MessageSquare size={15} style={{ color: 'var(--accent)' }} />
                        Latest Teacher Remark
                      </h3>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatShortDate(activeRecord.notesHistory[0].date)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      "{activeRecord.notesHistory[0].text}"
                    </p>
                    <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      — {activeRecord.notesHistory[0].teacherName}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* SUBJECTS & SYLLABUS TAB */}
            {tab === 'subjects' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="font-bold text-base">Subjects & Syllabus</h2>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {snap.subjects.length} subjects
                  </span>
                </div>

                {snap.subjects.map((sub) => {
                  const isOpen = expandedSubject === sub.name;
                  return (
                    <div key={sub.name} className="cp-card space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                            <h3 className="font-extrabold text-sm truncate">{sub.name}</h3>
                          </div>
                          <div className="mt-1.5">
                            <ScoreBadges
                              percent={sub.avgPercent}
                              grade={sub.grade}
                              mastery={sub.mastery}
                              displayMode={db.preferences.scoreDisplay}
                              compact
                            />
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-extrabold" style={{ color: sub.color }}>
                            {sub.syllabusPercent}%
                          </span>
                          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {sub.completedTopics}/{sub.totalTopics} done
                          </p>
                        </div>
                      </div>

                      {/* Syllabus Bar */}
                      <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${sub.syllabusPercent}%`, backgroundColor: sub.color }}
                        />
                      </div>

                      {/* Currently Learning & Up Next */}
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                          <span className="font-bold block" style={{ color: 'var(--accent)' }}>
                            Currently Learning
                          </span>
                          <span className="line-clamp-2 mt-0.5">{sub.currentTopic}</span>
                        </div>
                        <div className="p-2 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                          <span className="font-bold block" style={{ color: 'var(--text-muted)' }}>
                            Up Next
                          </span>
                          <span className="line-clamp-2 mt-0.5">{sub.nextTopic}</span>
                        </div>
                      </div>

                      {/* Optional Full Syllabus Topics (if synced with Full Syllabus QR) */}
                      {sub.syllabusItems && sub.syllabusItems.length > 0 && (
                        <div>
                          <button
                            onClick={() => setExpandedSubject(isOpen ? null : sub.name)}
                            className="text-xs font-bold"
                            style={{ color: 'var(--accent)' }}
                          >
                            {isOpen ? 'Hide syllabus topics ▲' : `View ${sub.syllabusItems.length} syllabus topics ▼`}
                          </button>
                          {isOpen && (
                            <div className="mt-2 space-y-1.5">
                              {sub.syllabusItems.map((it, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg"
                                  style={{ backgroundColor: 'var(--surface-elevated)' }}
                                >
                                  <span className={it.status === 'completed' ? 'line-through opacity-70' : 'font-medium'}>
                                    {it.title}
                                  </span>
                                  <span className="text-[10px] font-bold uppercase opacity-75">
                                    {it.status.replace('_', ' ')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ACTIVITY TAB: ATTENDANCE, GRADES & NOTES */}
            {tab === 'activity' && (
              <div className="space-y-4">
                {/* Attendance Strip */}
                <div className="cp-card space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm">Attendance Record</h3>
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      {snap.attendance.percent}% Present
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {snap.attendance.present} Present · {snap.attendance.absent} Absent · {snap.attendance.late} Late
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {Object.entries(activeRecord.attendanceMap)
                      .sort(([a], [b]) => b.localeCompare(a))
                      .slice(0, 15)
                      .map(([date, st]) => (
                        <div
                          key={date}
                          className="p-1.5 rounded-xl text-center text-[10px] font-bold"
                          style={{
                            backgroundColor:
                              st === 'P'
                                ? 'rgba(16,185,129,0.14)'
                                : st === 'A'
                                ? 'rgba(244,63,94,0.14)'
                                : 'rgba(245,158,11,0.16)',
                            color: st === 'P' ? '#059669' : st === 'A' ? '#e11d48' : '#d97706',
                          }}
                        >
                          <div>{formatShortDate(date)}</div>
                          <div className="text-xs font-extrabold">{st}</div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Grades History */}
                <div className="cp-card space-y-2.5">
                  <h3 className="font-bold text-sm">Recent Assignments & Tests</h3>
                  {activeRecord.assessmentHistory.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      No grades synced yet.
                    </p>
                  ) : (
                    activeRecord.assessmentHistory.map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-xl flex items-center justify-between gap-2"
                        style={{ backgroundColor: 'var(--surface-elevated)' }}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{a.title}</p>
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {a.subjectName} · {formatShortDate(a.date)}
                          </p>
                        </div>
                        <ScoreBadges
                          percent={a.percent}
                          grade={a.grade}
                          mastery={a.mastery}
                          marksText={`${a.marks}/${a.maxMarks}`}
                          displayMode={db.preferences.scoreDisplay}
                          compact
                        />
                      </div>
                    ))
                  )}
                </div>

                {/* Teacher Notes */}
                <div className="cp-card space-y-2.5">
                  <h3 className="font-bold text-sm">Teacher Notes & Remarks</h3>
                  {activeRecord.notesHistory.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      No shared remarks yet.
                    </p>
                  ) : (
                    activeRecord.notesHistory.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl space-y-1"
                        style={{ backgroundColor: 'var(--surface-elevated)' }}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                          <span>{n.category} · {n.teacherName}</span>
                          <span>{formatShortDate(n.date)}</span>
                        </div>
                        <p className="text-xs leading-relaxed">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Remove Local Profile option */}
                <button
                  onClick={() => removeSyncedStudent(activeRecord.studentId)}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 text-rose-500 border border-rose-500/25"
                >
                  <Trash2 size={14} /> Remove {snap.studentName} from This Device
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Android 4-Tab Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t pb-safe backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface-card) 94%, transparent)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 px-2 py-1.5">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'subjects', label: 'Subjects', icon: BookOpen },
              { id: 'activity', label: 'Activity', icon: Activity },
              { id: 'scan', label: 'Scan QR', icon: QrCode },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl"
                style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <div
                  className="px-3.5 py-1 rounded-full transition-colors"
                  style={{ backgroundColor: active ? 'var(--accent-soft)' : 'transparent' }}
                >
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings -> Visual Style Sheet */}
      <BottomSheet
        open={showVisualSettings}
        onClose={() => setShowVisualSettings(false)}
        title="Settings · Visual Style"
        subtitle="Choose your favorite visual preset & score view"
      >
        <VisualStyleSettings />
      </BottomSheet>
    </div>
  );
};
