import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  or,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AbsensiRecord,
  ActiveViewRole,
  ChatMessage,
  DudiProfile,
  GuruProfile,
  JurnalHarian,
  KunjunganLapangan,
  NotifikasiItem,
  PenempatanPkl,
  PenilaianPkl,
  SiswaProfile,
  UserAccount,
} from '../types/pkl';

const ADMIN_EMAIL = 'dikdikwildansyah30@guru.smk.belajar.id';
const ROLE_STORAGE_KEY = 'pv_selected_role';

function readStoredRole(): ActiveViewRole | null {
  try {
    const val = window.sessionStorage.getItem(ROLE_STORAGE_KEY);
    if (val === 'siswa' || val === 'guru' || val === 'dudi') return val;
  } catch {
    // ignore storage access issues
  }
  return null;
}

function writeStoredRole(role: ActiveViewRole | null) {
  try {
    if (role) {
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, role);
    } else {
      window.sessionStorage.removeItem(ROLE_STORAGE_KEY);
    }
  } catch {
    // ignore storage access issues
  }
}

interface AuthContextValue {
  firebaseUser: User | null;
  authLoading: boolean;
  userAccount: UserAccount | null;
  siswaProfile: SiswaProfile | null;
  guruProfile: GuruProfile | null;
  dudiProfile: DudiProfile | null;
  activeViewRole: ActiveViewRole;
  setActiveViewRole: (role: ActiveViewRole) => void;
  switchPortalRole: (role: ActiveViewRole) => Promise<void>;
  isAdminUser: boolean;
  placements: PenempatanPkl[];
  absensiList: AbsensiRecord[];
  jurnalList: JurnalHarian[];
  kunjunganList: KunjunganLapangan[];
  penilaianList: PenilaianPkl[];
  notifikasiList: NotifikasiItem[];
  chatMessages: ChatMessage[];
  selectedPlacementId: string;
  setSelectedPlacementId: (id: string) => void;
  signInWithGoogle: (selectedRole: ActiveViewRole) => Promise<void>;
  logout: () => Promise<void>;
  needsProfileSetup: boolean;
  dismissProfileSetup: () => void;
  saveInitialProfile: (payload: {
    role: ActiveViewRole;
    displayName: string;
    extra: Record<string, string>;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [siswaProfile, setSiswaProfile] = useState<SiswaProfile | null>(null);
  const [guruProfile, setGuruProfile] = useState<GuruProfile | null>(null);
  const [dudiProfile, setDudiProfile] = useState<DudiProfile | null>(null);
  const [activeViewRole, setActiveViewRoleState] = useState<ActiveViewRole>(
    () => readStoredRole() || 'guru'
  );
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);

  const [placements, setPlacements] = useState<PenempatanPkl[]>([]);
  const [absensiList, setAbsensiList] = useState<AbsensiRecord[]>([]);
  const [jurnalList, setJurnalList] = useState<JurnalHarian[]>([]);
  const [kunjunganList, setKunjunganList] = useState<KunjunganLapangan[]>([]);
  const [penilaianList, setPenilaianList] = useState<PenilaianPkl[]>([]);
  const [notifikasiList, setNotifikasiList] = useState<NotifikasiItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>('');

  const setActiveViewRole = (role: ActiveViewRole) => {
    writeStoredRole(role);
    setActiveViewRoleState(role);
  };

  const isAdminUser = Boolean(
    userAccount?.role === 'admin' ||
      (firebaseUser?.email && firebaseUser.email.toLowerCase() === ADMIN_EMAIL)
  );

  // 1. Firebase Auth listener + User account sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserAccount(null);
        setSiswaProfile(null);
        setGuruProfile(null);
        setDudiProfile(null);
        setPlacements([]);
        setAbsensiList([]);
        setJurnalList([]);
        setKunjunganList([]);
        setPenilaianList([]);
        setNotifikasiList([]);
        setChatMessages([]);
        setNeedsProfileSetup(false);
        setAuthLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        const isBootAdmin = user.email?.toLowerCase() === ADMIN_EMAIL;
        const chosenRole = readStoredRole();

        if (!snap.exists()) {
          const fallbackRole: ActiveViewRole = chosenRole || (isBootAdmin ? 'guru' : 'siswa');
          const accountRole = isBootAdmin ? 'admin' : fallbackRole;
          const displayName = (user.displayName || user.email?.split('@')[0] || 'Pengguna').slice(0, 100);
          await setDoc(userRef, {
            uid: user.uid,
            email: (user.email || '').toLowerCase(),
            displayName,
            role: accountRole,
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserAccount({
            uid: user.uid,
            email: (user.email || '').toLowerCase(),
            displayName,
            role: accountRole,
            isActive: true,
          });
          setActiveViewRole(fallbackRole);
          setNeedsProfileSetup(!isBootAdmin);
        } else {
          const data = snap.data() as UserAccount;
          const resolvedViewRole: ActiveViewRole =
            chosenRole ||
            (data.role === 'dudi' ? 'dudi' : data.role === 'siswa' ? 'siswa' : 'guru');

          if (!isBootAdmin && chosenRole && data.role !== chosenRole && data.role !== 'admin') {
            await updateDoc(userRef, {
              role: chosenRole,
              updatedAt: serverTimestamp(),
            });
            setUserAccount({ ...data, role: chosenRole });
          } else {
            setUserAccount(data);
          }

          setActiveViewRole(resolvedViewRole);
          setNeedsProfileSetup(false);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // 2. Load separated role profile document matching activeViewRole
  useEffect(() => {
    if (!firebaseUser || !userAccount) return;
    const uid = firebaseUser.uid;
    const isBootAdmin = firebaseUser.email?.toLowerCase() === ADMIN_EMAIL;

    const loadProfile = async () => {
      try {
        if (activeViewRole === 'siswa') {
          const sSnap = await getDoc(doc(db, 'siswa_profiles', uid));
          if (sSnap.exists()) {
            setSiswaProfile(sSnap.data() as SiswaProfile);
            setNeedsProfileSetup(false);
          } else if (!isBootAdmin) {
            setNeedsProfileSetup(true);
          }
        } else if (activeViewRole === 'guru') {
          const gSnap = await getDoc(doc(db, 'guru_profiles', uid));
          if (gSnap.exists()) {
            setGuruProfile(gSnap.data() as GuruProfile);
            setNeedsProfileSetup(false);
          }
        } else if (activeViewRole === 'dudi') {
          const dSnap = await getDoc(doc(db, 'dudi_profiles', uid));
          if (dSnap.exists()) {
            setDudiProfile(dSnap.data() as DudiProfile);
            setNeedsProfileSetup(false);
          } else if (!isBootAdmin) {
            setNeedsProfileSetup(true);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `profiles/${uid}`);
      }
    };

    loadProfile();
  }, [firebaseUser, userAccount, activeViewRole]);

  // 3. Real-time Firestore subscriptions (only when authenticated)
  useEffect(() => {
    if (!firebaseUser || !userAccount) return;
    const uid = firebaseUser.uid;
    const userEmail = (firebaseUser.email || '').toLowerCase();
    const isAdmin =
      userAccount.role === 'admin' || userEmail === ADMIN_EMAIL;

    const makeScopedQuery = (colName: string) => {
      const colRef = collection(db, colName);
      if (isAdmin) return query(colRef);
      if (activeViewRole === 'guru') {
        return userEmail
          ? query(colRef, or(where('guruId', '==', uid), where('guruEmail', '==', userEmail)))
          : query(colRef, where('guruId', '==', uid));
      }
      if (activeViewRole === 'dudi') {
        return userEmail
          ? query(colRef, or(where('dudiId', '==', uid), where('dudiEmail', '==', userEmail)))
          : query(colRef, where('dudiId', '==', uid));
      }
      return userEmail
        ? query(colRef, or(where('siswaId', '==', uid), where('siswaEmail', '==', userEmail)))
        : query(colRef, where('siswaId', '==', uid));
    };

    const unsubPlacements = onSnapshot(
      makeScopedQuery('penempatan_pkl'),
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PenempatanPkl));
        setPlacements(items);
        if (items.length > 0) {
          setSelectedPlacementId((prev) =>
            prev && items.some((p) => p.id === prev) ? prev : items[0].id
          );
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'penempatan_pkl')
    );

    const unsubAbsensi = onSnapshot(
      makeScopedQuery('absensi'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as AbsensiRecord))
          .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
        setAbsensiList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'absensi')
    );

    const unsubJurnal = onSnapshot(
      makeScopedQuery('jurnal_harian'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as JurnalHarian))
          .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
        setJurnalList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'jurnal_harian')
    );

    const unsubKunjungan = onSnapshot(
      makeScopedQuery('kunjungan_lapangan'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as KunjunganLapangan))
          .sort((a, b) => b.tanggalKunjungan.localeCompare(a.tanggalKunjungan));
        setKunjunganList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'kunjungan_lapangan')
    );

    const unsubPenilaian = onSnapshot(
      makeScopedQuery('penilaian_pkl'),
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PenilaianPkl));
        setPenilaianList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'penilaian_pkl')
    );

    const notifQuery = isAdmin
      ? query(collection(db, 'notifikasi'))
      : userEmail
      ? query(
          collection(db, 'notifikasi'),
          or(where('recipientId', '==', uid), where('recipientId', '==', userEmail))
        )
      : query(collection(db, 'notifikasi'), where('recipientId', '==', uid));

    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as NotifikasiItem))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || 0;
            const tb = b.createdAt?.toMillis?.() || 0;
            return tb - ta;
          });
        setNotifikasiList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifikasi')
    );

    const chatQuery = isAdmin
      ? query(collection(db, 'chat_messages'), orderBy('createdAt', 'asc'))
      : makeScopedQuery('chat_messages');

    const unsubChat = onSnapshot(
      chatQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as ChatMessage))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || 0;
            const tb = b.createdAt?.toMillis?.() || 0;
            return ta - tb;
          });
        setChatMessages(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chat_messages')
    );

    return () => {
      unsubPlacements();
      unsubAbsensi();
      unsubJurnal();
      unsubKunjungan();
      unsubPenilaian();
      unsubNotif();
      unsubChat();
    };
  }, [firebaseUser, userAccount, activeViewRole]);

  const signInWithGoogle = async (selectedRole: ActiveViewRole) => {
    setActiveViewRole(selectedRole);
    await signInWithPopup(auth, googleProvider);
  };

  const switchPortalRole = async (role: ActiveViewRole) => {
    setActiveViewRole(role);
    if (!firebaseUser || !userAccount) return;
    if (userAccount.role !== 'admin' && firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          role,
          updatedAt: serverTimestamp(),
        });
        setUserAccount((prev) => (prev ? { ...prev, role } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const logout = async () => {
    writeStoredRole(null);
    await signOut(auth);
  };

  const dismissProfileSetup = () => {
    setNeedsProfileSetup(false);
  };

  const saveInitialProfile = async ({
    role,
    displayName,
    extra,
  }: {
    role: ActiveViewRole;
    displayName: string;
    extra: Record<string, string>;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const cleanName = displayName.trim().slice(0, 100) || 'Pengguna';

    try {
      const userRef = doc(db, 'users', uid);
      if (userAccount && userAccount.displayName !== cleanName) {
        await updateDoc(userRef, {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
        setUserAccount((prev) => (prev ? { ...prev, displayName: cleanName } : prev));
      }

      if (role === 'siswa') {
        const ref = doc(db, 'siswa_profiles', uid);
        const existingSnap = await getDoc(ref);
        const coreFields = {
          nisn: (extra.nisn || '00000000').trim().slice(0, 20),
          namaLengkap: cleanName,
          kelas: (extra.kelas || 'XII RPL 1').trim().slice(0, 40),
          kompetensiKeahlian: (extra.jurusan || 'Rekayasa Perangkat Lunak').trim().slice(0, 100),
          tahunAjaran: (extra.tahunAjaran || '2026/2027').trim().slice(0, 20),
          noHp: (extra.noHp || '081234567890').trim().slice(0, 25),
          updatedAt: serverTimestamp(),
        };
        if (existingSnap.exists()) {
          await updateDoc(ref, coreFields);
        } else {
          await setDoc(ref, {
            uid,
            ...coreFields,
            createdAt: serverTimestamp(),
          });
        }
        setSiswaProfile({ uid, ...coreFields } as unknown as SiswaProfile);
      } else if (role === 'guru') {
        const ref = doc(db, 'guru_profiles', uid);
        const existingSnap = await getDoc(ref);
        const coreFields = {
          nip: (extra.nip || '198501012010011001').trim().slice(0, 30),
          namaLengkap: cleanName,
          jurusanBinaan: (extra.jurusan || 'Rekayasa Perangkat Lunak').trim().slice(0, 100),
          noHp: (extra.noHp || '081234567890').trim().slice(0, 25),
          updatedAt: serverTimestamp(),
        };
        if (existingSnap.exists()) {
          await updateDoc(ref, coreFields);
        } else {
          await setDoc(ref, {
            uid,
            ...coreFields,
            createdAt: serverTimestamp(),
          });
        }
        setGuruProfile({ uid, ...coreFields } as unknown as GuruProfile);
      } else {
        const ref = doc(db, 'dudi_profiles', uid);
        const existingSnap = await getDoc(ref);
        const coreFields = {
          namaPembimbing: cleanName,
          jabatan: (extra.jabatan || 'Supervisor Lapangan').trim().slice(0, 80),
          namaPerusahaan: (extra.perusahaan || 'PT Mitra Industri').trim().slice(0, 120),
          bidangUsaha: (extra.bidangUsaha || 'Teknologi Informasi').trim().slice(0, 100),
          alamatPerusahaan: (extra.alamat || 'Bandung, Jawa Barat').trim().slice(0, 250),
          noHp: (extra.noHp || '081234567890').trim().slice(0, 25),
          updatedAt: serverTimestamp(),
        };
        if (existingSnap.exists()) {
          await updateDoc(ref, coreFields);
        } else {
          await setDoc(ref, {
            uid,
            ...coreFields,
            createdAt: serverTimestamp(),
          });
        }
        setDudiProfile({ uid, ...coreFields } as unknown as DudiProfile);
      }
      setNeedsProfileSetup(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `profiles/${uid}`);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      authLoading,
      userAccount,
      siswaProfile,
      guruProfile,
      dudiProfile,
      activeViewRole,
      setActiveViewRole,
      switchPortalRole,
      isAdminUser,
      placements,
      absensiList,
      jurnalList,
      kunjunganList,
      penilaianList,
      notifikasiList,
      chatMessages,
      selectedPlacementId,
      setSelectedPlacementId,
      signInWithGoogle,
      logout,
      needsProfileSetup,
      dismissProfileSetup,
      saveInitialProfile,
    }),
    [
      firebaseUser,
      authLoading,
      userAccount,
      siswaProfile,
      guruProfile,
      dudiProfile,
      activeViewRole,
      isAdminUser,
      placements,
      absensiList,
      jurnalList,
      kunjunganList,
      penilaianList,
      notifikasiList,
      chatMessages,
      selectedPlacementId,
      needsProfileSetup,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
