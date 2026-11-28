export interface CompetencyGroup {
  group: string;
  shortLabel: string;
  keywords: string[];
  items: string[];
}

export const COMPETENCY_GROUPS: CompetencyGroup[] = [
  {
    group: 'Teknik Kendaraan Ringan (TKR)',
    shortLabel: 'Teknik Kendaraan Ringan (TKR)',
    keywords: ['kendaraan', 'tkr', 'otomotif'],
    items: [
      'Perawatan & Perbaikan Engine / Mesin Kendaraan Ringan',
      'Pemeliharaan Sistem Pemindah Tenaga (Kopling, Transmisi & Gardan)',
      'Perbaikan Sistem Sasis, Rem ABS, Kemudi & Suspensi',
      'Diagnosa Kelistrikan Bodi, Pengapian & Injeksi Elektronik (EFI)',
      'Spooring, Balancing & Uji Emisi Kendaraan Ringan',
    ],
  },
  {
    group: 'Desain Komunikasi Visual (DKV)',
    shortLabel: 'Desain Komunikasi Visual (DKV)',
    keywords: ['dkv', 'komunikasi visual', 'desain komunikasi'],
    items: [
      'Desain Identitas Visual, Branding & Layout Percetakan',
      'Fotografi Produk, Tata Cahaya & Pengolahan Aset Digital',
      'Desain UI/UX, Ilustrasi Vektor & Konten Media Sosial',
      'Produksi Video Promosi, Editing & Motion Graphic',
      'Persiapan Pra-Cetak (Pre-Press) & Quality Control Hasil Cetak',
    ],
  },
  {
    group: 'Teknik Pemesinan dan Manufaktur (TPM)',
    shortLabel: 'Teknik Pemesinan & Manufaktur (TPM)',
    keywords: ['pemesinan', 'permesinan', 'manufaktur', 'tpm'],
    items: [
      'Pembacaan Gambar Teknik Manufaktur & Toleransi (ISO/GD&T)',
      'Pengoperasian Mesin Bubut (Lathe) & Mesin Frais (Milling)',
      'Pemrograman & Pengoperasian Mesin CNC (Turning / Milling)',
      'Pengukuran Presisi (Mikrometer, Vernier Caliper & Dial Indicator)',
      'Penggerindaan, Perawatan Alat Potong & K3 Bengkel Pemesinan',
    ],
  },
  {
    group: 'Geologi Pertambangan (GP)',
    shortLabel: 'Geologi Pertambangan (GP)',
    keywords: ['geologi', 'pertambangan', 'tambang', 'gp'],
    items: [
      'Pemetaan Topografi, Survei Lapangan & Pengambilan Sampel Batuan',
      'Identifikasi Mineral, Litologi Batuan & Deskripsi Core (Inti Bor)',
      'Pengolahan Data Geospasial / SIG Pertambangan & Stratigrafi',
      'Pengujian Kualitas Sampel Laboratorium Geologi & Batubara',
      'Penerapan K3 Pertambangan & Pemantauan Lingkungan Tambang',
    ],
  },
  {
    group: 'Teknik Instalasi Tenaga Listrik (TITL)',
    shortLabel: 'Teknik Instalasi Tenaga Listrik (TITL)',
    keywords: ['tenaga listrik', 'instalasi', 'titl', 'listrik'],
    items: [
      'Pemasangan Instalasi Penerangan & Tenaga Listrik Bangunan',
      'Perakitan Panel Hubung Bagi (PHB) & Sistem Proteksi MCB/ELCB',
      'Instalasi Sistem Kendali Motor Listrik (DOL, Star-Delta & PLC)',
      'Pengukuran Tahanan Isolasi, Pentanahan (Grounding) & Daya Listrik',
      'Perawatan, Troubleshooting & Perbaikan Jaringan Instalasi Listrik',
    ],
  },
  {
    group: 'Broadcasting dan Perfilman (PSPT)',
    shortLabel: 'Broadcasting & Perfilman (PSPT)',
    keywords: ['broadcasting', 'perfilman', 'pspt', 'penyiaran'],
    items: [
      'Penyusunan Naskah, Storyboard & Perencanaan Pra-Produksi',
      'Tata Kamera (Sinematografi), Framing & Pergerakan Kamera',
      'Tata Cahaya (Lighting) & Tata Suara (Audio Recording) Produksi',
      'Pengoperasian Peralatan Siaran Studio / Live Streaming Multi-Kamera',
      'Pasca-Produksi: Video Editing, Color Grading & Sound Mixing',
    ],
  },
  {
    group: 'Farmasi Industri',
    shortLabel: 'Farmasi Industri',
    keywords: ['farmasi', 'obat'],
    items: [
      'Penerapan CPOB (Cara Pembuatan Obat yang Baik) & Higienitas Produksi',
      'Penimbangan, Pencampuran & Formulasi Sediaan Farmasi',
      'Pengawasan Mutu (QC) Bahan Baku, Proses & Produk Jadi Farmasi',
      'Pengemasan Primer/Sekunder, Pelabelan & Validasi Kemasan Obat',
      'Pengelolaan Penyimpanan Bahan Baku & Produk Sesuai Uji Stabilitas',
    ],
  },
  {
    group: 'Desain Pemodelan dan Informasi Bangunan (DPIB)',
    shortLabel: 'Desain Pemodelan & Informasi Bangunan (DPIB)',
    keywords: ['dpib', 'pemodelan', 'permodelan', 'bangunan', 'arsitektur'],
    items: [
      'Penggambaran Denah, Tampak, Potongan & Detail Konstruksi (CAD 2D)',
      'Pemodelan 3D Arsitektur & Building Information Modeling (BIM/Revit)',
      'Penyusunan Rencana Anggaran Biaya (RAB) & Volume Pekerjaan (BQ)',
      'Pengukuran Lapangan (Uitzet), Leveling & Pengawasan Struktur Bangunan',
      'Visualisasi Rendering Interior/Eksterior & Gambar Kerja (Shop Drawing)',
    ],
  },
  {
    group: 'Logistik',
    shortLabel: 'Logistik',
    keywords: ['logistik', 'gudang', 'supply chain'],
    items: [
      'Penerimaan Barang (Receiving), Pemeriksaan Kualitas & Pencatatan Stok',
      'Manajemen Pergudangan (Put-away, Binning, FIFO/FEFO & Stock Opname)',
      'Penyiapan Pesanan (Picking, Packing) & Dokumen Pengiriman Barang',
      'Pengoperasian Sistem Informasi Logistik (WMS) & Pelacakan Armada',
      'Pengaturan Rute Distribusi, Keselamatan Gudang & Penanganan Kargo',
    ],
  },
  {
    group: 'Teknik Elektronika',
    shortLabel: 'Teknik Elektronika',
    keywords: ['elektronika', 'mekatronika', 'instrumentasi'],
    items: [
      'Pembacaan Skema Rangkaian, Pengujian & Pengukuran Komponen Elektronika',
      'Perancangan, Perakitan & Penyolderan PCB (THT & SMD)',
      'Pemrograman Mikrokontroler, Sensor & Sistem Otomasi / IoT',
      'Pemeliharaan & Troubleshooting Perangkat Elektronika Daya / Audio-Video',
      'Kalibrasi Alat Ukur Elektronika & Uji Fungsi Produk (Quality Control)',
    ],
  },
  {
    group: 'Rekayasa Perangkat Lunak (RPL)',
    shortLabel: 'Rekayasa Perangkat Lunak (RPL)',
    keywords: ['perangkat lunak', 'rpl', 'software', 'informatika'],
    items: [
      'Pemrograman Web & Integrasi API',
      'Basis Data Relasional & Query SQL',
      'Pengembangan Aplikasi Mobile',
      'Pengujian Perangkat Lunak & Debugging',
    ],
  },
  {
    group: 'Teknik Komputer dan Jaringan (TKJ)',
    shortLabel: 'Teknik Komputer & Jaringan (TKJ)',
    keywords: ['jaringan', 'tkj', 'komputer'],
    items: [
      'Administrasi Infrastruktur Jaringan',
      'Konfigurasi Routing, Switching & VLAN',
      'Administrasi Sistem & Keamanan Server',
      'Pemeliharaan Perangkat Keras & Troubleshooting',
    ],
  },
  {
    group: 'Akuntansi dan Keuangan Lembaga (AKL)',
    shortLabel: 'Akuntansi & Keuangan Lembaga (AKL)',
    keywords: ['akuntansi', 'akl', 'keuangan'],
    items: [
      'Akuntansi Keuangan & Perbankan',
      'Pengelolaan Kas Kecil & Rekonsiliasi',
      'Aplikasi Pengolah Angka & Pajak',
    ],
  },
  {
    group: 'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
    shortLabel: 'Manajemen Perkantoran (MPLB)',
    keywords: ['perkantoran', 'mplb', 'otkp', 'administrasi'],
    items: [
      'Kearsipan & Administrasi Perkantoran',
      'Korespondensi & Pelayanan Pelanggan',
      'Pengelolaan Dokumen Administrasi & Operasional Kantor',
    ],
  },
  {
    group: 'Capaian Umum Industri (Soft Skills & K3LH)',
    shortLabel: 'Umum Industri (Soft Skills & K3LH)',
    keywords: ['umum', 'soft skill', 'k3lh'],
    items: [
      'Penerapan K3LH & SOP Kerja Industri',
      'Komunikasi Tim, Disiplin & Etos Kerja Profesional',
    ],
  },
];

export const JURUSAN_SMK_LIST = COMPETENCY_GROUPS.filter(
  (g) => !g.group.startsWith('Capaian Umum')
).map((g) => g.group.replace(/\s*\([^)]*\)$/, ''));

export const ALL_PRESET_COMPETENCIES = COMPETENCY_GROUPS.flatMap((g) => g.items);

export function findMatchingCompetencyGroup(jurusan?: string): CompetencyGroup | null {
  const normalized = (jurusan || '').toLowerCase().trim();
  if (!normalized) return null;

  for (const grp of COMPETENCY_GROUPS) {
    if (grp.keywords.some((kw) => normalized.includes(kw))) {
      return grp;
    }
  }
  return null;
}

export function findGroupByCompetencyItem(competency: string): CompetencyGroup | null {
  return COMPETENCY_GROUPS.find((grp) => grp.items.includes(competency)) || null;
}

export function getDefaultCompetencyForJurusan(jurusan?: string): string {
  const matched = findMatchingCompetencyGroup(jurusan);
  return matched ? matched.items[0] : ALL_PRESET_COMPETENCIES[0];
}
