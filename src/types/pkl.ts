import { Timestamp } from 'firebase/firestore';

export type UserRole = 'siswa' | 'guru' | 'dudi' | 'admin';
export type ActiveViewRole = 'siswa' | 'guru' | 'dudi';

export type MenuKey =
  | 'dashboard'
  | 'siswa'
  | 'absensi'
  | 'jurnal'
  | 'kunjungan'
  | 'penilaian'
  | 'laporan'
  | 'chat'
  | 'profil';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SiswaProfile {
  uid: string;
  nisn: string;
  namaLengkap: string;
  kelas: string;
  kompetensiKeahlian: string;
  tahunAjaran: string;
  noHp: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GuruProfile {
  uid: string;
  nip: string;
  namaLengkap: string;
  jurusanBinaan: string;
  noHp: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DudiProfile {
  uid: string;
  namaPembimbing: string;
  jabatan: string;
  namaPerusahaan: string;
  bidangUsaha: string;
  alamatPerusahaan: string;
  noHp: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type PlacementStatus = 'aktif' | 'selesai' | 'ditunda';

export interface PenempatanPkl {
  id: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  siswaName: string;
  siswaKelas: string;
  siswaJurusan: string;
  guruName: string;
  guruNoHp?: string;
  dudiName: string;
  dudiJabatan?: string;
  dudiNoHp?: string;
  namaPerusahaan: string;
  alamatPerusahaan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  status: PlacementStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AttendanceStatus = 'hadir' | 'izin' | 'sakit' | 'alpha';
export type VerificationStatus = 'menunggu' | 'terverifikasi' | 'ditolak';

export interface AbsensiRecord {
  id: string;
  placementId: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  siswaName: string;
  namaPerusahaan: string;
  tanggal: string;
  jamMasuk: string;
  jamPulang: string;
  statusKehadiran: AttendanceStatus;
  lokasiCheckIn: string;
  koordinatMasuk?: string;
  koordinatPulang?: string;
  fotoCheckIn?: string;
  fotoCheckOut?: string;
  buktiSurat?: string;
  buktiSuratNama?: string;
  catatan: string;
  verifikasiDudi: VerificationStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type JournalReviewStatus = 'menunggu' | 'disetujui' | 'revisi';

export interface JurnalHarian {
  id: string;
  placementId: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  siswaName: string;
  namaPerusahaan: string;
  tanggal: string;
  judulKegiatan: string;
  deskripsiKegiatan: string;
  kendalaTeknis?: string;
  kompetensiTerkait: string;
  durasiJam: number;
  fotoDokumentasi?: string;
  fotoDokumentasiNama?: string;
  statusGuru: JournalReviewStatus;
  statusDudi: JournalReviewStatus;
  catatanRevisi: string;
  reviewerName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type VisitMethod = 'kunjungan_langsung' | 'monitoring_daring';
export type StudentCondition = 'sangat_baik' | 'baik' | 'perlu_perhatian';

export interface KunjunganLapangan {
  id: string;
  placementId: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  siswaName: string;
  guruName: string;
  namaPerusahaan: string;
  tanggalKunjungan: string;
  metode: VisitMethod;
  kondisiSiswa: StudentCondition;
  temuanLapangan: string;
  tindakLanjut: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PenilaianPkl {
  id: string;
  placementId: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  siswaName: string;
  namaPerusahaan: string;
  penilaiRole: 'guru' | 'dudi';
  penilaiName: string;
  disiplin: number;
  kompetensiTeknis: number;
  kerjaSama: number;
  inisiatif: number;
  nilaiAkhir: number;
  catatanEvaluasi: string;
  status: 'draft' | 'final';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type NotificationType =
  | 'jurnal_revisi'
  | 'jurnal_disetujui'
  | 'jurnal_baru'
  | 'absensi'
  | 'kunjungan'
  | 'penilaian'
  | 'chat';

export interface NotifikasiItem {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  placementId: string;
  relatedType: NotificationType;
  relatedId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  placementId: string;
  siswaId: string;
  guruId: string;
  dudiId: string;
  siswaEmail: string;
  guruEmail: string;
  dudiEmail: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
