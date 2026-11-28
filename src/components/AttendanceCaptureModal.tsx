import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import {
  captureCurrentGps,
  compressImageFile,
  compressVideoFrame,
  GpsCaptureResult,
} from '../lib/mediaAndGps';
import { FIELD_LIMITS, sanitizeText } from '../lib/validation';

interface AttendanceCaptureModalProps {
  open: boolean;
  mode: 'checkin' | 'checkout';
  companyName: string;
  companyAddress: string;
  saving: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    photoDataUrl: string;
    koordinat: string;
    catatan: string;
  }) => Promise<void>;
}

export function AttendanceCaptureModal({
  open,
  mode,
  companyName,
  companyAddress,
  saving,
  onClose,
  onConfirm,
}: AttendanceCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [cameraError, setCameraError] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [gpsLoading, setGpsLoading] = useState(true);
  const [gpsResult, setGpsResult] = useState<GpsCaptureResult | null>(null);
  const [allowNoGps, setAllowNoGps] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [localError, setLocalError] = useState('');

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    stopCameraStream();
    setCameraState('loading');
    setCameraError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      setCameraError('Kamera langsung tidak didukung. Gunakan tombol Kamera HP / Pilih Foto di bawah.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraState('ready');
    } catch {
      setCameraState('unavailable');
      setCameraError(
        'Kamera langsung belum mendapat izin atau dibatasi browser. Silakan pakai tombol Kamera HP / Unggah Swafoto.'
      );
    }
  };

  const fetchGps = async () => {
    setGpsLoading(true);
    const res = await captureCurrentGps();
    setGpsResult(res);
    setGpsLoading(false);
  };

  useEffect(() => {
    if (!open) {
      stopCameraStream();
      return;
    }
    setPhotoDataUrl('');
    setCatatan('');
    setLocalError('');
    setAllowNoGps(false);
    fetchGps();
    startCamera();

    return () => {
      stopCameraStream();
    };
  }, [open]);

  if (!open) return null;

  const handleCaptureFrame = () => {
    if (!videoRef.current) return;
    const dataUrl = compressVideoFrame(videoRef.current, 480, FIELD_LIMITS.fotoMax - 10000);
    if (!dataUrl) {
      setLocalError('Gagal mengambil gambar dari kamera. Coba gunakan Kamera HP.');
      return;
    }
    setPhotoDataUrl(dataUrl);
    setLocalError('');
    stopCameraStream();
  };

  const handleRetake = () => {
    setPhotoDataUrl('');
    setLocalError('');
    startCamera();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 520, FIELD_LIMITS.fotoMax - 10000);
      setPhotoDataUrl(compressed);
      setLocalError('');
      stopCameraStream();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal memproses foto swafoto.'
      );
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoDataUrl) {
      setLocalError('Swafoto wajib diambil sebelum melakukan absensi.');
      return;
    }
    if (!gpsResult?.ok && !allowNoGps) {
      setLocalError(
        'Koordinat GPS belum terdeteksi. Tekan Perbarui GPS atau centang opsi konfirmasi jika perangkat tanpa GPS.'
      );
      return;
    }
    const koordinatValue = gpsResult?.ok
      ? gpsResult.formatted
      : 'GPS tidak tersedia di perangkat';
    await onConfirm({
      photoDataUrl,
      koordinat: sanitizeText(koordinatValue, FIELD_LIMITS.koordinatMax),
      catatan: sanitizeText(catatan, FIELD_LIMITS.catatanAbsensiMax),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {mode === 'checkin'
                ? 'Check-In Masuk · Swafoto & GPS'
                : 'Check-Out Pulang · Swafoto & GPS'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{companyName}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* GPS Location Card */}
          <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    gpsLoading
                      ? 'bg-blue-100 text-[#1E5BB8]'
                      : gpsResult?.ok
                      ? 'bg-teal-100 text-[#0D9488]'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {gpsLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">
                    Titik Koordinat GPS Lokasi DUDI
                  </p>
                  {gpsLoading ? (
                    <p className="text-xs text-slate-600">
                      Mengambil koordinat GPS perangkat...
                    </p>
                  ) : gpsResult?.ok ? (
                    <p className="text-xs font-mono-num tabular-nums text-[#0D9488] font-semibold mt-0.5">
                      {gpsResult.formatted}
                    </p>
                  ) : (
                    <p className="text-xs text-amber-800 leading-relaxed mt-0.5">
                      {gpsResult?.errorMessage}
                    </p>
                  )}
                  {companyAddress && (
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      Target DUDI: {companyAddress}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={fetchGps}
                disabled={gpsLoading}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0F3D73] hover:bg-blue-50 flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${gpsLoading ? 'animate-spin' : ''}`} />
                Perbarui
              </button>
            </div>

            {!gpsLoading && !gpsResult?.ok && (
              <label className="flex items-center gap-2 text-[11px] text-slate-700 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowNoGps}
                  onChange={(e) => setAllowNoGps(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F3D73]"
                />
                <span>Perangkat tanpa akses GPS — tetap catat lokasi DUDI</span>
              </label>
            )}
          </div>

          {/* Camera / Selfie Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Swafoto Kehadiran (Wajib)
              </span>
              {photoDataUrl && (
                <span className="text-xs font-semibold text-[#0D9488] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Swafoto siap
                </span>
              )}
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 aspect-[4/3] flex items-center justify-center">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Pratinjau Swafoto Absensi"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover -scale-x-100 ${
                      cameraState === 'ready' ? 'block' : 'hidden'
                    }`}
                  />
                  {cameraState === 'loading' && (
                    <div className="text-center text-white/80 space-y-2 px-4">
                      <Loader2 className="w-7 h-7 animate-spin mx-auto" />
                      <p className="text-xs">Mengaktifkan kamera depan...</p>
                    </div>
                  )}
                  {cameraState === 'unavailable' && (
                    <div className="text-center text-slate-200 space-y-2 px-5">
                      <Camera className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs leading-relaxed text-slate-300">
                        {cameraError}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              {!photoDataUrl ? (
                <>
                  {cameraState === 'ready' && (
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#1E5BB8] transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Ambil Swafoto
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#1E5BB8]" />
                    Kamera HP / Pilih Foto
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleRetake}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Ulangi Swafoto
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {mode === 'checkin'
                ? 'Catatan Kehadiran Pagi (Opsional)'
                : 'Ringkasan Aktivitas Sebelum Pulang (Opsional)'}
            </label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder={
                mode === 'checkin'
                  ? 'Contoh: Tiba di ruang kerja dan siap briefing pagi.'
                  : 'Contoh: Tugas harian selesai dan meja kerja sudah dirapikan.'
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
            />
          </div>

          {localError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {localError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                onClose();
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || !photoDataUrl}
              className={`min-h-[44px] px-5 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer ${
                mode === 'checkin'
                  ? 'bg-[#0F3D73] hover:bg-[#1E5BB8]'
                  : 'bg-[#0D9488] hover:bg-teal-600'
              }`}
            >
              {saving
                ? 'Menyimpan...'
                : mode === 'checkin'
                ? 'Kirim Check-In'
                : 'Kirim Check-Out'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
