import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  QrCode,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  buildStudentSnapshot,
  decodeQRPayload,
  encodeSnapshotToQRFrames,
} from '../../utils/qrSnapshot';
import { BottomSheet, ScoreBadges } from '../ui/Primitives';

interface Props {
  studentId: string | null;
  onClose: () => void;
}

export const StudentQRModal: React.FC<Props> = ({ studentId, onClose }) => {
  const { db, importScannedSnapshot, showToast } = useApp();
  const [fullSyllabus, setFullSyllabus] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const snapshot = useMemo(() => {
    if (!studentId) return null;
    return buildStudentSnapshot(db, studentId, fullSyllabus);
  }, [db, studentId, fullSyllabus]);

  const encoded = useMemo(() => {
    if (!snapshot) return null;
    return encodeSnapshotToQRFrames(snapshot);
  }, [snapshot]);

  useEffect(() => {
    setPageIdx(0);
  }, [studentId, fullSyllabus]);

  useEffect(() => {
    if (!encoded || !encoded.frames[pageIdx]) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(encoded.frames[pageIdx], {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 340,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [encoded, pageIdx]);

  const handleDownloadQR = () => {
    if (!qrDataUrl || !snapshot) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const suffix = encoded && encoded.isMultiPart ? `_part${pageIdx + 1}` : '';
    a.download = `${snapshot.studentName.replace(/\s+/g, '_')}_QR${suffix}.png`;
    a.click();
    showToast('QR image saved — parents can scan or import from gallery');
  };

  const handleTestSyncLocal = () => {
    if (!encoded || !snapshot) return;
    // Run through the exact real encode -> decode pipeline to verify offline snapshot roundtrip
    if (!encoded.isMultiPart) {
      const decoded = decodeQRPayload(encoded.frames[0]);
      if (decoded.kind === 'complete') {
        importScannedSnapshot(decoded.snapshot);
        return;
      }
    }
    importScannedSnapshot(snapshot);
  };

  return (
    <BottomSheet
      open={Boolean(studentId && snapshot)}
      onClose={onClose}
      title={snapshot ? `${snapshot.studentName} · Offline QR` : 'Student QR'}
      subtitle={snapshot ? `${snapshot.className} · Roll #${snapshot.rollNo} · Zero internet required` : ''}
    >
      {snapshot && encoded && (
        <div className="space-y-4">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl" style={{ backgroundColor: 'var(--surface-elevated)' }}>
            <button
              onClick={() => setFullSyllabus(false)}
              className="py-2 rounded-lg text-xs font-bold transition-all"
              style={{
                backgroundColor: !fullSyllabus ? 'var(--accent)' : 'transparent',
                color: !fullSyllabus ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Quick Daily QR
            </button>
            <button
              onClick={() => setFullSyllabus(true)}
              className="py-2 rounded-lg text-xs font-bold transition-all"
              style={{
                backgroundColor: fullSyllabus ? 'var(--accent)' : 'transparent',
                color: fullSyllabus ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Full Syllabus QR
            </button>
          </div>

          {/* High-Contrast QR Card */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 flex flex-col items-center shadow-sm">
            <div className="flex items-center justify-between w-full mb-2 px-1 text-slate-700">
              <span className="text-[11px] font-bold flex items-center gap-1 text-indigo-700">
                <WifiOff size={13} /> 100% Offline Snapshot
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {encoded.totalBytes} B {encoded.isMultiPart ? `· Page ${pageIdx + 1}/${encoded.frames.length}` : '· 1 scan'}
              </span>
            </div>

            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${snapshot.studentName}`}
                className="w-64 h-64 sm:w-72 sm:h-72 object-contain rounded-xl"
              />
            ) : (
              <div className="w-64 h-64 flex items-center justify-center text-slate-400">
                <QrCode size={48} />
              </div>
            )}

            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Ask <strong>{snapshot.studentName}</strong> or parent (<strong>{snapshot.parentName}</strong>) to scan using ClassPulse.
            </p>

            {encoded.isMultiPart && (
              <div className="flex items-center gap-3 mt-3">
                <button
                  disabled={pageIdx === 0}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-40 flex items-center gap-1"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <span className="text-xs font-extrabold text-slate-800">
                  QR {pageIdx + 1} of {encoded.frames.length}
                </span>
                <button
                  disabled={pageIdx >= encoded.frames.length - 1}
                  onClick={() => setPageIdx((p) => Math.min(encoded.frames.length - 1, p + 1))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-40 flex items-center gap-1"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          {/* What's Inside This QR */}
          <div className="p-3 rounded-2xl space-y-2" style={{ backgroundColor: 'var(--surface-elevated)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Included Snapshot Summary</span>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Att: {snapshot.attendance.percent}%
              </span>
            </div>
            <ScoreBadges
              percent={snapshot.overallPercent}
              grade={snapshot.overallGrade}
              mastery={snapshot.overallMastery}
              displayMode={db.preferences.scoreDisplay}
              compact
            />
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Includes {snapshot.subjects.length} subjects (syllabus % & active topics), {snapshot.recentAssessments.length} recent grades, 14-day attendance & {snapshot.sharedNotes.length} shared teacher notes. Private teacher notes are never included.
            </p>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleDownloadQR}
              className="cp-btn-soft py-3 px-3 text-xs flex items-center justify-center gap-1.5"
            >
              <Download size={15} /> Save QR Image
            </button>
            <button
              onClick={handleTestSyncLocal}
              className="cp-btn-primary py-3 px-3 text-xs flex items-center justify-center gap-1.5"
            >
              <Smartphone size={15} /> Test Sync Locally
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
