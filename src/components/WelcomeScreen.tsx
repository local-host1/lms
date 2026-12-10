import React, { useState } from 'react';
import {
  ChevronRight,
  GraduationCap,
  KeyRound,
  Palette,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { AvatarBadge, BottomSheet } from './ui/Primitives';
import { VisualStyleSettings } from './VisualStyleSettings';

interface WelcomeScreenProps {
  onOpenStudentPortal: (startOnScanner?: boolean) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenStudentPortal }) => {
  const { db, setRole, setActiveTeacherId, setActiveSyncedStudentId, showToast } = useApp();
  const [showStyleSheet, setShowStyleSheet] = useState(false);
  const [authModal, setAuthModal] = useState<'admin' | 'teacher' | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(db.teachers[0]?.id || '');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (authModal === 'admin') {
      if (pin === db.school.adminPin) {
        setAuthModal(null);
        setPin('');
        setPinError('');
        setRole('admin');
        showToast('Signed in as System Admin');
      } else {
        setPinError(`Incorrect PIN (default is ${db.school.adminPin})`);
      }
      return;
    }

    if (authModal === 'teacher') {
      const teacher = db.teachers.find((t) => t.id === selectedTeacherId) || db.teachers[0];
      if (!teacher) {
        setPinError('No teacher profiles exist yet. Ask Admin to create one.');
        return;
      }
      if (pin === teacher.pin) {
        setActiveTeacherId(teacher.id);
        setAuthModal(null);
        setPin('');
        setPinError('');
        setRole('teacher');
        showToast(`Welcome, ${teacher.name}`);
      } else {
        setPinError(`Incorrect PIN for ${teacher.name} (PIN: ${teacher.pin})`);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-lg mx-auto px-4 pt-5 pb-10">
      {/* Top Bar */}
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-md"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <GraduationCap size={24} />
          </div>
          <div>
            <h1 className="font-extrabold text-lg leading-tight" style={{ color: 'var(--text-primary)' }}>
              ClassPulse
            </h1>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {db.school.schoolName} · {db.school.academicTerm}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowStyleSheet(true)}
          className="w-10 h-10 rounded-full flex items-center justify-center border"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--surface-border)',
            color: 'var(--accent)',
          }}
          aria-label="Visual Style Settings"
        >
          <Palette size={19} />
        </button>
      </header>

      {/* Primary Hero: Student & Parent Offline QR Scan */}
      <section
        className="cp-card relative overflow-hidden mb-4"
        style={{
          background:
            db.preferences.visualStyle === 'minimal'
              ? 'var(--surface-card)'
              : 'linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 68%, #0f172a))',
          color: db.preferences.visualStyle === 'minimal' ? 'var(--text-primary)' : '#ffffff',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2.5"
              style={{
                backgroundColor:
                  db.preferences.visualStyle === 'minimal'
                    ? 'var(--accent-soft)'
                    : 'rgba(255,255,255,0.18)',
                color: db.preferences.visualStyle === 'minimal' ? 'var(--accent)' : '#ffffff',
              }}
            >
              <Sparkles size={12} /> 100% Offline · No Internet Needed
            </span>
            <h2 className="text-xl font-extrabold leading-snug">
              Student & Parent Portal
            </h2>
            <p
              className="text-xs mt-1 leading-relaxed max-w-[260px]"
              style={{
                opacity: db.preferences.visualStyle === 'minimal' ? 0.75 : 0.9,
              }}
            >
              Scan the QR code shown by your teacher to immediately view grades, syllabus progress, attendance & notes locally.
            </p>
          </div>
        </div>

        <button
          onClick={() => onOpenStudentPortal(true)}
          className="mt-4 w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.98] transition-transform"
          style={{
            backgroundColor:
              db.preferences.visualStyle === 'minimal' ? 'var(--accent)' : '#ffffff',
            color: db.preferences.visualStyle === 'minimal' ? '#ffffff' : 'var(--accent-strong)',
          }}
        >
          <QrCode size={20} />
          Scan Teacher QR Code
        </button>
      </section>

      {/* Previously Synced Local Students */}
      {db.syncedStudents.length > 0 && (
        <section className="mb-6">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Saved on This Device ({db.syncedStudents.length})
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Tap to view offline
            </span>
          </div>
          <div className="space-y-2.5">
            {db.syncedStudents.map((s) => (
              <button
                key={s.studentId}
                onClick={() => {
                  setActiveSyncedStudentId(s.studentId);
                  onOpenStudentPortal(false);
                }}
                className="cp-card w-full text-left flex items-center justify-between gap-3 active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge name={s.latest.studentName} color="var(--accent)" />
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {s.latest.studentName}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {s.latest.className} · {s.latest.overallPercent}% ({s.latest.overallGrade}) · Att {s.latest.attendance.percent}%
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Staff Access Section */}
      <section className="mt-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider mb-2.5 px-1" style={{ color: 'var(--text-muted)' }}>
          School Staff Access
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              setSelectedTeacherId(db.teachers[0]?.id || '');
              setPin('');
              setPinError('');
              setAuthModal('teacher');
            }}
            className="cp-card text-left flex flex-col gap-2 active:scale-[0.98]"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Users size={20} />
            </div>
            <div>
              <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                Teacher
              </p>
              <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                Attendance, syllabus, marks & QR
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              setPin('');
              setPinError('');
              setAuthModal('admin');
            }}
            className="cp-card text-left flex flex-col gap-2 active:scale-[0.98]"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                System Admin
              </p>
              <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                Classes, subjects & profiles
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Staff PIN Bottom Sheet */}
      <BottomSheet
        open={authModal !== null}
        onClose={() => setAuthModal(null)}
        title={authModal === 'admin' ? 'System Admin Sign In' : 'Teacher Sign In'}
        subtitle="Local device PIN access"
      >
        <form onSubmit={handleStaffLogin} className="space-y-4">
          {authModal === 'teacher' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Select Teacher Profile
              </label>
              <select
                value={selectedTeacherId}
                onChange={(e) => {
                  setSelectedTeacherId(e.target.value);
                  setPinError('');
                }}
                className="cp-input"
              >
                {db.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.specialty})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Enter 4-Digit PIN
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setPinError('');
                }}
                className="cp-input pl-10 tracking-[0.35em] font-bold"
                autoFocus
              />
            </div>
            {pinError && <p className="text-xs text-rose-500 font-medium mt-1.5">{pinError}</p>}
          </div>

          {/* Helpful Demo Quick-Fill Pill */}
          <div
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs"
            style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-secondary)' }}
          >
            <span>
              Demo PIN:{' '}
              <strong>
                {authModal === 'admin'
                  ? db.school.adminPin
                  : db.teachers.find((t) => t.id === selectedTeacherId)?.pin || '1111'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                const demoPin =
                  authModal === 'admin'
                    ? db.school.adminPin
                    : db.teachers.find((t) => t.id === selectedTeacherId)?.pin || '1111';
                setPin(demoPin);
                setPinError('');
              }}
              className="font-bold underline"
              style={{ color: 'var(--accent)' }}
            >
              Auto-fill
            </button>
          </div>

          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Continue to {authModal === 'admin' ? 'Admin Dashboard' : 'Teacher Portal'}
          </button>
        </form>
      </BottomSheet>

      {/* Visual Style Settings Sheet */}
      <BottomSheet
        open={showStyleSheet}
        onClose={() => setShowStyleSheet(false)}
        title="Settings · Visual Style"
        subtitle="Customize how ClassPulse looks on your Android device"
      >
        <VisualStyleSettings />
      </BottomSheet>
    </div>
  );
};
