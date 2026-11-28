import { useState } from 'react';
import {
  BookOpenCheck,
  Building2,
  Check,
  GraduationCap,
  LogIn,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ActiveViewRole } from '../types/pkl';
import { BrandLogo } from './BrandLogo';

const ROLE_OPTIONS: {
  role: ActiveViewRole;
  title: string;
  subtitle: string;
  icon: typeof Smartphone;
}[] = [
  {
    role: 'siswa',
    title: 'Siswa PKL',
    subtitle: 'Absen pagi/sore, jurnal harian, notifikasi revisi & chat guru',
    icon: Smartphone,
  },
  {
    role: 'guru',
    title: 'Guru Pembimbing',
    subtitle: 'Kelola siswa, review jurnal, kunjungan lapangan, nilai & rekap',
    icon: GraduationCap,
  },
  {
    role: 'dudi',
    title: 'Pembimbing Industri (DUDI)',
    subtitle: 'Verifikasi absensi 1-ketukan, setujui jurnal & nilai industri',
    icon: Building2,
  },
];

export function LoginScreen() {
  const { signInWithGoogle } = useAuth();
  const [selectedRole, setSelectedRole] = useState<ActiveViewRole>('guru');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedMeta =
    ROLE_OPTIONS.find((item) => item.role === selectedRole) || ROLE_OPTIONS[1];

  const handleLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithGoogle(selectedRole);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const rawMessage = err instanceof Error ? err.message : String(err);

      if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        setErrorMsg(
          `Domain (${host}) belum terdaftar di Firebase Authentication. Tambahkan "${host}" pada Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          'Pop-up login Google diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Jendela login Google ditutup sebelum selesai.');
      } else {
        setErrorMsg(
          rawMessage || 'Gagal masuk dengan akun Google. Pastikan pop-up browser diizinkan.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between">
      <header className="w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <BrandLogo compact showTagline={false} />
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Sistem Monitoring PKL &amp; Prakerin
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <section className="lg:col-span-7 bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 flex flex-col justify-between space-y-8 shadow-[0_2px_12px_rgba(11,46,89,0.04)] relative overflow-hidden">
            <div className="space-y-6 relative">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-24 h-24 rounded-2xl border border-slate-200/90 bg-white shadow-xs p-1.5 shrink-0 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/image_5be3b8f6_0eef75da.jpg"
                    alt="Logo PantauVokasi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                    <span className="text-[#0B2E59]">Pantau</span>
                    <span className="text-[#0D9488]">Vokasi</span>
                  </h1>
                  <p className="text-sm sm:text-base font-semibold text-[#1E5BB8]">
                    Sinergi, Pantau Akurat, Vokasi Hebat
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-slate-900 leading-snug max-w-2xl">
                  Platform terpadu monitoring PKL dengan dasbor tersendiri untuk setiap peran.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  Pilih peran Anda saat masuk menggunakan akun Google. Siswa, Guru Pembimbing, dan Pembimbing Industri (DUDI) memiliki ruang kerja masing-masing namun tetap terhubung dalam satu basis data Penempatan PKL yang sama.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-100">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0F3D73] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900">Dasbor Siswa</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Ringan mobile-first untuk absen pagi/sore, jurnal harian, dan revisi cepat.
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900">Dasbor DUDI</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sangat ringkas untuk pembimbing industri sibuk: verifikasi cukup 1 ketukan.
                </p>
              </div>
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E5BB8] flex items-center justify-center">
                  <BookOpenCheck className="w-5 h-5" />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900">Dasbor Guru</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kendali penuh bimbingan, kunjungan lapangan, nilai akhir, dan laporan rekap.
                </p>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 bg-gradient-to-br from-[#0B2E59] via-[#0F3D73] to-[#124B8C] text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_14px_34px_rgba(11,46,89,0.22)]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-teal-200" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold leading-snug">
                  Masuk ke Ruang Kerja PKL
                </h2>
                <p className="text-xs text-blue-100/90 mt-0.5">
                  1. Pilih peran portal · 2. Login dengan Google
                </p>
              </div>
            </div>

            <div className="space-y-2.5" role="radiogroup" aria-label="Pilih Peran Masuk">
              {ROLE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = selectedRole === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedRole(item.role)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all duration-150 flex items-start gap-3.5 min-h-[72px] cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 border-white shadow-md'
                        : 'bg-white/8 text-white border-white/15 hover:bg-white/14'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        active ? 'bg-blue-50 text-[#0F3D73]' : 'bg-white/10 text-blue-100'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold leading-snug">
                          {item.title}
                        </p>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs leading-relaxed mt-1 ${
                          active ? 'text-slate-600' : 'text-blue-100/85'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-1">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-500/20 border border-red-300/40 text-xs text-white leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                onClick={handleLogin}
                disabled={loading}
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-white text-[#0B2E59] font-display font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm hover:bg-blue-50 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {loading
                    ? 'Menghubungkan Akun...'
                    : `Masuk Google sebagai ${selectedMeta.title}`}
                </span>
              </button>

              <p className="text-[11px] text-blue-100/80 leading-relaxed text-center">
                Ketiga peran terhubung otomatis melalui basis data Penempatan PKL secara real-time.
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200/80 bg-white">
        PantauVokasi · Sinergi, Pantau Akurat, Vokasi Hebat
      </footer>
    </div>
  );
}
