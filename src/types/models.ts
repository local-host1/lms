export type UserRole = 'welcome' | 'admin' | 'teacher' | 'student_parent';

export type VisualStyle = 'material' | 'playful' | 'minimal';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
export type ScoreDisplayMode = 'all' | 'marks' | 'grade' | 'mastery';

export type MasteryLevel = 'needs_help' | 'developing' | 'proficient' | 'mastered';
export type AttendanceStatus = 'P' | 'A' | 'L';
export type SyllabusMode = '3-level' | '2-level' | 'checklist';
export type SyllabusStatus = 'not_started' | 'in_progress' | 'completed';
export type AssessmentType = 'assignment' | 'quiz' | 'exam' | 'project';
export type NoteCategory = 'academic' | 'behavior' | 'praise' | 'alert';

export interface GradeBand {
  grade: string;
  minPercent: number;
  mastery: MasteryLevel;
}

export interface VisualPreferences {
  visualStyle: VisualStyle;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  scoreDisplay: ScoreDisplayMode;
}

export interface SchoolConfig {
  schoolName: string;
  academicTerm: string;
  adminPin: string;
  gradeBands: GradeBand[];
}

export interface TeacherProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  pin: string;
  specialty: string;
  avatarColor: string;
}

export interface ClassRoom {
  id: string;
  grade: string;
  section: string;
  name: string;
  classTeacherId: string;
}

export interface Subject {
  id: string;
  classId: string;
  name: string;
  color: string;
  teacherId: string;
  syllabusMode: SyllabusMode;
}

export interface StudentProfile {
  id: string;
  classId: string;
  rollNo: string;
  name: string;
  parentName: string;
  parentPhone: string;
  avatarColor: string;
}

export interface SyllabusItem {
  id: string;
  subjectId: string;
  parentId?: string;
  level: 1 | 2 | 3;
  title: string;
  status: SyllabusStatus;
  targetDate?: string;
  order: number;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  date: string; // YYYY-MM-DD
  records: Record<string, AttendanceStatus>;
}

export interface StudentAssessmentScore {
  marks: number;
  submitted: boolean;
  masteryOverride?: MasteryLevel;
}

export interface Assessment {
  id: string;
  classId: string;
  subjectId: string;
  syllabusItemId?: string;
  title: string;
  type: AssessmentType;
  date: string; // YYYY-MM-DD
  maxMarks: number;
  scores: Record<string, StudentAssessmentScore>;
}

export interface TeacherNote {
  id: string;
  studentId: string;
  teacherId: string;
  teacherName: string;
  date: string; // YYYY-MM-DD
  category: NoteCategory;
  text: string;
  isShared: boolean;
}

// --- Offline QR Snapshot Models ---

export interface SnapshotSubjectSummary {
  name: string;
  color: string;
  syllabusPercent: number;
  completedTopics: number;
  totalTopics: number;
  currentTopic: string;
  nextTopic: string;
  avgPercent: number | null;
  grade: string;
  mastery: MasteryLevel;
  syllabusItems?: Array<{
    title: string;
    status: SyllabusStatus;
    level: number;
  }>;
}

export interface SnapshotAssessment {
  id: string;
  subjectName: string;
  title: string;
  type: AssessmentType;
  date: string;
  marks: number;
  maxMarks: number;
  percent: number;
  grade: string;
  mastery: MasteryLevel;
}

export interface SnapshotNote {
  id: string;
  date: string;
  teacherName: string;
  category: NoteCategory;
  text: string;
}

export interface StudentQRSnapshot {
  version: 1;
  generatedAt: string; // ISO timestamp
  schoolName: string;
  academicTerm: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  className: string;
  parentName: string;
  overallPercent: number;
  overallGrade: string;
  overallMastery: MasteryLevel;
  attendance: {
    present: number;
    absent: number;
    late: number;
    total: number;
    percent: number;
    recentDays: Array<{ date: string; status: AttendanceStatus }>;
  };
  subjects: SnapshotSubjectSummary[];
  recentAssessments: SnapshotAssessment[];
  sharedNotes: SnapshotNote[];
}

export interface SyncHistoryPoint {
  date: string;
  overallPercent: number;
  attendancePercent: number;
  syllabusAvgPercent: number;
}

export interface LocalSyncedStudent {
  studentId: string;
  lastSyncedAt: string;
  latest: StudentQRSnapshot;
  attendanceMap: Record<string, AttendanceStatus>;
  assessmentHistory: SnapshotAssessment[];
  notesHistory: SnapshotNote[];
  trendHistory: SyncHistoryPoint[];
}

export interface AppDatabase {
  school: SchoolConfig;
  preferences: VisualPreferences;
  teachers: TeacherProfile[];
  classes: ClassRoom[];
  subjects: Subject[];
  students: StudentProfile[];
  syllabusItems: SyllabusItem[];
  attendance: AttendanceRecord[];
  assessments: Assessment[];
  notes: TeacherNote[];
  syncedStudents: LocalSyncedStudent[];
}
