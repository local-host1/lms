import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  AppDatabase,
  Assessment,
  AttendanceStatus,
  ClassRoom,
  SchoolConfig,
  StudentProfile,
  StudentQRSnapshot,
  Subject,
  SyllabusItem,
  SyllabusStatus,
  TeacherNote,
  TeacherProfile,
  UserRole,
  VisualPreferences,
} from '../types/models';
import { createInitialSeededDB, loadDatabase, saveDatabase } from './db';
import { mergeSnapshotIntoLocalStudent } from '../utils/qrSnapshot';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface AppContextValue {
  db: AppDatabase;
  loaded: boolean;
  role: UserRole;
  activeTeacherId: string;
  activeClassId: string;
  activeSyncedStudentId: string;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'success' | 'info' | 'error') => void;
  setRole: (role: UserRole) => void;
  setActiveTeacherId: (id: string) => void;
  setActiveClassId: (id: string) => void;
  setActiveSyncedStudentId: (id: string) => void;
  updatePreferences: (patch: Partial<VisualPreferences>) => void;
  updateSchoolConfig: (patch: Partial<SchoolConfig>) => void;
  // Admin CRUD
  addClass: (cls: Omit<ClassRoom, 'id'>) => void;
  deleteClass: (classId: string) => void;
  addSubject: (sub: Omit<Subject, 'id'>) => void;
  updateSubject: (subId: string, patch: Partial<Subject>) => void;
  deleteSubject: (subId: string) => void;
  addTeacher: (t: Omit<TeacherProfile, 'id'>) => void;
  deleteTeacher: (id: string) => void;
  addStudent: (st: Omit<StudentProfile, 'id'>) => void;
  deleteStudent: (id: string) => void;
  // Teacher Daily Operations
  saveAttendance: (classId: string, date: string, records: Record<string, AttendanceStatus>) => void;
  addSyllabusItem: (item: Omit<SyllabusItem, 'id' | 'order'>) => void;
  cycleSyllabusStatus: (itemId: string) => void;
  updateSyllabusStatus: (itemId: string, status: SyllabusStatus) => void;
  deleteSyllabusItem: (itemId: string) => void;
  addAssessment: (asm: Omit<Assessment, 'id'>) => void;
  updateAssessmentScores: (asmId: string, scores: Assessment['scores']) => void;
  deleteAssessment: (asmId: string) => void;
  addNote: (note: Omit<TeacherNote, 'id'>) => void;
  toggleNoteShared: (noteId: string) => void;
  deleteNote: (noteId: string) => void;
  // Offline QR Sync (Student/Parent)
  importScannedSnapshot: (snapshot: StudentQRSnapshot) => {
    studentName: string;
    newAssessmentsCount: number;
    newNotesCount: number;
  };
  removeSyncedStudent: (studentId: string) => void;
  // Backup / Reset
  importFullDatabase: (data: AppDatabase) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => createInitialSeededDB());
  const [loaded, setLoaded] = useState(false);
  const [role, setRole] = useState<UserRole>('welcome');
  const [activeTeacherId, setActiveTeacherId] = useState<string>('tch-1');
  const [activeClassId, setActiveClassId] = useState<string>('cls-8a');
  const [activeSyncedStudentId, setActiveSyncedStudentId] = useState<string>('stu-1');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = uid('toast');
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    loadDatabase().then((data) => {
      setDb(data);
      if (data.teachers[0]) setActiveTeacherId(data.teachers[0].id);
      if (data.classes[0]) setActiveClassId(data.classes[0].id);
      if (data.syncedStudents[0]) setActiveSyncedStudentId(data.syncedStudents[0].studentId);
      setLoaded(true);
    });
  }, []);

  // Persist DB on change after initial load
  useEffect(() => {
    if (!loaded) return;
    saveDatabase(db);
  }, [db, loaded]);

  // Apply Visual Style, Accent Color & Light/Dark mode live to <html>
  useEffect(() => {
    const root = document.documentElement;
    const { visualStyle, themeMode, accentColor } = db.preferences;
    root.setAttribute('data-style', visualStyle);
    root.setAttribute('data-accent', accentColor);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyDark = () => {
      const isDark = themeMode === 'dark' || (themeMode === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
    };
    applyDark();
    media.addEventListener('change', applyDark);
    return () => media.removeEventListener('change', applyDark);
  }, [db.preferences]);

  const mutate = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => updater(prev));
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<VisualPreferences>) => {
      mutate((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    [mutate]
  );

  const updateSchoolConfig = useCallback(
    (patch: Partial<SchoolConfig>) => {
      mutate((prev) => ({
        ...prev,
        school: { ...prev.school, ...patch },
      }));
      showToast('School settings saved');
    },
    [mutate, showToast]
  );

  const addClass = useCallback(
    (cls: Omit<ClassRoom, 'id'>) => {
      const id = uid('cls');
      mutate((prev) => ({
        ...prev,
        classes: [...prev.classes, { ...cls, id }],
      }));
      setActiveClassId(id);
      showToast(`Class ${cls.name} created`);
    },
    [mutate, showToast]
  );

  const deleteClass = useCallback(
    (classId: string) => {
      mutate((prev) => ({
        ...prev,
        classes: prev.classes.filter((c) => c.id !== classId),
        subjects: prev.subjects.filter((s) => s.classId !== classId),
        students: prev.students.filter((st) => st.classId !== classId),
        attendance: prev.attendance.filter((a) => a.classId !== classId),
        assessments: prev.assessments.filter((a) => a.classId !== classId),
      }));
      showToast('Class removed', 'info');
    },
    [mutate, showToast]
  );

  const addSubject = useCallback(
    (sub: Omit<Subject, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        subjects: [...prev.subjects, { ...sub, id: uid('sub') }],
      }));
      showToast(`${sub.name} added`);
    },
    [mutate, showToast]
  );

  const updateSubject = useCallback(
    (subId: string, patch: Partial<Subject>) => {
      mutate((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === subId ? { ...s, ...patch } : s)),
      }));
    },
    [mutate]
  );

  const deleteSubject = useCallback(
    (subId: string) => {
      mutate((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== subId),
        syllabusItems: prev.syllabusItems.filter((i) => i.subjectId !== subId),
      }));
      showToast('Subject deleted', 'info');
    },
    [mutate, showToast]
  );

  const addTeacher = useCallback(
    (t: Omit<TeacherProfile, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        teachers: [...prev.teachers, { ...t, id: uid('tch') }],
      }));
      showToast(`Teacher ${t.name} added`);
    },
    [mutate, showToast]
  );

  const deleteTeacher = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
      }));
      showToast('Teacher removed', 'info');
    },
    [mutate, showToast]
  );

  const addStudent = useCallback(
    (st: Omit<StudentProfile, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        students: [...prev.students, { ...st, id: uid('stu') }],
      }));
      showToast(`${st.name} enrolled`);
    },
    [mutate, showToast]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        notes: prev.notes.filter((n) => n.studentId !== id),
      }));
      showToast('Student removed', 'info');
    },
    [mutate, showToast]
  );

  const saveAttendance = useCallback(
    (classId: string, date: string, records: Record<string, AttendanceStatus>) => {
      mutate((prev) => {
        const idx = prev.attendance.findIndex((a) => a.classId === classId && a.date === date);
        if (idx >= 0) {
          const next = [...prev.attendance];
          next[idx] = { ...next[idx], records };
          return { ...prev, attendance: next };
        }
        return {
          ...prev,
          attendance: [...prev.attendance, { id: uid('att'), classId, date, records }],
        };
      });
      showToast(`Attendance saved for ${date}`);
    },
    [mutate, showToast]
  );

  const addSyllabusItem = useCallback(
    (item: Omit<SyllabusItem, 'id' | 'order'>) => {
      mutate((prev) => {
        const maxOrder = prev.syllabusItems
          .filter((i) => i.subjectId === item.subjectId)
          .reduce((m, i) => Math.max(m, i.order), 0);
        return {
          ...prev,
          syllabusItems: [...prev.syllabusItems, { ...item, id: uid('syl'), order: maxOrder + 1 }],
        };
      });
      showToast('Syllabus item added');
    },
    [mutate, showToast]
  );

  const cycleSyllabusStatus = useCallback(
    (itemId: string) => {
      const nextMap: Record<SyllabusStatus, SyllabusStatus> = {
        not_started: 'in_progress',
        in_progress: 'completed',
        completed: 'not_started',
      };
      mutate((prev) => ({
        ...prev,
        syllabusItems: prev.syllabusItems.map((item) =>
          item.id === itemId ? { ...item, status: nextMap[item.status] } : item
        ),
      }));
    },
    [mutate]
  );

  const updateSyllabusStatus = useCallback(
    (itemId: string, status: SyllabusStatus) => {
      mutate((prev) => ({
        ...prev,
        syllabusItems: prev.syllabusItems.map((item) =>
          item.id === itemId ? { ...item, status } : item
        ),
      }));
    },
    [mutate]
  );

  const deleteSyllabusItem = useCallback(
    (itemId: string) => {
      mutate((prev) => {
        const toDelete = new Set<string>([itemId]);
        let added = true;
        while (added) {
          added = false;
          for (const it of prev.syllabusItems) {
            if (it.parentId && toDelete.has(it.parentId) && !toDelete.has(it.id)) {
              toDelete.add(it.id);
              added = true;
            }
          }
        }
        return {
          ...prev,
          syllabusItems: prev.syllabusItems.filter((i) => !toDelete.has(i.id)),
        };
      });
      showToast('Syllabus item removed', 'info');
    },
    [mutate, showToast]
  );

  const addAssessment = useCallback(
    (asm: Omit<Assessment, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        assessments: [...prev.assessments, { ...asm, id: uid('asm') }],
      }));
      showToast(`${asm.title} saved`);
    },
    [mutate, showToast]
  );

  const updateAssessmentScores = useCallback(
    (asmId: string, scores: Assessment['scores']) => {
      mutate((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => (a.id === asmId ? { ...a, scores } : a)),
      }));
      showToast('Scores updated');
    },
    [mutate, showToast]
  );

  const deleteAssessment = useCallback(
    (asmId: string) => {
      mutate((prev) => ({
        ...prev,
        assessments: prev.assessments.filter((a) => a.id !== asmId),
      }));
      showToast('Assessment deleted', 'info');
    },
    [mutate, showToast]
  );

  const addNote = useCallback(
    (note: Omit<TeacherNote, 'id'>) => {
      mutate((prev) => ({
        ...prev,
        notes: [{ ...note, id: uid('note') }, ...prev.notes],
      }));
      showToast(note.isShared ? 'Shared note added (will appear in QR)' : 'Private teacher note saved');
    },
    [mutate, showToast]
  );

  const toggleNoteShared = useCallback(
    (noteId: string) => {
      mutate((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === noteId ? { ...n, isShared: !n.isShared } : n)),
      }));
    },
    [mutate]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      mutate((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
      showToast('Note deleted', 'info');
    },
    [mutate, showToast]
  );

  const importScannedSnapshot = useCallback(
    (snapshot: StudentQRSnapshot) => {
      let resultMeta = {
        studentName: snapshot.studentName,
        newAssessmentsCount: 0,
        newNotesCount: 0,
      };
      mutate((prev) => {
        const existing = prev.syncedStudents.find((s) => s.studentId === snapshot.studentId);
        const { updated, newAssessmentsCount, newNotesCount } = mergeSnapshotIntoLocalStudent(
          existing,
          snapshot
        );
        resultMeta = {
          studentName: snapshot.studentName,
          newAssessmentsCount,
          newNotesCount,
        };
        const others = prev.syncedStudents.filter((s) => s.studentId !== snapshot.studentId);
        return {
          ...prev,
          syncedStudents: [updated, ...others],
        };
      });
      setActiveSyncedStudentId(snapshot.studentId);
      showToast(`Synced ${snapshot.studentName} offline!`);
      return resultMeta;
    },
    [mutate, showToast]
  );

  const removeSyncedStudent = useCallback(
    (studentId: string) => {
      mutate((prev) => ({
        ...prev,
        syncedStudents: prev.syncedStudents.filter((s) => s.studentId !== studentId),
      }));
      showToast('Removed local student record', 'info');
    },
    [mutate, showToast]
  );

  const importFullDatabase = useCallback(
    (data: AppDatabase) => {
      setDb(data);
      showToast('School database restored');
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeededDB();
    setDb(fresh);
    if (fresh.classes[0]) setActiveClassId(fresh.classes[0].id);
    if (fresh.teachers[0]) setActiveTeacherId(fresh.teachers[0].id);
    if (fresh.syncedStudents[0]) setActiveSyncedStudentId(fresh.syncedStudents[0].studentId);
    showToast('Demo data reset');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        db,
        loaded,
        role,
        activeTeacherId,
        activeClassId,
        activeSyncedStudentId,
        toast,
        showToast,
        setRole,
        setActiveTeacherId,
        setActiveClassId,
        setActiveSyncedStudentId,
        updatePreferences,
        updateSchoolConfig,
        addClass,
        deleteClass,
        addSubject,
        updateSubject,
        deleteSubject,
        addTeacher,
        deleteTeacher,
        addStudent,
        deleteStudent,
        saveAttendance,
        addSyllabusItem,
        cycleSyllabusStatus,
        updateSyllabusStatus,
        deleteSyllabusItem,
        addAssessment,
        updateAssessmentScores,
        deleteAssessment,
        addNote,
        toggleNoteShared,
        deleteNote,
        importScannedSnapshot,
        removeSyncedStudent,
        importFullDatabase,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
