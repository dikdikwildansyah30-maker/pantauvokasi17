import React, { useState } from 'react';
import { Building2, Database, MessageSquare, Plus, Search, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { JURUSAN_SMK_LIST } from '../../lib/competencies';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { seedSamplePklData } from '../../lib/seedData';
import {
  FIELD_LIMITS,
  formatIndonesianDate,
  getTodayDateString,
  makeSafeId,
  sanitizeText,
} from '../../lib/validation';
import { MenuKey, PlacementStatus } from '../../types/pkl';

const SAMPLE_PLACEMENT_IDS = [
  'pkl_rpl_01',
  'pkl_tkj_02',
  'pkl_dkv_03',
  'pkl_akl_04',
  'pkl_tkr_05',
  'pkl_mplb_06',
];

interface SiswaBimbinganViewProps {
  onNavigate: (menu: MenuKey) => void;
  onNotifyToast: (msg: string) => void;
}

export function SiswaBimbinganView({
  onNavigate,
  onNotifyToast,
}: SiswaBimbinganViewProps) {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    isAdminUser,
    placements,
    setSelectedPlacementId,
  } = useAuth();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlacementStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);

  const hasMissingSamples = SAMPLE_PLACEMENT_IDS.some(
    (id) => !placements.some((p) => p.id === id)
  );

  const [siswaName, setSiswaName] = useState('');
  const [siswaKelas, setSiswaKelas] = useState('XII RPL 1');
  const [siswaJurusan, setSiswaJurusan] = useState('Rekayasa Perangkat Lunak');
  const [siswaIdInput, setSiswaIdInput] = useState('');
  const [siswaEmailInput, setSiswaEmailInput] = useState('');
  const [guruNoHp, setGuruNoHp] = useState('');
  const [dudiName, setDudiName] = useState('');
  const [dudiJabatan, setDudiJabatan] = useState('');
  const [dudiNoHp, setDudiNoHp] = useState('');
  const [dudiEmailInput, setDudiEmailInput] = useState('');
  const [namaPerusahaan, setNamaPerusahaan] = useState('');
  const [alamatPerusahaan, setAlamatPerusahaan] = useState('');
  const [tanggalMulai, setTanggalMulai] = useState(getTodayDateString());
  const [tanggalSelesai, setTanggalSelesai] = useState('2027-03-31');

  const filtered = placements.filter((p) => {
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.siswaName.toLowerCase().includes(q) ||
      p.namaPerusahaan.toLowerCase().includes(q) ||
      p.siswaKelas.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const handleCreatePlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    const placementId = makeSafeId('pkl');
    const cleanSiswaId =
      siswaIdInput.trim().replace(/[^a-zA-Z0-9_-]/g, '') || makeSafeId('siswa');
    const cleanDudiId = makeSafeId('dudi');

    try {
      await setDoc(doc(db, 'penempatan_pkl', placementId), {
        siswaId: cleanSiswaId,
        guruId: firebaseUser.uid,
        dudiId: cleanDudiId,
        siswaEmail: sanitizeText(siswaEmailInput.toLowerCase(), 150),
        guruEmail: sanitizeText((firebaseUser.email || '').toLowerCase(), 150),
        dudiEmail: sanitizeText(dudiEmailInput.toLowerCase(), 150),
        siswaName: sanitizeText(siswaName, FIELD_LIMITS.displayNameMax),
        siswaKelas: sanitizeText(siswaKelas, FIELD_LIMITS.kelasMax),
        siswaJurusan: sanitizeText(siswaJurusan, FIELD_LIMITS.jurusanMax),
        guruName: sanitizeText(
          userAccount?.displayName || firebaseUser.displayName || 'Guru Pembimbing',
          FIELD_LIMITS.displayNameMax
        ),
        guruNoHp: sanitizeText(guruNoHp || '', FIELD_LIMITS.noHpMax),
        dudiName: sanitizeText(dudiName, FIELD_LIMITS.displayNameMax),
        dudiJabatan: sanitizeText(dudiJabatan || 'Instruktur Industri', FIELD_LIMITS.jabatanMax),
        dudiNoHp: sanitizeText(dudiNoHp || '', FIELD_LIMITS.noHpMax),
        namaPerusahaan: sanitizeText(namaPerusahaan, FIELD_LIMITS.companyMax),
        alamatPerusahaan: sanitizeText(alamatPerusahaan, FIELD_LIMITS.addressMax),
        tanggalMulai,
        tanggalSelesai,
        status: 'aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setModalOpen(false);
      setSiswaName('');
      setSiswaIdInput('');
      setSiswaEmailInput('');
      setGuruNoHp('');
      setDudiName('');
      setDudiJabatan('');
      setDudiNoHp('');
      setDudiEmailInput('');
      setNamaPerusahaan('');
      setAlamatPerusahaan('');
      onNotifyToast('Penempatan PKL baru berhasil disimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `penempatan_pkl/${placementId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: PlacementStatus) => {
    try {
      await updateDoc(doc(db, 'penempatan_pkl', id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onNotifyToast(`Status penempatan diperbarui menjadi ${nextStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `penempatan_pkl/${id}`);
    }
  };

  const handleLoadSampleStudents = async () => {
    if (!firebaseUser) return;
    setSeedingSamples(true);
    try {
      const added = await seedSamplePklData(
        firebaseUser.uid,
        userAccount?.displayName || firebaseUser.displayName || 'Guru Pembimbing',
        firebaseUser.email || '',
        placements.map((p) => p.id)
      );
      onNotifyToast(
        added > 0
          ? `${added} contoh siswa PKL berhasil ditambahkan.`
          : 'Semua contoh siswa PKL sudah tersedia.'
      );
    } finally {
      setSeedingSamples(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Daftar Siswa Bimbingan &amp; Penempatan PKL
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Relasi antara profil Siswa, Guru Pembimbing, dan Pembimbing Industri (DUDI).
          </p>
        </div>
        {(activeViewRole === 'guru' || isAdminUser) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasMissingSamples && (
              <button
                type="button"
                onClick={handleLoadSampleStudents}
                disabled={seedingSamples}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-[#0F3D73] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-50/70 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Database className="w-4 h-4" />
                {seedingSamples ? 'Memuat...' : 'Muat Contoh Siswa'}
              </button>
            )}
            {activeViewRole === 'guru' && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#1E5BB8] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Penempatan PKL
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, kelas, atau perusahaan..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200/90 bg-white text-sm shadow-[0_1px_2px_rgba(15,61,115,0.03)] focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl overflow-x-auto no-scrollbar">
          {(['all', 'aktif', 'selesai', 'ditunda'] as const).map((st) => (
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

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center text-sm text-slate-500 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          Tidak ada siswa bimbingan yang sesuai dengan pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-[0_1px_3px_rgba(15,61,115,0.04)] hover:border-slate-300 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {p.siswaName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {p.siswaKelas} · {p.siswaJurusan}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold capitalize shrink-0 ${
                      p.status === 'aktif'
                        ? 'text-emerald-700'
                        : p.status === 'selesai'
                        ? 'text-[#0F3D73]'
                        : 'text-amber-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#1E5BB8] shrink-0" />
                    {p.namaPerusahaan}
                  </p>
                  <p>Pembimbing Industri: {p.dudiName}</p>
                  <p>Pembimbing Sekolah: {p.guruName}</p>
                  <p className="font-mono-num text-slate-500 tabular-nums">
                    Periode: {formatIndonesianDate(p.tanggalMulai)} –{' '}
                    {formatIndonesianDate(p.tanggalSelesai)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlacementId(p.id);
                    onNavigate('chat');
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#0F3D73] hover:bg-blue-50/70 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat Internal
                </button>

                {activeViewRole === 'guru' && (
                  <select
                    aria-label="Ubah status penempatan"
                    value={p.status}
                    onChange={(e) =>
                      handleStatusChange(p.id, e.target.value as PlacementStatus)
                    }
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="ditunda">Ditunda</option>
                    <option value="selesai">Selesai</option>
                  </select>
                )}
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
                Tambah Penempatan PKL
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlacement} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={siswaName}
                  onChange={(e) => setSiswaName(e.target.value)}
                  placeholder="Contoh: Ahmad Fauzan"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas
                  </label>
                  <input
                    type="text"
                    required
                    value={siswaKelas}
                    onChange={(e) => setSiswaKelas(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ID Akun Siswa (Opsional)
                  </label>
                  <input
                    type="text"
                    value={siswaIdInput}
                    onChange={(e) => setSiswaIdInput(e.target.value)}
                    placeholder="Auto jika kosong"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Google Siswa (untuk sinkronisasi login Siswa)
                </label>
                <input
                  type="email"
                  value={siswaEmailInput}
                  onChange={(e) => setSiswaEmailInput(e.target.value)}
                  placeholder="nama.siswa@siswa.smk.belajar.id atau gmail"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kompetensi Keahlian
                </label>
                <input
                  type="text"
                  required
                  list="smk-jurusan-options"
                  value={siswaJurusan}
                  onChange={(e) => setSiswaJurusan(e.target.value)}
                  placeholder="Pilih atau ketik kompetensi keahlian..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <datalist id="smk-jurusan-options">
                  {JURUSAN_SMK_LIST.map((j) => (
                    <option key={j} value={j} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Perusahaan / DUDI
                  </label>
                  <input
                    type="text"
                    required
                    value={namaPerusahaan}
                    onChange={(e) => setNamaPerusahaan(e.target.value)}
                    placeholder="PT Inovasi Karya"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pembimbing DUDI
                  </label>
                  <input
                    type="text"
                    required
                    value={dudiName}
                    onChange={(e) => setDudiName(e.target.value)}
                    placeholder="Bapak Hendra Wijaya"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan Instruktur DUDI
                  </label>
                  <input
                    type="text"
                    value={dudiJabatan}
                    onChange={(e) => setDudiJabatan(e.target.value)}
                    placeholder="Contoh: Supervisor Lapangan"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp Instruktur DUDI
                  </label>
                  <input
                    type="tel"
                    value={dudiNoHp}
                    onChange={(e) => setDudiNoHp(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Google Pembimbing DUDI
                  </label>
                  <input
                    type="email"
                    value={dudiEmailInput}
                    onChange={(e) => setDudiEmailInput(e.target.value)}
                    placeholder="pembimbing@perusahaan.co.id"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp Guru Pembimbing
                  </label>
                  <input
                    type="tel"
                    value={guruNoHp}
                    onChange={(e) => setGuruNoHp(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Perusahaan
                </label>
                <input
                  type="text"
                  required
                  value={alamatPerusahaan}
                  onChange={(e) => setAlamatPerusahaan(e.target.value)}
                  placeholder="Jl. Merdeka No. 12, Bandung"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalSelesai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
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
                  {saving ? 'Menyimpan...' : 'Simpan Penempatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
