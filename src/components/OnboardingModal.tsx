import React, { useState } from 'react';
import { UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { JURUSAN_SMK_LIST } from '../lib/competencies';

export function OnboardingModal() {
  const {
    firebaseUser,
    userAccount,
    activeViewRole,
    saveInitialProfile,
    dismissProfileSetup,
  } = useAuth();

  const [displayName, setDisplayName] = useState(
    userAccount?.displayName || firebaseUser?.displayName || ''
  );
  const [nisn, setNisn] = useState('');
  const [nip, setNip] = useState('');
  const [kelas, setKelas] = useState('XII RPL 1');
  const [jurusan, setJurusan] = useState('Rekayasa Perangkat Lunak');
  const [noHp, setNoHp] = useState('');
  const [perusahaan, setPerusahaan] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [alamat, setAlamat] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await saveInitialProfile({
        role: activeViewRole,
        displayName,
        extra: {
          nisn,
          nip,
          kelas,
          jurusan,
          noHp,
          perusahaan,
          jabatan,
          alamat,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D73] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Lengkapi Profil{' '}
                {activeViewRole === 'siswa'
                  ? 'Siswa PKL'
                  : activeViewRole === 'dudi'
                  ? 'Pembimbing DUDI'
                  : 'Guru Pembimbing'}
              </h2>
              <p className="text-xs text-slate-600">
                Data profil disimpan terpisah dari tabel autentikasi utama.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissProfileSetup}
            aria-label="Isi nanti"
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
              placeholder="Nama lengkap sesuai data sekolah/industri"
            />
          </div>

          {activeViewRole === 'siswa' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
                <input
                  type="text"
                  required
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                  placeholder="0061234567"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
                <input
                  type="text"
                  required
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                  placeholder="XII RPL 1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kompetensi Keahlian
                </label>
                <input
                  type="text"
                  required
                  list="onboarding-jurusan-options"
                  value={jurusan}
                  onChange={(e) => setJurusan(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                />
              </div>
            </div>
          )}

          {activeViewRole === 'guru' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIP</label>
                <input
                  type="text"
                  required
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                  placeholder="198501012010011001"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jurusan Binaan
                </label>
                <input
                  type="text"
                  required
                  list="onboarding-jurusan-options"
                  value={jurusan}
                  onChange={(e) => setJurusan(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                />
              </div>
            </div>
          )}
          <datalist id="onboarding-jurusan-options">
            {JURUSAN_SMK_LIST.map((j) => (
              <option key={j} value={j} />
            ))}
          </datalist>

          {activeViewRole === 'dudi' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Perusahaan / DUDI
                </label>
                <input
                  type="text"
                  required
                  value={perusahaan}
                  onChange={(e) => setPerusahaan(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  required
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Perusahaan
                </label>
                <input
                  type="text"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor HP / WhatsApp
            </label>
            <input
              type="tel"
              required
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]"
              placeholder="081234567890"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={dismissProfileSetup}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Isi Nanti
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0F3D73] text-white text-sm font-semibold hover:bg-[#1E5BB8] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan Profil...' : 'Simpan & Lanjutkan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
