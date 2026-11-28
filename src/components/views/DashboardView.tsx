import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Database,
  FileText,
  FileWarning,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  RotateCcw,
  Users,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { seedSamplePklData } from '../../lib/seedData';
import {
  FIELD_LIMITS,
  formatIndonesianDate,
  getCurrentTimeString,
  getTodayDateString,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { JurnalHarian, MenuKey } from '../../types/pkl';
import { AttendanceCaptureModal } from '../AttendanceCaptureModal';
import { LeaveRequestModal } from '../LeaveRequestModal';
import { MediaPreviewItem, MediaPreviewModal } from '../MediaPreviewModal';

interface DashboardViewProps {
  onNavigate: (menu: MenuKey) => void;
  onNotifyToast: (msg: string) => void;
}

export function DashboardView({ onNavigate, onNotifyToast }: DashboardViewProps) {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    isAdminUser,
    placements,
    absensiList,
    jurnalList,
    kunjunganList,
    selectedPlacementId,
    setSelectedPlacementId,
  } = useAuth();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [captureMode, setCaptureMode] = useState<'checkin' | 'checkout' | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaPreviewItem | null>(null);
  const [revisiTarget, setRevisiTarget] = useState<JurnalHarian | null>(null);
  const [revisiNote, setRevisiNote] = useState('');

  const today = getTodayDateString();
  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const handleSeedData = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await seedSamplePklData(
        firebaseUser.uid,
        userAccount?.displayName || firebaseUser.displayName || 'Guru Pembimbing',
        firebaseUser.email || ''
      );
      onNotifyToast('Data sampel PKL berhasil dimuat ke database.');
    } finally {
      setSeeding(false);
    }
  };

  // Student quick morning check-in / afternoon check-out
  const studentPlacement = activePlacement;
  const studentTodayAbsensi = studentPlacement
    ? absensiList.find(
        (a) => a.placementId === studentPlacement.id && a.tanggal === today
      )
    : undefined;

  const studentAbsensiAll = studentPlacement
    ? absensiList.filter((a) => a.placementId === studentPlacement.id)
    : [];
  const studentPresentDays = studentAbsensiAll.filter(
    (a) => a.statusKehadiran === 'hadir'
  ).length;
  const studentJournals = studentPlacement
    ? jurnalList.filter((j) => j.placementId === studentPlacement.id)
    : [];
  const studentApprovedJournals = studentJournals.filter(
    (j) => j.statusGuru === 'disetujui' || j.statusDudi === 'disetujui'
  ).length;
  const studentTotalHours = studentJournals.reduce(
    (sum, j) => sum + (j.durasiJam || 0),
    0
  );
  const studentRevisionJournals = studentJournals.filter(
    (j) => j.statusGuru === 'revisi' || j.statusDudi === 'revisi'
  );

  const handleConfirmCapture = async (payload: {
    photoDataUrl: string;
    koordinat: string;
    catatan: string;
  }) => {
    if (!firebaseUser || !studentPlacement || !captureMode) return;
    setBusyId(captureMode);
    const nowTime = getCurrentTimeString();

    if (captureMode === 'checkin') {
      const attId = makeSafeId('abs');
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'absensi', attId), {
          placementId: studentPlacement.id,
          siswaId: studentPlacement.siswaId,
          guruId: studentPlacement.guruId,
          dudiId: studentPlacement.dudiId,
          siswaEmail: studentPlacement.siswaEmail || '',
          guruEmail: studentPlacement.guruEmail || '',
          dudiEmail: studentPlacement.dudiEmail || '',
          siswaName: studentPlacement.siswaName,
          namaPerusahaan: studentPlacement.namaPerusahaan,
          tanggal: today,
          jamMasuk: nowTime,
          jamPulang: '',
          statusKehadiran: 'hadir',
          lokasiCheckIn: studentPlacement.namaPerusahaan,
          koordinatMasuk: payload.koordinat,
          koordinatPulang: '',
          fotoCheckIn: payload.photoDataUrl,
          fotoCheckOut: '',
          buktiSurat: '',
          buktiSuratNama: '',
          catatan: sanitizeText(
            payload.catatan || 'Check-in pagi melalui PantauVokasi mobile.',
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
        handleFirestoreError(err, OperationType.CREATE, `absensi/${attId}`);
      } finally {
        setBusyId(null);
      }
      return;
    }

    if (studentTodayAbsensi) {
      try {
        const mergedNote = payload.catatan
          ? sanitizeText(
              `${studentTodayAbsensi.catatan ? `${studentTodayAbsensi.catatan} · ` : ''}Pulang: ${payload.catatan}`,
              FIELD_LIMITS.catatanAbsensiMax
            )
          : studentTodayAbsensi.catatan;
        await updateDoc(doc(db, 'absensi', studentTodayAbsensi.id), {
          jamPulang: nowTime,
          fotoCheckOut: payload.photoDataUrl,
          koordinatPulang: payload.koordinat,
          catatan: mergedNote,
          updatedAt: serverTimestamp(),
        });
        setCaptureMode(null);
        onNotifyToast(`Check-out pulang pukul ${nowTime} dengan swafoto & GPS berhasil.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `absensi/${studentTodayAbsensi.id}`);
      } finally {
        setBusyId(null);
      }
    } else {
      setBusyId(null);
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
    if (!firebaseUser || !studentPlacement) return;
    setBusyId('leave');
    const attId = makeSafeId('abs');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'absensi', attId), {
        placementId: studentPlacement.id,
        siswaId: studentPlacement.siswaId,
        guruId: studentPlacement.guruId,
        dudiId: studentPlacement.dudiId,
        siswaEmail: studentPlacement.siswaEmail || '',
        guruEmail: studentPlacement.guruEmail || '',
        dudiEmail: studentPlacement.dudiEmail || '',
        siswaName: studentPlacement.siswaName,
        namaPerusahaan: studentPlacement.namaPerusahaan,
        tanggal: payload.tanggal,
        jamMasuk: '-',
        jamPulang: '',
        statusKehadiran: payload.statusKehadiran,
        lokasiCheckIn: studentPlacement.namaPerusahaan,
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
        recipientId: studentPlacement.guruEmail || studentPlacement.guruId,
        senderId: firebaseUser.uid,
        senderName: studentPlacement.siswaName,
        placementId: studentPlacement.id,
        relatedType: 'absensi',
        relatedId: attId,
        title: `Pengajuan ${payload.statusKehadiran === 'sakit' ? 'Sakit' : 'Izin'} · ${studentPlacement.siswaName}`,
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
      handleFirestoreError(err, OperationType.CREATE, `absensi/${attId}`);
    } finally {
      setBusyId(null);
    }
  };

  // DUDI 1-tap attendance verification
  const handleDudiVerifyAttendance = async (
    attId: string,
    status: 'terverifikasi' | 'ditolak'
  ) => {
    setBusyId(attId);
    try {
      await updateDoc(doc(db, 'absensi', attId), {
        verifikasiDudi: status,
        updatedAt: serverTimestamp(),
      });
      onNotifyToast(
        status === 'terverifikasi'
          ? 'Kehadiran siswa diverifikasi sah.'
          : 'Kehadiran ditandai ditolak.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `absensi/${attId}`);
    } finally {
      setBusyId(null);
    }
  };

  // DUDI / Guru 1-tap journal approval or revision with automatic notification
  const handleQuickJournalDecision = async (
    journal: JurnalHarian,
    decision: 'disetujui' | 'revisi',
    note: string
  ) => {
    if (!firebaseUser) return;
    setBusyId(journal.id);
    try {
      const batch = writeBatch(db);
      const reviewerName =
        activeViewRole === 'dudi'
          ? activePlacement?.dudiName || 'Pembimbing DUDI'
          : userAccount?.displayName || 'Guru Pembimbing';

      const updateFields =
        activeViewRole === 'dudi'
          ? {
              statusDudi: decision,
              catatanRevisi: decision === 'revisi' ? note : journal.catatanRevisi,
              reviewerName,
              updatedAt: serverTimestamp(),
            }
          : {
              statusGuru: decision,
              catatanRevisi: decision === 'revisi' ? note : journal.catatanRevisi,
              reviewerName,
              updatedAt: serverTimestamp(),
            };

      batch.update(doc(db, 'jurnal_harian', journal.id), updateFields);

      // Automatic notification to student (and supervising teacher if DUDI requests revision)
      const notifStudentId = makeSafeId('notif');
      batch.set(doc(db, 'notifikasi', notifStudentId), {
        recipientId: journal.siswaEmail || journal.siswaId,
        senderId: firebaseUser.uid,
        senderName: reviewerName,
        placementId: journal.placementId,
        relatedType: decision === 'revisi' ? 'jurnal_revisi' : 'jurnal_disetujui',
        relatedId: journal.id,
        title:
          decision === 'revisi'
            ? `Jurnal Perlu Revisi · ${formatIndonesianDate(journal.tanggal)}`
            : `Jurnal Disetujui · ${formatIndonesianDate(journal.tanggal)}`,
        message:
          decision === 'revisi'
            ? note || 'Pembimbing meminta perbaikan pada jurnal harian ini.'
            : `Jurnal "${journal.judulKegiatan}" telah disetujui oleh ${reviewerName}.`,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (decision === 'revisi' && journal.guruId !== firebaseUser.uid) {
        const notifGuruId = makeSafeId('notif');
        batch.set(doc(db, 'notifikasi', notifGuruId), {
          recipientId: journal.guruEmail || journal.guruId,
          senderId: firebaseUser.uid,
          senderName: reviewerName,
          placementId: journal.placementId,
          relatedType: 'jurnal_revisi',
          relatedId: journal.id,
          title: `Revisi Jurnal dari DUDI · ${journal.siswaName}`,
          message: note || 'Pembimbing industri meminta revisi jurnal harian siswa.',
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setRevisiTarget(null);
      setRevisiNote('');
      onNotifyToast(
        decision === 'revisi'
          ? 'Jurnal ditandai perlu revisi dan notifikasi otomatis terkirim.'
          : 'Jurnal berhasil disetujui.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jurnal_harian/${journal.id}`);
    } finally {
      setBusyId(null);
    }
  };

  // Empty state with 1-click sample data loader for Admin/Guru and linking guidance for Siswa/DUDI
  if (placements.length === 0) {
    const canManagePlacements = isAdminUser || activeViewRole === 'guru';
    return (
      <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5 shadow-[0_2px_10px_rgba(15,61,115,0.04)]">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0F3D73] flex items-center justify-center mx-auto">
          <Database className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {canManagePlacements
              ? 'Belum Ada Data Penempatan PKL'
              : activeViewRole === 'siswa'
              ? 'Akun Siswa Belum Terhubung ke Penempatan PKL'
              : 'Akun DUDI Belum Terhubung ke Penempatan PKL'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            {canManagePlacements
              ? 'Hubungkan Siswa, Guru Pembimbing, dan Pembimbing Industri melalui menu Daftar Siswa Bimbingan, atau muat data contoh PKL SMK untuk mencoba seluruh alur aplikasi.'
              : `Minta Guru Pembimbing menambahkan email Google Anda (${
                  firebaseUser?.email || '-'
                }) pada data Penempatan PKL agar data absensi, jurnal, dan penilaian otomatis tersinkronisasi.`}
          </p>
        </div>
        {canManagePlacements && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSeedData}
              disabled={seeding}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0F3D73] text-white text-sm font-semibold hover:bg-[#1E5BB8] transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {seeding ? 'Memuat Data Sampel...' : 'Muat Data Sampel PKL'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('siswa')}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Tambah Penempatan PKL
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================
  // VIEW 1: SISWA (Mobile-First Lightweight Morning & Evening)
  // =========================================================
  if (activeViewRole === 'siswa' && studentPlacement) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        {isAdminUser && placements.length > 1 && (
          <div className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <span className="text-xs font-semibold text-[#0F3D73]">
              Pratinjau Akun Siswa
            </span>
            <select
              value={studentPlacement.id}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 min-h-[38px] text-slate-800"
            >
              {placements.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.siswaName} ({p.siswaKelas})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Revision alert if any journal needs revision */}
        {studentRevisionJournals.length > 0 && (
          <div className="bg-amber-50 border border-amber-300/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <FileWarning className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-amber-950">
                  {studentRevisionJournals.length} Jurnal Harian Perlu Revisi
                </h3>
                <p className="text-xs text-amber-900 leading-relaxed">
                  {studentRevisionJournals[0].catatanRevisi ||
                    'Pembimbing meminta perbaikan detail pada jurnal harian Anda.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jurnal')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              Perbaiki Sekarang
            </button>
          </div>
        )}

        {/* Primary Mobile-First Check-in/Out Hero Card */}
        <section className="bg-gradient-to-br from-[#0B2E59] via-[#0F3D73] to-[#0D6E7A] text-white rounded-3xl p-5 sm:p-7 space-y-5 shadow-[0_12px_28px_rgba(11,46,89,0.18)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-blue-100/90">
                {formatIndonesianDate(today)} · {studentPlacement.siswaKelas}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Halo, {studentPlacement.siswaName}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100">
                {studentPlacement.namaPerusahaan} · Pembimbing: {studentPlacement.guruName}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-blue-200 block">Status PKL</span>
              <span className="text-sm font-bold text-white capitalize">
                {studentPlacement.status}
              </span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-blue-100">Absensi Hari Ini</p>
                  {!studentTodayAbsensi ? (
                    <p className="text-sm font-bold">Belum Check-In / Izin</p>
                  ) : studentTodayAbsensi.statusKehadiran !== 'hadir' ? (
                    <p className="text-sm font-bold capitalize">
                      Status: {studentTodayAbsensi.statusKehadiran} ·{' '}
                      {studentTodayAbsensi.verifikasiDudi}
                    </p>
                  ) : (
                    <p className="text-sm font-bold font-mono-num">
                      Masuk {studentTodayAbsensi.jamMasuk}
                      {studentTodayAbsensi.jamPulang
                        ? ` · Pulang ${studentTodayAbsensi.jamPulang}`
                        : ' · Sedang Magang'}
                    </p>
                  )}
                  {studentTodayAbsensi?.koordinatMasuk && (
                    <p className="text-[11px] text-teal-200 font-mono-num tabular-nums flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {studentTodayAbsensi.koordinatMasuk}
                    </p>
                  )}
                </div>
              </div>

              {!studentTodayAbsensi ? (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCaptureMode('checkin')}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white text-[#0B2E59] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:bg-blue-50 active:scale-[0.98] transition-all cursor-pointer shadow-xs whitespace-nowrap"
                  >
                    <LogIn className="w-4 h-4" />
                    Check-In (Swafoto &amp; GPS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaveModalOpen(true)}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/25 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4" />
                    Izin / Sakit
                  </button>
                </div>
              ) : studentTodayAbsensi.statusKehadiran === 'hadir' && !studentTodayAbsensi.jamPulang ? (
                <button
                  type="button"
                  onClick={() => setCaptureMode('checkout')}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-teal-600 active:scale-[0.98] transition-all cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" />
                  Check-Out (Swafoto &amp; GPS)
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-teal-200 flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Presensi Hari Ini Tercatat
                  </span>
                  {studentTodayAbsensi.fotoCheckIn && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          title: `Swafoto Check-In · ${studentPlacement.siswaName}`,
                          subtitle: `${formatIndonesianDate(today)} · ${studentTodayAbsensi.jamMasuk}`,
                          dataUrl: studentTodayAbsensi.fotoCheckIn!,
                          koordinat: studentTodayAbsensi.koordinatMasuk,
                        })
                      }
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/15 text-[11px] font-semibold text-white hover:bg-white/25 flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Swafoto
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1 border-t border-white/15">
            <div>
              <p className="text-[11px] text-blue-100/80">Total Hadir</p>
              <p className="font-display text-lg font-bold font-mono-num">
                {studentPresentDays} hari
              </p>
            </div>
            <div>
              <p className="text-[11px] text-blue-100/80">Jurnal Disetujui</p>
              <p className="font-display text-lg font-bold font-mono-num">
                {studentApprovedJournals}/{studentJournals.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-blue-100/80">Jam Tercatat</p>
              <p className="font-display text-lg font-bold font-mono-num">
                {studentTotalHours} jam
              </p>
            </div>
          </div>
        </section>

        {/* Quick Thumb Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('jurnal')}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 text-left hover:border-[#1E5BB8] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 min-h-[88px] cursor-pointer shadow-[0_1px_3px_rgba(15,61,115,0.04)]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0F3D73] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900">
                  Tulis Jurnal Harian
                </p>
                <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                  {studentJournals.length} catatan tersimpan
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 text-left hover:border-[#1E5BB8] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 min-h-[88px] cursor-pointer shadow-[0_1px_3px_rgba(15,61,115,0.04)]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-slate-900">
                  Chat Pembimbing
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {studentPlacement.guruName}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </div>

        {/* Recent Journals */}
        <section className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,61,115,0.04)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
              Riwayat Jurnal Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('jurnal')}
              className="text-xs font-semibold text-[#1E5BB8] hover:underline cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>
          {studentJournals.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              Belum ada jurnal harian yang ditulis.
            </div>
          ) : (
            studentJournals.slice(0, 3).map((j) => (
              <div
                key={j.id}
                className="px-5 py-4 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{j.judulKegiatan}</p>
                  <p className="text-xs text-slate-500 font-mono-num">
                    {formatIndonesianDate(j.tanggal)} · {j.durasiJam} jam · Guru:{' '}
                    <span
                      className={`font-semibold capitalize ${
                        j.statusGuru === 'disetujui'
                          ? 'text-emerald-700'
                          : j.statusGuru === 'revisi'
                          ? 'text-amber-700'
                          : 'text-[#1E5BB8]'
                      }`}
                    >
                      {j.statusGuru}
                    </span>
                  </p>
                </div>
                {j.statusGuru === 'revisi' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('jurnal')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Revisi
                  </button>
                )}
              </div>
            ))
          )}
        </section>

        <AttendanceCaptureModal
          open={captureMode !== null}
          mode={captureMode || 'checkin'}
          companyName={studentPlacement.namaPerusahaan}
          companyAddress={studentPlacement.alamatPerusahaan}
          saving={busyId === 'checkin' || busyId === 'checkout'}
          onClose={() => setCaptureMode(null)}
          onConfirm={handleConfirmCapture}
        />
        <LeaveRequestModal
          open={leaveModalOpen}
          companyName={studentPlacement.namaPerusahaan}
          saving={busyId === 'leave'}
          onClose={() => setLeaveModalOpen(false)}
          onConfirm={handleConfirmLeave}
        />
        <MediaPreviewModal
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      </div>
    );
  }

  // =========================================================
  // VIEW 2: PEMBIMBING INDUSTRI / DUDI (Ultra-Concise Mode)
  // =========================================================
  if (activeViewRole === 'dudi') {
    const dudiPlacements = isAdminUser
      ? activePlacement
        ? [activePlacement]
        : placements
      : placements;
    const dudiPlacementIds = new Set(dudiPlacements.map((p) => p.id));

    const scopedAbsensi = absensiList.filter((a) => dudiPlacementIds.has(a.placementId));
    const scopedJurnal = jurnalList.filter((j) => dudiPlacementIds.has(j.placementId));

    const pendingAbsensi = scopedAbsensi.filter((a) => a.verifikasiDudi === 'menunggu');
    const pendingJurnal = scopedJurnal.filter((j) => j.statusDudi === 'menunggu');
    const totalTasks = scopedAbsensi.length + scopedJurnal.length;
    const doneTasks =
      totalTasks - pendingAbsensi.length - pendingJurnal.length;
    const completionPct =
      totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 100;

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        {isAdminUser && placements.length > 1 && (
          <div className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <span className="text-xs font-semibold text-[#0F3D73]">
              Pratinjau Industri (DUDI)
            </span>
            <select
              value={activePlacement?.id || ''}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 min-h-[38px] text-slate-800"
            >
              {placements.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.namaPerusahaan} ({p.dudiName})
                </option>
              ))}
            </select>
          </div>
        )}

        <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0D9488]">
                Mode Ringkas Pembimbing Industri
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                {dudiPlacements[0]?.namaPerusahaan || 'Mitra Industri'}
              </h2>
              <p className="text-xs text-slate-600 mt-1 font-mono-num">
                {dudiPlacements.length} siswa magang · {pendingAbsensi.length} absensi menunggu ·{' '}
                {pendingJurnal.length} jurnal menunggu
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('penilaian')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8] transition-colors shrink-0 cursor-pointer whitespace-nowrap shadow-xs"
            >
              Input Nilai Industri
            </button>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Progres Verifikasi Industri</span>
              <span className="font-bold text-[#0F3D73] font-mono-num">{completionPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F3D73] to-[#0D9488] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Queue 1: 1-Tap Attendance Verification */}
        <section className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,61,115,0.04)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              1. Verifikasi Absensi Cepat ({pendingAbsensi.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('absensi')}
              className="text-xs font-semibold text-[#1E5BB8] hover:underline cursor-pointer"
            >
              Riwayat
            </button>
          </div>
          {pendingAbsensi.length === 0 ? (
            <div className="px-5 py-7 text-xs text-slate-500 text-center">
              Semua kehadiran siswa sudah diverifikasi.
            </div>
          ) : (
            pendingAbsensi.map((a) => (
              <div
                key={a.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900">{a.siswaName}</p>
                  <p className="text-xs text-slate-500 font-mono-num">
                    {formatIndonesianDate(a.tanggal)} · Masuk {a.jamMasuk || '-'} ·{' '}
                    <span className="capitalize">{a.statusKehadiran}</span>
                  </p>
                  {a.koordinatMasuk && (
                    <p className="text-[11px] font-mono-num text-[#0D9488] flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {a.koordinatMasuk}
                    </p>
                  )}
                  {(a.fotoCheckIn || a.buktiSurat) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {a.fotoCheckIn && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `Swafoto Check-In · ${a.siswaName}`,
                              subtitle: `${formatIndonesianDate(a.tanggal)} · ${a.jamMasuk}`,
                              dataUrl: a.fotoCheckIn!,
                              koordinat: a.koordinatMasuk,
                            })
                          }
                          className="text-[11px] font-semibold text-[#1E5BB8] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" /> Lihat Swafoto
                        </button>
                      )}
                      {a.buktiSurat && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewItem({
                              title: `Bukti Surat · ${a.siswaName}`,
                              subtitle: `${formatIndonesianDate(a.tanggal)} · ${a.statusKehadiran}`,
                              dataUrl: a.buktiSurat!,
                              fileName: a.buktiSuratNama,
                              koordinat: a.koordinatMasuk,
                            })
                          }
                          className="text-[11px] font-semibold text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Lihat Bukti Surat
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => handleDudiVerifyAttendance(a.id, 'terverifikasi')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Sah
                  </button>
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => handleDudiVerifyAttendance(a.id, 'ditolak')}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Queue 2: 1-Tap Journal Approval */}
        <section className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,61,115,0.04)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              2. Persetujuan Jurnal Harian ({pendingJurnal.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('jurnal')}
              className="text-xs font-semibold text-[#1E5BB8] hover:underline cursor-pointer"
            >
              Semua Jurnal
            </button>
          </div>
          {pendingJurnal.length === 0 ? (
            <div className="px-5 py-7 text-xs text-slate-500 text-center">
              Tidak ada jurnal harian yang menunggu persetujuan industri.
            </div>
          ) : (
            pendingJurnal.map((j) => (
              <div
                key={j.id}
                className="px-5 py-4 space-y-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-slate-900">{j.judulKegiatan}</p>
                  <p className="text-xs text-slate-500 font-mono-num">
                    {j.siswaName} · {formatIndonesianDate(j.tanggal)} · {j.durasiJam} jam ·{' '}
                    <span className="text-[#0F3D73] font-semibold font-sans">
                      {j.kompetensiTerkait}
                    </span>
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed pt-0.5">
                    {j.deskripsiKegiatan}
                  </p>
                  {j.kendalaTeknis && (
                    <p className="text-xs text-slate-600 bg-[#F4F7FB] border border-slate-200/70 rounded-lg px-2.5 py-1.5">
                      <span className="font-semibold text-slate-800">Kendala:</span>{' '}
                      {j.kendalaTeknis}
                    </p>
                  )}
                  {j.fotoDokumentasi && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewItem({
                          title: `Dokumentasi Kerja · ${j.judulKegiatan}`,
                          subtitle: `${j.siswaName} · ${formatIndonesianDate(j.tanggal)}`,
                          dataUrl: j.fotoDokumentasi!,
                          fileName: j.fotoDokumentasiNama,
                        })
                      }
                      className="text-[11px] font-semibold text-[#1E5BB8] hover:underline flex items-center gap-1 cursor-pointer pt-0.5"
                    >
                      <Camera className="w-3.5 h-3.5" /> Lihat Foto Dokumentasi Kerja
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === j.id}
                    onClick={() => handleQuickJournalDecision(j, 'disetujui', '')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Setujui Jurnal
                  </button>
                  <button
                    type="button"
                    disabled={busyId === j.id}
                    onClick={() => {
                      setRevisiTarget(j);
                      setRevisiNote('');
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Minta Revisi
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {revisiTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
              <h3 className="font-display text-base font-bold text-slate-900">
                Catatan Revisi Jurnal
              </h3>
              <p className="text-xs text-slate-600">
                {revisiTarget.siswaName} · {revisiTarget.judulKegiatan}
              </p>
              <textarea
                rows={3}
                value={revisiNote}
                onChange={(e) => setRevisiNote(e.target.value)}
                placeholder="Tuliskan bagian yang perlu dilengkapi oleh siswa..."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevisiTarget(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!revisiNote.trim() || busyId === revisiTarget.id}
                  onClick={() =>
                    handleQuickJournalDecision(revisiTarget, 'revisi', revisiNote.trim())
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  Kirim Revisi &amp; Notifikasi
                </button>
              </div>
            </div>
          </div>
        )}

        <MediaPreviewModal
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      </div>
    );
  }

  // =========================================================
  // VIEW 3: GURU PEMBIMBING (Complete Oversight Command Center)
  // =========================================================
  const activeCount = placements.filter((p) => p.status === 'aktif').length;
  const todayPresentCount = absensiList.filter(
    (a) => a.tanggal === today && a.statusKehadiran === 'hadir'
  ).length;
  const pendingReviewCount = jurnalList.filter(
    (j) => j.statusGuru === 'menunggu' || j.statusGuru === 'revisi'
  ).length;
  const visitCount = kunjunganList.length;

  return (
    <div className="space-y-6">
      {/* Executive Welcome Strip */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#1E5BB8]">
            {formatIndonesianDate(today)} · Ringkasan Bimbingan PKL
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Selamat Datang, {userAccount?.displayName || firebaseUser?.displayName || 'Guru Pembimbing'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Pantau kehadiran harian siswa, review jurnal, serta sinkronisasi nilai bersama pembimbing industri.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('jurnal')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            Review Jurnal ({pendingReviewCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('laporan')}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Rekap Nilai
          </button>
        </div>
      </section>

      {/* 4 KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Siswa Bimbingan Aktif</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0F3D73] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono-num">
            {activeCount}
          </p>
          <p className="text-xs text-slate-500">Dari {placements.length} penempatan PKL</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Hadir Hari Ini</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-[#0D9488] flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono-num">
            {todayPresentCount}
          </p>
          <p className="text-xs text-slate-500 font-mono-num">{formatIndonesianDate(today)}</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Jurnal Perlu Review</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono-num">
            {pendingReviewCount}
          </p>
          <p className="text-xs text-slate-500">Menunggu atau revisi</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Kunjungan Lapangan</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E5BB8] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono-num">
            {visitCount}
          </p>
          <p className="text-xs text-slate-500">Catatan monitoring tercatat</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pending Journals Feed */}
        <section className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,61,115,0.04)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              Antrean Review Jurnal Harian
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('jurnal')}
              className="text-xs font-semibold text-[#1E5BB8] hover:underline cursor-pointer"
            >
              Kelola Semua
            </button>
          </div>
          {jurnalList.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              Belum ada jurnal harian yang dikirimkan siswa.
            </div>
          ) : (
            jurnalList.slice(0, 4).map((j) => (
              <div
                key={j.id}
                className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{j.judulKegiatan}</p>
                  <p className="text-xs text-slate-500">
                    {j.siswaName} · {j.namaPerusahaan} ·{' '}
                    <span className="font-mono-num">{formatIndonesianDate(j.tanggal)}</span>
                  </p>
                  {j.statusGuru === 'revisi' && j.catatanRevisi && (
                    <p className="text-xs text-amber-800 pt-0.5">
                      Revisi: {j.catatanRevisi}
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-bold whitespace-nowrap shrink-0 ${
                    j.statusGuru === 'disetujui'
                      ? 'text-emerald-700'
                      : j.statusGuru === 'revisi'
                      ? 'text-amber-700'
                      : 'text-[#1E5BB8]'
                  }`}
                >
                  {j.statusGuru === 'disetujui'
                    ? 'Disetujui'
                    : j.statusGuru === 'revisi'
                    ? 'Perlu Revisi'
                    : 'Menunggu'}
                </span>
              </div>
            ))
          )}
        </section>

        {/* Active Placements & Quick Chat */}
        <section className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-[0_1px_3px_rgba(15,61,115,0.04)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              Siswa &amp; Mitra DUDI
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('siswa')}
              className="text-xs font-semibold text-[#1E5BB8] hover:underline cursor-pointer"
            >
              Lihat Daftar
            </button>
          </div>
          {placements.slice(0, 4).map((p) => {
            const pJournals = jurnalList.filter((j) => j.placementId === p.id);
            const pApproved = pJournals.filter((j) => j.statusGuru === 'disetujui').length;
            return (
              <div
                key={p.id}
                className="px-5 py-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-slate-900 truncate">{p.siswaName}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {p.siswaKelas} · {p.namaPerusahaan}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono-num">
                    Jurnal disetujui: {pApproved}/{pJournals.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlacementId(p.id);
                    onNavigate('chat');
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0F3D73] hover:bg-blue-50 hover:border-blue-200 flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat
                </button>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
