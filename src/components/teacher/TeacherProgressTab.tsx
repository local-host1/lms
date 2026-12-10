import React, { useState } from 'react';
import {
  Award,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  QrCode,
  Send,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type {
  Assessment,
  AssessmentType,
  MasteryLevel,
  NoteCategory,
  StudentProfile,
} from '../../types/models';
import {
  calcPercent,
  exportClassCSV,
  formatShortDate,
  getGradeAndMastery,
  getStudentAttendanceStats,
  getStudentOverallPerformance,
  getStudentSubjectScore,
  MASTERY_META,
  todayISO,
} from '../../utils/grading';
import { AvatarBadge, BottomSheet, ProgressRing, ScoreBadges } from '../ui/Primitives';

interface Props {
  classId: string;
  teacherId: string;
  onShowQR: (studentId: string) => void;
}

export const TeacherProgressTab: React.FC<Props> = ({ classId, teacherId, onShowQR }) => {
  const {
    db,
    addAssessment,
    updateAssessmentScores,
    deleteAssessment,
    addNote,
    toggleNoteShared,
    deleteNote,
  } = useApp();

  const [segment, setSegment] = useState<'students' | 'assessments'>('students');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentTab, setStudentTab] = useState<'overview' | 'grades' | 'attendance' | 'notes'>('overview');

  // Create Assessment Modal
  const [showNewAsm, setShowNewAsm] = useState(false);
  const [asmTitle, setAsmTitle] = useState('');
  const [asmSubjectId, setAsmSubjectId] = useState('');
  const [asmSyllabusId, setAsmSyllabusId] = useState('');
  const [asmType, setAsmType] = useState<AssessmentType>('quiz');
  const [asmMaxMarks, setAsmMaxMarks] = useState(25);
  const [asmDate, setAsmDate] = useState(todayISO());

  // Grade Entry Modal
  const [gradingAsmId, setGradingAsmId] = useState<string | null>(null);
  const [scoreDraft, setScoreDraft] = useState<Assessment['scores']>({});

  // Note form inside Student Profile
  const [noteText, setNoteText] = useState('');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('academic');
  const [noteShared, setNoteShared] = useState(true);

  const cls = db.classes.find((c) => c.id === classId);
  const teacher = db.teachers.find((t) => t.id === teacherId) || db.teachers[0];
  const subjects = db.subjects.filter((s) => s.classId === classId);
  const students = db.students
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));
  const assessments = db.assessments
    .filter((a) => a.classId === classId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || null;
  const gradingAsm = assessments.find((a) => a.id === gradingAsmId) || null;

  const openGradeSheet = (asm: Assessment) => {
    const initial: Assessment['scores'] = {};
    for (const s of students) {
      initial[s.id] = asm.scores[s.id] || { marks: 0, submitted: false };
    }
    setScoreDraft(initial);
    setGradingAsmId(asm.id);
  };

  const openCreateAsm = () => {
    setAsmTitle('');
    setAsmSubjectId(subjects[0]?.id || '');
    setAsmSyllabusId('');
    setAsmType('quiz');
    setAsmMaxMarks(25);
    setAsmDate(todayISO());
    setShowNewAsm(true);
  };

  const handleSaveNewAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asmTitle.trim() || !asmSubjectId) return;
    addAssessment({
      classId,
      subjectId: asmSubjectId,
      syllabusItemId: asmSyllabusId || undefined,
      title: asmTitle.trim(),
      type: asmType,
      date: asmDate,
      maxMarks: Math.max(1, Number(asmMaxMarks) || 20),
      scores: {},
    });
    setShowNewAsm(false);
  };

  const handleAddNote = (e: React.FormEvent, student: StudentProfile) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addNote({
      studentId: student.id,
      teacherId: teacher?.id || 'tch-1',
      teacherName: teacher?.name || 'Teacher',
      date: todayISO(),
      category: noteCategory,
      text: noteText.trim(),
      isShared: noteShared,
    });
    setNoteText('');
  };

  const subjectSyllabusOptions = db.syllabusItems.filter((i) => i.subjectId === asmSubjectId);

  return (
    <div className="space-y-3.5">
      {/* Segment Switcher + CSV Export */}
      <div className="flex items-center gap-2">
        <div
          className="flex-1 grid grid-cols-2 p-1 rounded-2xl border"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--surface-border)',
          }}
        >
          <button
            onClick={() => setSegment('students')}
            className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: segment === 'students' ? 'var(--accent)' : 'transparent',
              color: segment === 'students' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Award size={14} /> Students ({students.length})
          </button>
          <button
            onClick={() => setSegment('assessments')}
            className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: segment === 'assessments' ? 'var(--accent)' : 'transparent',
              color: segment === 'assessments' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <ClipboardList size={14} /> Tests ({assessments.length})
          </button>
        </div>

        <button
          onClick={() =>
            exportClassCSV(
              cls?.name || 'Class',
              students,
              subjects,
              db.assessments,
              db.attendance,
              db.school.gradeBands
            )
          }
          className="w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--surface-border)',
            color: 'var(--accent)',
          }}
          title="Export Class Progress CSV"
        >
          <Download size={18} />
        </button>
      </div>

      {/* STUDENTS ROSTER & LEARNING PROGRESS */}
      {segment === 'students' && (
        <div className="space-y-2.5">
          {students.map((st) => {
            const perf = getStudentOverallPerformance(st.id, classId, db.assessments, db.school.gradeBands);
            const att = getStudentAttendanceStats(st.id, classId, db.attendance);
            const notesCount = db.notes.filter((n) => n.studentId === st.id).length;

            return (
              <div key={st.id} className="cp-card space-y-2.5">
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    onClick={() => {
                      setSelectedStudentId(st.id);
                      setStudentTab('overview');
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <AvatarBadge name={st.name} color={st.avatarColor} />
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">
                        {st.name}{' '}
                        <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                          #{st.rollNo}
                        </span>
                      </p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        Attendance {att.percent}% · {notesCount} notes · Tap for report
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => onShowQR(st.id)}
                    className="cp-btn-soft px-3 py-2 text-xs flex items-center gap-1.5 shrink-0"
                    title="Show Student Offline QR"
                  >
                    <QrCode size={15} /> QR
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                  <ScoreBadges
                    percent={perf.count > 0 ? perf.avgPercent : null}
                    grade={perf.grade}
                    mastery={perf.mastery}
                    displayMode={db.preferences.scoreDisplay}
                    compact
                  />
                  <button
                    onClick={() => {
                      setSelectedStudentId(st.id);
                      setStudentTab('notes');
                    }}
                    className="text-[11px] font-bold"
                    style={{ color: 'var(--accent)' }}
                  >
                    + Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ASSIGNMENTS, QUIZZES & GRADES */}
      {segment === 'assessments' && (
        <div className="space-y-3">
          <button
            onClick={openCreateAsm}
            className="cp-btn-primary w-full py-3 text-xs flex items-center justify-center gap-1.5"
          >
            <Plus size={16} /> New Assignment / Quiz / Exam
          </button>

          {assessments.map((asm) => {
            const sub = subjects.find((s) => s.id === asm.subjectId);
            const syl = db.syllabusItems.find((i) => i.id === asm.syllabusItemId);
            const gradedCount = Object.values(asm.scores).filter((s) => s.submitted).length;
            const avgPct =
              gradedCount > 0
                ? Math.round(
                    Object.values(asm.scores)
                      .filter((s) => s.submitted)
                      .reduce((sum, s) => sum + calcPercent(s.marks, asm.maxMarks), 0) / gradedCount
                  )
                : null;

            return (
              <div key={asm.id} className="cp-card space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span
                        className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: sub?.color || 'var(--accent)' }}
                      >
                        {sub?.name || 'Subject'}
                      </span>
                      <span
                        className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-muted)' }}
                      >
                        {asm.type}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatShortDate(asm.date)}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm">{asm.title}</h3>
                    {syl && (
                      <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        Topic: {syl.title}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteAssessment(asm.id)}
                    className="p-1.5 text-rose-500/70"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--surface-border)' }}>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Max <strong>{asm.maxMarks}</strong> · Graded{' '}
                    <strong>
                      {gradedCount}/{students.length}
                    </strong>
                    {avgPct !== null && (
                      <span>
                        {' '}
                        · Avg <strong>{avgPct}%</strong>
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => openGradeSheet(asm)}
                    className="cp-btn-soft px-3 py-1.5 text-xs min-h-[34px]"
                  >
                    Enter Marks
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STUDENT DETAIL REPORT SHEET */}
      <BottomSheet
        open={selectedStudent !== null}
        onClose={() => setSelectedStudentId(null)}
        title={selectedStudent ? `${selectedStudent.name} (#${selectedStudent.rollNo})` : ''}
        subtitle={selectedStudent ? `Parent: ${selectedStudent.parentName} · ${cls?.name || ''}` : ''}
      >
        {selectedStudent && (() => {
          const perf = getStudentOverallPerformance(
            selectedStudent.id,
            classId,
            db.assessments,
            db.school.gradeBands
          );
          const att = getStudentAttendanceStats(selectedStudent.id, classId, db.attendance);
          const studentNotes = db.notes
            .filter((n) => n.studentId === selectedStudent.id)
            .sort((a, b) => b.date.localeCompare(a.date));

          return (
            <div className="space-y-4">
              {/* Header Action Row */}
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                <div className="flex items-center gap-3">
                  <ProgressRing percent={perf.avgPercent} size={62} strokeWidth={6} label={`${perf.avgPercent}%`} sublabel={perf.grade} />
                  <div>
                    <p className="text-xs font-bold">Attendance: {att.percent}%</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {att.present}P · {att.absent}A · {att.late}L
                    </p>
                    <div className="mt-1">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${MASTERY_META[perf.mastery].badgeBg}`}>
                        {MASTERY_META[perf.mastery].label}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const id = selectedStudent.id;
                    setSelectedStudentId(null);
                    onShowQR(id);
                  }}
                  className="cp-btn-primary px-3.5 py-2.5 text-xs flex items-center gap-1.5 shrink-0"
                >
                  <QrCode size={15} /> Show QR
                </button>
              </div>

              {/* Profile Sub-tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                {(
                  [
                    { id: 'overview', label: 'Subjects' },
                    { id: 'grades', label: 'Grades' },
                    { id: 'attendance', label: 'Attend.' },
                    { id: 'notes', label: `Notes (${studentNotes.length})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setStudentTab(t.id)}
                    className="py-1.5 rounded-lg text-[11px] font-bold"
                    style={{
                      backgroundColor: studentTab === t.id ? 'var(--surface-card)' : 'transparent',
                      color: studentTab === t.id ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {studentTab === 'overview' && (
                <div className="space-y-2.5">
                  {subjects.map((sub) => {
                    const sc = getStudentSubjectScore(
                      selectedStudent.id,
                      sub.id,
                      db.assessments,
                      db.school.gradeBands
                    );
                    return (
                      <div key={sub.id} className="p-3 rounded-2xl border" style={{ borderColor: 'var(--surface-border)' }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-xs flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sub.color }} />
                            {sub.name}
                          </span>
                          <ScoreBadges
                            percent={sc.avgPercent}
                            grade={sc.grade}
                            mastery={sc.mastery}
                            displayMode={db.preferences.scoreDisplay}
                            compact
                          />
                        </div>
                        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${sc.avgPercent ?? 0}%`, backgroundColor: sub.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <button
                    onClick={() => window.print()}
                    className="cp-btn-soft w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
                  >
                    <FileText size={14} /> Print / Save PDF Progress Card
                  </button>
                </div>
              )}

              {studentTab === 'grades' && (
                <div className="space-y-2">
                  {assessments
                    .filter((a) => a.scores[selectedStudent.id]?.submitted)
                    .map((a) => {
                      const sc = a.scores[selectedStudent.id];
                      const pct = calcPercent(sc.marks, a.maxMarks);
                      const gm = getGradeAndMastery(pct, db.school.gradeBands);
                      const sub = subjects.find((s) => s.id === a.subjectId);
                      return (
                        <div
                          key={a.id}
                          className="p-3 rounded-xl flex items-center justify-between gap-2"
                          style={{ backgroundColor: 'var(--surface-elevated)' }}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{a.title}</p>
                            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {sub?.name} · {formatShortDate(a.date)}
                            </p>
                          </div>
                          <ScoreBadges
                            percent={pct}
                            grade={gm.grade}
                            mastery={sc.masteryOverride || gm.mastery}
                            marksText={`${sc.marks}/${a.maxMarks}`}
                            displayMode={db.preferences.scoreDisplay}
                            compact
                          />
                        </div>
                      );
                    })}
                </div>
              )}

              {studentTab === 'attendance' && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Last {att.recentDays.length} recorded school days:
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {att.recentDays.map((d) => (
                      <div
                        key={d.date}
                        className="p-2 rounded-xl text-center text-[11px] font-bold"
                        style={{
                          backgroundColor:
                            d.status === 'P'
                              ? 'rgba(16,185,129,0.14)'
                              : d.status === 'A'
                              ? 'rgba(244,63,94,0.14)'
                              : 'rgba(245,158,11,0.16)',
                          color:
                            d.status === 'P' ? '#059669' : d.status === 'A' ? '#e11d48' : '#d97706',
                        }}
                      >
                        <div>{formatShortDate(d.date)}</div>
                        <div className="text-xs font-extrabold mt-0.5">{d.status}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {studentTab === 'notes' && (
                <div className="space-y-3">
                  <form onSubmit={(e) => handleAddNote(e, selectedStudent)} className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="cp-input text-xs"
                      placeholder="Write a learning remark, praise, or intervention note..."
                      required
                    />
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={noteCategory}
                        onChange={(e) => setNoteCategory(e.target.value as NoteCategory)}
                        className="cp-input text-xs py-1.5 min-h-[36px] max-w-[130px]"
                      >
                        <option value="academic">Academic</option>
                        <option value="praise">Praise</option>
                        <option value="behavior">Behavior</option>
                        <option value="alert">Needs Focus</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setNoteShared((v) => !v)}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 border"
                        style={{
                          borderColor: noteShared ? '#10b981' : 'var(--surface-border)',
                          backgroundColor: noteShared ? 'rgba(16,185,129,0.12)' : 'var(--surface-elevated)',
                          color: noteShared ? '#059669' : 'var(--text-secondary)',
                        }}
                      >
                        {noteShared ? <Eye size={13} /> : <Lock size={13} />}
                        {noteShared ? 'Shared in QR' : 'Private Only'}
                      </button>

                      <button type="submit" className="cp-btn-primary px-3.5 py-1.5 min-h-[36px] text-xs flex items-center gap-1">
                        <Send size={13} /> Add
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {studentNotes.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl border space-y-1.5"
                        style={{ borderColor: 'var(--surface-border)', backgroundColor: 'var(--surface-elevated)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/70 dark:bg-black/30">
                            {n.category} · {formatShortDate(n.date)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => toggleNoteShared(n.id)}
                              className="text-[10px] font-bold flex items-center gap-1 px-2 py-0.5 rounded-full"
                              style={{
                                backgroundColor: n.isShared ? 'rgba(16,185,129,0.15)' : 'rgba(100,116,139,0.15)',
                                color: n.isShared ? '#059669' : 'var(--text-muted)',
                              }}
                            >
                              {n.isShared ? <Eye size={11} /> : <EyeOff size={11} />}
                              {n.isShared ? 'In QR' : 'Private'}
                            </button>
                            <button onClick={() => deleteNote(n.id)} className="text-rose-500/70">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </BottomSheet>

      {/* CREATE ASSESSMENT MODAL */}
      <BottomSheet open={showNewAsm} onClose={() => setShowNewAsm(false)} title="Create Assessment">
        <form onSubmit={handleSaveNewAssessment} className="space-y-3">
          <div>
            <label className="text-xs font-semibold block mb-1">Title</label>
            <input
              value={asmTitle}
              onChange={(e) => setAsmTitle(e.target.value)}
              className="cp-input"
              placeholder="e.g. Chapter 2 Quiz"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold block mb-1">Subject</label>
              <select value={asmSubjectId} onChange={(e) => setAsmSubjectId(e.target.value)} className="cp-input">
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Type</label>
              <select value={asmType} onChange={(e) => setAsmType(e.target.value as AssessmentType)} className="cp-input">
                <option value="quiz">Quiz</option>
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
                <option value="project">Project</option>
              </select>
            </div>
          </div>
          {subjectSyllabusOptions.length > 0 && (
            <div>
              <label className="text-xs font-semibold block mb-1">Link to Syllabus Topic (optional)</label>
              <select value={asmSyllabusId} onChange={(e) => setAsmSyllabusId(e.target.value)} className="cp-input">
                <option value="">None</option>
                {subjectSyllabusOptions.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold block mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                value={asmMaxMarks}
                onChange={(e) => setAsmMaxMarks(Number(e.target.value))}
                className="cp-input"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Date</label>
              <input type="date" value={asmDate} onChange={(e) => setAsmDate(e.target.value)} className="cp-input" />
            </div>
          </div>
          <button type="submit" className="cp-btn-primary w-full py-3 text-sm">
            Create Assessment
          </button>
        </form>
      </BottomSheet>

      {/* FAST GRADE ENTRY MODAL */}
      <BottomSheet
        open={gradingAsm !== null}
        onClose={() => setGradingAsmId(null)}
        title={gradingAsm ? `Enter Marks · ${gradingAsm.title}` : ''}
        subtitle={gradingAsm ? `Max Marks: ${gradingAsm.maxMarks} · Auto-calculates %, Grade & Mastery` : ''}
      >
        {gradingAsm && (
          <div className="space-y-3">
            {students.map((st) => {
              const entry = scoreDraft[st.id] || { marks: 0, submitted: false };
              const pct = calcPercent(entry.marks, gradingAsm.maxMarks);
              const gm = getGradeAndMastery(pct, db.school.gradeBands);

              return (
                <div
                  key={st.id}
                  className="p-3 rounded-2xl border space-y-2"
                  style={{ borderColor: 'var(--surface-border)', backgroundColor: 'var(--surface-elevated)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarBadge name={st.name} color={st.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{st.name}</p>
                        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          Roll #{st.rollNo}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={gradingAsm.maxMarks}
                        value={entry.submitted ? entry.marks : ''}
                        placeholder="—"
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            setScoreDraft((prev) => ({
                              ...prev,
                              [st.id]: { ...entry, marks: 0, submitted: false },
                            }));
                          } else {
                            const val = Math.max(0, Math.min(gradingAsm.maxMarks, Number(raw)));
                            setScoreDraft((prev) => ({
                              ...prev,
                              [st.id]: { ...entry, marks: val, submitted: true },
                            }));
                          }
                        }}
                        className="w-16 text-center font-extrabold text-sm py-1.5 rounded-xl border"
                        style={{
                          backgroundColor: 'var(--surface-card)',
                          borderColor: 'var(--surface-border)',
                        }}
                      />
                      <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                        /{gradingAsm.maxMarks}
                      </span>
                    </div>
                  </div>

                  {entry.submitted && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
                        {pct}% · Grade {gm.grade}
                      </span>
                      <select
                        value={entry.masteryOverride || gm.mastery}
                        onChange={(e) =>
                          setScoreDraft((prev) => ({
                            ...prev,
                            [st.id]: {
                              ...entry,
                              masteryOverride: e.target.value as MasteryLevel,
                            },
                          }))
                        }
                        className="text-[11px] font-bold px-2 py-1 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--surface-card)',
                          borderColor: 'var(--surface-border)',
                        }}
                      >
                        <option value="mastered">Mastered</option>
                        <option value="proficient">Proficient</option>
                        <option value="developing">Developing</option>
                        <option value="needs_help">Needs Help</option>
                      </select>
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => {
                updateAssessmentScores(gradingAsm.id, scoreDraft);
                setGradingAsmId(null);
              }}
              className="cp-btn-primary w-full py-3.5 text-sm"
            >
              Save All Marks
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
