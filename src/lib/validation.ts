// Defensive validation and sanitization helpers synchronized with firebase-blueprint.json

export const FIELD_LIMITS = {
  idMax: 128,
  displayNameMax: 100,
  nisnMax: 20,
  nipMax: 30,
  kelasMax: 40,
  jurusanMax: 100,
  noHpMax: 25,
  companyMax: 120,
  addressMax: 250,
  jabatanMax: 80,
  lokasiMax: 160,
  koordinatMax: 100,
  fotoMax: 200000,
  buktiSuratMax: 250000,
  buktiSuratNamaMax: 120,
  catatanAbsensiMax: 400,
  judulJurnalMax: 160,
  deskripsiJurnalMax: 2000,
  kendalaTeknisMax: 800,
  kompetensiMax: 160,
  catatanRevisiMax: 600,
  temuanMax: 1500,
  tindakLanjutMax: 800,
  catatanEvaluasiMax: 800,
  notifTitleMax: 140,
  notifMessageMax: 500,
  chatTextMax: 1500,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const NISN_PATTERN = /^[0-9A-Za-z-]+$/;
export const NIP_PATTERN = /^[0-9A-Za-z\-\s]+$/;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function clampDuration(value: number): number {
  if (Number.isNaN(value)) return 1;
  return Math.max(0.5, Math.min(16, Math.round(value * 2) / 2));
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function makeSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${Date.now()}_${rand}`;
}

export function formatIndonesianDate(dateStr: string): string {
  if (!DATE_PATTERN.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d} ${months[(m - 1) % 12]} ${y}`;
}
