export interface GpsCaptureResult {
  ok: boolean;
  formatted: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  errorMessage?: string;
}

export function captureCurrentGps(): Promise<GpsCaptureResult> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        ok: false,
        formatted: '',
        errorMessage: 'Browser atau perangkat ini tidak mendukung GPS Geolocation.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        resolve({
          ok: true,
          latitude: lat,
          longitude: lng,
          accuracy: acc,
          formatted: `${lat}, ${lng} (±${acc}m)`,
        });
      },
      (err) => {
        let msg = 'Gagal mengambil koordinat GPS.';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'Izin akses lokasi ditolak. Aktifkan izin lokasi di browser agar titik koordinat DUDI tercatat.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = 'Sinyal GPS tidak tersedia saat ini. Coba aktifkan GPS/lokasi perangkat.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Waktu pencarian lokasi GPS habis. Tekan Muat Ulang GPS.';
        }
        resolve({
          ok: false,
          formatted: '',
          errorMessage: msg,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memproses gambar.'));
    img.src = src;
  });
}

export function compressVideoFrame(
  video: HTMLVideoElement,
  maxDim = 480,
  maxLength = 185000
): string {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const targetW = Math.max(160, Math.round(vw * scale));
  const targetH = Math.max(120, Math.round(vh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Mirror horizontally for front selfie camera natural preview
  ctx.translate(targetW, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, targetW, targetH);

  const qualities = [0.72, 0.58, 0.45, 0.35];
  for (const q of qualities) {
    const dataUrl = canvas.toDataURL('image/jpeg', q);
    if (dataUrl.length <= maxLength) return dataUrl;
  }
  return canvas.toDataURL('image/jpeg', 0.3).slice(0, maxLength);
}

export async function compressImageFile(
  file: File,
  maxDim = 560,
  maxLength = 185000
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const targetW = Math.max(120, Math.round(img.width * scale));
    const targetH = Math.max(120, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Kanvas gambar tidak tersedia.');

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const qualities = [0.74, 0.6, 0.48, 0.36];
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= maxLength) return dataUrl;
    }
    throw new Error('Ukuran gambar terlalu besar setelah dikompresi.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function readProofDocument(file: File): Promise<{
  dataUrl: string;
  fileName: string;
}> {
  const cleanName = file.name.trim().slice(0, 120) || 'bukti-surat';

  if (file.type.startsWith('image/')) {
    const compressed = await compressImageFile(file, 900, 235000);
    return { dataUrl: compressed, fileName: cleanName };
  }

  if (file.type === 'application/pdf') {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca berkas PDF.'));
      reader.readAsDataURL(file);
    });
    if (dataUrl.length > 245000) {
      throw new Error(
        'Ukuran PDF terlalu besar (maksimal ±175 KB). Silakan unggah foto/scan surat dalam format JPG/PNG.'
      );
    }
    return { dataUrl, fileName: cleanName };
  }

  throw new Error('Format berkas tidak didukung. Gunakan foto (JPG/PNG) atau PDF.');
}
