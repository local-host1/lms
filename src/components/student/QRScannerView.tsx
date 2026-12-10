import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, ImageUp, RefreshCw } from 'lucide-react';
import type { StudentQRSnapshot } from '../../types/models';
import { assembleChunksToSnapshot, decodeQRPayload } from '../../utils/qrSnapshot';

interface Props {
  onSnapshotDecoded: (snapshot: StudentQRSnapshot) => void;
}

export const QRScannerView: React.FC<Props> = ({ onSnapshotDecoded }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastScannedRef = useRef<string>('');

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [chunkBuffer, setChunkBuffer] = useState<{
    batchId: string;
    total: number;
    parts: Record<number, string>;
  } | null>(null);

  const handleDecodedString = (raw: string) => {
    if (!raw || raw === lastScannedRef.current) return;
    lastScannedRef.current = raw;
    setTimeout(() => {
      if (lastScannedRef.current === raw) lastScannedRef.current = '';
    }, 2500);

    const outcome = decodeQRPayload(raw);
    if (outcome.kind === 'error') {
      setStatusMsg(outcome.message);
      return;
    }

    if (outcome.kind === 'complete') {
      stopCamera();
      setChunkBuffer(null);
      setStatusMsg('');
      onSnapshotDecoded(outcome.snapshot);
      return;
    }

    // Multi-part QR handling
    setChunkBuffer((prev) => {
      const base =
        prev && prev.batchId === outcome.batchId
          ? { ...prev, parts: { ...prev.parts, [outcome.index]: outcome.data } }
          : { batchId: outcome.batchId, total: outcome.total, parts: { [outcome.index]: outcome.data } };

      const collected = Object.keys(base.parts).length;
      if (collected >= base.total) {
        try {
          const snap = assembleChunksToSnapshot(base.parts, base.total);
          stopCamera();
          setTimeout(() => onSnapshotDecoded(snap), 50);
          setStatusMsg('');
          return null;
        } catch {
          setStatusMsg('Could not assemble multi-page QR. Please try again.');
          return null;
        }
      }
      setStatusMsg(`Scanned QR page ${outcome.index} of ${outcome.total} — show next QR page`);
      return base;
    });
  };

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    setStatusMsg('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Use "Upload QR Image" below instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code?.data) {
              handleDecodedString(code.data);
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError(
        'Camera permission denied or requires HTTPS on Android. You can still upload a saved QR image below!'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          handleDecodedString(code.data);
        } else {
          setStatusMsg('No QR code detected in that image. Try a clearer screenshot or photo.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="cp-card space-y-3">
        <div>
          <h2 className="font-extrabold text-base">Scan Teacher QR Snapshot</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Point your Android camera at the teacher's QR code — works 100% offline with zero internet.
          </p>
        </div>

        {/* Camera Viewport */}
        <div
          className="relative aspect-square max-h-[300px] w-full rounded-3xl overflow-hidden flex items-center justify-center border"
          style={{
            backgroundColor: '#0b1120',
            borderColor: 'var(--surface-border)',
          }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraActive ? (
            <>
              {/* Viewfinder Frame */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-52 h-52 rounded-3xl border-2 border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
              </div>
              <button
                onClick={stopCamera}
                className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/65 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <CameraOff size={14} /> Stop
              </button>
            </>
          ) : (
            <div className="text-center px-6 space-y-3">
              <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-indigo-500/20 text-indigo-300">
                <Camera size={30} />
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tap below to activate your back camera and scan a student progress QR code.
              </p>
              <button
                onClick={startCamera}
                className="cp-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2"
              >
                <Camera size={16} /> Start Camera Scanner
              </button>
            </div>
          )}
        </div>

        {/* Multi-part progress indicator */}
        {chunkBuffer && (
          <div className="p-3 rounded-2xl bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={16} />
              Collected {Object.keys(chunkBuffer.parts).length} / {chunkBuffer.total} QR pages
            </span>
            <button onClick={() => setChunkBuffer(null)} className="underline text-[11px]">
              Reset
            </button>
          </div>
        )}

        {statusMsg && (
          <div className="p-3 rounded-2xl bg-amber-500/12 text-amber-700 dark:text-amber-300 text-xs font-semibold">
            {statusMsg}
          </div>
        )}

        {cameraError && (
          <div className="p-3 rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-300 text-xs font-semibold">
            {cameraError}
          </div>
        )}

        {/* Fallback: Upload QR Image from Gallery */}
        <div className="grid grid-cols-1 gap-2 pt-1">
          <label className="cp-btn-soft w-full py-3 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer">
            <ImageUp size={16} />
            Upload Saved QR Image from Gallery
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
          {cameraActive && (
            <button
              onClick={() => {
                stopCamera();
                setTimeout(startCamera, 150);
              }}
              className="text-xs font-semibold py-1.5 flex items-center justify-center gap-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <RefreshCw size={12} /> Restart Camera
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
