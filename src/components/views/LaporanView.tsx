import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatIndonesianDate } from '../../lib/validation';
import { AttendanceStatus } from '../../types/pkl';

type RekapTab = 'ringkasan' | 'kehadiran' | 'evaluasi' | 'sertifikat';

const SCHOOL_LOGO_WATERMARK =
  '/assets/aistudio/LOGO_SMKN2GARUT_BARU-removebg-preview__1__fac0ef89.png';

interface LaporanViewProps {
  onNotifyToast?: (msg: string) => void;
}

function getPredicate(score: number | null): { label: string; grade: string } {
  if (score === null) return { label: 'Menunggu Penilaian Akhir', grade: '—' };
  if (score >= 90) return { label: 'Sangat Baik', grade: 'A' };
  if (score >= 80) return { label: 'Baik', grade: 'B' };
  if (score >= 70) return { label: 'Cukup', grade: 'C' };
  return { label: 'Perlu Pembinaan', grade: 'D' };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
  }
  return currY;
}

export function LaporanView({ onNotifyToast }: LaporanViewProps) {
  const {
    activeViewRole,
    placements,
    absensiList,
    jurnalList,
    kunjunganList,
    penilaianList,
    selectedPlacementId,
    setSelectedPlacementId,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<RekapTab>('ringkasan');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | AttendanceStatus>('all');
  const [certificateNumber, setCertificateNumber] = useState(
    `PKL/SMK/${new Date().getFullYear()}/001`
  );

  const activePlacement =
    placements.find((p) => p.id === selectedPlacementId) || placements[0] || null;

  const scopedPlacements =
    activeViewRole === 'siswa' && activePlacement ? [activePlacement] : placements;

  const rows = useMemo(() => {
    return scopedPlacements.map((p) => {
      const abs = absensiList.filter((a) => a.placementId === p.id);
      const hadirCount = abs.filter((a) => a.statusKehadiran === 'hadir').length;
      const izinSakitCount = abs.filter(
        (a) => a.statusKehadiran === 'izin' || a.statusKehadiran === 'sakit'
      ).length;
      const alphaCount = abs.filter((a) => a.statusKehadiran === 'alpha').length;
      const jurs = jurnalList.filter((j) => j.placementId === p.id);
      const approvedJurs = jurs.filter(
        (j) => j.statusGuru === 'disetujui' || j.statusDudi === 'disetujui'
      ).length;
      const totalHours = jurs.reduce((acc, cur) => acc + (cur.durasiJam || 0), 0);
      const visits = kunjunganList.filter((k) => k.placementId === p.id);
      const scores = penilaianList.filter((n) => n.placementId === p.id);
      const avgScore =
        scores.length > 0
          ? Math.round(
              scores.reduce((acc, cur) => acc + (cur.nilaiAkhir || 0), 0) / scores.length
            )
          : null;

      return {
        placement: p,
        absences: abs,
        totalAbsensi: abs.length,
        hadirCount,
        izinSakitCount,
        alphaCount,
        attendanceRate: abs.length > 0 ? Math.round((hadirCount / abs.length) * 100) : 0,
        journals: jurs,
        totalJurnal: jurs.length,
        approvedJurs,
        totalHours,
        visits,
        scores,
        avgScore,
      };
    });
  }, [scopedPlacements, absensiList, jurnalList, kunjunganList, penilaianList]);

  const focusedSummary =
    rows.find((r) => r.placement.id === activePlacement?.id) || rows[0] || null;

  const filteredAttendances = useMemo(() => {
    if (!focusedSummary) return [];
    return focusedSummary.absences.filter(
      (a) => attendanceFilter === 'all' || a.statusKehadiran === attendanceFilter
    );
  }, [focusedSummary, attendanceFilter]);

  const uniqueCompetencies = useMemo(() => {
    if (!focusedSummary) return [];
    return Array.from(
      new Set(
        focusedSummary.journals
          .map((j) => j.kompetensiTerkait)
          .filter(Boolean)
      )
    );
  }, [focusedSummary]);

  const handleExportCsv = () => {
    const headers = [
      'Nama Siswa',
      'Kelas',
      'Kompetensi Keahlian',
      'Perusahaan DUDI',
      'Pembimbing Sekolah',
      'Pembimbing DUDI',
      'Kehadiran (Hadir/Total)',
      'Persentase Hadir',
      'Jurnal Disetujui',
      'Total Jam PKL',
      'Kunjungan Lapangan',
      'Nilai Akhir Rata-rata',
      'Status PKL',
    ];

    const csvRows = rows.map((r) => [
      r.placement.siswaName,
      r.placement.siswaKelas,
      r.placement.siswaJurusan,
      r.placement.namaPerusahaan,
      r.placement.guruName,
      r.placement.dudiName,
      `${r.hadirCount}/${r.totalAbsensi}`,
      `${r.attendanceRate}%`,
      `${r.approvedJurs}/${r.totalJurnal}`,
      `${r.totalHours}`,
      `${r.visits.length}`,
      r.avgScore !== null ? `${r.avgScore}` : '-',
      r.placement.status,
    ]);

    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csvContent = [headers, ...csvRows]
      .map((row) => row.map(escapeCell).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-pkl-pantauvokasi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotifyToast?.('Rekapitulasi PKL (.csv) berhasil diunduh.');
  };

  const handleDownloadDraftReportDoc = () => {
    if (!focusedSummary) return;
    const p = focusedSummary.placement;
    const predicate = getPredicate(focusedSummary.avgScore);
    const guruScore = focusedSummary.scores.find((s) => s.penilaiRole === 'guru');
    const dudiScore = focusedSummary.scores.find((s) => s.penilaiRole === 'dudi');

    const journalRowsHtml = focusedSummary.journals
      .slice(0, 40)
      .map(
        (j, idx) => `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(formatIndonesianDate(j.tanggal))}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;"><strong>${escapeHtml(j.judulKegiatan)}</strong><br/><span style="color:#475569;font-size:11px;">${escapeHtml(j.deskripsiKegiatan)}</span></td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(j.kompetensiTerkait)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${j.durasiJam} jam</td>
        </tr>`
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Draf Laporan Akhir PKL - ${escapeHtml(p.siswaName)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; font-size: 13px; }
  h1, h2, h3 { color: #0b2e59; margin-bottom: 6px; }
  .header { border-bottom: 3px solid #0f3d73; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
  .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
  .meta-table td { padding: 4px 8px; vertical-align: top; }
  .data-table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 18px; font-size: 12px; }
  .data-table th { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 7px; text-align: left; }
  .sign-grid { width: 100%; margin-top: 36px; border-collapse: collapse; }
  .sign-grid td { width: 50%; text-align: center; vertical-align: top; padding: 12px; }
</style>
</head>
<body>
  <div class="header">
    <h1 style="margin:0;font-size:20px;">DRAF LAPORAN AKHIR PRAKTIK KERJA LAPANGAN (PKL)</h1>
    <p style="margin:4px 0 0;color:#475569;">Dokumen Rekapitulasi Capaian Kompetensi &amp; Kehadiran Siswa SMK — PantauVokasi</p>
  </div>

  <h2>I. Identitas Siswa &amp; Lokasi Industri (DUDI)</h2>
  <table class="meta-table">
    <tr><td style="width:210px;"><strong>Nama Siswa</strong></td><td>: ${escapeHtml(p.siswaName)}</td></tr>
    <tr><td><strong>Kelas / Kompetensi Keahlian</strong></td><td>: ${escapeHtml(p.siswaKelas)} — ${escapeHtml(p.siswaJurusan)}</td></tr>
    <tr><td><strong>Nama Perusahaan / DUDI</strong></td><td>: ${escapeHtml(p.namaPerusahaan)}</td></tr>
    <tr><td><strong>Alamat Lokasi PKL</strong></td><td>: ${escapeHtml(p.alamatPerusahaan)}</td></tr>
    <tr><td><strong>Periode Pelaksanaan</strong></td><td>: ${escapeHtml(formatIndonesianDate(p.tanggalMulai))} s.d. ${escapeHtml(formatIndonesianDate(p.tanggalSelesai))}</td></tr>
    <tr><td><strong>Guru Pembimbing Sekolah</strong></td><td>: ${escapeHtml(p.guruName)} ${p.guruNoHp ? `(${escapeHtml(p.guruNoHp)})` : ''}</td></tr>
    <tr><td><strong>Instruktur Industri (DUDI)</strong></td><td>: ${escapeHtml(p.dudiName)} ${p.dudiJabatan ? `— ${escapeHtml(p.dudiJabatan)}` : ''}</td></tr>
  </table>

  <h2>II. Rekapitulasi Kehadiran &amp; Nilai Evaluasi</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th>Hadir</th>
        <th>Izin / Sakit</th>
        <th>Alpha</th>
        <th>Persentase Kehadiran</th>
        <th>Jurnal Disetujui</th>
        <th>Total Jam Kerja</th>
        <th>Nilai Rata-rata</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.hadirCount} hari</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.izinSakitCount} hari</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.alphaCount} hari</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.attendanceRate}%</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.approvedJurs}/${focusedSummary.totalJurnal}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${focusedSummary.totalHours} jam</td>
        <td style="border:1px solid #cbd5e1;padding:6px;"><strong>${focusedSummary.avgScore !== null ? `${focusedSummary.avgScore} (${predicate.grade} - ${predicate.label})` : 'Belum Final'}</strong></td>
      </tr>
    </tbody>
  </table>

  <h2>III. Catatan Evaluasi Pembimbing</h2>
  <ul>
    <li><strong>Evaluasi Guru Pembimbing:</strong> ${escapeHtml(guruScore?.catatanEvaluasi || 'Belum ada catatan evaluasi tertulis dari guru pembimbing.')}</li>
    <li><strong>Evaluasi Instruktur Industri (DUDI):</strong> ${escapeHtml(dudiScore?.catatanEvaluasi || 'Belum ada catatan evaluasi tertulis dari instruktur industri.')}</li>
  </ul>

  <h2>IV. Ringkasan Jurnal Kegiatan &amp; Capaian Kompetensi</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        <th style="width:100px;">Tanggal</th>
        <th>Judul &amp; Uraian Aktivitas</th>
        <th style="width:180px;">Capaian Kompetensi</th>
        <th style="width:70px;text-align:center;">Durasi</th>
      </tr>
    </thead>
    <tbody>
      ${journalRowsHtml || '<tr><td colspan="5" style="border:1px solid #cbd5e1;padding:8px;text-align:center;">Belum ada jurnal kegiatan harian tercatat.</td></tr>'}
    </tbody>
  </table>

  <table class="sign-grid">
    <tr>
      <td>
        Mengetahui,<br/>Guru Pembimbing Sekolah
        <br/><br/><br/><br/>
        <strong>${escapeHtml(p.guruName)}</strong>
      </td>
      <td>
        Menyetujui,<br/>Instruktur Industri / DUDI
        <br/><br/><br/><br/>
        <strong>${escapeHtml(p.dudiName)}</strong><br/>
        <span style="font-size:11px;color:#475569;">${escapeHtml(p.namaPerusahaan)}</span>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const blob = new Blob(['\ufeff', htmlDoc], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `draf-laporan-pkl-${p.siswaName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotifyToast?.('Draf laporan akhir PKL (.doc) berhasil diunduh.');
  };

  const handleDownloadCertificatePng = async () => {
    if (!focusedSummary) return;
    const p = focusedSummary.placement;
    const predicate = getPredicate(focusedSummary.avgScore);

    const loadLogo = () =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = SCHOOL_LOGO_WATERMARK;
      });

    const logoImg = await loadLogo();

    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1130;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background & double ornamental border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(42, 42, canvas.width - 84, canvas.height - 84);

    // Centered school logo watermark (proportional to paper dimensions)
    if (logoImg && logoImg.naturalWidth > 0) {
      const innerWidth = canvas.width - 160;
      const innerHeight = canvas.height - 160;
      const ratio = Math.min(
        (innerWidth * 0.62) / logoImg.naturalWidth,
        (innerHeight * 0.84) / logoImg.naturalHeight
      );
      const drawW = logoImg.naturalWidth * ratio;
      const drawH = logoImg.naturalHeight * ratio;
      const drawX = (canvas.width - drawW) / 2;
      const drawY = (canvas.height - drawH) / 2;
      ctx.save();
      ctx.globalAlpha = 0.09;
      ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    ctx.strokeStyle = '#0F3D73';
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, canvas.width - 124, canvas.height - 124);

    // Top accent bar
    ctx.fillStyle = '#0F3D73';
    ctx.fillRect(62, 62, canvas.width - 124, 14);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0D9488';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PANTAUVOKASI · PRAKTIK KERJA LAPANGAN (PKL) SMKN 2 GARUT', 800, 150);

    ctx.fillStyle = '#0B2E59';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('SERTIFIKAT PRAKTIK KERJA LAPANGAN (PKL)', 800, 235);

    ctx.fillStyle = '#475569';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Nomor: ${certificateNumber}`, 800, 285);

    ctx.fillStyle = '#334155';
    ctx.font = '26px sans-serif';
    ctx.fillText('Dengan ini menerangkan bahwa:', 800, 365);

    ctx.fillStyle = '#0F3D73';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(p.siswaName, 800, 445);

    ctx.fillStyle = '#1E293B';
    ctx.font = '26px sans-serif';
    ctx.fillText(`${p.siswaKelas} · Kompetensi Keahlian ${p.siswaJurusan}`, 800, 498);

    ctx.fillStyle = '#334155';
    ctx.font = '25px sans-serif';
    wrapCanvasText(
      ctx,
      `Telah melaksanakan Praktik Kerja Lapangan (PKL) di ${p.namaPerusahaan} (${p.alamatPerusahaan}) pada periode ${formatIndonesianDate(
        p.tanggalMulai
      )} sampai dengan ${formatIndonesianDate(p.tanggalSelesai)} dengan total ${
        focusedSummary.totalHours
      } jam aktivitas tercatat dan tingkat kehadiran ${focusedSummary.attendanceRate}%.`,
      800,
      580,
      1220,
      40
    );

    // Score box
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(460, 715, 680, 108);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(460, 715, 680, 108);

    ctx.fillStyle = '#0B2E59';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(
      focusedSummary.avgScore !== null
        ? `Nilai Akhir: ${focusedSummary.avgScore} · Predikat ${predicate.grade} (${predicate.label})`
        : 'Status Penilaian: Draf Akhir Periode',
      800,
      778
    );

    // Signatures
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText('Guru Pembimbing Sekolah', 430, 905);
    ctx.fillText('Instruktur Industri / Pimpinan DUDI', 1170, 905);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(p.guruName, 430, 1015);
    ctx.fillText(p.dudiName, 1170, 1015);

    ctx.fillStyle = '#64748B';
    ctx.font = '20px sans-serif';
    ctx.fillText(p.namaPerusahaan, 1170, 1048);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `sertifikat-pkl-${p.siswaName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
    onNotifyToast?.('Sertifikat PKL (.png) berhasil diunduh.');
  };

  return (
    <div className="space-y-5">
      {/* Header & Global Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Rekapitulasi, Evaluasi &amp; Sertifikat PKL
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Riwayat kehadiran lengkap, catatan evaluasi dari pembimbing, draf laporan akhir, dan sertifikat PKL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {scopedPlacements.length > 1 && (
            <select
              value={focusedSummary?.placement.id || ''}
              onChange={(e) => setSelectedPlacementId(e.target.value)}
              aria-label="Pilih Siswa untuk Detail Rekap"
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-800 max-w-[240px]"
            >
              {scopedPlacements.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.siswaName} — {p.siswaKelas}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#1E5BB8]" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={rows.length === 0}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1E5BB8] disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit overflow-x-auto max-w-full no-scrollbar no-print">
        {(
          [
            { id: 'ringkasan', label: 'Ringkasan Rekap' },
            { id: 'kehadiran', label: 'Riwayat Kehadiran' },
            { id: 'evaluasi', label: 'Catatan Evaluasi Pembimbing' },
            { id: 'sertifikat', label: 'Draf Laporan & Sertifikat' },
          ] as { id: RekapTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-[#0B2E59] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {rows.length === 0 || !focusedSummary ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center text-sm text-slate-500 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
          Belum ada data penempatan PKL untuk direkap.
        </div>
      ) : (
        <>
          {/* TAB 1: Ringkasan Rekap */}
          {activeTab === 'ringkasan' && (
            <div className="space-y-4">
              {/* Highlight KPI Row for Focused Student */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <p className="text-xs font-medium text-slate-500">Kehadiran ({focusedSummary.placement.siswaName.split(' ')[0]})</p>
                  <p className="font-mono-num tabular-nums text-2xl font-bold text-[#0B2E59] mt-1">
                    {focusedSummary.attendanceRate}%
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num tabular-nums">
                    {focusedSummary.hadirCount} hadir · {focusedSummary.izinSakitCount} izin/sakit · {focusedSummary.alphaCount} alpha
                  </p>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <p className="text-xs font-medium text-slate-500">Jurnal &amp; Jam Kerja</p>
                  <p className="font-mono-num tabular-nums text-2xl font-bold text-[#0B2E59] mt-1">
                    {focusedSummary.totalHours} jam
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num tabular-nums">
                    {focusedSummary.approvedJurs} dari {focusedSummary.totalJurnal} jurnal disetujui
                  </p>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <p className="text-xs font-medium text-slate-500">Kunjungan Monitoring</p>
                  <p className="font-mono-num tabular-nums text-2xl font-bold text-[#0B2E59] mt-1">
                    {focusedSummary.visits.length} kali
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {focusedSummary.visits[0]
                      ? `Terakhir ${formatIndonesianDate(focusedSummary.visits[0].tanggalKunjungan)}`
                      : 'Belum ada kunjungan'}
                  </p>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <p className="text-xs font-medium text-slate-500">Rata-Rata Nilai Akhir</p>
                  <p className="font-mono-num tabular-nums text-2xl font-bold text-[#0D9488] mt-1">
                    {focusedSummary.avgScore !== null ? focusedSummary.avgScore : '—'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {getPredicate(focusedSummary.avgScore).label}
                  </p>
                </div>
              </div>

              {/* All Scoped Students Table */}
              <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F4F7FB] text-xs font-bold text-slate-600">
                        <th className="py-3.5 px-4">Siswa</th>
                        <th className="py-3.5 px-4">Perusahaan / DUDI</th>
                        <th className="py-3.5 px-4 text-right">Hadir</th>
                        <th className="py-3.5 px-4 text-right">Jurnal Disetujui</th>
                        <th className="py-3.5 px-4 text-right">Total Jam</th>
                        <th className="py-3.5 px-4 text-right">Kunjungan</th>
                        <th className="py-3.5 px-4 text-right">Nilai Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {rows.map((r) => {
                        const isSelected = r.placement.id === focusedSummary.placement.id;
                        return (
                          <tr
                            key={r.placement.id}
                            onClick={() => setSelectedPlacementId(r.placement.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#F4F7FB]' : 'hover:bg-[#F4F7FB]/60'
                            }`}
                          >
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-900">{r.placement.siswaName}</p>
                              <p className="text-xs text-slate-500">
                                {r.placement.siswaKelas} · {r.placement.siswaJurusan}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-slate-800">{r.placement.namaPerusahaan}</p>
                              <p className="text-xs text-slate-500">{r.placement.dudiName}</p>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num tabular-nums text-slate-700">
                              {r.hadirCount}/{r.totalAbsensi} ({r.attendanceRate}%)
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num tabular-nums text-slate-700">
                              {r.approvedJurs}/{r.totalJurnal}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num tabular-nums text-slate-700">
                              {r.totalHours} j
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num tabular-nums text-slate-700">
                              {r.visits.length}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num tabular-nums font-bold text-[#0B2E59]">
                              {r.avgScore !== null ? r.avgScore : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Riwayat Kehadiran */}
          {activeTab === 'kehadiran' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                      <CalendarCheck className="w-4 h-4 text-[#0D9488]" />
                      Riwayat Kehadiran — {focusedSummary.placement.siswaName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {focusedSummary.placement.namaPerusahaan} · Hadir {focusedSummary.hadirCount} hari · Izin/Sakit {focusedSummary.izinSakitCount} hari · Alpha {focusedSummary.alphaCount} hari
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit no-print">
                    {(['all', 'hadir', 'izin', 'sakit', 'alpha'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAttendanceFilter(st)}
                        className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                          attendanceFilter === st
                            ? 'bg-white text-[#0B2E59] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'all' ? 'Semua' : st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredAttendances.length === 0 ? (
                  <div className="py-8 text-center text-xs sm:text-sm text-slate-500 border-t border-slate-100">
                    Belum ada catatan kehadiran pada filter ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto border-t border-slate-100">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-bold text-slate-600">
                          <th className="py-3 px-3">Tanggal</th>
                          <th className="py-3 px-3">Status</th>
                          <th className="py-3 px-3">Jam Masuk / Pulang</th>
                          <th className="py-3 px-3">Lokasi / GPS</th>
                          <th className="py-3 px-3">Verifikasi DUDI</th>
                          <th className="py-3 px-3">Catatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {filteredAttendances.map((a) => (
                          <tr key={a.id} className="hover:bg-[#F4F7FB]/60">
                            <td className="py-3 px-3 font-mono-num tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                              {formatIndonesianDate(a.tanggal)}
                            </td>
                            <td className="py-3 px-3 capitalize font-bold">
                              <span
                                className={
                                  a.statusKehadiran === 'hadir'
                                    ? 'text-emerald-700'
                                    : a.statusKehadiran === 'alpha'
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                                }
                              >
                                {a.statusKehadiran}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono-num tabular-nums text-slate-700 whitespace-nowrap">
                              {a.jamMasuk || '—'} / {a.jamPulang || '—'}
                            </td>
                            <td className="py-3 px-3 text-slate-700">
                              <p className="font-medium truncate max-w-[200px]">{a.lokasiCheckIn || '—'}</p>
                              {a.koordinatMasuk && (
                                <p className="text-[11px] font-mono-num text-slate-500">
                                  {a.koordinatMasuk}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 capitalize font-semibold">
                              <span
                                className={
                                  a.verifikasiDudi === 'terverifikasi'
                                    ? 'text-emerald-700'
                                    : a.verifikasiDudi === 'ditolak'
                                    ? 'text-red-700'
                                    : 'text-slate-600'
                                }
                              >
                                {a.verifikasiDudi}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 max-w-[240px]">
                              {a.catatan || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Catatan Evaluasi Pembimbing */}
          {activeTab === 'evaluasi' && (
            <div className="space-y-4">
              {/* Evaluations from Penilaian */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#0D9488]" />
                    Catatan Evaluasi &amp; Nilai Pembimbing — {focusedSummary.placement.siswaName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Rekap penilaian akhir dan masukan tertulis dari Guru Pembimbing Sekolah serta Instruktur Industri.
                  </p>
                </div>

                {focusedSummary.scores.length === 0 ? (
                  <p className="text-xs sm:text-sm text-slate-500 py-4 border-t border-slate-100">
                    Belum ada penilaian atau catatan evaluasi dari Guru Pembimbing maupun DUDI untuk siswa ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                    {focusedSummary.scores.map((sc) => (
                      <article
                        key={sc.id}
                        className="rounded-xl border border-slate-200 bg-[#F4F7FB] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-[#1E5BB8]">
                              {sc.penilaiRole === 'dudi'
                                ? 'Instruktur Industri (DUDI)'
                                : 'Guru Pembimbing Sekolah'}
                            </p>
                            <h4 className="font-display text-base font-bold text-slate-900">
                              {sc.penilaiName}
                            </h4>
                            <p className="text-xs text-slate-500">
                              Status: {sc.status === 'final' ? 'Final' : 'Draf'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-slate-500">Nilai Akhir</p>
                            <p className="font-mono-num tabular-nums text-2xl font-bold text-[#0B2E59]">
                              {sc.nilaiAkhir}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200/80 text-center">
                          <div>
                            <p className="text-[11px] text-slate-500">Disiplin</p>
                            <p className="font-mono-num tabular-nums text-sm font-bold text-slate-900">
                              {sc.disiplin}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Teknis</p>
                            <p className="font-mono-num tabular-nums text-sm font-bold text-slate-900">
                              {sc.kompetensiTeknis}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Kerja Sama</p>
                            <p className="font-mono-num tabular-nums text-sm font-bold text-slate-900">
                              {sc.kerjaSama}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500">Inisiatif</p>
                            <p className="font-mono-num tabular-nums text-sm font-bold text-slate-900">
                              {sc.inisiatif}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/80 text-xs sm:text-sm text-slate-700 space-y-1">
                          <p className="font-bold text-slate-800">Catatan Evaluasi Pembimbing:</p>
                          <p className="leading-relaxed">
                            {sc.catatanEvaluasi || 'Tidak ada catatan tambahan.'}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {/* Field Visit Notes & Journal Revision Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-[#1E5BB8]" />
                    Temuan &amp; Tindak Lanjut Kunjungan Lapangan
                  </h4>
                  {focusedSummary.visits.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada catatan kunjungan lapangan dari guru pembimbing.
                    </p>
                  ) : (
                    <div className="space-y-3 pt-1">
                      {focusedSummary.visits.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-xl border border-slate-200/80 bg-[#F4F7FB] p-3.5 text-xs space-y-1.5"
                        >
                          <p className="font-bold text-slate-900">
                            {formatIndonesianDate(v.tanggalKunjungan)} ·{' '}
                            {v.metode === 'kunjungan_langsung'
                              ? 'Kunjungan Langsung'
                              : 'Monitoring Daring'}{' '}
                            · Kondisi: {v.kondisiSiswa.replace('_', ' ')}
                          </p>
                          <p className="text-slate-700 leading-relaxed">{v.temuanLapangan}</p>
                          <p className="text-[#0F3D73] font-semibold">
                            Tindak lanjut: {v.tindakLanjut}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-[0_1px_3px_rgba(15,61,115,0.04)]">
                  <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0D9488]" />
                    Kompetensi Dikerjakan &amp; Catatan Jurnal
                  </h4>
                  {uniqueCompetencies.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Belum ada capaian kompetensi yang tercatat pada jurnal harian.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                      {uniqueCompetencies.map((comp) => (
                        <li key={comp} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {focusedSummary.journals.some((j) => j.catatanRevisi) && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-xs font-bold text-amber-800">
                        Catatan Masukan / Revisi Jurnal Terakhir:
                      </p>
                      {focusedSummary.journals
                        .filter((j) => j.catatanRevisi)
                        .slice(0, 3)
                        .map((j) => (
                          <div
                            key={j.id}
                            className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950"
                          >
                            <span className="font-bold">
                              {formatIndonesianDate(j.tanggal)} ({j.reviewerName || 'Pembimbing'}):
                            </span>{' '}
                            {j.catatanRevisi}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Draf Laporan & Sertifikat */}
          {activeTab === 'sertifikat' && (
            <div className="space-y-5">
              {/* Action Controls Bar */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-[0_1px_3px_rgba(15,61,115,0.04)] no-print">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#0D9488]" />
                      Unduh Draf Laporan &amp; Sertifikat Akhir Periode
                    </h3>
                    <p className="text-xs text-slate-600">
                      {focusedSummary.placement.status === 'selesai' ||
                      focusedSummary.avgScore !== null
                        ? 'Dokumen siap diunduh dengan rekap kehadiran, jurnal kegiatan, dan nilai evaluasi pembimbing.'
                        : 'Dokumen berstatus Draf Akhir Periode hingga status penempatan selesai atau nilai akhir ditetapkan.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadDraftReportDoc}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-[#0F3D73] text-xs font-bold flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Unduh Draf Laporan (.doc)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCertificatePng}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold flex items-center gap-2 hover:bg-[#1E5BB8] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Unduh Sertifikat (.png)
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="text-xs font-semibold text-slate-700 flex flex-col sm:flex-row sm:items-center gap-2">
                    <span>Nomor Sertifikat:</span>
                    <input
                      type="text"
                      value={certificateNumber}
                      onChange={(e) => setCertificateNumber(e.target.value)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono-num text-slate-900 bg-[#F4F7FB] w-full sm:w-64"
                    />
                  </label>
                  <p className="text-xs text-slate-500 font-mono-num tabular-nums">
                    Kehadiran {focusedSummary.attendanceRate}% · {focusedSummary.totalHours} jam ·{' '}
                    {focusedSummary.approvedJurs} jurnal disetujui
                  </p>
                </div>
              </div>

              {/* Certificate Live Preview */}
              <article className="bg-white border-2 border-[#0F3D73] rounded-2xl p-6 sm:p-10 shadow-sm relative overflow-hidden">
                <div className="relative border border-[#0D9488]/60 rounded-xl p-6 sm:p-10 text-center bg-linear-to-b from-[#F4F7FB]/50 to-white overflow-hidden">
                  {/* Centered School Logo Watermark */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center p-6 sm:p-10"
                  >
                    <img
                      src={SCHOOL_LOGO_WATERMARK}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-[72%] sm:w-[58%] max-w-[520px] max-h-[86%] h-auto object-contain opacity-[0.09]"
                    />
                  </div>

                  <div className="relative z-10 space-y-5">
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold tracking-wider text-[#0D9488] uppercase">
                        PantauVokasi · Praktik Kerja Lapangan (PKL) SMKN 2 Garut
                      </p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2E59]">
                        Sertifikat Praktik Kerja Lapangan (PKL)
                      </h3>
                      <p className="text-xs font-mono-num text-slate-500">
                        Nomor: {certificateNumber}
                      </p>
                    </div>

                    <div className="space-y-2 py-2">
                      <p className="text-xs sm:text-sm text-slate-600">
                        Diberikan kepada peserta didik SMK:
                      </p>
                      <p className="font-display text-2xl sm:text-3xl font-bold text-[#0F3D73]">
                        {focusedSummary.placement.siswaName}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">
                        {focusedSummary.placement.siswaKelas} ·{' '}
                        {focusedSummary.placement.siswaJurusan}
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
                      Telah menyelesaikan kegiatan Praktik Kerja Lapangan (PKL) di{' '}
                      <span className="font-bold text-slate-900">
                        {focusedSummary.placement.namaPerusahaan}
                      </span>{' '}
                      ({focusedSummary.placement.alamatPerusahaan}) pada periode{' '}
                      <span className="font-mono-num tabular-nums font-semibold">
                        {formatIndonesianDate(focusedSummary.placement.tanggalMulai)}
                      </span>{' '}
                      s.d.{' '}
                      <span className="font-mono-num tabular-nums font-semibold">
                        {formatIndonesianDate(focusedSummary.placement.tanggalSelesai)}
                      </span>{' '}
                      dengan capaian{' '}
                      <span className="font-mono-num tabular-nums font-bold">
                        {focusedSummary.totalHours} jam
                      </span>{' '}
                      aktivitas kerja dan tingkat kehadiran{' '}
                      <span className="font-mono-num tabular-nums font-bold">
                        {focusedSummary.attendanceRate}%
                      </span>
                      .
                    </p>

                    <div className="max-w-md mx-auto rounded-xl border border-slate-200 bg-white/90 px-5 py-3.5">
                      <p className="text-xs text-slate-500">Hasil Evaluasi Akhir PKL</p>
                      <p className="font-display text-lg font-bold text-[#0B2E59] font-mono-num tabular-nums mt-0.5">
                        {focusedSummary.avgScore !== null
                          ? `Nilai ${focusedSummary.avgScore} · Predikat ${
                              getPredicate(focusedSummary.avgScore).grade
                            } (${getPredicate(focusedSummary.avgScore).label})`
                          : 'Dalam Proses Evaluasi Akhir'}
                      </p>
                    </div>

                    <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-2xl mx-auto text-xs sm:text-sm">
                      <div className="space-y-12">
                        <p className="text-slate-600">Guru Pembimbing Sekolah</p>
                        <div>
                          <p className="font-bold text-slate-900">
                            {focusedSummary.placement.guruName}
                          </p>
                          <p className="text-xs text-slate-500">Pembimbing Akademik</p>
                        </div>
                      </div>
                      <div className="space-y-12">
                        <p className="text-slate-600">Instruktur Industri / DUDI</p>
                        <div>
                          <p className="font-bold text-slate-900">
                            {focusedSummary.placement.dudiName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {focusedSummary.placement.namaPerusahaan}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          )}
        </>
      )}
    </div>
  );
}
