import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  School,
  Settings,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { AppDatabase, SyllabusMode } from '../../types/models';
import { AvatarBadge, BottomSheet } from '../ui/Primitives';
import { VisualStyleSettings } from '../VisualStyleSettings';

type AdminTab = 'overview' | 'classes' | 'people' | 'settings';

const SUBJECT_COLORS = ['#4f46e5', '#059669', '#d97706', '#e11d48', '#0284c7', '#7c3aed', '#0d9488'];

export const AdminPortal: React.FC = () => {
  const {
    db,
    setRole,
    updateSchoolConfig,
    addClass,
    deleteClass,
    addSubject,
    deleteSubject,
    addTeacher,
    deleteTeacher,
    addStudent,
    deleteStudent,
    importFullDatabase,
    resetDemoData,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [peopleSegment, setPeopleSegment] = useState<'students' | 'teachers'>('students');
  const [filterClassId, setFilterClassId] = useState<string>('all');

  // Modals
  const [showAddClass, setShowAddClass] = useState(false);
  const [showAddSubjectForClass, setShowAddSubjectForClass] = useState<string | null>(null);
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);

  // Forms
  const [clsGrade, setClsGrade] = useState('Grade 9');
  const [clsSection, setClsSection] = useState('A');
  const [clsTeacherId, setClsTeacherId] = useState(db.teachers[0]?.id || '');

  const [subName, setSubName] = useState('');
  const [subColor, setSubColor] = useState(SUBJECT_COLORS[0]);
  const [subTeacherId, setSubTeacherId] = useState(db.teachers[0]?.id || '');
  const [subMode, setSubMode] = useState<SyllabusMode>('3-level');

  const [tName, setTName] = useState('');
  const [tSpecialty, setTSpecialty] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [tPin, setTPin] = useState('3333');

  const [sName, setSName] = useState('');
  const [sRoll, setSRoll] = useState('');
  const [sClassId, setSClassId] = useState(db.classes[0]?.id || '');
  const [sParentName, setSParentName] = useState('');
  const [sParentPhone, setSParentPhone] = useState('');

  // School settings form
  const [schoolName, setSchoolName] = useState(db.school.schoolName);
  const [academicTerm, setAcademicTerm] = useState(db.school.academicTerm);
  const [adminPin, setAdminPin] = useState(db.school.adminPin);

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ClassPulse_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Database backup exported');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppDatabase;
        if (parsed.school && Array.isArray(parsed.classes) && Array.isArray(parsed.students)) {
          importFullDatabase(parsed);
        } else {
          showToast('Invalid ClassPulse backup file', 'error');
        }
      } catch {
        showToast('Could not parse JSON file', 'error');
      }
    };
    reader.readAsText(file);
  };

  const filteredStudents =
    filterClassId === 'all'
      ? db.students
      : db.students.filter((s) => s.classId === filterClassId);

  return (
    <div className="min-h-screen max-w-lg mx-auto flex flex-col pb-24">
      {/* Top App Bar */}
      <header
        className="sticky top-0 z-30 px-4 py-3 flex items-center justify-between border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface-bg) 88%, transparent)',
          borderColor: 'var(--surface-border)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
            <School size={19} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              System Admin
            </p>
            <h1 className="font-extrabold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
              {db.school.schoolName}
            </h1>
          </div>
        </div>
        <button
          onClick={() => setRole('welcome')}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--surface-border)',
            color: 'var(--text-secondary)',
          }}
        >
          <LogOut size={14} /> Switch
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-4 space-y-4">
        {tab === 'overview' && (
          <>
            {/* Summary Grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Classes', value: db.classes.length, sub: 'Grades 1–12', color: '#4f46e5' },
                { label: 'Subjects', value: db.subjects.length, sub: 'Assigned', color: '#059669' },
                { label: 'Teachers', value: db.teachers.length, sub: 'Active staff', color: '#d97706' },
                { label: 'Students', value: db.students.length, sub: 'Enrolled', color: '#e11d48' },
              ].map((stat) => (
                <div key={stat.label} className="cp-card">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {stat.label}
                  </p>
                  <p className="text-2xl font-extrabold mt-1" style={{ color: stat.color }}>
                    {stat.value}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            {/* Admin Setup Checklist */}
            <div className="cp-card">
              <h2 className="font-bold text-sm mb-3">School Setup Flow</h2>
              <div className="space-y-2.5">
                {[
                  {
                    done: db.classes.length > 0,
                    title: '1. Create Classes & Sections',
                    action: () => {
                      setTab('classes');
                      setShowAddClass(true);
                    },
                  },
                  {
                    done: db.subjects.length > 0,
                    title: '2. Assign Subjects & Syllabus Structure',
                    action: () => setTab('classes'),
                  },
                  {
                    done: db.teachers.length > 0,
                    title: '3. Add Teacher Profiles & PINs',
                    action: () => {
                      setTab('people');
                      setPeopleSegment('teachers');
                      setShowAddTeacher(true);
                    },
                  },
                  {
                    done: db.students.length > 0,
                    title: '4. Enroll Students & Link Parents',
                    action: () => {
                      setTab('people');
                      setPeopleSegment('students');
                      setShowAddStudent(true);
                    },
                  },
                ].map((step) => (
                  <button
                    key={step.title}
                    onClick={step.action}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left"
                    style={{ backgroundColor: 'var(--surface-elevated)' }}
                  >
                    <span className="flex items-center gap-2.5 text-xs font-semibold">
                      <CheckCircle2
                        size={16}
                        className={step.done ? 'text-emerald-500' : 'text-slate-400'}
                      />
                      {step.title}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
                      Manage
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Handoff Hint */}
            <div
              className="cp-card text-xs leading-relaxed"
              style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'transparent' }}
            >
              <p className="font-bold mb-1" style={{ color: 'var(--accent)' }}>
                Ready for Teachers
              </p>
              <p style={{ color: 'var(--text-secondary)' }}>
                Once profiles are created here, Teachers sign in with their PIN to manage daily attendance, syllabus topics, marks/mastery, and generate Student QR snapshots.
              </p>
            </div>
          </>
        )}

        {tab === 'classes' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">Classes & Subjects</h2>
              <button
                onClick={() => {
                  setClsTeacherId(db.teachers[0]?.id || '');
                  setShowAddClass(true);
                }}
                className="cp-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
              >
                <Plus size={15} /> Add Class
              </button>
            </div>

            <div className="space-y-3">
              {db.classes.map((cls) => {
                const classSubs = db.subjects.filter((s) => s.classId === cls.id);
                const stuCount = db.students.filter((st) => st.classId === cls.id).length;
                const teacher = db.teachers.find((t) => t.id === cls.classTeacherId);

                return (
                  <div key={cls.id} className="cp-card space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-base">{cls.name}</h3>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          Class Teacher: {teacher?.name || 'Unassigned'} · {stuCount} students
                        </p>
                      </div>
                      <button
                        onClick={() => deleteClass(cls.id)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                        aria-label="Delete class"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* Subject chips */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          Subjects ({classSubs.length})
                        </span>
                        <button
                          onClick={() => {
                            setSubName('');
                            setSubTeacherId(cls.classTeacherId || db.teachers[0]?.id || '');
                            setShowAddSubjectForClass(cls.id);
                          }}
                          className="text-xs font-bold flex items-center gap-1"
                          style={{ color: 'var(--accent)' }}
                        >
                          <Plus size={14} /> Add Subject
                        </button>
                      </div>

                      {classSubs.length === 0 ? (
                        <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
                          No subjects yet. Tap "Add Subject".
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {classSubs.map((sub) => {
                            const subTeacher = db.teachers.find((t) => t.id === sub.teacherId);
                            const modeLabel =
                              sub.syllabusMode === '3-level'
                                ? 'Unit → Ch → Topic'
                                : sub.syllabusMode === '2-level'
                                ? 'Ch → Topic'
                                : 'Checklist';
                            return (
                              <div
                                key={sub.id}
                                className="flex items-center justify-between px-3 py-2 rounded-xl"
                                style={{ backgroundColor: 'var(--surface-elevated)' }}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{ backgroundColor: sub.color }}
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold truncate">{sub.name}</p>
                                    <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                                      {subTeacher?.name || 'No teacher'} · {modeLabel}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => deleteSubject(sub.id)}
                                  className="p-1.5 text-rose-500/80 hover:text-rose-600"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'people' && (
          <>
            {/* Segmented Switcher */}
            <div
              className="grid grid-cols-2 p-1 rounded-2xl border"
              style={{
                backgroundColor: 'var(--surface-card)',
                borderColor: 'var(--surface-border)',
              }}
            >
              {(['students', 'teachers'] as const).map((seg) => (
                <button
                  key={seg}
                  onClick={() => setPeopleSegment(seg)}
                  className="py-2 rounded-xl text-xs font-bold capitalize transition-all"
                  style={{
                    backgroundColor: peopleSegment === seg ? 'var(--accent)' : 'transparent',
                    color: peopleSegment === seg ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {seg} ({seg === 'students' ? db.students.length : db.teachers.length})
                </button>
              ))}
            </div>

            {peopleSegment === 'students' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={filterClassId}
                    onChange={(e) => setFilterClassId(e.target.value)}
                    className="cp-input max-w-[180px] text-xs py-2 min-h-[38px]"
                  >
                    <option value="all">All Classes</option>
                    {db.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      setSClassId(db.classes[0]?.id || '');
                      setSRoll(String(db.students.length + 1).padStart(2, '0'));
                      setShowAddStudent(true);
                    }}
                    className="cp-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5 shrink-0"
                  >
                    <UserPlus size={15} /> Add Student
                  </button>
                </div>

                <div className="space-y-2.5">
                  {filteredStudents.map((st) => {
                    const cls = db.classes.find((c) => c.id === st.classId);
                    return (
                      <div key={st.id} className="cp-card flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge name={st.name} color={st.avatarColor} />
                          <div className="min-w-0">
                            <p className="font-bold text-sm truncate">
                              {st.name}{' '}
                              <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                                #{st.rollNo}
                              </span>
                            </p>
                            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                              {cls?.name || 'No class'} · Parent: {st.parentName}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteStudent(st.id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 shrink-0"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowAddTeacher(true)}
                    className="cp-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
                  >
                    <UserPlus size={15} /> Add Teacher
                  </button>
                </div>

                <div className="space-y-2.5">
                  {db.teachers.map((t) => (
                    <div key={t.id} className="cp-card flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarBadge name={t.name} color={t.avatarColor} />
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{t.name}</p>
                          <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                            {t.specialty} · PIN: <strong>{t.pin}</strong>
                          </p>
                        </div>
                      </div>
                      {db.teachers.length > 1 && (
                        <button
                          onClick={() => deleteTeacher(t.id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 shrink-0"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'settings' && (
          <div className="space-y-4">
            {/* School Profile Config */}
            <div className="cp-card space-y-3">
              <h3 className="font-bold text-sm">School & Security</h3>
              <div>
                <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                  School Name
                </label>
                <input
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="cp-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    Academic Term
                  </label>
                  <input
                    value={academicTerm}
                    onChange={(e) => setAcademicTerm(e.target.value)}
                    className="cp-input"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    Admin PIN
                  </label>
                  <input
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    className="cp-input"
                    maxLength={6}
                  />
                </div>
              </div>
              <button
                onClick={() => updateSchoolConfig({ schoolName, academicTerm, adminPin })}
                className="cp-btn-primary w-full py-2.5 text-xs"
              >
                Save School Settings
              </button>
            </div>

            {/* Visual Style Settings */}
            <VisualStyleSettings />

            {/* Local Database Backup & Reset */}
            <div className="cp-card space-y-2.5">
              <h3 className="font-bold text-sm">Offline Data & Backup</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleExportJSON}
                  className="cp-btn-soft py-2.5 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Download size={15} /> Export Backup
                </button>
                <label className="cp-btn-soft py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload size={15} /> Restore JSON
                  <input type="file" accept="application/json" onChange={handleImportJSON} className="hidden" />
                </label>
              </div>
              <button
                onClick={resetDemoData}
                className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-rose-500/30 text-rose-600 dark:text-rose-400"
              >
                <RotateCcw size={14} /> Reset to Sample School Data
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation Bar (4 Tabs) */}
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
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'classes', label: 'Classes', icon: BookOpen },
              { id: 'people', label: 'People', icon: Users },
              { id: 'settings', label: 'Settings', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-colors"
                style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <div
                  className="px-3.5 py-1 rounded-full transition-colors"
                  style={{ backgroundColor: active ? 'var(--accent-soft)' : 'transparent' }}
                >
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Add Class Modal */}
      <BottomSheet open={showAddClass} onClose={() => setShowAddClass(false)} title="Create New Class">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!clsGrade.trim()) return;
            addClass({
              grade: clsGrade.trim(),
              section: clsSection.trim() || 'A',
              name: `${clsGrade.trim()} - ${clsSection.trim() || 'A'}`,
              classTeacherId: clsTeacherId,
            });
            setShowAddClass(false);
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Grade</label>
              <input value={clsGrade} onChange={(e) => setClsGrade(e.target.value)} className="cp-input" placeholder="Grade 9" required />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Section</label>
              <input value={clsSection} onChange={(e) => setClsSection(e.target.value)} className="cp-input" placeholder="A" required />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Class Teacher</label>
            <select value={clsTeacherId} onChange={(e) => setClsTeacherId(e.target.value)} className="cp-input">
              {db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Create Class
          </button>
        </form>
      </BottomSheet>

      {/* Add Subject Modal */}
      <BottomSheet
        open={showAddSubjectForClass !== null}
        onClose={() => setShowAddSubjectForClass(null)}
        title="Add Subject to Class"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!subName.trim() || !showAddSubjectForClass) return;
            addSubject({
              classId: showAddSubjectForClass,
              name: subName.trim(),
              color: subColor,
              teacherId: subTeacherId,
              syllabusMode: subMode,
            });
            setShowAddSubjectForClass(null);
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="text-xs font-semibold block mb-1">Subject Name</label>
            <input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="cp-input"
              placeholder="e.g., Physics, History, Computer Science"
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Syllabus Structure</label>
            <select value={subMode} onChange={(e) => setSubMode(e.target.value as SyllabusMode)} className="cp-input">
              <option value="3-level">Unit → Chapter → Topic (3 levels)</option>
              <option value="2-level">Chapter → Topic (2 levels)</option>
              <option value="checklist">Simple Flexible Checklist</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Assigned Teacher</label>
            <select value={subTeacherId} onChange={(e) => setSubTeacherId(e.target.value)} className="cp-input">
              {db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1.5">Subject Color</label>
            <div className="flex gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setSubColor(c)}
                  className="w-8 h-8 rounded-full border-2 transition-transform"
                  style={{
                    backgroundColor: c,
                    borderColor: subColor === c ? 'var(--text-primary)' : 'transparent',
                    transform: subColor === c ? 'scale(1.12)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>
          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Add Subject
          </button>
        </form>
      </BottomSheet>

      {/* Add Teacher Modal */}
      <BottomSheet open={showAddTeacher} onClose={() => setShowAddTeacher(false)} title="Create Teacher Profile">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tName.trim()) return;
            addTeacher({
              name: tName.trim(),
              specialty: tSpecialty.trim() || 'General',
              email: tEmail.trim(),
              phone: tPhone.trim(),
              pin: tPin.trim() || '1111',
              avatarColor: SUBJECT_COLORS[db.teachers.length % SUBJECT_COLORS.length],
            });
            setTName('');
            setTSpecialty('');
            setTEmail('');
            setTPhone('');
            setShowAddTeacher(false);
          }}
          className="space-y-3"
        >
          <input value={tName} onChange={(e) => setTName(e.target.value)} className="cp-input" placeholder="Full Name (e.g. Mr. Arun Mehta)" required />
          <input value={tSpecialty} onChange={(e) => setTSpecialty(e.target.value)} className="cp-input" placeholder="Subjects / Specialty" />
          <div className="grid grid-cols-2 gap-2.5">
            <input value={tPhone} onChange={(e) => setTPhone(e.target.value)} className="cp-input" placeholder="Phone" />
            <input value={tPin} onChange={(e) => setTPin(e.target.value)} className="cp-input" placeholder="4-Digit PIN" maxLength={6} required />
          </div>
          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Save Teacher Profile
          </button>
        </form>
      </BottomSheet>

      {/* Add Student Modal */}
      <BottomSheet open={showAddStudent} onClose={() => setShowAddStudent(false)} title="Enroll Student & Parent">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!sName.trim() || !sClassId) return;
            addStudent({
              classId: sClassId,
              rollNo: sRoll.trim() || '01',
              name: sName.trim(),
              parentName: sParentName.trim() || 'Parent',
              parentPhone: sParentPhone.trim(),
              avatarColor: SUBJECT_COLORS[db.students.length % SUBJECT_COLORS.length],
            });
            setSName('');
            setSParentName('');
            setSParentPhone('');
            setShowAddStudent(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="text-xs font-semibold block mb-1">Student Full Name</label>
              <input value={sName} onChange={(e) => setSName(e.target.value)} className="cp-input" placeholder="e.g. Diya Kapoor" required />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Roll No</label>
              <input value={sRoll} onChange={(e) => setSRoll(e.target.value)} className="cp-input" placeholder="05" required />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Class</label>
            <select value={sClassId} onChange={(e) => setSClassId(e.target.value)} className="cp-input">
              {db.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold block mb-1">Parent / Guardian</label>
              <input value={sParentName} onChange={(e) => setSParentName(e.target.value)} className="cp-input" placeholder="Parent name" required />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Parent Phone</label>
              <input value={sParentPhone} onChange={(e) => setSParentPhone(e.target.value)} className="cp-input" placeholder="+91 ..." />
            </div>
          </div>
          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Enroll Student
          </button>
        </form>
      </BottomSheet>
    </div>
  );
};
