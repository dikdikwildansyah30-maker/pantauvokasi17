import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Camera,
  Check,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  ALL_PRESET_COMPETENCIES,
  COMPETENCY_GROUPS,
  findGroupByCompetencyItem,
  findMatchingCompetencyGroup,
} from '../../lib/competencies';
import { compressImageFile } from '../../lib/mediaAndGps';
import {
  clampDuration,
  FIELD_LIMITS,
  formatIndonesianDate,
  getTodayDateString,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { JournalReviewStatus, JurnalHarian } from '../../types/pkl';
import { MediaPreviewItem, MediaPreviewModal } from '../MediaPreviewModal';

interface JurnalViewProps {
  onNotifyToast: (msg: string) => void;
}

export function JurnalView({ onNotifyToast }: JurnalViewProps) {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    placements,
    jurnalList,
    selectedPlacementId,
  } = useAuth();

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [filterStatus, setFilterStatus] = useState<'all' | JournalReviewStatus>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingJournal, setEditingJournal] = useState<JurnalHarian | null>(null);
  const [revisiModalJournal, setRevisiModalJournal] = useState<JurnalHarian | null>(null);
  const [revisiNote, setRevisiNote] = useState('');
  const [previewItem, setPreviewItem] = useState<MediaPreviewItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [formError, setFormError] = useState('');

  const [tanggal, setTanggal] = useState(getTodayDateString());
  const [judulKegiatan, setJudulKegiatan] = useState('');
  const [deskripsiKegiatan, setDeskripsiKegiatan] = useState('');
  const [kendalaTeknis, setKendalaTeknis] = useState('');
  const [selectedJurusanFilter, setSelectedJurusanFilter] = useState<string>('ALL');
  const [selectedCompetencyPreset, setSelectedCompetencyPreset] = useState<string>(
    ALL_PRESET_COMPETENCIES[0]
  );
  const [customKompetensi, setCustomKompetensi] = useState('');
  const [durasiJam, setDurasiJam] = useState('7');
  const [fotoDokumentasi, setFotoDokumentasi] = useState('');
  const [fotoDokumentasiNama, setFotoDokumentasiNama] = useState('');

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const visibleJournals = jurnalList.filter((j) => {
    const scopeMatch =
      activeViewRole === 'siswa' && activePlacement
        ? j.placementId === activePlacement.id
        : true;
    const statusToCheck = activeViewRole === 'dudi' ? j.statusDudi : j.statusGuru;
    const filterMatch = filterStatus === 'all' || statusToCheck === filterStatus;
    return scopeMatch && filterMatch;
  });

  const visibleCompetencyGroups =
    selectedJurusanFilter === 'ALL'
      ? COMPETENCY_GROUPS
      : COMPETENCY_GROUPS.filter(
          (g) =>
            g.group === selectedJurusanFilter ||
            g.group.startsWith('Capaian Umum Industri')
        );

  const handleJurusanFilterChange = (nextGroup: string) => {
    setSelectedJurusanFilter(nextGroup);
    if (selectedCompetencyPreset === '__custom__') return;
    const nextGroups =
      nextGroup === 'ALL'
        ? COMPETENCY_GROUPS
        : COMPETENCY_GROUPS.filter(
            (g) => g.group === nextGroup || g.group.startsWith('Capaian Umum Industri')
          );
    const nextItems = nextGroups.flatMap((g) => g.items);
    if (!nextItems.includes(selectedCompetencyPreset) && nextItems.length > 0) {
      setSelectedCompetencyPreset(nextItems[0]);
    }
  };

  const openNewForm = () => {
    setEditingJournal(null);
    setTanggal(getTodayDateString());
    setJudulKegiatan('');
    setDeskripsiKegiatan('');
    setKendalaTeknis('');
    const matchedGroup = findMatchingCompetencyGroup(activePlacement?.siswaJurusan);
    if (matchedGroup) {
      setSelectedJurusanFilter(matchedGroup.group);
      setSelectedCompetencyPreset(matchedGroup.items[0]);
    } else {
      setSelectedJurusanFilter('ALL');
      setSelectedCompetencyPreset(ALL_PRESET_COMPETENCIES[0]);
    }
    setCustomKompetensi('');
    setDurasiJam('7');
    setFotoDokumentasi('');
    setFotoDokumentasiNama('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditRevision = (j: JurnalHarian) => {
    setEditingJournal(j);
    setTanggal(j.tanggal);
    setJudulKegiatan(j.judulKegiatan);
    setDeskripsiKegiatan(j.deskripsiKegiatan);
    setKendalaTeknis(j.kendalaTeknis || '');
    const owningGroup = findGroupByCompetencyItem(j.kompetensiTerkait);
    if (owningGroup) {
      setSelectedJurusanFilter(
        owningGroup.group.startsWith('Capaian Umum Industri') ? 'ALL' : owningGroup.group
      );
      setSelectedCompetencyPreset(j.kompetensiTerkait);
      setCustomKompetensi('');
    } else {
      const matchedGroup = findMatchingCompetencyGroup(activePlacement?.siswaJurusan);
      setSelectedJurusanFilter(matchedGroup ? matchedGroup.group : 'ALL');
      setSelectedCompetencyPreset('__custom__');
      setCustomKompetensi(j.kompetensiTerkait);
    }
    setDurasiJam(String(j.durasiJam));
    setFotoDokumentasi(j.fotoDokumentasi || '');
    setFotoDokumentasiNama(j.fotoDokumentasiNama || '');
    setFormError('');
    setFormOpen(true);
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingPhoto(true);
    setFormError('');
    try {
      const compressed = await compressImageFile(
        file,
        720,
        FIELD_LIMITS.fotoMax - 10000
      );
      setFotoDokumentasi(compressed);
      setFotoDokumentasiNama(file.name.trim().slice(0, FIELD_LIMITS.buktiSuratNamaMax));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal memproses foto dokumentasi kerja.'
      );
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSaveStudentJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activePlacement) return;

    const chosenKompetensi =
      selectedCompetencyPreset === '__custom__'
        ? customKompetensi
        : selectedCompetencyPreset;
    const cleanKomp = sanitizeText(chosenKompetensi, FIELD_LIMITS.kompetensiMax);
    if (cleanKomp.length < 2) {
      setFormError('Pilih atau tuliskan capaian pembelajaran / kompetensi yang dikerjakan.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const batch = writeBatch(db);
      const cleanJudul = sanitizeText(judulKegiatan, FIELD_LIMITS.judulJurnalMax);
      const cleanDesc = sanitizeText(deskripsiKegiatan, FIELD_LIMITS.deskripsiJurnalMax);
      const cleanKendala = sanitizeText(
        kendalaTeknis || 'Tidak ada kendala teknis berarti.',
        FIELD_LIMITS.kendalaTeknisMax
      );
      const cleanDur = clampDuration(Number(durasiJam));
      const cleanFotoNama = sanitizeText(
        fotoDokumentasi ? fotoDokumentasiNama || 'dokumentasi-kerja.jpg' : '',
        FIELD_LIMITS.buktiSuratNamaMax
      );

      if (editingJournal) {
        batch.update(doc(db, 'jurnal_harian', editingJournal.id), {
          judulKegiatan: cleanJudul,
          deskripsiKegiatan: cleanDesc,
          kendalaTeknis: cleanKendala,
          kompetensiTerkait: cleanKomp,
          durasiJam: cleanDur,
          fotoDokumentasi,
          fotoDokumentasiNama: cleanFotoNama,
          statusGuru: 'menunggu',
          statusDudi:
            editingJournal.statusDudi === 'revisi' ? 'menunggu' : editingJournal.statusDudi,
          updatedAt: serverTimestamp(),
        });

        const notifId = makeSafeId('notif');
        batch.set(doc(db, 'notifikasi', notifId), {
          recipientId: editingJournal.guruEmail || editingJournal.guruId,
          senderId: firebaseUser.uid,
          senderName: activePlacement.siswaName,
          placementId: activePlacement.id,
          relatedType: 'jurnal_baru',
          relatedId: editingJournal.id,
          title: `Revisi Jurnal Dikirim Ulang · ${activePlacement.siswaName}`,
          message: `Siswa telah memperbaiki jurnal "${cleanJudul}". Siap direview kembali.`,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const journalId = makeSafeId('jur');
        batch.set(doc(db, 'jurnal_harian', journalId), {
          placementId: activePlacement.id,
          siswaId: activePlacement.siswaId,
          guruId: activePlacement.guruId,
          dudiId: activePlacement.dudiId,
          siswaEmail: activePlacement.siswaEmail || '',
          guruEmail: activePlacement.guruEmail || '',
          dudiEmail: activePlacement.dudiEmail || '',
          siswaName: activePlacement.siswaName,
          namaPerusahaan: activePlacement.namaPerusahaan,
          tanggal,
          judulKegiatan: cleanJudul,
          deskripsiKegiatan: cleanDesc,
          kendalaTeknis: cleanKendala,
          kompetensiTerkait: cleanKomp,
          durasiJam: cleanDur,
          fotoDokumentasi,
          fotoDokumentasiNama: cleanFotoNama,
          statusGuru: 'menunggu',
          statusDudi: 'menunggu',
          catatanRevisi: '',
          reviewerName: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const notifId = makeSafeId('notif');
        batch.set(doc(db, 'notifikasi', notifId), {
          recipientId: activePlacement.guruEmail || activePlacement.guruId,
          senderId: firebaseUser.uid,
          senderName: activePlacement.siswaName,
          placementId: activePlacement.id,
          relatedType: 'jurnal_baru',
          relatedId: journalId,
          title: `Jurnal Harian Baru · ${activePlacement.siswaName}`,
          message: `"${cleanJudul}" (${cleanDur} jam) menunggu review pembimbing.`,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setFormOpen(false);
      onNotifyToast(
        editingJournal
          ? 'Revisi jurnal berhasil dikirim ulang.'
          : 'Jurnal kegiatan harian berhasil disimpan.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'jurnal_harian');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewDecision = async (
    journal: JurnalHarian,
    decision: 'disetujui' | 'revisi',
    note: string
  ) => {
    if (!firebaseUser) return;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      const reviewerName =
        activeViewRole === 'dudi'
          ? placements.find((p) => p.id === journal.placementId)?.dudiName || 'Pembimbing DUDI'
          : userAccount?.displayName || 'Guru Pembimbing';

      const payload =
        activeViewRole === 'dudi'
          ? {
              statusDudi: decision,
              catatanRevisi:
                decision === 'revisi'
                  ? sanitizeText(note, FIELD_LIMITS.catatanRevisiMax)
                  : journal.catatanRevisi,
              reviewerName,
              updatedAt: serverTimestamp(),
            }
          : {
              statusGuru: decision,
              catatanRevisi:
                decision === 'revisi'
                  ? sanitizeText(note, FIELD_LIMITS.catatanRevisiMax)
                  : journal.catatanRevisi,
              reviewerName,
              updatedAt: serverTimestamp(),
            };

      batch.update(doc(db, 'jurnal_harian', journal.id), payload);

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
            ? sanitizeText(note, FIELD_LIMITS.notifMessageMax)
            : `Jurnal "${journal.judulKegiatan}" telah disetujui oleh ${reviewerName}.`,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (decision === 'revisi') {
        const notifGuruId = makeSafeId('notif');
        batch.set(doc(db, 'notifikasi', notifGuruId), {
          recipientId: journal.guruEmail || journal.guruId,
          senderId: firebaseUser.uid,
          senderName: reviewerName,
          placementId: journal.placementId,
          relatedType: 'jurnal_revisi',
          relatedId: journal.id,
          title: `Revisi Jurnal · ${journal.siswaName}`,
          message: `Jurnal "${journal.judulKegiatan}" ditandai perlu revisi: ${sanitizeText(
            note,
            250
          )}`,
          isRead: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setRevisiModalJournal(null);
      setRevisiNote('');
      onNotifyToast(
        decision === 'revisi'
          ? 'Jurnal ditandai Perlu Revisi & notifikasi otomatis terkirim ke siswa dan pembimbing.'
          : 'Jurnal harian disetujui.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jurnal_harian/${journal.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Jurnal Kegiatan Harian PKL
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Catatan aktivitas harian, capaian kompetensi, kendala teknis, serta foto dokumentasi kerja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeViewRole === 'siswa' && activePlacement && (
            <button
              type="button"
              onClick={openNewForm}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs sm:text-sm font-bold flex items-center gap-2 hover:bg-[#1E5BB8] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tulis Jurnal Baru
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit overflow-x-auto max-w-full no-scrollbar">
        {(['all', 'menunggu', 'revisi', 'disetujui'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              filterStatus === st
                ? 'bg-white text-[#0B2E59] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {st === 'all'
              ? 'Semua'
              : st === 'revisi'
              ? 'Perlu Revisi'
              : st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {visibleJournals.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Belum Ada Jurnal Harian</p>
          <p className="text-xs text-slate-500">
            Jurnal kegiatan harian yang dikirim siswa akan tampil di sini untuk direview.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleJournals.map((j) => {
            const needsRevision = j.statusGuru === 'revisi' || j.statusDudi === 'revisi';
            return (
              <article
                key={j.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,61,115,0.04)] hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {j.judulKegiatan}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {j.siswaName} · {j.namaPerusahaan} ·{' '}
                      <span className="font-mono-num tabular-nums">
                        {formatIndonesianDate(j.tanggal)} · {j.durasiJam} jam
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-bold shrink-0">
                    <span
                      className={
                        j.statusGuru === 'disetujui'
                          ? 'text-emerald-700'
                          : j.statusGuru === 'revisi'
                          ? 'text-amber-700'
                          : 'text-[#1E5BB8]'
                      }
                    >
                      Guru: {j.statusGuru === 'revisi' ? 'Perlu Revisi' : j.statusGuru}
                    </span>
                    <span className="text-slate-300">/</span>
                    <span
                      className={
                        j.statusDudi === 'disetujui'
                          ? 'text-emerald-700'
                          : j.statusDudi === 'revisi'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }
                    >
                      DUDI: {j.statusDudi === 'revisi' ? 'Perlu Revisi' : j.statusDudi}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#0F3D73] font-semibold">
                  <Award className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                  <span>Capaian Kompetensi: {j.kompetensiTerkait}</span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{j.deskripsiKegiatan}</p>

                {j.kendalaTeknis && (
                  <div className="rounded-xl bg-[#F4F7FB] border border-slate-200/80 p-3 text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Kendala Teknis &amp; Penanganan
                    </p>
                    <p className="leading-relaxed">{j.kendalaTeknis}</p>
                  </div>
                )}

                {j.fotoDokumentasi && (
                  <div className="flex items-center gap-3 pt-1">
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
                      className="group flex items-center gap-3 p-2 pr-3.5 rounded-xl border border-slate-200 bg-[#F4F7FB] hover:border-[#1E5BB8] transition-colors cursor-pointer"
                    >
                      <img
                        src={j.fotoDokumentasi}
                        alt={`Dokumentasi ${j.judulKegiatan}`}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="text-left">
                        <p className="text-xs font-bold text-[#0F3D73] group-hover:underline flex items-center gap-1">
                          <Camera className="w-3.5 h-3.5" />
                          Lihat Foto Dokumentasi Kerja
                        </p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {j.fotoDokumentasiNama || 'dokumentasi-kerja.jpg'}
                        </p>
                      </div>
                    </button>
                  </div>
                )}

                {needsRevision && j.catatanRevisi && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-1">
                    <p className="font-bold">Catatan Revisi ({j.reviewerName || 'Pembimbing'}):</p>
                    <p>{j.catatanRevisi}</p>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  {activeViewRole === 'siswa' &&
                    !(j.statusGuru === 'disetujui' && j.statusDudi === 'disetujui') && (
                      <button
                        type="button"
                        onClick={() => openEditRevision(j)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {needsRevision ? 'Perbaiki Jurnal' : 'Edit Jurnal'}
                      </button>
                    )}

                  {(activeViewRole === 'guru' || activeViewRole === 'dudi') && (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleReviewDecision(j, 'disetujui', '')}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Setujui
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setRevisiModalJournal(j);
                          setRevisiNote(j.catatanRevisi || '');
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-100 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Minta Revisi
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Student Journal Form Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingJournal ? 'Perbaiki Jurnal Harian' : 'Input Jurnal Kegiatan Harian'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudentJournal} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    disabled={Boolean(editingJournal)}
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durasi Kerja (Jam)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="16"
                    required
                    value={durasiJam}
                    onChange={(e) => setDurasiJam(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Program Keahlian / Jurusan
                  </label>
                  <select
                    value={selectedJurusanFilter}
                    onChange={(e) => handleJurusanFilterChange(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-[#F4F7FB] font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  >
                    <option value="ALL">Semua Jurusan SMK ({COMPETENCY_GROUPS.length - 1} Kompetensi Keahlian)</option>
                    {COMPETENCY_GROUPS.filter(
                      (g) => !g.group.startsWith('Capaian Umum Industri')
                    ).map((grp) => (
                      <option key={grp.group} value={grp.group}>
                        {grp.group}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Capaian Pembelajaran / Kompetensi yang Dikerjakan
                  </label>
                  <select
                    value={selectedCompetencyPreset}
                    onChange={(e) => setSelectedCompetencyPreset(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  >
                    {visibleCompetencyGroups.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.items.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="__custom__">Lainnya (Tulis kompetensi sendiri...)</option>
                  </select>
                  {selectedCompetencyPreset === '__custom__' && (
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={customKompetensi}
                      onChange={(e) => setCustomKompetensi(e.target.value)}
                      placeholder="Tuliskan capaian pembelajaran / kompetensi..."
                      className="mt-2 w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Aktivitas Harian
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={judulKegiatan}
                  onChange={(e) => setJudulKegiatan(e.target.value)}
                  placeholder="Contoh: Pemeliharaan Server & Backup Database"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uraian Aktivitas Harian &amp; Hasil Kerja
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={deskripsiKegiatan}
                  onChange={(e) => setDeskripsiKegiatan(e.target.value)}
                  placeholder="Jelaskan langkah kerja, tools yang digunakan, dan output pekerjaan hari ini..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kendala Teknis &amp; Cara Mengatasi
                </label>
                <textarea
                  rows={2}
                  value={kendalaTeknis}
                  onChange={(e) => setKendalaTeknis(e.target.value)}
                  placeholder="Tuliskan hambatan teknis di lapangan beserta solusinya (atau tulis tidak ada kendala)..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                />
              </div>

              {/* Work Documentation Photo Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Foto Dokumentasi Kerja (Opsional, Otomatis Dikompresi)
                </label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoPick}
                  className="hidden"
                />
                {!fotoDokumentasi ? (
                  <button
                    type="button"
                    disabled={processingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="w-full min-h-[84px] rounded-2xl border-2 border-dashed border-slate-300 bg-[#F4F7FB] hover:border-[#1E5BB8] hover:bg-blue-50/40 transition-colors p-3.5 flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#1E5BB8] shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-slate-800">
                        {processingPhoto
                          ? 'Mengompresi foto...'
                          : 'Ambil / Unggah Foto Dokumentasi Kerja'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Dokumentasi aktivitas atau hasil kerja di lokasi PKL
                      </p>
                    </div>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {fotoDokumentasiNama || 'dokumentasi-kerja.jpg'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFotoDokumentasi('');
                          setFotoDokumentasiNama('');
                        }}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                    <img
                      src={fotoDokumentasi}
                      alt="Pratinjau Dokumentasi Kerja"
                      className="w-full max-h-44 object-cover rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                )}
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || processingPhoto}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingJournal ? 'Kirim Revisi' : 'Simpan Jurnal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supervisor Revision Feedback Modal */}
      {revisiModalJournal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-base font-bold text-slate-900">
              Kirim Permintaan Revisi Jurnal
            </h3>
            <p className="text-xs text-slate-600">
              {revisiModalJournal.siswaName} · {revisiModalJournal.judulKegiatan}
            </p>
            <textarea
              rows={3}
              required
              value={revisiNote}
              onChange={(e) => setRevisiNote(e.target.value)}
              placeholder="Tuliskan arahan perbaikan jurnal agar siswa menerima notifikasi otomatis..."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevisiModalJournal(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || !revisiNote.trim()}
                onClick={() =>
                  handleReviewDecision(revisiModalJournal, 'revisi', revisiNote.trim())
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Mengirim...' : 'Kirim Revisi & Notifikasi'}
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
