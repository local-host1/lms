import React, { useEffect, useState } from 'react';
import { Calendar, CheckCheck, Save } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { AttendanceStatus } from '../../types/models';
import { formatShortDate, getStudentAttendanceStats, todayISO } from '../../utils/grading';
import { AvatarBadge } from '../ui/Primitives';

interface Props {
  classId: string;
}

export const TeacherAttendanceTab: React.FC<Props> = ({ classId }) => {
  const { db, saveAttendance } = useApp();
  const [date, setDate] = useState(todayISO());
  const students = db.students.filter((s) => s.classId === classId).sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  const existingRecord = db.attendance.find((a) => a.classId === classId && a.date === date);
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});

  useEffect(() => {
    const initial: Record<string, AttendanceStatus> = {};
    for (const s of students) {
      initial[s.id] = existingRecord?.records[s.id] || 'P';
    }
    setDraft(initial);
  }, [classId, date, existingRecord, students.length]);

  const setStatus = (studentId: string, st: AttendanceStatus) => {
    setDraft((prev) => ({ ...prev, [studentId]: st }));
  };

  const markAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const s of students) next[s.id] = 'P';
    setDraft(next);
  };

  const counts = { P: 0, A: 0, L: 0 };
  for (const s of students) {
    const st = draft[s.id] || 'P';
    counts[st]++;
  }

  const recentDates = db.attendance
    .filter((a) => a.classId === classId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <div className="space-y-3.5">
      {/* Date & Quick Controls */}
      <div className="cp-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1">
            <Calendar size={17} style={{ color: 'var(--accent)' }} />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="cp-input py-1.5 min-h-[38px] text-xs font-bold"
            />
          </div>
          <button
            onClick={markAllPresent}
            className="cp-btn-soft px-3 py-2 text-xs flex items-center gap-1.5 shrink-0"
          >
            <CheckCheck size={15} /> All Present
          </button>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="py-2 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
            <p className="text-lg font-extrabold leading-none">{counts.P}</p>
            <p className="text-[11px] font-semibold mt-1">Present</p>
          </div>
          <div className="py-2 rounded-xl bg-rose-500/12 text-rose-700 dark:text-rose-300">
            <p className="text-lg font-extrabold leading-none">{counts.A}</p>
            <p className="text-[11px] font-semibold mt-1">Absent</p>
          </div>
          <div className="py-2 rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
            <p className="text-lg font-extrabold leading-none">{counts.L}</p>
            <p className="text-[11px] font-semibold mt-1">Late</p>
          </div>
        </div>
      </div>

      {/* 1-Tap Roll Call List */}
      {students.length === 0 ? (
        <div className="cp-card text-center py-8 text-xs" style={{ color: 'var(--text-muted)' }}>
          No students enrolled in this class yet. Ask Admin to add students.
        </div>
      ) : (
        <div className="space-y-2">
          {students.map((st) => {
            const val = draft[st.id] || 'P';
            const stats = getStudentAttendanceStats(st.id, classId, db.attendance);
            return (
              <div
                key={st.id}
                className="cp-card-compact px-3.5 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarBadge name={st.name} color={st.avatarColor} size="sm" />
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">
                      {st.name}
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Roll #{st.rollNo} · Overall {stats.percent}%
                    </p>
                  </div>
                </div>

                {/* Large Thumb-Friendly P / A / L Pills */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {(
                    [
                      { k: 'P', label: 'P', activeBg: '#10b981' },
                      { k: 'A', label: 'A', activeBg: '#f43f5e' },
                      { k: 'L', label: 'L', activeBg: '#f59e0b' },
                    ] as Array<{ k: AttendanceStatus; label: string; activeBg: string }>
                  ).map((btn) => {
                    const isSelected = val === btn.k;
                    return (
                      <button
                        key={btn.k}
                        onClick={() => setStatus(st.id, btn.k)}
                        className="w-10 h-10 rounded-xl font-extrabold text-xs transition-all active:scale-95"
                        style={{
                          backgroundColor: isSelected ? btn.activeBg : 'var(--surface-elevated)',
                          color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                        }}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Save Sticky CTA */}
      {students.length > 0 && (
        <button
          onClick={() => saveAttendance(classId, date, draft)}
          className="cp-btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2 shadow-md"
        >
          <Save size={17} />
          {existingRecord ? `Update Attendance (${formatShortDate(date)})` : `Save Attendance (${formatShortDate(date)})`}
        </button>
      )}

      {/* Recent Saved Dates */}
      {recentDates.length > 0 && (
        <div className="cp-card">
          <p className="text-xs font-bold mb-2" style={{ color: 'var(--text-muted)' }}>
            Recent Attendance History (tap to view/edit)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {recentDates.map((rec) => {
              const vals = Object.values(rec.records);
              const p = vals.filter((v) => v === 'P').length;
              return (
                <button
                  key={rec.id}
                  onClick={() => setDate(rec.date)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border"
                  style={{
                    borderColor: rec.date === date ? 'var(--accent)' : 'var(--surface-border)',
                    backgroundColor: rec.date === date ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                    color: rec.date === date ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {formatShortDate(rec.date)} · {p}/{vals.length} P
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
