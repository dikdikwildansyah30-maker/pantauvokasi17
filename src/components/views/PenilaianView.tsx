import React, { useState } from 'react';
import { Award, Lock, Plus, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  clampScore,
  FIELD_LIMITS,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { PenilaianPkl } from '../../types/pkl';

interface PenilaianViewProps {
  onNotifyToast: (msg: string) => void;
}

export function PenilaianView({ onNotifyToast }: PenilaianViewProps) {
  const {
    userAccount,
    activeViewRole,
    isAdminUser,
    placements,
    penilaianList,
    selectedPlacementId,
  } = useAuth();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingScore, setEditingScore] = useState<PenilaianPkl | null>(null);
  const [placementId, setPlacementId] = useState(
    selectedPlacementId || placements[0]?.id || ''
  );
  const [disiplin, setDisiplin] = useState('88');
  const [kompetensiTeknis, setKompetensiTeknis] = useState('86');
  const [kerjaSama, setKerjaSama] = useState('90');
  const [inisiatif, setInisiatif] = useState('85');
  const [catatanEvaluasi, setCatatanEvaluasi] = useState('');
  const [status, setStatus] = useState<'draft' | 'final'>('draft');
  const [saving, setSaving] = useState(false);

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const visibleScores =
    activeViewRole === 'siswa' && activePlacement
      ? penilaianList.filter((s) => s.placementId === activePlacement.id)
      : penilaianList;

  const computedFinal = Math.round(
    (clampScore(Number(disiplin)) +
      clampScore(Number(kompetensiTeknis)) +
      clampScore(Number(kerjaSama)) +
      clampScore(Number(inisiatif))) /
      4
  );

  const openNewScore = () => {
    setEditingScore(null);
    setPlacementId(selectedPlacementId || placements[0]?.id || '');
    setDisiplin('88');
    setKompetensiTeknis('86');
    setKerjaSama('90');
    setInisiatif('85');
    setCatatanEvaluasi('');
    setStatus('draft');
    setModalOpen(true);
  };

  const openEditScore = (score: PenilaianPkl) => {
    setEditingScore(score);
    setPlacementId(score.placementId);
    setDisiplin(String(score.disiplin));
    setKompetensiTeknis(String(score.kompetensiTeknis));
    setKerjaSama(String(score.kerjaSama));
    setInisiatif(String(score.inisiatif));
    setCatatanEvaluasi(score.catatanEvaluasi);
    setStatus(score.status);
    setModalOpen(true);
  };

  const handleSaveScore = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = placements.find((p) => p.id === placementId);
    if (!target) return;
    setSaving(true);

    const d = clampScore(Number(disiplin));
    const k = clampScore(Number(kompetensiTeknis));
    const ks = clampScore(Number(kerjaSama));
    const i = clampScore(Number(inisiatif));
    const finalVal = Math.round((d + k + ks + i) / 4);
    const cleanNote = sanitizeText(catatanEvaluasi, FIELD_LIMITS.catatanEvaluasiMax);

    try {
      if (editingScore) {
        await updateDoc(doc(db, 'penilaian_pkl', editingScore.id), {
          disiplin: d,
          kompetensiTeknis: k,
          kerjaSama: ks,
          inisiatif: i,
          nilaiAkhir: finalVal,
          catatanEvaluasi: cleanNote,
          status,
          updatedAt: serverTimestamp(),
        });
      } else {
        const penilaiRole = activeViewRole === 'dudi' ? 'dudi' : 'guru';
        const penilaiName =
          penilaiRole === 'dudi'
            ? target.dudiName
            : userAccount?.displayName || target.guruName;

        const scoreId = makeSafeId('nilai');
        await setDoc(doc(db, 'penilaian_pkl', scoreId), {
          placementId: target.id,
          siswaId: target.siswaId,
          guruId: target.guruId,
          dudiId: target.dudiId,
          siswaEmail: target.siswaEmail || '',
          guruEmail: target.guruEmail || '',
          dudiEmail: target.dudiEmail || '',
          siswaName: target.siswaName,
          namaPerusahaan: target.namaPerusahaan,
          penilaiRole,
          penilaiName: sanitizeText(penilaiName, FIELD_LIMITS.displayNameMax),
          disiplin: d,
          kompetensiTeknis: k,
          kerjaSama: ks,
          inisiatif: i,
          nilaiAkhir: finalVal,
          catatanEvaluasi: cleanNote,
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setModalOpen(false);
      onNotifyToast(
        status === 'final'
          ? 'Nilai PKL berhasil difinalisasi.'
          : 'Draf nilai PKL berhasil disimpan.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'penilaian_pkl');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Penilaian Kompetensi PKL
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Evaluasi gabungan dari Guru Pembimbing dan Pembimbing Industri (DUDI).
          </p>
        </div>

        {(activeViewRole === 'guru' || activeViewRole === 'dudi') && placements.length > 0 && (
          <button
            type="button"
            onClick={openNewScore}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#1E5BB8] shrink-0 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Input Penilaian PKL
          </button>
        )}
      </div>

      {visibleScores.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <Award className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Belum Ada Nilai PKL</p>
          <p className="text-xs text-slate-500">
            Guru pembimbing dan pembimbing industri dapat menginput penilaian disiplin, teknis, kerja sama, dan inisiatif.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleScores.map((s) => {
            const canEdit =
              (activeViewRole === 'guru' || activeViewRole === 'dudi') &&
              (s.status !== 'final' || isAdminUser);
            const metricItems = [
              { label: 'Disiplin', val: s.disiplin },
              { label: 'Teknis', val: s.kompetensiTeknis },
              { label: 'Kerja Sama', val: s.kerjaSama },
              { label: 'Inisiatif', val: s.inisiatif },
            ];
            return (
              <article
                key={s.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {s.siswaName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.namaPerusahaan} · Penilai:{' '}
                      <span className="font-semibold text-slate-700">
                        {s.penilaiName} ({s.penilaiRole === 'dudi' ? 'DUDI' : 'Guru'})
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-display text-2xl font-extrabold text-[#0F3D73] font-mono-num leading-none">
                      {s.nilaiAkhir}
                    </span>
                    <span className="block text-[11px] font-semibold text-slate-500 mt-1">
                      {s.status === 'final' ? 'Final' : 'Draft'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                  {metricItems.map((m) => (
                    <div key={m.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">{m.label}</span>
                        <span className="font-bold text-slate-900 font-mono-num">{m.val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0F3D73] to-[#0D9488]"
                          style={{ width: `${Math.min(100, Math.max(0, m.val))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {s.catatanEvaluasi && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {s.catatanEvaluasi}
                  </p>
                )}

                {canEdit ? (
                  <button
                    type="button"
                    onClick={() => openEditScore(s)}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0F3D73] hover:bg-blue-50 hover:border-blue-200 cursor-pointer transition-colors"
                  >
                    Perbarui Nilai
                  </button>
                ) : s.status === 'final' ? (
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> Nilai telah difinalisasi
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingScore ? 'Perbarui Penilaian PKL' : 'Input Penilaian PKL'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveScore} className="space-y-4">
              {!editingScore && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pilih Siswa PKL
                  </label>
                  <select
                    required
                    value={placementId}
                    onChange={(e) => setPlacementId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  >
                    {placements.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.siswaName} — {p.namaPerusahaan}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Disiplin &amp; Etika (0–100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={disiplin}
                    onChange={(e) => setDisiplin(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kompetensi Teknis (0–100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={kompetensiTeknis}
                    onChange={(e) => setKompetensiTeknis(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kerja Sama Tim (0–100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={kerjaSama}
                    onChange={(e) => setKerjaSama(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Inisiatif (0–100)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={inisiatif}
                    onChange={(e) => setInisiatif(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F3D73]">
                  Rata-rata Nilai Akhir
                </span>
                <span className="font-display text-xl font-extrabold text-[#0F3D73] font-mono-num">
                  {computedFinal}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Evaluasi
                </label>
                <textarea
                  rows={3}
                  value={catatanEvaluasi}
                  onChange={(e) => setCatatanEvaluasi(e.target.value)}
                  placeholder="Komentar singkat mengenai capaian kompetensi siswa..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Penilaian
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'draft' | 'final')}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="draft">Draft (Masih Bisa Diedit)</option>
                  <option value="final">Final (Dikunci)</option>
                </select>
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
                  {saving ? 'Menyimpan...' : 'Simpan Nilai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
