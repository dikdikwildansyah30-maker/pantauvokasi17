import React, { useState } from 'react';
import { ClipboardList, MapPin, Plus, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  FIELD_LIMITS,
  formatIndonesianDate,
  getTodayDateString,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { StudentCondition, VisitMethod } from '../../types/pkl';

interface KunjunganViewProps {
  onNotifyToast: (msg: string) => void;
}

export function KunjunganView({ onNotifyToast }: KunjunganViewProps) {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    placements,
    kunjunganList,
    selectedPlacementId,
  } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [placementId, setPlacementId] = useState(
    selectedPlacementId || placements[0]?.id || ''
  );
  const [tanggalKunjungan, setTanggalKunjungan] = useState(getTodayDateString());
  const [metode, setMetode] = useState<VisitMethod>('kunjungan_langsung');
  const [kondisiSiswa, setKondisiSiswa] = useState<StudentCondition>('baik');
  const [temuanLapangan, setTemuanLapangan] = useState('');
  const [tindakLanjut, setTindakLanjut] = useState('');

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const visibleVisits =
    activeViewRole === 'siswa' && activePlacement
      ? kunjunganList.filter((k) => k.placementId === activePlacement.id)
      : kunjunganList;

  const handleOpenModal = () => {
    setPlacementId(selectedPlacementId || placements[0]?.id || '');
    setTanggalKunjungan(getTodayDateString());
    setMetode('kunjungan_langsung');
    setKondisiSiswa('baik');
    setTemuanLapangan('');
    setTindakLanjut('');
    setModalOpen(true);
  };

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const targetPlacement = placements.find((p) => p.id === placementId);
    if (!targetPlacement) return;

    setSaving(true);
    const visitId = makeSafeId('kunj');
    try {
      await setDoc(doc(db, 'kunjungan_lapangan', visitId), {
        placementId: targetPlacement.id,
        siswaId: targetPlacement.siswaId,
        guruId: targetPlacement.guruId,
        dudiId: targetPlacement.dudiId,
        siswaEmail: targetPlacement.siswaEmail || '',
        guruEmail: targetPlacement.guruEmail || '',
        dudiEmail: targetPlacement.dudiEmail || '',
        siswaName: targetPlacement.siswaName,
        guruName: sanitizeText(
          userAccount?.displayName || targetPlacement.guruName,
          FIELD_LIMITS.displayNameMax
        ),
        namaPerusahaan: targetPlacement.namaPerusahaan,
        tanggalKunjungan,
        metode,
        kondisiSiswa,
        temuanLapangan: sanitizeText(temuanLapangan, FIELD_LIMITS.temuanMax),
        tindakLanjut: sanitizeText(tindakLanjut, FIELD_LIMITS.tindakLanjutMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setModalOpen(false);
      onNotifyToast('Catatan kunjungan lapangan berhasil disimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `kunjungan_lapangan/${visitId}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Catatan Kunjungan &amp; Monitoring Lapangan
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Dokumentasi supervisi guru pembimbing di lokasi industri maupun monitoring daring.
          </p>
        </div>

        {activeViewRole === 'guru' && placements.length > 0 && (
          <button
            type="button"
            onClick={handleOpenModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#1E5BB8] shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Kunjungan Baru
          </button>
        )}
      </div>

      {visibleVisits.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            Belum Ada Catatan Kunjungan
          </p>
          <p className="text-xs text-slate-500">
            Guru pembimbing dapat mencatat hasil kunjungan atau koordinasi berkala dengan mitra DUDI.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleVisits.map((v) => (
            <article
              key={v.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-[0_1px_3px_rgba(15,61,115,0.04)] hover:border-slate-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#1E5BB8] shrink-0" />
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {v.namaPerusahaan}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Siswa: <span className="font-semibold text-slate-700">{v.siswaName}</span> ·{' '}
                    <span className="font-mono-num">
                      {formatIndonesianDate(v.tanggalKunjungan)}
                    </span>{' '}
                    · {v.metode === 'kunjungan_langsung' ? 'Kunjungan Langsung' : 'Monitoring Daring'}
                  </p>
                </div>

                <span
                  className={`text-xs font-bold shrink-0 ${
                    v.kondisiSiswa === 'sangat_baik'
                      ? 'text-emerald-700'
                      : v.kondisiSiswa === 'baik'
                      ? 'text-[#1E5BB8]'
                      : 'text-amber-700'
                  }`}
                >
                  {v.kondisiSiswa === 'sangat_baik'
                    ? 'Kondisi Sangat Baik'
                    : v.kondisiSiswa === 'baik'
                    ? 'Kondisi Baik'
                    : 'Perlu Perhatian'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2 text-sm text-slate-700">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Temuan Lapangan</p>
                  <p className="leading-relaxed mt-0.5">{v.temuanLapangan}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Tindak Lanjut</p>
                  <p className="leading-relaxed mt-0.5">{v.tindakLanjut}</p>
                </div>
                <p className="text-xs text-slate-500 pt-1">Dicatat oleh {v.guruName}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Catat Kunjungan / Monitoring Lapangan
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVisit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Siswa &amp; Lokasi PKL
                </label>
                <select
                  required
                  value={placementId}
                  onChange={(e) => setPlacementId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {placements.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.siswaName} — {p.namaPerusahaan}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Kunjungan
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalKunjungan}
                    onChange={(e) => setTanggalKunjungan(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Metode Monitoring
                  </label>
                  <select
                    value={metode}
                    onChange={(e) => setMetode(e.target.value as VisitMethod)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="kunjungan_langsung">Kunjungan Langsung</option>
                    <option value="monitoring_daring">Monitoring Daring</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi &amp; Adaptasi Siswa
                </label>
                <select
                  value={kondisiSiswa}
                  onChange={(e) => setKondisiSiswa(e.target.value as StudentCondition)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="sangat_baik">Sangat Baik</option>
                  <option value="baik">Baik</option>
                  <option value="perlu_perhatian">Perlu Perhatian</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Temuan Lapangan
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={temuanLapangan}
                  onChange={(e) => setTemuanLapangan(e.target.value)}
                  placeholder="Ringkasan performa kerja, kedisiplinan, dan masukan pembimbing DUDI..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tindak Lanjut
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  value={tindakLanjut}
                  onChange={(e) => setTindakLanjut(e.target.value)}
                  placeholder="Rencana evaluasi atau pendampingan berikutnya..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Catatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
