import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getTodayDateString } from './validation';

function shiftDate(baseIso: string, deltaDays: number): string {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function seedSamplePklData(
  actorUid: string,
  actorName: string,
  actorEmail: string,
  existingPlacementIds: string[] = []
): Promise<number> {
  const today = getTodayDateString();
  const yesterday = shiftDate(today, -1);
  const twoDaysAgo = shiftDate(today, -2);
  const startMonth = shiftDate(today, -35);
  const endMonth = shiftDate(today, 55);

  const existingSet = new Set(existingPlacementIds);
  const batch = writeBatch(db);
  const cleanGuruName = actorName.trim().slice(0, 100) || 'Dikdik Wildansyah, S.Kom.';
  const cleanGuruEmail = actorEmail.trim().toLowerCase().slice(0, 150);

  const placements = [
    {
      id: 'pkl_rpl_01',
      siswaId: 'siswa_rafli_01',
      guruId: actorUid,
      dudiId: 'dudi_pt_nusantara_01',
      siswaEmail: 'rafli.pratama@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'budi.santoso@nusantaradigital.co.id',
      siswaName: 'Rafli Pratama Putra',
      siswaKelas: 'XII RPL 1',
      siswaJurusan: 'Rekayasa Perangkat Lunak',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Budi Santoso, S.T.',
      dudiJabatan: 'Lead Software Engineer',
      dudiNoHp: '0813-9400-1122',
      namaPerusahaan: 'PT Nusantara Digital Solusi',
      alamatPerusahaan: 'Jl. Soekarno-Hatta No. 214, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
    {
      id: 'pkl_tkj_02',
      siswaId: 'siswa_siti_02',
      guruId: actorUid,
      dudiId: 'dudi_cv_jaringan_02',
      siswaEmail: 'siti.nurhaliza@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'andi.wijaya@jaringanprima.co.id',
      siswaName: 'Siti Nurhaliza Rahma',
      siswaKelas: 'XII TKJ 2',
      siswaJurusan: 'Teknik Komputer dan Jaringan',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Andi Wijaya',
      dudiJabatan: 'Network Operations Supervisor',
      dudiNoHp: '0815-7210-3344',
      namaPerusahaan: 'CV Jaringan Prima Mandiri',
      alamatPerusahaan: 'Jl. Asia Afrika No. 88, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
    {
      id: 'pkl_dkv_03',
      siswaId: 'siswa_dimas_03',
      guruId: actorUid,
      dudiId: 'dudi_studio_kreatif_03',
      siswaEmail: 'dimas.aditya@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'rina.kusuma@studioaksara.id',
      siswaName: 'Dimas Aditya Saputra',
      siswaKelas: 'XII DKV 1',
      siswaJurusan: 'Desain Komunikasi Visual',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Rina Kusuma',
      dudiJabatan: 'Senior Art Director',
      dudiNoHp: '0817-8891-4520',
      namaPerusahaan: 'Studio Kreatif Aksara',
      alamatPerusahaan: 'Jl. Dago Pakar Barat No. 19, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
    {
      id: 'pkl_akl_04',
      siswaId: 'siswa_nadia_04',
      guruId: actorUid,
      dudiId: 'dudi_koperasi_sejahtera_04',
      siswaEmail: 'nadia.maharani@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'hendra.pratama@koperasisejahtera.co.id',
      siswaName: 'Nadia Putri Maharani',
      siswaKelas: 'XII AKL 1',
      siswaJurusan: 'Akuntansi dan Keuangan Lembaga',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Hendra Pratama, S.E.',
      dudiJabatan: 'Kepala Bagian Akuntansi',
      dudiNoHp: '0811-2233-9088',
      namaPerusahaan: 'Koperasi Jasa Sejahtera Bersama',
      alamatPerusahaan: 'Jl. Ahmad Yani No. 105, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
    {
      id: 'pkl_tkr_05',
      siswaId: 'siswa_bagus_05',
      guruId: actorUid,
      dudiId: 'dudi_astraindo_motor_05',
      siswaEmail: 'bagus.setiawan@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'dedi.kurniawan@astraindomotor.co.id',
      siswaName: 'Bagus Setiawan Pratama',
      siswaKelas: 'XII TKR 2',
      siswaJurusan: 'Teknik Kendaraan Ringan',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Dedi Kurniawan',
      dudiJabatan: 'Kepala Bengkel (Service Advisor)',
      dudiNoHp: '0812-9012-7765',
      namaPerusahaan: 'Bengkel Resmi Astraindo Motor',
      alamatPerusahaan: 'Jl. Bypass Soekarno-Hatta No. 412, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
    {
      id: 'pkl_mplb_06',
      siswaId: 'siswa_aulia_06',
      guruId: actorUid,
      dudiId: 'dudi_graha_logistik_06',
      siswaEmail: 'aulia.azzahra@siswa.smk.belajar.id',
      guruEmail: cleanGuruEmail,
      dudiEmail: 'sari.widyastuti@grahalogistik.co.id',
      siswaName: 'Aulia Azzahra Putri',
      siswaKelas: 'XII MPLB 1',
      siswaJurusan: 'Manajemen Perkantoran dan Layanan Bisnis',
      guruName: cleanGuruName,
      guruNoHp: '0812-2345-6701',
      dudiName: 'Sari Widyastuti, S.M.',
      dudiJabatan: 'Koordinator Operasional & Arsip',
      dudiNoHp: '0813-4455-6190',
      namaPerusahaan: 'PT Graha Logistik Nusantara',
      alamatPerusahaan: 'Jl. Pajajaran No. 54, Bandung',
      tanggalMulai: startMonth,
      tanggalSelesai: endMonth,
      status: 'aktif',
    },
  ];

  const placementsToInsert = placements.filter((p) => !existingSet.has(p.id));
  if (placementsToInsert.length === 0) {
    return 0;
  }

  const insertedIds = new Set(placementsToInsert.map((p) => p.id));
  const placementMap = new Map(placements.map((p) => [p.id, p]));

  for (const p of placementsToInsert) {
    batch.set(doc(db, 'penempatan_pkl', p.id), {
      siswaId: p.siswaId,
      guruId: p.guruId,
      dudiId: p.dudiId,
      siswaEmail: p.siswaEmail,
      guruEmail: p.guruEmail,
      dudiEmail: p.dudiEmail,
      siswaName: p.siswaName,
      siswaKelas: p.siswaKelas,
      siswaJurusan: p.siswaJurusan,
      guruName: p.guruName,
      guruNoHp: p.guruNoHp,
      dudiName: p.dudiName,
      dudiJabatan: p.dudiJabatan,
      dudiNoHp: p.dudiNoHp,
      namaPerusahaan: p.namaPerusahaan,
      alamatPerusahaan: p.alamatPerusahaan,
      tanggalMulai: p.tanggalMulai,
      tanggalSelesai: p.tanggalSelesai,
      status: p.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const absensiRows = [
    {
      id: 'abs_01_today',
      placementId: 'pkl_rpl_01',
      tanggal: today,
      jamMasuk: '07:52',
      jamPulang: '',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'Kantor PT Nusantara Digital Solusi',
      koordinatMasuk: '-6.944210, 107.638142 (±12m)',
      koordinatPulang: '',
      catatan: 'Hadir tepat waktu untuk stand-up pagi tim backend.',
      verifikasiDudi: 'menunggu',
    },
    {
      id: 'abs_02_today',
      placementId: 'pkl_tkj_02',
      tanggal: today,
      jamMasuk: '08:03',
      jamPulang: '',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'NOC CV Jaringan Prima Mandiri',
      koordinatMasuk: '-6.921845, 107.606910 (±15m)',
      koordinatPulang: '',
      catatan: 'Pengecekan rutin router cabang.',
      verifikasiDudi: 'terverifikasi',
    },
    {
      id: 'abs_04_today',
      placementId: 'pkl_akl_04',
      tanggal: today,
      jamMasuk: '07:55',
      jamPulang: '',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'Kantor Koperasi Jasa Sejahtera Bersama',
      koordinatMasuk: '-6.914520, 107.634890 (±10m)',
      koordinatPulang: '',
      catatan: 'Rekonsiliasi kas harian dan arsip transaksi.',
      verifikasiDudi: 'menunggu',
    },
    {
      id: 'abs_05_today',
      placementId: 'pkl_tkr_05',
      tanggal: today,
      jamMasuk: '07:45',
      jamPulang: '',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'Workshop Bengkel Resmi Astraindo Motor',
      koordinatMasuk: '-6.947812, 107.651230 (±14m)',
      koordinatPulang: '',
      catatan: 'Persiapan servis berkala 10.000 km.',
      verifikasiDudi: 'terverifikasi',
    },
    {
      id: 'abs_01_yesterday',
      placementId: 'pkl_rpl_01',
      tanggal: yesterday,
      jamMasuk: '07:48',
      jamPulang: '16:35',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'Kantor PT Nusantara Digital Solusi',
      koordinatMasuk: '-6.944215, 107.638139 (±11m)',
      koordinatPulang: '-6.944208, 107.638145 (±13m)',
      catatan: 'Selesai tepat waktu.',
      verifikasiDudi: 'terverifikasi',
    },
    {
      id: 'abs_03_yesterday',
      placementId: 'pkl_dkv_03',
      tanggal: yesterday,
      jamMasuk: '08:15',
      jamPulang: '17:00',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'Studio Kreatif Aksara',
      koordinatMasuk: '-6.868912, 107.624510 (±16m)',
      koordinatPulang: '-6.868920, 107.624505 (±18m)',
      catatan: 'Produksi aset kampanye media sosial.',
      verifikasiDudi: 'terverifikasi',
    },
    {
      id: 'abs_06_yesterday',
      placementId: 'pkl_mplb_06',
      tanggal: yesterday,
      jamMasuk: '08:00',
      jamPulang: '16:30',
      statusKehadiran: 'hadir',
      lokasiCheckIn: 'PT Graha Logistik Nusantara',
      koordinatMasuk: '-6.905612, 107.593420 (±12m)',
      koordinatPulang: '-6.905618, 107.593415 (±14m)',
      catatan: 'Pengarsipan surat jalan dan dokumen pengiriman.',
      verifikasiDudi: 'terverifikasi',
    },
  ];

  for (const a of absensiRows) {
    if (!insertedIds.has(a.placementId)) continue;
    const p = placementMap.get(a.placementId)!;
    batch.set(doc(db, 'absensi', a.id), {
      placementId: a.placementId,
      siswaId: p.siswaId,
      guruId: p.guruId,
      dudiId: p.dudiId,
      siswaEmail: p.siswaEmail,
      guruEmail: p.guruEmail,
      dudiEmail: p.dudiEmail,
      siswaName: p.siswaName,
      namaPerusahaan: p.namaPerusahaan,
      tanggal: a.tanggal,
      jamMasuk: a.jamMasuk,
      jamPulang: a.jamPulang,
      statusKehadiran: a.statusKehadiran,
      lokasiCheckIn: a.lokasiCheckIn,
      koordinatMasuk: a.koordinatMasuk,
      koordinatPulang: a.koordinatPulang,
      fotoCheckIn: '',
      fotoCheckOut: '',
      buktiSurat: '',
      buktiSuratNama: '',
      catatan: a.catatan,
      verifikasiDudi: a.verifikasiDudi,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const jurnalRows = [
    {
      id: 'jur_01_revisi',
      placementId: 'pkl_rpl_01',
      tanggal: yesterday,
      judulKegiatan: 'Integrasi Endpoint Autentikasi REST API',
      deskripsiKegiatan:
        'Membantu tim developer menghubungkan endpoint login dan refresh token pada aplikasi portal pelanggan.',
      kendalaTeknis:
        'Token kedaluwarsa sempat tidak otomatis melakukan refresh karena header Authorization belum diperbarui pada interceptor.',
      kompetensiTerkait: 'Pemrograman Web & Integrasi API',
      durasiJam: 7,
      statusGuru: 'revisi',
      statusDudi: 'menunggu',
      catatanRevisi:
        'Mohon lengkapi detail skema payload yang diuji dan kendala validasi token yang ditemukan di lapangan.',
      reviewerName: cleanGuruName,
    },
    {
      id: 'jur_02_menunggu',
      placementId: 'pkl_tkj_02',
      tanggal: today,
      judulKegiatan: 'Konfigurasi VLAN dan Monitoring Bandwidth Mikrotik',
      deskripsiKegiatan:
        'Melakukan segmentasi jaringan menggunakan VLAN 10 dan VLAN 20 untuk divisi operasional serta memantau trafik harian melalui Winbox.',
      kendalaTeknis:
        'Port trunk switch lantai 2 sempat mengalami packet drop; diatasi dengan menyesuaikan konfigurasi tagging VLAN ID.',
      kompetensiTerkait: 'Administrasi Infrastruktur Jaringan',
      durasiJam: 8,
      statusGuru: 'menunggu',
      statusDudi: 'menunggu',
      catatanRevisi: '',
      reviewerName: '',
    },
    {
      id: 'jur_03_disetujui',
      placementId: 'pkl_dkv_03',
      tanggal: twoDaysAgo,
      judulKegiatan: 'Desain Mockup Kemasan Produk UMKM Mitra',
      deskripsiKegiatan:
        'Menyusun 3 alternatif layout kemasan menggunakan Adobe Illustrator dan melakukan penyesuaian warna CMYK sebelum cetak proof.',
      kendalaTeknis:
        'Terdapat perbedaan profil warna saat ekspor ke percetakan; diatasi dengan konversi ke profil CMYK Coated FOGRA39.',
      kompetensiTerkait: 'Desain Grafis Percetakan',
      durasiJam: 7.5,
      statusGuru: 'disetujui',
      statusDudi: 'disetujui',
      catatanRevisi: '',
      reviewerName: 'Rina Kusuma',
    },
    {
      id: 'jur_04_disetujui',
      placementId: 'pkl_akl_04',
      tanggal: yesterday,
      judulKegiatan: 'Pencatatan Jurnal Kas Kecil dan Rekonsiliasi Bank',
      deskripsiKegiatan:
        'Menginput bukti transaksi pengeluaran operasional mingguan ke sistem pembukuan koperasi dan mencocokkan saldo rekening koran.',
      kendalaTeknis:
        'Ada selisih Rp 25.000 pada nota pembelian ATK yang belum terinput; ditemukan setelah pengecekan ulang arsip fisik.',
      kompetensiTerkait: 'Akuntansi Keuangan & Perbankan',
      durasiJam: 7,
      statusGuru: 'disetujui',
      statusDudi: 'disetujui',
      catatanRevisi: '',
      reviewerName: 'Hendra Pratama, S.E.',
    },
    {
      id: 'jur_05_menunggu',
      placementId: 'pkl_tkr_05',
      tanggal: today,
      judulKegiatan: 'Tune Up Sistem Injeksi dan Pemeriksaan Rem Cakram',
      deskripsiKegiatan:
        'Mendampingi mekanik senior melakukan pembersihan throttle body, pengecekan busi, dan pengukuran ketebalan kampas rem pelanggan.',
      kendalaTeknis:
        'Baut kaliper rem sedikit macet karena karat; disemprot cairan penetran terlebih dahulu sebelum dilepas menggunakan kunci momen.',
      kompetensiTerkait: 'Pemeliharaan Mesin Kendaraan Ringan',
      durasiJam: 8,
      statusGuru: 'menunggu',
      statusDudi: 'disetujui',
      catatanRevisi: '',
      reviewerName: 'Dedi Kurniawan',
    },
    {
      id: 'jur_06_disetujui',
      placementId: 'pkl_mplb_06',
      tanggal: yesterday,
      judulKegiatan: 'Pengelolaan Arsip Digital dan Jadwal Pengiriman Armada',
      deskripsiKegiatan:
        'Memindai dokumen manifest pengiriman antar kota, memberi indeks kode arsip, dan memperbarui status resi di sistem administrasi.',
      kendalaTeknis:
        'Tidak ada kendala teknis berarti; pemindaian dokumen berjalan lancar menggunakan ADF scanner.',
      kompetensiTerkait: 'Kearsipan & Administrasi Perkantoran',
      durasiJam: 7,
      statusGuru: 'disetujui',
      statusDudi: 'menunggu',
      catatanRevisi: '',
      reviewerName: cleanGuruName,
    },
  ];

  for (const j of jurnalRows) {
    if (!insertedIds.has(j.placementId)) continue;
    const p = placementMap.get(j.placementId)!;
    batch.set(doc(db, 'jurnal_harian', j.id), {
      placementId: j.placementId,
      siswaId: p.siswaId,
      guruId: p.guruId,
      dudiId: p.dudiId,
      siswaEmail: p.siswaEmail,
      guruEmail: p.guruEmail,
      dudiEmail: p.dudiEmail,
      siswaName: p.siswaName,
      namaPerusahaan: p.namaPerusahaan,
      tanggal: j.tanggal,
      judulKegiatan: j.judulKegiatan,
      deskripsiKegiatan: j.deskripsiKegiatan,
      kendalaTeknis: j.kendalaTeknis,
      kompetensiTerkait: j.kompetensiTerkait,
      durasiJam: j.durasiJam,
      fotoDokumentasi: '',
      fotoDokumentasiNama: '',
      statusGuru: j.statusGuru,
      statusDudi: j.statusDudi,
      catatanRevisi: j.catatanRevisi,
      reviewerName: j.reviewerName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (insertedIds.has('pkl_rpl_01')) {
    const p1 = placementMap.get('pkl_rpl_01')!;
    batch.set(doc(db, 'kunjungan_lapangan', 'kunj_01'), {
      placementId: p1.id,
      siswaId: p1.siswaId,
      guruId: p1.guruId,
      dudiId: p1.dudiId,
      siswaEmail: p1.siswaEmail,
      guruEmail: p1.guruEmail,
      dudiEmail: p1.dudiEmail,
      siswaName: p1.siswaName,
      guruName: cleanGuruName,
      namaPerusahaan: p1.namaPerusahaan,
      tanggalKunjungan: twoDaysAgo,
      metode: 'kunjungan_langsung',
      kondisiSiswa: 'sangat_baik',
      temuanLapangan:
        'Siswa telah beradaptasi dengan ritme kerja tim engineering, aktif bertanya saat code review, dan mematuhi SOP keamanan data perusahaan.',
      tindakLanjut:
        'Evaluasi modul API pada pekan ke-6 bersama pembimbing industri Pak Budi Santoso.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'penilaian_pkl', 'nilai_01_dudi'), {
      placementId: p1.id,
      siswaId: p1.siswaId,
      guruId: p1.guruId,
      dudiId: p1.dudiId,
      siswaEmail: p1.siswaEmail,
      guruEmail: p1.guruEmail,
      dudiEmail: p1.dudiEmail,
      siswaName: p1.siswaName,
      namaPerusahaan: p1.namaPerusahaan,
      penilaiRole: 'dudi',
      penilaiName: 'Budi Santoso, S.T.',
      disiplin: 92,
      kompetensiTeknis: 88,
      kerjaSama: 90,
      inisiatif: 86,
      nilaiAkhir: 89,
      catatanEvaluasi: 'Cepat menangkap arsitektur kode dan sangat kooperatif dengan tim.',
      status: 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifikasi', 'notif_revisi_01'), {
      recipientId: actorUid,
      senderId: actorUid,
      senderName: 'Sistem PantauVokasi',
      placementId: p1.id,
      relatedType: 'jurnal_revisi',
      relatedId: 'jur_01_revisi',
      title: 'Jurnal Perlu Revisi · Rafli Pratama Putra',
      message:
        'Jurnal "Integrasi Endpoint Autentikasi REST API" ditandai perlu revisi. Notifikasi otomatis telah dikirimkan ke siswa.',
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifikasi', 'notif_revisi_siswa_01'), {
      recipientId: p1.siswaId,
      senderId: actorUid,
      senderName: cleanGuruName,
      placementId: p1.id,
      relatedType: 'jurnal_revisi',
      relatedId: 'jur_01_revisi',
      title: 'Perhatian: Jurnal Harian Perlu Revisi',
      message:
        'Mohon lengkapi detail skema payload yang diuji dan kendala validasi token yang ditemukan di lapangan.',
      isRead: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'chat_messages', 'chat_01'), {
      placementId: p1.id,
      siswaId: p1.siswaId,
      guruId: p1.guruId,
      dudiId: p1.dudiId,
      siswaEmail: p1.siswaEmail,
      guruEmail: p1.guruEmail,
      dudiEmail: p1.dudiEmail,
      senderId: actorUid,
      senderName: cleanGuruName,
      senderRole: 'guru',
      text: 'Selamat pagi Rafli, apakah ada kendala pada integrasi API minggu ini? Silakan lengkapi catatan revisi jurnal kemarin ya.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'chat_messages', 'chat_02'), {
      placementId: p1.id,
      siswaId: p1.siswaId,
      guruId: p1.guruId,
      dudiId: p1.dudiId,
      siswaEmail: p1.siswaEmail,
      guruEmail: p1.guruEmail,
      dudiEmail: p1.dudiEmail,
      senderId: p1.siswaId,
      senderName: p1.siswaName,
      senderRole: 'siswa',
      text: 'Siap Pak, terima kasih masukannya. Siang ini setelah istirahat akan langsung saya perbaiki detail payload-nya.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (insertedIds.has('pkl_akl_04')) {
    const p4 = placementMap.get('pkl_akl_04')!;
    batch.set(doc(db, 'penilaian_pkl', 'nilai_04_dudi'), {
      placementId: p4.id,
      siswaId: p4.siswaId,
      guruId: p4.guruId,
      dudiId: p4.dudiId,
      siswaEmail: p4.siswaEmail,
      guruEmail: p4.guruEmail,
      dudiEmail: p4.dudiEmail,
      siswaName: p4.siswaName,
      namaPerusahaan: p4.namaPerusahaan,
      penilaiRole: 'dudi',
      penilaiName: 'Hendra Pratama, S.E.',
      disiplin: 95,
      kompetensiTeknis: 91,
      kerjaSama: 92,
      inisiatif: 89,
      nilaiAkhir: 92,
      catatanEvaluasi: 'Sangat teliti saat melakukan pencatatan kas dan rekonsiliasi.',
      status: 'final',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return placementsToInsert.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSamplePklData');
    return 0;
  }
}
