import type { AppDatabase } from '../types/models';
import { createSeedDatabase } from './seedData';
import { buildStudentSnapshot, mergeSnapshotIntoLocalStudent } from '../utils/qrSnapshot';

const DB_NAME = 'classpulse_idb';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const RECORD_KEY = 'app_db_v1';
const FALLBACK_LS_KEY = 'classpulse_db_fallback_v1';

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function createInitialSeededDB(): AppDatabase {
  const seed = createSeedDatabase();
  // Pre-seed 1 local synced student (Aarav Patel) with a 2-point sample history so users
  // can immediately preview the Student/Parent offline view OR scan a new QR to update it live.
  const snap = buildStudentSnapshot(seed, 'stu-1', true);
  if (snap) {
    const merged = mergeSnapshotIntoLocalStudent(undefined, snap).updated;
    const prevDate = new Date();
    prevDate.setDate(prevDate.getDate() - 7);
    const prevIso = prevDate.toISOString().slice(0, 10);
    merged.trendHistory = [
      {
        date: prevIso,
        overallPercent: Math.max(60, snap.overallPercent - 6),
        attendancePercent: Math.max(75, snap.attendance.percent - 4),
        syllabusAvgPercent: 48,
      },
      ...merged.trendHistory,
    ];
    seed.syncedStudents = [merged];
  }
  return seed;
}

export async function loadDatabase(): Promise<AppDatabase> {
  try {
    const idb = await openIDB();
    const data = await new Promise<AppDatabase | undefined>((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as AppDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    if (data && data.school && data.preferences) {
      return data;
    }
  } catch {
    try {
      const ls = localStorage.getItem(FALLBACK_LS_KEY);
      if (ls) {
        const parsed = JSON.parse(ls) as AppDatabase;
        if (parsed && parsed.school && parsed.preferences) return parsed;
      }
    } catch {
      // ignore fallback errors
    }
  }

  const fresh = createInitialSeededDB();
  await saveDatabase(fresh);
  return fresh;
}

export async function saveDatabase(db: AppDatabase): Promise<void> {
  try {
    const idb = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(db, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback below
  }
  try {
    localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}
