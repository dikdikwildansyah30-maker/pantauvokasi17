# PantauVokasi Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Authentication & Verification**: All database reads and writes require a verified authenticated Firebase user (`request.auth != null && request.auth.token.email_verified == true`).
2. **PII Isolation**: User account emails (`users`) and personal phone/identity numbers (`siswa_profiles`, `guru_profiles`, `dudi_profiles`) are strictly readable only by the document owner or verified admin (`dikdikwildansyah30@guru.smk.belajar.id`).
3. **Role Integrity**: Non-admin users cannot self-assign `guru`, `dudi`, or `admin` roles on profile creation or mutate their `role` field on update.
4. **Relational Placement Binding**: Every attendance (`absensi`), daily journal (`jurnal_harian`), field visit (`kunjungan_lapangan`), assessment (`penilaian_pkl`), and chat message (`chat_messages`) MUST reference a valid `penempatan_pkl` placement and include matching `siswaId`, `guruId`, and `dudiId` participant IDs.
5. **Query Security**: All `list` rules evaluate `resource.data` directly against `request.auth.uid` (no client-side-only filtering and no `get()` calls inside `list` rules).
6. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must match `request.time`; `createdAt`, `placementId`, and ownership IDs are immutable after creation.
7. **Terminal State Locking**: Finalized assessments (`status == 'final'`), completed placements (`status == 'selesai'`), and dual-approved journals cannot be modified by non-admin users.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoof**: Request with `email: "dikdikwildansyah30@guru.smk.belajar.id"` and `email_verified: false` -> `PERMISSION_DENIED`.
2. **Role Escalation on Registration**: Student creates `users/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`.
3. **Role Mutation on Update**: Authenticated student updates their own `users/{uid}` to set `role: "guru"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Journal update includes undeclared ghost key `isAutoApproved: true` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Creating document with 200-character or invalid-character ID `bad/../../id` -> `PERMISSION_DENIED`.
6. **PII Cross-Read**: Student A reads Student B's `users/{studentB}` or `siswa_profiles/{studentB}` -> `PERMISSION_DENIED`.
7. **Orphan Journal Write**: Student creates `jurnal_harian` with non-existent `placementId` -> `PERMISSION_DENIED`.
8. **Pre-Approved Journal Cheat**: Student creates `jurnal_harian` with `statusGuru: "disetujui"` -> `PERMISSION_DENIED`.
9. **Locked Final Score Tampering**: DUDI or Guru attempts to edit `penilaian_pkl` after `status == "final"` -> `PERMISSION_DENIED`.
10. **Timestamp Spoofing**: Client submits backdated `createdAt` timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
11. **Chat Impersonation**: User A sends `chat_messages` with `senderId: userB` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Non-admin user attempts unbounded `getDocs(collection(db, "jurnal_harian"))` without participant filter -> `PERMISSION_DENIED`.
