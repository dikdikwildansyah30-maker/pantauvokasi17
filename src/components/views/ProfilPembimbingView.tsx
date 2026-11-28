import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Building2,
  Check,
  CheckSquare,
  Copy,
  Edit3,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Printer,
  Search,
  ShieldCheck,
  Square,
  UserCheck,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { JURUSAN_SMK_LIST } from '../../lib/competencies';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  FIELD_LIMITS,
  formatIndonesianDate,
  sanitizeText,
} from '../../lib/validation';
import { MenuKey } from '../../types/pkl';

type RuleCategory =
  | 'all'
  | 'kehadiran'
  | 'etika'
  | 'k3lh'
  | 'jurnal'
  | 'sanksi';

interface TataTertibSection {
  id: string;
  number: string;
  category: Exclude<RuleCategory, 'all'>;
  categoryLabel: string;
  title: string;
  summary: string;
  points: string[];
}

const TATA_TERTIB_SECTIONS: TataTertibSection[] = [
  {
    id: 'tt_kehadiran',
    number: '01',
    category: 'kehadiran',
    categoryLabel: 'Kehadiran & Presensi',
    title: 'Jam Kerja, Disiplin Kehadiran & Presensi Harian',
    summary:
      'Siswa wajib mengikuti jadwal masuk, istirahat, dan jam pulang yang berlaku di perusahaan/instansi DUDI tempat PKL.',
    points: [
      'Hadir di lokasi PKL minimal 15 menit sebelum jam kerja dimulai dan melakukan Check-In melalui menu Presensi Harian disertai swafoto dan titik koordinat GPS.',
      'Melakukan Check-Out saat jam kerja berakhir beserta swafoto kepulangan sebagai bukti penyelesaian aktivitas harian.',
      'Apabila berhalangan hadir karena sakit atau izin mendesak, wajib melapor ke Instruktur Industri dan Guru Pembimbing sebelum jam masuk serta mengunggah surat izin/keterangan dokter melalui form Izin/Sakit.',
      'Ketidakhadiran tanpa keterangan (Alpha) lebih dari 3 hari berturut-turut akan ditindaklanjuti melalui pemanggilan orang tua dan evaluasi penempatan.',
    ],
  },
  {
    id: 'tt_etika',
    number: '02',
    category: 'etika',
    categoryLabel: 'Etika & Penampilan',
    title: 'Tata Berpakaian, Etika Komunikasi & Kerahasiaan Industri',
    summary:
      'Siswa merepresentasikan nama baik sekolah dan wajib menjaga sikap profesional di lingkungan kerja.',
    points: [
      'Mengenakan seragam praktik sekolah, wearpack, atau pakaian kerja rapi sesuai ketentuan industri, bersepatu tertutup, serta menjaga kerapian diri.',
      'Menerapkan budaya kerja 5R (Ringkas, Rapi, Resik, Rawat, Rajin) dan bersikap sopan kepada pimpinan, instruktur, karyawan, maupun pelanggan.',
      'Dilarang menggunakan telepon genggam untuk keperluan pribadi, media sosial, atau bermain gim selama jam kerja efektif kecuali untuk pengisian presensi/jurnal atas izin instruktur.',
      'Menjaga kerahasiaan seluruh data pelanggan, kode sumber, formula produksi, dokumen keuangan, maupun aset internal perusahaan dari pihak luar.',
    ],
  },
  {
    id: 'tt_k3lh',
    number: '03',
    category: 'k3lh',
    categoryLabel: 'Keselamatan Kerja (K3LH)',
    title: 'Prosedur Keselamatan, Kesehatan Kerja & Penggunaan Alat',
    summary:
      'Keselamatan di bengkel, laboratorium, studio, lapangan, maupun ruang perkantoran adalah prioritas utama.',
    points: [
      'Wajib mengenakan Alat Pelindung Diri (APD) sesuai kompetensi keahlian seperti helm proyek, safety shoes, sarung tangan, masker, jas laboratorium, atau kacamata pelindung.',
      'Mengoperasikan mesin, perangkat listrik, instrumen laboratorium, maupun kendaraan hanya setelah memperoleh instruksi dan pendampingan dari Instruktur Industri.',
      'Segera melaporkan kepada Instruktur Industri apabila menemukan kerusakan alat, kebocoran bahan, korsleting listrik, atau potensi bahaya kerja.',
      'Dilarang meninggalkan area kerja atau membawa perlengkapan/inventaris DUDI keluar lokasi tanpa surat izin resmi.',
    ],
  },
  {
    id: 'tt_jurnal',
    number: '04',
    category: 'jurnal',
    categoryLabel: 'Jurnal & Penilaian',
    title: 'Kewajiban Jurnal Kegiatan, Monitoring & Kriteria Kelulusan',
    summary:
      'Setiap aktivitas kerja harian wajib terdokumentasi sebagai dasar verifikasi kompetensi oleh Guru dan DUDI.',
    points: [
      'Mengisi Jurnal Kegiatan Harian setiap hari kerja lengkap dengan pilihan Capaian Pembelajaran/Kompetensi, uraian aktivitas, kendala teknis & penanganannya, serta foto dokumentasi kerja.',
      'Memastikan seluruh jurnal yang berstatus Perlu Revisi segera diperbaiki maksimal 2x24 jam setelah catatan pembimbing diterima.',
      'Mengikuti kegiatan monitoring/kunjungan lapangan oleh Guru Pembimbing serta menjaga nilai kedisiplinan, kompetensi teknis, kerja sama tim, dan inisiatif.',
      'Syarat penerbitan sertifikat dan nilai akhir PKL adalah persentase kehadiran minimal 90%, kelengkapan jurnal harian terverifikasi, serta evaluasi akhir dari Guru dan DUDI.',
    ],
  },
  {
    id: 'tt_sanksi',
    number: '05',
    category: 'sanksi',
    categoryLabel: 'Sanksi Pelanggaran',
    title: 'Tahapan Pembinaan & Sanksi Pelanggaran Tata Tertib',
    summary:
      'Pelanggaran terhadap tata tertib sekolah maupun peraturan perusahaan diproses secara bertingkat dan tercatat.',
    points: [
      'Pelanggaran ringan (terlambat berulang, lupa presensi, atribut tidak lengkap): teguran lisan dari Instruktur Industri dan catatan pembinaan Guru Pembimbing.',
      'Pelanggaran sedang (alpha tanpa keterangan, lalai mengisi jurnal mingguan, pelanggaran SOP kerja): surat peringatan tertulis dan koordinasi sekolah dengan orang tua/wali.',
      'Pelanggaran berat (tindakan asusila, pencurian, perusakan aset industri, membocorkan rahasia perusahaan, atau membahayakan keselamatan kerja): penarikan siswa dari lokasi DUDI dan sanksi akademik sekolah.',
    ],
  },
];

const READINESS_CHECKLIST = [
  'Menyimpan nomor WhatsApp aktif Guru Pembimbing Sekolah dan Instruktur Industri.',
  'Mengetahui alamat lengkap DUDI, jadwal jam kerja, dan standar seragam/APD yang berlaku.',
  'Memahami kewajiban Check-In & Check-Out harian dengan swafoto dan koordinat GPS.',
  'Siap mengisi Jurnal Kegiatan Harian beserta dokumentasi kerja dan capaian kompetensi setiap hari.',
  'Berkomitmen menjaga etika kerja, kerahasiaan data industri, dan keselamatan kerja (K3LH).',
];

function formatWhatsAppUrl(phone?: string): string | null {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  if (digits.length < 8) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
    ? digits
    : `62${digits}`;
  return `https://wa.me/${normalized}`;
}

function formatTelUrl(phone?: string): string | null {
  const cleaned = (phone || '').replace(/[^0-9+]/g, '');
  if (cleaned.length < 6) return null;
  return `tel:${cleaned}`;
}

interface ProfilPembimbingViewProps {
  onNavigate: (menu: MenuKey) => void;
  onNotifyToast: (msg: string) => void;
}

export function ProfilPembimbingView({
  onNavigate,
  onNotifyToast,
}: ProfilPembimbingViewProps) {
  const {
    firebaseUser,
    userAccount,
    siswaProfile,
    guruProfile,
    dudiProfile,
    activeViewRole,
    isAdminUser,
    placements,
    selectedPlacementId,
    setSelectedPlacementId,
    saveInitialProfile,
  } = useAuth();

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const [ruleCategory, setRuleCategory] = useState<RuleCategory>('all');
  const [ruleSearch, setRuleSearch] = useState('');

  // Checklist state persisted in localStorage per user
  const checklistStorageKey = `pv_tata_tertib_checks_${firebaseUser?.uid || 'guest'}`;
  const [checkedItems, setCheckedItems] = useState<number[]>(() => {
    try {
      const raw = window.localStorage.getItem(checklistStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(checklistStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCheckedItems(parsed);
          return;
        }
      }
      setCheckedItems([]);
    } catch {
      setCheckedItems([]);
    }
  }, [checklistStorageKey]);

  const toggleChecklistItem = (index: number) => {
    setCheckedItems((prev) => {
      const next = prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index];
      try {
        window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Edit Personal Profile Modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profName, setProfName] = useState('');
  const [profNoHp, setProfNoHp] = useState('');
  const [profNisn, setProfNisn] = useState('');
  const [profKelas, setProfKelas] = useState('');
  const [profJurusan, setProfJurusan] = useState('');
  const [profNip, setProfNip] = useState('');
  const [profJabatan, setProfJabatan] = useState('');
  const [profPerusahaan, setProfPerusahaan] = useState('');
  const [profBidangUsaha, setProfBidangUsaha] = useState('');
  const [profAlamat, setProfAlamat] = useState('');

  const openProfileEditor = () => {
    setProfName(
      (activeViewRole === 'siswa'
        ? siswaProfile?.namaLengkap
        : activeViewRole === 'guru'
        ? guruProfile?.namaLengkap
        : dudiProfile?.namaPembimbing) ||
        userAccount?.displayName ||
        firebaseUser?.displayName ||
        ''
    );
    setProfNoHp(
      (activeViewRole === 'siswa'
        ? siswaProfile?.noHp
        : activeViewRole === 'guru'
        ? guruProfile?.noHp
        : dudiProfile?.noHp) || ''
    );
    setProfNisn(siswaProfile?.nisn || '');
    setProfKelas(siswaProfile?.kelas || activePlacement?.siswaKelas || 'XII RPL 1');
    setProfJurusan(
      (activeViewRole === 'siswa'
        ? siswaProfile?.kompetensiKeahlian
        : guruProfile?.jurusanBinaan) ||
        activePlacement?.siswaJurusan ||
        'Rekayasa Perangkat Lunak'
    );
    setProfNip(guruProfile?.nip || '');
    setProfJabatan(dudiProfile?.jabatan || activePlacement?.dudiJabatan || '');
    setProfPerusahaan(
      dudiProfile?.namaPerusahaan || activePlacement?.namaPerusahaan || ''
    );
    setProfBidangUsaha(dudiProfile?.bidangUsaha || 'Teknologi & Industri');
    setProfAlamat(
      dudiProfile?.alamatPerusahaan || activePlacement?.alamatPerusahaan || ''
    );
    setProfileModalOpen(true);
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await saveInitialProfile({
        role: activeViewRole,
        displayName: profName,
        extra: {
          noHp: profNoHp,
          nisn: profNisn,
          kelas: profKelas,
          jurusan: profJurusan,
          nip: profNip,
          jabatan: profJabatan,
          perusahaan: profPerusahaan,
          bidangUsaha: profBidangUsaha,
          alamat: profAlamat,
        },
      });
      setProfileModalOpen(false);
      onNotifyToast('Profil dan kontak pribadi berhasil diperbarui.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Edit Placement Supervisor Contacts Modal (Guru / DUDI / Admin)
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [savingContacts, setSavingContacts] = useState(false);
  const [editGuruNoHp, setEditGuruNoHp] = useState('');
  const [editDudiName, setEditDudiName] = useState('');
  const [editDudiJabatan, setEditDudiJabatan] = useState('');
  const [editDudiNoHp, setEditDudiNoHp] = useState('');
  const [editDudiEmail, setEditDudiEmail] = useState('');
  const [editNamaPerusahaan, setEditNamaPerusahaan] = useState('');
  const [editAlamatPerusahaan, setEditAlamatPerusahaan] = useState('');

  const canEditPlacementContacts =
    Boolean(activePlacement) &&
    activePlacement!.status !== 'selesai' &&
    (activeViewRole === 'guru' || activeViewRole === 'dudi' || isAdminUser);

  const openContactEditor = () => {
    if (!activePlacement) return;
    setEditGuruNoHp(activePlacement.guruNoHp || guruProfile?.noHp || '');
    setEditDudiName(activePlacement.dudiName || '');
    setEditDudiJabatan(activePlacement.dudiJabatan || 'Instruktur Industri');
    setEditDudiNoHp(activePlacement.dudiNoHp || '');
    setEditDudiEmail(activePlacement.dudiEmail || '');
    setEditNamaPerusahaan(activePlacement.namaPerusahaan || '');
    setEditAlamatPerusahaan(activePlacement.alamatPerusahaan || '');
    setContactModalOpen(true);
  };

  const handleSavePlacementContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlacement) return;
    setSavingContacts(true);
    try {
      const placementRef = doc(db, 'penempatan_pkl', activePlacement.id);
      if (activeViewRole === 'dudi' && !isAdminUser) {
        await updateDoc(placementRef, {
          dudiJabatan: sanitizeText(editDudiJabatan, FIELD_LIMITS.jabatanMax),
          dudiNoHp: sanitizeText(editDudiNoHp, FIELD_LIMITS.noHpMax),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(placementRef, {
          guruNoHp: sanitizeText(editGuruNoHp, FIELD_LIMITS.noHpMax),
          dudiName: sanitizeText(editDudiName, FIELD_LIMITS.displayNameMax),
          dudiJabatan: sanitizeText(editDudiJabatan, FIELD_LIMITS.jabatanMax),
          dudiNoHp: sanitizeText(editDudiNoHp, FIELD_LIMITS.noHpMax),
          dudiEmail: sanitizeText(editDudiEmail.toLowerCase(), 150),
          namaPerusahaan: sanitizeText(editNamaPerusahaan, FIELD_LIMITS.companyMax),
          alamatPerusahaan: sanitizeText(editAlamatPerusahaan, FIELD_LIMITS.addressMax),
          updatedAt: serverTimestamp(),
        });
      }
      setContactModalOpen(false);
      onNotifyToast('Informasi kontak pembimbing berhasil diperbarui.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `penempatan_pkl/${activePlacement.id}`);
    } finally {
      setSavingContacts(false);
    }
  };

  const handleCopyText = async (value: string, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      onNotifyToast(`${label} disalin: ${value}`);
    } catch {
      onNotifyToast(`Salin manual: ${value}`);
    }
  };

  const guruDisplayPhone =
    activePlacement?.guruNoHp ||
    (activeViewRole === 'guru' ? guruProfile?.noHp : '') ||
    '';
  const dudiDisplayPhone =
    activePlacement?.dudiNoHp ||
    (activeViewRole === 'dudi' ? dudiProfile?.noHp : '') ||
    '';

  const guruWaUrl = formatWhatsAppUrl(guruDisplayPhone);
  const guruTelUrl = formatTelUrl(guruDisplayPhone);
  const dudiWaUrl = formatWhatsAppUrl(dudiDisplayPhone);
  const dudiTelUrl = formatTelUrl(dudiDisplayPhone);

  const filteredRules = TATA_TERTIB_SECTIONS.filter((sec) => {
    const matchCategory = ruleCategory === 'all' || sec.category === ruleCategory;
    const q = ruleSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      sec.title.toLowerCase().includes(q) ||
      sec.summary.toLowerCase().includes(q) ||
      sec.points.some((pt) => pt.toLowerCase().includes(q));
    return matchCategory && matchSearch;
  });

  const currentProfileName =
    (activeViewRole === 'siswa'
      ? siswaProfile?.namaLengkap
      : activeViewRole === 'guru'
      ? guruProfile?.namaLengkap
      : dudiProfile?.namaPembimbing) ||
    userAccount?.displayName ||
    firebaseUser?.displayName ||
    'Pengguna PantauVokasi';

  const currentProfilePhone =
    (activeViewRole === 'siswa'
      ? siswaProfile?.noHp
      : activeViewRole === 'guru'
      ? guruProfile?.noHp
      : dudiProfile?.noHp) || 'Belum diisi';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Profil, Kontak Pembimbing &amp; Tata Tertib PKL
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Akses cepat kontak Guru Pembimbing Sekolah, Instruktur Industri (DUDI), profil pribadi, dan pedoman tata tertib PKL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {placements.length > 1 && (
            <select
              value={activePlacement?.id || ''}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              aria-label="Pilih Penempatan Siswa"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-800 max-w-[260px]"
            >
              {placements.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.siswaName} — {p.namaPerusahaan}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-2 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Cetak Panduan
          </button>
        </div>
      </div>

      {/* Section 1: Supervisor Contact Directory */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Kontak Pembimbing Sekolah &amp; Instruktur Industri
            </h3>
            {activePlacement && (
              <p className="text-xs text-slate-500">
                Penempatan aktif: {activePlacement.siswaName} · {activePlacement.siswaKelas} ·{' '}
                {activePlacement.siswaJurusan}
              </p>
            )}
          </div>
          {canEditPlacementContacts && (
            <button
              type="button"
              onClick={openContactEditor}
              className="no-print min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-[#0F3D73] text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer w-fit"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Perbarui Kontak Pembimbing
            </button>
          )}
        </div>

        {!activePlacement ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 text-center space-y-2 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
            <UserCheck className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              Data Penempatan PKL Belum Tersedia
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Setelah guru pembimbing menautkan penempatan PKL, informasi kontak guru pembimbing sekolah dan instruktur industri akan tampil otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* Guru Pembimbing Sekolah Card */}
            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#0F3D73] text-white flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E5BB8]">
                        Guru Pembimbing Sekolah
                      </p>
                      <h4 className="font-display text-base font-bold text-slate-900 truncate">
                        {activePlacement.guruName}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">Program Keahlian Binaan</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {activePlacement.siswaJurusan}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Telepon / WhatsApp
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num tabular-nums font-bold text-slate-900">
                        {guruDisplayPhone || 'Belum dicantumkan'}
                      </span>
                      {guruDisplayPhone && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(guruDisplayPhone, 'Nomor Guru Pembimbing')
                          }
                          aria-label="Salin nomor guru pembimbing"
                          className="no-print p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      Email Sekolah
                    </span>
                    <span className="font-medium text-slate-700 truncate max-w-[220px]">
                      {activePlacement.guruEmail || 'Belum dicantumkan'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 no-print">
                {guruWaUrl && (
                  <a
                    href={guruWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-800 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
                {guruTelUrl && (
                  <a
                    href={guruTelUrl}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Telepon
                  </a>
                )}
                {activePlacement.guruEmail && (
                  <a
                    href={`mailto:${activePlacement.guruEmail}`}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat Internal
                </button>
              </div>
            </article>

            {/* Instruktur Industri / DUDI Card */}
            <article className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0D9488]">
                        Instruktur Industri / DUDI
                      </p>
                      <h4 className="font-display text-base font-bold text-slate-900 truncate">
                        {activePlacement.dudiName}
                      </h4>
                      <p className="text-xs text-slate-500 truncate">
                        {activePlacement.dudiJabatan || 'Pembimbing Lapangan'} ·{' '}
                        {activePlacement.namaPerusahaan}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs sm:text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Alamat DUDI
                    </span>
                    <span className="font-medium text-slate-800 text-right">
                      {activePlacement.alamatPerusahaan}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">Periode PKL</span>
                    <span className="font-mono-num tabular-nums font-semibold text-slate-800">
                      {formatIndonesianDate(activePlacement.tanggalMulai)} –{' '}
                      {formatIndonesianDate(activePlacement.tanggalSelesai)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Telepon / WhatsApp
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num tabular-nums font-bold text-slate-900">
                        {dudiDisplayPhone || 'Belum dicantumkan'}
                      </span>
                      {dudiDisplayPhone && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(dudiDisplayPhone, 'Nomor Instruktur Industri')
                          }
                          aria-label="Salin nomor instruktur industri"
                          className="no-print p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      Email Industri
                    </span>
                    <span className="font-medium text-slate-700 truncate max-w-[220px]">
                      {activePlacement.dudiEmail || 'Belum dicantumkan'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 no-print">
                {dudiWaUrl && (
                  <a
                    href={dudiWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-800 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
                {dudiTelUrl && (
                  <a
                    href={dudiTelUrl}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Telepon
                  </a>
                )}
                {activePlacement.dudiEmail && (
                  <a
                    href={`mailto:${activePlacement.dudiEmail}`}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat Internal
                </button>
              </div>
            </article>
          </div>
        )}
      </section>

      {/* Section 2: Current User Profile Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,61,115,0.04)] no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#F4F7FB] border border-slate-200 text-[#0F3D73] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Profil Akun Saya ({activeViewRole === 'siswa' ? 'Siswa PKL' : activeViewRole === 'dudi' ? 'Pembimbing DUDI' : 'Guru Pembimbing'})
              </h3>
              <p className="text-xs text-slate-500">
                {userAccount?.email || firebaseUser?.email || '-'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openProfileEditor}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] cursor-pointer w-fit"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Profil Saya
          </button>
        </div>

        <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div>
            <p className="text-slate-500 text-xs">Nama Lengkap</p>
            <p className="font-bold text-slate-900 mt-0.5">{currentProfileName}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs">No. HP / WhatsApp</p>
            <p className="font-mono-num tabular-nums font-semibold text-slate-900 mt-0.5">
              {currentProfilePhone}
            </p>
          </div>
          {activeViewRole === 'siswa' && (
            <>
              <div>
                <p className="text-slate-500 text-xs">NISN &amp; Kelas</p>
                <p className="font-mono-num tabular-nums font-semibold text-slate-900 mt-0.5">
                  {siswaProfile?.nisn || '-'} · {siswaProfile?.kelas || activePlacement?.siswaKelas || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-xs">Kompetensi Keahlian</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {siswaProfile?.kompetensiKeahlian || activePlacement?.siswaJurusan || '-'}
                </p>
              </div>
            </>
          )}
          {activeViewRole === 'guru' && (
            <>
              <div>
                <p className="text-slate-500 text-xs">NIP</p>
                <p className="font-mono-num tabular-nums font-semibold text-slate-900 mt-0.5">
                  {guruProfile?.nip || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-xs">Jurusan Binaan</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {guruProfile?.jurusanBinaan || 'Lintas Kompetensi Keahlian'}
                </p>
              </div>
            </>
          )}
          {activeViewRole === 'dudi' && (
            <>
              <div>
                <p className="text-slate-500 text-xs">Jabatan &amp; Perusahaan</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {dudiProfile?.jabatan || '-'} · {dudiProfile?.namaPerusahaan || activePlacement?.namaPerusahaan || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-xs">Alamat Industri</p>
                <p className="font-medium text-slate-800 mt-0.5 truncate">
                  {dudiProfile?.alamatPerusahaan || activePlacement?.alamatPerusahaan || '-'}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Section 3: Panduan & Tata Tertib PKL */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpenCheck className="w-5 h-5 text-[#0D9488]" />
              Panduan &amp; Tata Tertib Praktik Kerja Lapangan (PKL)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Pedoman resmi kedisiplinan, keselamatan kerja (K3LH), etika industri, serta alur pelaporan harian siswa SMK.
            </p>
          </div>

          <div className="relative w-full md:w-72 no-print">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={ruleSearch}
              onChange={(e) => setRuleSearch(e.target.value)}
              placeholder="Cari aturan atau prosedur PKL..."
              className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5BB8]/30 focus:border-[#1E5BB8]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit overflow-x-auto max-w-full no-scrollbar no-print">
          {(
            [
              { id: 'all', label: 'Semua Pedoman' },
              { id: 'kehadiran', label: 'Kehadiran & Presensi' },
              { id: 'etika', label: 'Etika & Penampilan' },
              { id: 'k3lh', label: 'Keselamatan K3LH' },
              { id: 'jurnal', label: 'Jurnal & Penilaian' },
              { id: 'sanksi', label: 'Sanksi' },
            ] as { id: RuleCategory; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRuleCategory(tab.id)}
              className={`px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                ruleCategory === tab.id
                  ? 'bg-white text-[#0B2E59] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredRules.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 text-center space-y-1.5">
            <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              Pasal Tata Tertib Tidak Ditemukan
            </p>
            <p className="text-xs text-slate-500">
              Ubah kata kunci pencarian atau pilih kategori Semua Pedoman.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredRules.map((sec) => (
              <article
                key={sec.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-[0_1px_3px_rgba(15,61,115,0.04)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#0D9488]">
                      {sec.categoryLabel}
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      {sec.number}. {sec.title}
                    </h4>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {sec.summary}
                </p>
                <ul className="pt-2 border-t border-slate-100 space-y-2 text-xs sm:text-sm text-slate-700">
                  {sec.points.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="font-mono-num tabular-nums text-xs font-bold text-[#1E5BB8] mt-0.5 shrink-0">
                        {sec.number}.{idx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}

        {/* Interactive Student Readiness & Commitment Checklist */}
        <article className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#0F3D73] shrink-0" />
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">
                  Daftar Periksa Kesiapan &amp; Komitmen Pelaksanaan PKL
                </h4>
                <p className="text-xs text-slate-500">
                  Tandai setiap poin setelah membaca tata tertib dan menyimpan kontak pembimbing.
                </p>
              </div>
            </div>
            <span className="font-mono-num tabular-nums text-xs font-bold text-[#0F3D73] shrink-0">
              {checkedItems.length} / {READINESS_CHECKLIST.length} selesai
            </span>
          </div>

          <div className="space-y-2">
            {READINESS_CHECKLIST.map((item, idx) => {
              const checked = checkedItems.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleChecklistItem(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                    checked
                      ? 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                      : 'bg-[#F4F7FB] border-slate-200/80 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <span className="text-xs sm:text-sm leading-relaxed">{item}</span>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      {/* Edit Personal Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Perbarui Profil Saya
              </h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMyProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor HP / WhatsApp Aktif
                </label>
                <input
                  type="tel"
                  required
                  minLength={6}
                  value={profNoHp}
                  onChange={(e) => setProfNoHp(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {activeViewRole === 'siswa' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NISN
                    </label>
                    <input
                      type="text"
                      required
                      value={profNisn}
                      onChange={(e) => setProfNisn(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kelas
                    </label>
                    <input
                      type="text"
                      required
                      value={profKelas}
                      onChange={(e) => setProfKelas(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kompetensi Keahlian
                    </label>
                    <input
                      type="text"
                      required
                      list="profil-jurusan-options"
                      value={profJurusan}
                      onChange={(e) => setProfJurusan(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              )}

              {activeViewRole === 'guru' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NIP
                    </label>
                    <input
                      type="text"
                      required
                      value={profNip}
                      onChange={(e) => setProfNip(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jurusan Binaan
                    </label>
                    <input
                      type="text"
                      required
                      list="profil-jurusan-options"
                      value={profJurusan}
                      onChange={(e) => setProfJurusan(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              )}

              {activeViewRole === 'dudi' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Jabatan
                      </label>
                      <input
                        type="text"
                        required
                        value={profJabatan}
                        onChange={(e) => setProfJabatan(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Perusahaan / DUDI
                      </label>
                      <input
                        type="text"
                        required
                        value={profPerusahaan}
                        onChange={(e) => setProfPerusahaan(e.target.value)}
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
                      value={profAlamat}
                      onChange={(e) => setProfAlamat(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              )}

              <datalist id="profil-jurusan-options">
                {JURUSAN_SMK_LIST.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Placement Supervisor Contacts Modal */}
      {contactModalOpen && activePlacement && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Perbarui Kontak Pembimbing
                </h3>
                <p className="text-xs text-slate-500">
                  {activePlacement.siswaName} · {activePlacement.namaPerusahaan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlacementContacts} className="space-y-3.5">
              {(activeViewRole === 'guru' || isAdminUser) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp Guru Pembimbing Sekolah
                  </label>
                  <input
                    type="tel"
                    value={editGuruNoHp}
                    onChange={(e) => setEditGuruNoHp(e.target.value)}
                    placeholder="0812-2345-6701"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}

              {(activeViewRole === 'guru' || isAdminUser) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Instruktur Industri (DUDI)
                    </label>
                    <input
                      type="text"
                      required
                      value={editDudiName}
                      onChange={(e) => setEditDudiName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Instruktur DUDI
                    </label>
                    <input
                      type="email"
                      value={editDudiEmail}
                      onChange={(e) => setEditDudiEmail(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jabatan Instruktur DUDI
                  </label>
                  <input
                    type="text"
                    value={editDudiJabatan}
                    onChange={(e) => setEditDudiJabatan(e.target.value)}
                    placeholder="Supervisor Lapangan"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp Instruktur DUDI
                  </label>
                  <input
                    type="tel"
                    value={editDudiNoHp}
                    onChange={(e) => setEditDudiNoHp(e.target.value)}
                    placeholder="0813-9400-1122"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {(activeViewRole === 'guru' || isAdminUser) && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Perusahaan / DUDI
                    </label>
                    <input
                      type="text"
                      required
                      value={editNamaPerusahaan}
                      onChange={(e) => setEditNamaPerusahaan(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Alamat Lengkap Perusahaan
                    </label>
                    <input
                      type="text"
                      required
                      value={editAlamatPerusahaan}
                      onChange={(e) => setEditAlamatPerusahaan(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingContacts}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingContacts ? 'Menyimpan...' : 'Simpan Kontak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
