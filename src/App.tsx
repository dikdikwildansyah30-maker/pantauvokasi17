import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  UserCheck,
  Users,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { LoginScreen } from './components/LoginScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { ChatPanel } from './components/ChatPanel';
import { DashboardView } from './components/views/DashboardView';
import { SiswaBimbinganView } from './components/views/SiswaBimbinganView';
import { AbsensiView } from './components/views/AbsensiView';
import { JurnalView } from './components/views/JurnalView';
import { KunjunganView } from './components/views/KunjunganView';
import { PenilaianView } from './components/views/PenilaianView';
import { LaporanView } from './components/views/LaporanView';
import { ProfilPembimbingView } from './components/views/ProfilPembimbingView';
import { ActiveViewRole, MenuKey } from './types/pkl';

interface NavItem {
  key: MenuKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_MENU_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', shortLabel: 'Beranda', icon: LayoutDashboard },
  { key: 'siswa', label: 'Daftar Siswa Bimbingan', shortLabel: 'Siswa', icon: Users },
  { key: 'absensi', label: 'Monitoring Absensi', shortLabel: 'Absensi', icon: CalendarCheck },
  { key: 'jurnal', label: 'Review Jurnal Harian', shortLabel: 'Jurnal', icon: BookOpen },
  { key: 'kunjungan', label: 'Catatan Kunjungan', shortLabel: 'Kunjungan', icon: ClipboardList },
  { key: 'penilaian', label: 'Penilaian PKL', shortLabel: 'Nilai', icon: Award },
  { key: 'laporan', label: 'Rekap & Sertifikat', shortLabel: 'Rekap', icon: FileBarChart2 },
  { key: 'chat', label: 'Chat Internal', shortLabel: 'Chat', icon: MessageSquare },
  { key: 'profil', label: 'Profil & Pembimbing', shortLabel: 'Profil', icon: UserCheck },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function WorkspaceShell() {
  const {
    firebaseUser,
    authLoading,
    userAccount,
    activeViewRole,
    switchPortalRole,
    isAdminUser,
    notifikasiList,
    logout,
    needsProfileSetup,
  } = useAuth();

  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [notifOpen, setNotifOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#0F3D73] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Memuat PantauVokasi...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginScreen />;
  }

  const unreadNotifs = notifikasiList.filter((n) => !n.isRead).length;
  const displayName = userAccount?.displayName || firebaseUser.displayName || 'Pengguna';

  // Mobile bottom navigation tabs (5 concise thumb-zone items)
  const mobileBottomKeys: MenuKey[] =
    activeViewRole === 'siswa'
      ? ['dashboard', 'absensi', 'jurnal', 'chat', 'profil']
      : activeViewRole === 'dudi'
      ? ['dashboard', 'absensi', 'jurnal', 'penilaian', 'profil']
      : ['dashboard', 'siswa', 'jurnal', 'chat', 'profil'];

  const mobileTabs = ALL_MENU_ITEMS.filter((item) =>
    mobileBottomKeys.includes(item.key)
  );

  // Sidebar items tailored to each dedicated role workspace
  const visibleMenuItems =
    activeViewRole === 'dudi'
      ? ALL_MENU_ITEMS.filter((i) =>
          ['dashboard', 'siswa', 'absensi', 'jurnal', 'penilaian', 'laporan', 'chat', 'profil'].includes(i.key)
        )
      : activeViewRole === 'siswa'
      ? ALL_MENU_ITEMS.filter((i) =>
          ['dashboard', 'absensi', 'jurnal', 'kunjungan', 'penilaian', 'laporan', 'chat', 'profil'].includes(
            i.key
          )
        )
      : ALL_MENU_ITEMS;

  const portalRoleLabel =
    activeViewRole === 'siswa'
      ? 'Dasbor Siswa PKL'
      : activeViewRole === 'dudi'
      ? 'Dasbor Pembimbing DUDI'
      : 'Dasbor Guru Pembimbing';

  const activeMenuTitle =
    visibleMenuItems.find((item) => item.key === activeMenu)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      {needsProfileSetup && <OnboardingModal />}

      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <BrandLogo compact showTagline={false} />
            <div className="hidden md:flex items-center gap-2 text-xs border-l border-slate-200 pl-4 min-w-0">
              <span className="font-semibold text-[#0F3D73] whitespace-nowrap">
                {portalRoleLabel}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 truncate">{activeMenuTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifikasi"
              className="relative min-w-[44px] min-h-[44px] rounded-xl border border-slate-200/90 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] px-3 sm:px-4 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-68 shrink-0 border-r border-slate-200/80 bg-white p-4 justify-between no-print">
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => setActiveMenu('profil')}
              className="w-full p-3 rounded-2xl bg-[#F4F7FB] border border-slate-200/70 hover:border-slate-300 flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0F3D73] text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(displayName)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
                <p className="text-xs font-medium text-[#1E5BB8] truncate">{portalRoleLabel}</p>
              </div>
            </button>

            <nav className="space-y-1">
              {visibleMenuItems.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveMenu(item.key)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all text-left cursor-pointer ${
                      active
                        ? 'bg-[#0F3D73] text-white shadow-sm shadow-[#0F3D73]/20'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 px-1">
              {isAdminUser ? 'Pratinjau Portal Peran' : 'Portal Ruang Kerja'}
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
              {(['guru', 'siswa', 'dudi'] as ActiveViewRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    void switchPortalRole(r);
                    setActiveMenu('dashboard');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg capitalize transition-all cursor-pointer ${
                    activeViewRole === r
                      ? 'bg-white text-[#0F3D73] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r === 'dudi' ? 'DUDI' : r}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 space-y-5">
          {/* Mobile/Tablet Role Portal Indicator & Switcher */}
          <div className="lg:hidden bg-white border border-slate-200/90 rounded-2xl p-2.5 flex items-center justify-between gap-2 no-print shadow-2xs">
            <span className="text-xs font-bold text-[#0F3D73] pl-2 truncate">
              {portalRoleLabel}
            </span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-xl shrink-0">
              {(['guru', 'siswa', 'dudi'] as ActiveViewRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    void switchPortalRole(r);
                    setActiveMenu('dashboard');
                  }}
                  className={`px-2.5 py-1.5 min-h-[34px] text-xs font-bold rounded-lg capitalize cursor-pointer ${
                    activeViewRole === r
                      ? 'bg-white text-[#0F3D73] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {r === 'dudi' ? 'DUDI' : r}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Quick Menu Strip on Mobile/Tablet for full menu access */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 no-print">
            {visibleMenuItems.map((item) => {
              const active = activeMenu === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveMenu(item.key)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F3D73] text-white border-[#0F3D73] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {activeMenu === 'dashboard' && (
            <DashboardView onNavigate={setActiveMenu} onNotifyToast={showToast} />
          )}
          {activeMenu === 'siswa' && (
            <SiswaBimbinganView onNavigate={setActiveMenu} onNotifyToast={showToast} />
          )}
          {activeMenu === 'absensi' && <AbsensiView onNotifyToast={showToast} />}
          {activeMenu === 'jurnal' && <JurnalView onNotifyToast={showToast} />}
          {activeMenu === 'kunjungan' && <KunjunganView onNotifyToast={showToast} />}
          {activeMenu === 'penilaian' && <PenilaianView onNotifyToast={showToast} />}
          {activeMenu === 'laporan' && <LaporanView onNotifyToast={showToast} />}
          {activeMenu === 'chat' && <ChatPanel />}
          {activeMenu === 'profil' && (
            <ProfilPembimbingView onNavigate={setActiveMenu} onNotifyToast={showToast} />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 no-print pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-14 items-center">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveMenu(item.key)}
                className={`relative h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  active ? 'text-[#0F3D73]' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {active && (
                  <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#0F3D73]" />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight truncate max-w-[64px]">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifikasiList}
        onNavigate={setActiveMenu}
      />

      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 bg-[#0B2E59] text-white px-4 py-3.5 rounded-2xl shadow-xl border border-white/10 text-xs sm:text-sm font-medium">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
