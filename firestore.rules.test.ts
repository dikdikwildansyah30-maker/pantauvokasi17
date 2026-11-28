// Security Rules Test Suite Specification for PantauVokasi
// Maps the 12 Dirty Dozen adversarial payloads against firestore.rules invariants.

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Email Spoof',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth.token.email_verified must be true',
  },
  {
    id: 2,
    name: 'Role Escalation on Registration',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Non-admin users can only create own account with role == siswa',
  },
  {
    id: 3,
    name: 'Role Mutation on Update',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().role == existing().role and affectedKeys limited to displayName, updatedAt',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Journal',
    collection: 'jurnal_harian',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidJurnal checks keys().hasOnly(...) and affectedKeys().hasOnly(...)',
  },
  {
    id: 5,
    name: 'ID Poisoning',
    collection: 'penempatan_pkl',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 6,
    name: 'PII Cross-Read',
    collection: 'siswa_profiles',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Only owner or admin can read PII profile documents',
  },
  {
    id: 7,
    name: 'Orphan Journal Write',
    collection: 'jurnal_harian',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isPlacementMemberFromDb checks exists() on parent penempatan_pkl',
  },
  {
    id: 8,
    name: 'Pre-Approved Journal Cheat',
    collection: 'jurnal_harian',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Student create enforces statusGuru == menunggu && statusDudi == menunggu',
  },
  {
    id: 9,
    name: 'Locked Final Score Tampering',
    collection: 'penilaian_pkl',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Terminal state locking prevents updates when existing().status == final',
  },
  {
    id: 10,
    name: 'Timestamp Spoofing',
    collection: 'absensi',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'createdAt == request.time && updatedAt == request.time enforced',
  },
  {
    id: 11,
    name: 'Chat Impersonation',
    collection: 'chat_messages',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().senderId == request.auth.uid required for non-admin',
  },
  {
    id: 12,
    name: 'Blanket List Scraping',
    collection: 'jurnal_harian',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list evaluates existing().siswaId/guruId/dudiId against request.auth.uid',
  },
];
