import type {
  Assessment,
  AttendanceRecord,
  AttendanceStatus,
  GradeBand,
  MasteryLevel,
  StudentProfile,
  Subject,
  SyllabusItem,
} from '../types/models';

export const DEFAULT_GRADE_BANDS: GradeBand[] = [
  { grade: 'A+', minPercent: 90, mastery: 'mastered' },
  { grade: 'A', minPercent: 80, mastery: 'mastered' },
  { grade: 'B+', minPercent: 72, mastery: 'proficient' },
  { grade: 'B', minPercent: 62, mastery: 'proficient' },
  { grade: 'C', minPercent: 48, mastery: 'developing' },
  { grade: 'D', minPercent: 35, mastery: 'needs_help' },
  { grade: 'F', minPercent: 0, mastery: 'needs_help' },
];

export const MASTERY_META: Record<
  MasteryLevel,
  { label: string; short: string; colorClass: string; badgeBg: string; dotColor: string }
> = {
  mastered: {
    label: 'Mastered',
    short: 'Mastered',
    colorClass: 'text-emerald-700 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    dotColor: '#10b981',
  },
  proficient: {
    label: 'Proficient',
    short: 'Proficient',
    colorClass: 'text-sky-700 dark:text-sky-300',
    badgeBg: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
    dotColor: '#0ea5e9',
  },
  developing: {
    label: 'Developing',
    short: 'Developing',
    colorClass: 'text-amber-700 dark:text-amber-300',
    badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    dotColor: '#f59e0b',
  },
  needs_help: {
    label: 'Needs Help',
    short: 'Needs Help',
    colorClass: 'text-rose-700 dark:text-rose-300',
    badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
    dotColor: '#f43f5e',
  },
};

export function calcPercent(marks: number, maxMarks: number): number {
  if (maxMarks <= 0) return 0;
  return Math.round((marks / maxMarks) * 100);
}

export function getGradeAndMastery(
  percent: number,
  bands: GradeBand[] = DEFAULT_GRADE_BANDS
): { grade: string; mastery: MasteryLevel } {
  const sorted = [...bands].sort((a, b) => b.minPercent - a.minPercent);
  for (const band of sorted) {
    if (percent >= band.minPercent) {
      return { grade: band.grade, mastery: band.mastery };
    }
  }
  return { grade: 'F', mastery: 'needs_help' };
}

export function getSyllabusStats(items: SyllabusItem[]) {
  if (items.length === 0) {
    return {
      total: 0,
      completed: 0,
      inProgress: 0,
      percent: 0,
      currentTopic: 'Not started yet',
      nextTopic: 'Add topics to syllabus',
    };
  }
  // Track leaf items (topics without children) for accurate progress percentage
  const parentIds = new Set(items.map((i) => i.parentId).filter(Boolean));
  const leaves = items.filter((i) => !parentIds.has(i.id));
  const countable = leaves.length > 0 ? leaves : items;

  const completed = countable.filter((i) => i.status === 'completed').length;
  const inProgress = countable.filter((i) => i.status === 'in_progress').length;
  const percent = Math.round(((completed + inProgress * 0.5) / countable.length) * 100);

  const ordered = [...countable].sort((a, b) => a.order - b.order);
  const active = ordered.find((i) => i.status === 'in_progress') || ordered.find((i) => i.status === 'not_started');
  const next = ordered.find((i) => i.status === 'not_started' && i.id !== active?.id);

  return {
    total: countable.length,
    completed,
    inProgress,
    percent: Math.min(100, percent),
    currentTopic: active ? active.title : 'All topics completed!',
    nextTopic: next ? next.title : active ? 'Review & Assessment' : 'Syllabus complete',
  };
}

export function getStudentAttendanceStats(studentId: string, classId: string, records: AttendanceRecord[]) {
  const classDays = records
    .filter((r) => r.classId === classId && r.records[studentId])
    .sort((a, b) => a.date.localeCompare(b.date));

  let present = 0;
  let absent = 0;
  let late = 0;
  const recentDays: Array<{ date: string; status: AttendanceStatus }> = [];

  for (const day of classDays) {
    const st = day.records[studentId];
    if (st === 'P') present++;
    else if (st === 'A') absent++;
    else if (st === 'L') late++;
    recentDays.push({ date: day.date, status: st });
  }

  const total = present + absent + late;
  const percent = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 100;

  return {
    present,
    absent,
    late,
    total,
    percent,
    recentDays: recentDays.slice(-14),
  };
}

export function getStudentSubjectScore(
  studentId: string,
  subjectId: string,
  assessments: Assessment[],
  bands: GradeBand[]
) {
  const subAssessments = assessments.filter((a) => a.subjectId === subjectId && a.scores[studentId]?.submitted);
  if (subAssessments.length === 0) {
    return { avgPercent: null, grade: '—', mastery: 'developing' as MasteryLevel, count: 0 };
  }
  let totalPct = 0;
  let lastOverride: MasteryLevel | undefined;
  for (const a of subAssessments) {
    const sc = a.scores[studentId];
    totalPct += calcPercent(sc.marks, a.maxMarks);
    if (sc.masteryOverride) lastOverride = sc.masteryOverride;
  }
  const avgPercent = Math.round(totalPct / subAssessments.length);
  const gm = getGradeAndMastery(avgPercent, bands);
  return {
    avgPercent,
    grade: gm.grade,
    mastery: lastOverride || gm.mastery,
    count: subAssessments.length,
  };
}

export function getStudentOverallPerformance(
  studentId: string,
  classId: string,
  assessments: Assessment[],
  bands: GradeBand[]
) {
  const studentAssessments = assessments.filter((a) => a.classId === classId && a.scores[studentId]?.submitted);
  if (studentAssessments.length === 0) {
    return { avgPercent: 0, grade: '—', mastery: 'developing' as MasteryLevel, count: 0 };
  }
  const sum = studentAssessments.reduce(
    (acc, a) => acc + calcPercent(a.scores[studentId].marks, a.maxMarks),
    0
  );
  const avgPercent = Math.round(sum / studentAssessments.length);
  const gm = getGradeAndMastery(avgPercent, bands);
  return { avgPercent, ...gm, count: studentAssessments.length };
}

export function exportClassCSV(
  className: string,
  students: StudentProfile[],
  subjects: Subject[],
  assessments: Assessment[],
  attendance: AttendanceRecord[],
  bands: GradeBand[]
) {
  const headers = [
    'Roll No',
    'Student Name',
    'Parent Name',
    'Attendance %',
    'Overall %',
    'Overall Grade',
    'Mastery Level',
    ...subjects.map((s) => `${s.name} %`),
  ];

  const rows = students.map((st) => {
    const att = getStudentAttendanceStats(st.id, st.classId, attendance);
    const ov = getStudentOverallPerformance(st.id, st.classId, assessments, bands);
    const subCols = subjects.map((sub) => {
      const sc = getStudentSubjectScore(st.id, sub.id, assessments, bands);
      return sc.avgPercent !== null ? `${sc.avgPercent}% (${sc.grade})` : 'N/A';
    });
    return [
      st.rollNo,
      `"${st.name.replace(/"/g, '""')}"`,
      `"${st.parentName.replace(/"/g, '""')}"`,
      `${att.percent}%`,
      `${ov.avgPercent}%`,
      ov.grade,
      MASTERY_META[ov.mastery].label,
      ...subCols,
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${className.replace(/\s+/g, '_')}_Progress_Report.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
