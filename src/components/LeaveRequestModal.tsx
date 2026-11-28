import React, { useRef, useState } from 'react';
import { FileText, MapPin, Trash2, Upload, X } from 'lucide-react';
import { captureCurrentGps, readProofDocument } from '../lib/mediaAndGps';
import {
  FIELD_LIMITS,
  getTodayDateString,
  sanitizeText,
} from '../lib/validation';

interface LeaveRequestModalProps {
  open: boolean;
  companyName: string;
  saving: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    statusKehadiran: 'izin' | 'sakit';
    tanggal: string;
    catatan: string;
    buktiSurat: string;
    buktiSuratNama: string;
    koordinatMasuk: string;
  }) => Promise<void>;
}

export function LeaveRequestModal({
  open,
  companyName,
  saving,
  onClose,
  onConfirm,
}: LeaveRequestModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [leaveType, setLeaveType] = useState<'izin' | 'sakit'>('izin');
  const [tanggal, setTanggal] = useState(getTodayDateString());
  const [alasan, setAlasan] = useState('');
  const [buktiSurat, setBuktiSurat] = useState('');
  const [buktiSuratNama, setBuktiSuratNama] = useState('');
  const [processingFile, setProcessingFile] = useState(false);
  const [localError, setLocalError] = useState('');

  if (!open) return null;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingFile(true);
    setLocalError('');
    try {
      const { dataUrl, fileName } = await readProofDocument(file);
      setBuktiSurat(dataUrl);
      setBuktiSuratNama(fileName);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal membaca berkas bukti surat.'
      );
    } finally {
      setProcessingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (alasan.trim().length < 5) {
      setLocalError('Mohon tuliskan alasan izin/sakit secara jelas (minimal 5 karakter).');
      return;
    }
    if (!buktiSurat) {
      setLocalError('Mohon unggah foto atau file PDF bukti surat izin/sakit.');
      return;
    }

    const gps = await captureCurrentGps();
    await onConfirm({
      statusKehadiran: leaveType,
      tanggal,
      catatan: sanitizeText(alasan, FIELD_LIMITS.catatanAbsensiMax),
      buktiSurat,
      buktiSuratNama: sanitizeText(buktiSuratNama, FIELD_LIMITS.buktiSuratNamaMax),
      koordinatMasuk: gps.ok
        ? sanitizeText(gps.formatted, FIELD_LIMITS.koordinatMax)
        : '',
    });

    setAlasan('');
    setBuktiSurat('');
    setBuktiSuratNama('');
    setLocalError('');
  };

  const isImageProof = buktiSurat.startsWith('data:image/');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Form Pengajuan Izin / Sakit
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{companyName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            {(['izin', 'sakit'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setLeaveType(opt)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold capitalize transition-colors cursor-pointer ${
                  leaveType === opt
                    ? 'bg-[#0F3D73] text-white border-[#0F3D73]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {opt === 'izin' ? 'Izin Keperluan' : 'Sakit'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tanggal Tidak Hadir
            </label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan / Alasan {leaveType === 'sakit' ? 'Sakit' : 'Izin'}
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              placeholder={
                leaveType === 'sakit'
                  ? 'Contoh: Demam sejak semalam dan disarankan istirahat oleh dokter.'
                  : 'Contoh: Menghadiri pengurusan dokumen sekolah / keperluan keluarga mendesak.'
              }
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
            />
          </div>

          {/* Proof upload */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Unggah Bukti Surat (Foto Surat Dokter / Surat Izin Orang Tua / PDF)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFilePick}
              className="hidden"
            />

            {!buktiSurat ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processingFile}
                className="w-full min-h-[112px] rounded-2xl border-2 border-dashed border-slate-300 bg-[#F4F7FB] hover:border-[#1E5BB8] hover:bg-blue-50/40 transition-colors p-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#1E5BB8]">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {processingFile ? 'Memproses berkas...' : 'Pilih Foto atau PDF Bukti Surat'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Foto JPG/PNG otomatis dikompresi · PDF maks. 175 KB
                  </p>
                </div>
              </button>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-[#0F3D73] shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {buktiSuratNama || 'bukti-surat'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBuktiSurat('');
                      setBuktiSuratNama('');
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
                {isImageProof && (
                  <img
                    src={buktiSurat}
                    alt="Pratinjau Bukti Surat"
                    className="w-full max-h-48 object-contain rounded-xl bg-white border border-slate-200"
                  />
                )}
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            Notifikasi pengajuan otomatis dikirimkan ke Guru Pembimbing &amp; menunggu verifikasi DUDI.
          </p>

          {localError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {localError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || processingFile}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
