import { useState } from 'react';
import {
  Camera,
  Check,
  Clock,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  XCircle,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  FIELD_LIMITS,
  formatIndonesianDate,
  getCurrentTimeString,
  getTodayDateString,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { AttendanceStatus } from '../../types/pkl';
import { AttendanceCaptureModal } from '../AttendanceCaptureModal';
import { LeaveRequestModal } from '../LeaveRequestModal';
import { MediaPreviewItem, MediaPreviewModal } from '../MediaPreviewModal';

interface AbsensiViewProps {
  onNotifyToast: (msg: string) => void;
}

export function AbsensiView({ onNotifyToast }: AbsensiViewProps) {
  const {
    firebaseUser,
    activeViewRole,
    placements,
    absensiList,
    selectedPlacementId,
  } = useAuth();

  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [captureMode, setCaptureMode] = useState<'checkin' | 'checkout' | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaPreviewItem | null>(null);
  const [saving, setSaving] = useState(false);

  const today = getTodayDateString();
  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const visibleAbsensi = absensiList.filter((a) => {
    const roleMatch =
      activeViewRole === 'siswa' && activePlacement
        ? a.placementId === activePlacement.id
        : true;
    const filterMatch = statusFilter === 'all' || a.statusKehadiran === statusFilter;
    return roleMatch && filterMatch;
  });

  const todayRecord = activePlacement
    ? absensiList.find(
        (a) => a.placementId === activePlacement.id && a.tanggal === today
      )
    : undefined;

  const handleConfirmCapture = async (payload: {
    photoDataUrl: string;
    koordinat: string;
    catatan: string;
  }) => {
    if (!activePlacement || !captureMode) return;
    setSaving(true);
    const nowTime = getCurrentTimeString();

    if (captureMode === 'checkin') {
      const id = makeSafeId('abs');
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'absensi', id), {
          placementId: activePlacement.id,
          siswaId: activePlacement.siswaId,
          guruId: activePlacement.guruId,
          dudiId: activePlacement.dudiId,
          siswaEmail: activePlacement.siswaEmail || '',
          guruEmail: activePlacement.guruEmail || '',
          dudiEmail: activePlacement.dudiEmail || '',
          siswaName: activePlacement.siswaName,
          namaPerusahaan: activePlacement.namaPerusahaan,
          tanggal: today,
          jamMasuk: nowTime,
          jamPulang: '',
          statusKehadiran: 'hadir',
          lokasiCheckIn: activePlacement.namaPerusahaan,
          koordinatMasuk: payload.koordinat,
          koordinatPulang: '',
          fotoCheckIn: payload.photoDataUrl,
          fotoCheckOut: '',
          buktiSurat: '',
          buktiSuratNama: '',
          catatan: sanitizeText(
            payload.catatan || 'Check-in hadir di lokasi PKL.',
            FIELD_LIMITS.catatanAbsensiMax
          ),
          verifikasiDudi: 'menunggu',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setCaptureMode(null);
        onNotifyToast(`Check-in pukul ${nowTime} dengan swafoto & GPS berhasil dicatat.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `absensi/${id}`);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (todayRecord) {
      try {
        const mergedNote = payload.catatan
          ? sanitizeText(
              `${todayRecord.catatan ? `${todayRecord.catatan} · ` : ''}Pulang: ${payload.catatan}`,
              FIELD_LIMITS.catatanAbsensiMax
            )
          : todayRecord.catatan;
        await updateDoc(doc(db, 'absensi', todayRecord.id), {
          jamPulang: nowTime,
          fotoCheckOut: payload.photoDataUrl,
          koordinatPulang: payload.koordinat,
          catatan: mergedNote,
          updatedAt: serverTimestamp(),
        });
        setCaptureMode(null);
        onNotifyToast(`Check-out pulang pukul ${nowTime} dengan swafoto & GPS berhasil.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `absensi/${todayRecord.id}`);
      } finally {
        setSaving(false);
      }
    } else {
      setSaving(false);
    }
  };

  const handleConfirmLeave = async (payload: {
    statusKehadiran: 'izin' | 'sakit';
    tanggal: string;
    catatan: string;
    buktiSurat: string;
    buktiSuratNama: string;
    koordinatMasuk: string;
  }) => {
    if (!activePlacement || !firebaseUser) return;
    setSaving(true);
    const id = makeSafeId('abs');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'absensi', id), {
        placementId: activePlacement.id,
        siswaId: activePlacement.siswaId,
        guruId: activePlacement.guruId,
        dudiId: activePlacement.dudiId,
        siswaEmail: activePlacement.siswaEmail || '',
        guruEmail: activePlacement.guruEmail || '',
        dudiEmail: activePlacement.dudiEmail || '',
        siswaName: activePlacement.siswaName,
        namaPerusahaan: activePlacement.namaPerusahaan,
        tanggal: payload.tanggal,
        jamMasuk: '-',
        jamPulang: '',
        statusKehadiran: payload.statusKehadiran,
        lokasiCheckIn: activePlacement.namaPerusahaan,
        koordinatMasuk: payload.koordinatMasuk,
        koordinatPulang: '',
        fotoCheckIn: '',
        fotoCheckOut: '',
        buktiSurat: payload.buktiSurat,
        buktiSuratNama: payload.buktiSuratNama,
        catatan: payload.catatan,
        verifikasiDudi: 'menunggu',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const notifId = makeSafeId('notif');
      batch.set(doc(db, 'notifikasi', notifId), {
        recipientId: activePlacement.guruEmail || activePlacement.guruId,
        senderId: firebaseUser.uid,
        senderName: activePlacement.siswaName,
        placementId: activePlacement.id,
        relatedType: 'absensi',
        relatedId: id,
        title: `Pengajuan ${payload.statusKehadiran === 'sakit' ? 'Sakit' : 'Izin'} · ${activePlacement.siswaName}`,
        message: `${formatIndonesianDate(payload.tanggal)}: ${payload.catatan} (Bukti surat terlampir).`,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setLeaveModalOpen(false);
      onNotifyToast(
        `Pengajuan ${payload.statusKehadiran} & bukti surat berhasil dikirim.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `absensi/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (recordId: string, verifikasi: 'terverifikasi' | 'ditolak') => {
    try {
      await updateDoc(doc(db, 'absensi', recordId), {
        verifikasiDudi: verifikasi,
        updatedAt: serverTimestamp(),
      });
      onNotifyToast(
        verifikasi === 'terverifikasi' ? 'Absensi diverifikasi sah.' : 'Absensi ditolak.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `absensi/${recordId}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Monitoring Absensi Harian
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Check-in &amp; check-out dengan swafoto, koordinat GPS lokasi DUDI, serta pengajuan izin/sakit.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl overflow-x-auto no-scrollbar">
          {(['all', 'hadir', 'izin', 'sakit', 'alpha'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-[#0B2E59] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'all' ? 'Semua' : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {activeViewRole === 'siswa' && activePlacement && (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Presensi Hari Ini · {formatIndonesianDate(today)}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {activePlacement.namaPerusahaan}
              </p>
            </div>
            <Clock className="w-4 h-4 text-[#1E5BB8] shrink-0" />
          </div>

          {!todayRecord ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => setCaptureMode('checkin')}
                className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F3D73] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#1E5BB8] transition-colors cursor-pointer shadow-xs"
              >
                <LogIn className="w-4 h-4" />
                Check-In Hadir (Swafoto &amp; GPS)
              </button>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(true)}
                className="sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-200 bg-[#F4F7FB] text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-50/70 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#1E5BB8]" />
                Ajukan Izin / Sakit + Surat
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F4F7FB] border border-slate-200/70 rounded-xl p-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 capitalize">
                    Status: {todayRecord.statusKehadiran} · Verifikasi:{' '}
                    {todayRecord.verifikasiDudi}
                  </p>
                  <p className="text-xs text-slate-600 font-mono-num tabular-nums">
                    Masuk: {todayRecord.jamMasuk} · Pulang:{' '}
                    {todayRecord.jamPulang || 'Belum tercatat'}
                  </p>
                  {todayRecord.koordinatMasuk && (
                    <p className="text-xs text-[#0D9488] font-mono-num tabular-nums flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      GPS Masuk: {todayRecord.koordinatMasuk}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {todayRecord.statusKehadiran === 'hadir' && !todayRecord.jamPulang && (
                    <button
                      type="button"
                      onClick={() => setCaptureMode('checkout')}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-teal-600 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Check-Out Pulang (Swafoto &amp; GPS)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setLeaveModalOpen(true)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Ajukan Izin Tanggal Lain
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Attendance List */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
        {visibleAbsensi.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada catatan absensi pada filter ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleAbsensi.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#F4F7FB]/60 transition-colors"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{item.siswaName}</p>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-600">{item.namaPerusahaan}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono-num tabular-nums">
                    {formatIndonesianDate(item.tanggal)} · Masuk {item.jamMasuk || '-'} · Pulang{' '}
                    {item.jamPulang || '-'} ·{' '}
                    <span className="font-semibold text-slate-700 capitalize">
                      {item.statusKehadiran}
                    </span>
                  </p>
                  {(item.koordinatMasuk || item.koordinatPulang) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num tabular-nums text-[#0D9488]">
                      {item.koordinatMasuk && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          Masuk: {item.koordinatMasuk}
                        </span>
                      )}
                      {item.koordinatPulang && (
                        <span className="flex items-center gap-1 text-[#0F3D73]">
                          <MapPin className="w-3 h-3 shrink-0" />
                          Pulang: {item.koordinatPulang}
                        </span>
                      )}
                    </div>
                  )}
                  {item.catatan && (
                    <p className="text-xs text-slate-600 leading-relaxed">{item.catatan}</p>
                  )}

                  {(item.fotoCheckIn || item.fotoCheckOut || item.buktiSurat) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.fotoCheckIn && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `Swafoto Check-In · ${item.siswaName}`,
                              subtitle: `${formatIndonesianDate(item.tanggal)} · ${item.jamMasuk} · ${item.namaPerusahaan}`,
                              dataUrl: item.fotoCheckIn!,
                              koordinat: item.koordinatMasuk,
                            })
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0F3D73] hover:bg-blue-50 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Swafoto Masuk
                        </button>
                      )}
                      {item.fotoCheckOut && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `Swafoto Check-Out · ${item.siswaName}`,
                              subtitle: `${formatIndonesianDate(item.tanggal)} · ${item.jamPulang} · ${item.namaPerusahaan}`,
                              dataUrl: item.fotoCheckOut!,
                              koordinat: item.koordinatPulang,
                            })
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0D9488] hover:bg-teal-50 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Swafoto Pulang
                        </button>
                      )}
                      {item.buktiSurat && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `Bukti Surat ${item.statusKehadiran === 'sakit' ? 'Sakit' : 'Izin'} · ${item.siswaName}`,
                              subtitle: `${formatIndonesianDate(item.tanggal)} · ${item.namaPerusahaan}`,
                              dataUrl: item.buktiSurat!,
                              fileName: item.buktiSuratNama,
                              koordinat: item.koordinatMasuk,
                            })
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Bukti Surat
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-bold capitalize ${
                      item.verifikasiDudi === 'terverifikasi'
                        ? 'text-emerald-700'
                        : item.verifikasiDudi === 'ditolak'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {item.verifikasiDudi === 'terverifikasi'
                      ? 'Terverifikasi'
                      : item.verifikasiDudi === 'ditolak'
                      ? 'Ditolak'
                      : 'Menunggu DUDI'}
                  </span>

                  {(activeViewRole === 'dudi' || activeViewRole === 'guru') &&
                    item.verifikasiDudi === 'menunggu' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleVerify(item.id, 'terverifikasi')}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0F3D73] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Sah
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerify(item.id, 'ditolak')}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {activePlacement && (
        <>
          <AttendanceCaptureModal
            open={captureMode !== null}
            mode={captureMode || 'checkin'}
            companyName={activePlacement.namaPerusahaan}
            companyAddress={activePlacement.alamatPerusahaan}
            saving={saving}
            onClose={() => setCaptureMode(null)}
            onConfirm={handleConfirmCapture}
          />
          <LeaveRequestModal
            open={leaveModalOpen}
            companyName={activePlacement.namaPerusahaan}
            saving={saving}
            onClose={() => setLeaveModalOpen(false)}
            onConfirm={handleConfirmLeave}
          />
        </>
      )}

      <MediaPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
      />
    </div>
  );
}
