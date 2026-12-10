import { deflate, inflate } from 'pako';
import type {
  AppDatabase,
  AttendanceStatus,
  LocalSyncedStudent,
  MasteryLevel,
  SnapshotAssessment,
  SnapshotNote,
  SnapshotSubjectSummary,
  StudentQRSnapshot,
  SyllabusStatus,
} from '../types/models';
import {
  calcPercent,
  getGradeAndMastery,
  getStudentAttendanceStats,
  getStudentOverallPerformance,
  getStudentSubjectScore,
  getSyllabusStats,
} from './grading';

const PREFIX_SINGLE = 'CP1:';
const PREFIX_CHUNK = 'CP1M:';
const MAX_SINGLE_QR_CHARS = 1750;

const MASTERY_TO_CODE: Record<MasteryLevel, number> = {
  needs_help: 0,
  developing: 1,
  proficient: 2,
  mastered: 3,
};
const CODE_TO_MASTERY: MasteryLevel[] = ['needs_help', 'developing', 'proficient', 'mastered'];

const SYL_TO_CODE: Record<SyllabusStatus, number> = {
  not_started: 0,
  in_progress: 1,
  completed: 2,
};
const CODE_TO_SYL: SyllabusStatus[] = ['not_started', 'in_progress', 'completed'];

function uint8ToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUint8(str: string): Uint8Array {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function buildStudentSnapshot(
  db: AppDatabase,
  studentId: string,
  includeFullSyllabus = false
): StudentQRSnapshot | null {
  const student = db.students.find((s) => s.id === studentId);
  if (!student) return null;
  const cls = db.classes.find((c) => c.id === student.classId);
  if (!cls) return null;

  const classSubjects = db.subjects.filter((s) => s.classId === cls.id);
  const att = getStudentAttendanceStats(student.id, cls.id, db.attendance);
  const overall = getStudentOverallPerformance(
    student.id,
    cls.id,
    db.assessments,
    db.school.gradeBands
  );

  const subjects: SnapshotSubjectSummary[] = classSubjects.map((sub) => {
    const items = db.syllabusItems
      .filter((i) => i.subjectId === sub.id)
      .sort((a, b) => a.order - b.order);
    const syl = getSyllabusStats(items);
    const score = getStudentSubjectScore(student.id, sub.id, db.assessments, db.school.gradeBands);

    return {
      name: sub.name,
      color: sub.color,
      syllabusPercent: syl.percent,
      completedTopics: syl.completed,
      totalTopics: syl.total,
      currentTopic: syl.currentTopic,
      nextTopic: syl.nextTopic,
      avgPercent: score.avgPercent,
      grade: score.grade,
      mastery: score.mastery,
      ...(includeFullSyllabus
        ? {
            syllabusItems: items.slice(0, 18).map((i) => ({
              title: i.title,
              status: i.status,
              level: i.level,
            })),
          }
        : {}),
    };
  });

  const subjectNameMap = new Map(classSubjects.map((s) => [s.id, s.name]));
  const recentAssessments: SnapshotAssessment[] = db.assessments
    .filter((a) => a.classId === cls.id && a.scores[student.id]?.submitted)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, includeFullSyllabus ? 14 : 8)
    .map((a) => {
      const sc = a.scores[student.id];
      const pct = calcPercent(sc.marks, a.maxMarks);
      const gm = getGradeAndMastery(pct, db.school.gradeBands);
      return {
        id: a.id,
        subjectName: subjectNameMap.get(a.subjectId) || 'Subject',
        title: a.title,
        type: a.type,
        date: a.date,
        marks: sc.marks,
        maxMarks: a.maxMarks,
        percent: pct,
        grade: gm.grade,
        mastery: sc.masteryOverride || gm.mastery,
      };
    });

  const sharedNotes: SnapshotNote[] = db.notes
    .filter((n) => n.studentId === student.id && n.isShared)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, includeFullSyllabus ? 8 : 4)
    .map((n) => ({
      id: n.id,
      date: n.date,
      teacherName: n.teacherName,
      category: n.category,
      text: n.text.slice(0, 180),
    }));

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    schoolName: db.school.schoolName,
    academicTerm: db.school.academicTerm,
    studentId: student.id,
    studentName: student.name,
    rollNo: student.rollNo,
    className: cls.name,
    parentName: student.parentName,
    overallPercent: overall.avgPercent,
    overallGrade: overall.grade,
    overallMastery: overall.mastery,
    attendance: att,
    subjects,
    recentAssessments,
    sharedNotes,
  };
}

/**
 * Compact tuple representation to minimize offline QR byte size
 */
function packSnapshot(s: StudentQRSnapshot) {
  return {
    v: 1,
    t: s.generatedAt,
    sc: s.schoolName,
    tm: s.academicTerm,
    id: s.studentId,
    n: s.studentName,
    r: s.rollNo,
    c: s.className,
    p: s.parentName,
    op: s.overallPercent,
    og: s.overallGrade,
    om: MASTERY_TO_CODE[s.overallMastery],
    at: [
      s.attendance.present,
      s.attendance.absent,
      s.attendance.late,
      s.attendance.total,
      s.attendance.percent,
      s.attendance.recentDays.map((d) => [d.date, d.status]),
    ],
    sb: s.subjects.map((sub) => [
      sub.name,
      sub.color,
      sub.syllabusPercent,
      sub.completedTopics,
      sub.totalTopics,
      sub.currentTopic,
      sub.nextTopic,
      sub.avgPercent,
      sub.grade,
      MASTERY_TO_CODE[sub.mastery],
      sub.syllabusItems
        ? sub.syllabusItems.map((i) => [i.title, SYL_TO_CODE[i.status], i.level])
        : undefined,
    ]),
    as: s.recentAssessments.map((a) => [
      a.id,
      a.subjectName,
      a.title,
      a.type,
      a.date,
      a.marks,
      a.maxMarks,
      a.percent,
      a.grade,
      MASTERY_TO_CODE[a.mastery],
    ]),
    nt: s.sharedNotes.map((n) => [n.id, n.date, n.teacherName, n.category, n.text]),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function unpackSnapshot(raw: any): StudentQRSnapshot {
  if (!raw || raw.v !== 1 || !raw.id || !raw.n) {
    throw new Error('Invalid ClassPulse QR snapshot format');
  }
  const at = raw.at || [0, 0, 0, 0, 100, []];
  return {
    version: 1,
    generatedAt: raw.t,
    schoolName: raw.sc || 'School',
    academicTerm: raw.tm || 'Term 1',
    studentId: raw.id,
    studentName: raw.n,
    rollNo: raw.r || '',
    className: raw.c || '',
    parentName: raw.p || '',
    overallPercent: Number(raw.op || 0),
    overallGrade: raw.og || '—',
    overallMastery: CODE_TO_MASTERY[raw.om ?? 1] || 'developing',
    attendance: {
      present: at[0] || 0,
      absent: at[1] || 0,
      late: at[2] || 0,
      total: at[3] || 0,
      percent: at[4] ?? 100,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recentDays: (at[5] || []).map((d: any) => ({
        date: String(d[0]),
        status: d[1] as AttendanceStatus,
      })),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    subjects: (raw.sb || []).map((sub: any) => ({
      name: sub[0],
      color: sub[1] || '#4f46e5',
      syllabusPercent: sub[2] || 0,
      completedTopics: sub[3] || 0,
      totalTopics: sub[4] || 0,
      currentTopic: sub[5] || '',
      nextTopic: sub[6] || '',
      avgPercent: sub[7] === null || sub[7] === undefined ? null : Number(sub[7]),
      grade: sub[8] || '—',
      mastery: CODE_TO_MASTERY[sub[9] ?? 1] || 'developing',
      ...(sub[10]
        ? {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            syllabusItems: sub[10].map((i: any) => ({
              title: i[0],
              status: CODE_TO_SYL[i[1] ?? 0] || 'not_started',
              level: i[2] || 1,
            })),
          }
        : {}),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recentAssessments: (raw.as || []).map((a: any) => ({
      id: a[0],
      subjectName: a[1],
      title: a[2],
      type: a[3],
      date: a[4],
      marks: a[5],
      maxMarks: a[6],
      percent: a[7],
      grade: a[8],
      mastery: CODE_TO_MASTERY[a[9] ?? 1] || 'developing',
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sharedNotes: (raw.nt || []).map((n: any) => ({
      id: n[0],
      date: n[1],
      teacherName: n[2],
      category: n[3],
      text: n[4],
    })),
  };
}

export interface EncodedQRResult {
  frames: string[];
  totalBytes: number;
  isMultiPart: boolean;
}

export function encodeSnapshotToQRFrames(snapshot: StudentQRSnapshot): EncodedQRResult {
  const json = JSON.stringify(packSnapshot(snapshot));
  const compressed = deflate(new TextEncoder().encode(json), { level: 9 });
  const encoded = uint8ToBase64Url(compressed);

  if (encoded.length + PREFIX_SINGLE.length <= MAX_SINGLE_QR_CHARS) {
    return {
      frames: [PREFIX_SINGLE + encoded],
      totalBytes: encoded.length + PREFIX_SINGLE.length,
      isMultiPart: false,
    };
  }

  // Auto-split into clean numbered frames if full detailed syllabus is large
  const batchId = Math.random().toString(36).slice(2, 6);
  const chunkSize = 1400;
  const total = Math.ceil(encoded.length / chunkSize);
  const frames: string[] = [];
  for (let i = 0; i < total; i++) {
    const part = encoded.slice(i * chunkSize, (i + 1) * chunkSize);
    frames.push(`${PREFIX_CHUNK}${i + 1}/${total}:${batchId}:${part}`);
  }
  return {
    frames,
    totalBytes: encoded.length,
    isMultiPart: true,
  };
}

export type QRDecodeOutcome =
  | { kind: 'complete'; snapshot: StudentQRSnapshot }
  | { kind: 'chunk'; batchId: string; index: number; total: number; data: string }
  | { kind: 'error'; message: string };

export function decodeQRPayload(rawText: string): QRDecodeOutcome {
  const text = rawText.trim();
  if (text.startsWith(PREFIX_SINGLE)) {
    try {
      const b64 = text.slice(PREFIX_SINGLE.length);
      const inflated = new TextDecoder().decode(inflate(base64UrlToUint8(b64)));
      const snapshot = unpackSnapshot(JSON.parse(inflated));
      return { kind: 'complete', snapshot };
    } catch {
      return { kind: 'error', message: 'Could not read this QR snapshot. Try scanning again with better lighting.' };
    }
  }

  if (text.startsWith(PREFIX_CHUNK)) {
    const rest = text.slice(PREFIX_CHUNK.length);
    const firstColon = rest.indexOf(':');
    const secondColon = rest.indexOf(':', firstColon + 1);
    if (firstColon === -1 || secondColon === -1) {
      return { kind: 'error', message: 'Malformed multi-part ClassPulse QR code.' };
    }
    const [idxStr, totalStr] = rest.slice(0, firstColon).split('/');
    const batchId = rest.slice(firstColon + 1, secondColon);
    const data = rest.slice(secondColon + 1);
    const index = Number(idxStr);
    const total = Number(totalStr);
    if (!index || !total || index > total) {
      return { kind: 'error', message: 'Invalid multi-part QR sequence.' };
    }
    return { kind: 'chunk', batchId, index, total, data };
  }

  return {
    kind: 'error',
    message: 'This QR code is not a ClassPulse student snapshot.',
  };
}

export function assembleChunksToSnapshot(chunks: Record<number, string>, total: number): StudentQRSnapshot {
  let combined = '';
  for (let i = 1; i <= total; i++) {
    if (!chunks[i]) throw new Error(`Missing QR page ${i} of ${total}`);
    combined += chunks[i];
  }
  const inflated = new TextDecoder().decode(inflate(base64UrlToUint8(combined)));
  return unpackSnapshot(JSON.parse(inflated));
}

/**
 * Merges a freshly scanned offline QR snapshot into the local Student/Parent history
 * so charts & attendance calendars accumulate over time with zero server needed!
 */
export function mergeSnapshotIntoLocalStudent(
  existing: LocalSyncedStudent | undefined,
  snapshot: StudentQRSnapshot
): { updated: LocalSyncedStudent; newAssessmentsCount: number; newNotesCount: number } {
  const attendanceMap: Record<string, AttendanceStatus> = {
    ...(existing?.attendanceMap || {}),
  };
  for (const d of snapshot.attendance.recentDays) {
    attendanceMap[d.date] = d.status;
  }

  const assessmentById = new Map<string, SnapshotAssessment>();
  for (const a of existing?.assessmentHistory || []) {
    assessmentById.set(a.id, a);
  }
  let newAssessmentsCount = 0;
  for (const a of snapshot.recentAssessments) {
    if (!assessmentById.has(a.id)) newAssessmentsCount++;
    assessmentById.set(a.id, a);
  }
  const assessmentHistory = Array.from(assessmentById.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const noteById = new Map<string, SnapshotNote>();
  for (const n of existing?.notesHistory || []) {
    noteById.set(n.id, n);
  }
  let newNotesCount = 0;
  for (const n of snapshot.sharedNotes) {
    if (!noteById.has(n.id)) newNotesCount++;
    noteById.set(n.id, n);
  }
  const notesHistory = Array.from(noteById.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const syllabusAvg =
    snapshot.subjects.length > 0
      ? Math.round(
          snapshot.subjects.reduce((acc, s) => acc + s.syllabusPercent, 0) /
            snapshot.subjects.length
        )
      : 0;

  const dateKey = snapshot.generatedAt.slice(0, 10);
  const trendMap = new Map((existing?.trendHistory || []).map((t) => [t.date, t]));
  trendMap.set(dateKey, {
    date: dateKey,
    overallPercent: snapshot.overallPercent,
    attendancePercent: snapshot.attendance.percent,
    syllabusAvgPercent: syllabusAvg,
  });
  const trendHistory = Array.from(trendMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-24);

  return {
    updated: {
      studentId: snapshot.studentId,
      lastSyncedAt: new Date().toISOString(),
      latest: snapshot,
      attendanceMap,
      assessmentHistory,
      notesHistory,
      trendHistory,
    },
    newAssessmentsCount,
    newNotesCount,
  };
}
