import { Download, FileText, MapPin, X } from 'lucide-react';

export interface MediaPreviewItem {
  title: string;
  subtitle?: string;
  dataUrl: string;
  fileName?: string;
  koordinat?: string;
}

interface MediaPreviewModalProps {
  item: MediaPreviewItem | null;
  onClose: () => void;
}

export function MediaPreviewModal({ item, onClose }: MediaPreviewModalProps) {
  if (!item) return null;

  const isPdf = item.dataUrl.startsWith('data:application/pdf');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 truncate">
              {item.title}
            </h3>
            {item.subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {item.koordinat && (
          <div className="flex items-center gap-2 text-xs font-mono-num tabular-nums text-[#0D9488] bg-teal-50/70 border border-teal-200/80 rounded-xl px-3.5 py-2">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Koordinat GPS: {item.koordinat}</span>
          </div>
        )}

        {isPdf ? (
          <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-6 text-center space-y-3">
            <FileText className="w-10 h-10 text-[#0F3D73] mx-auto" />
            <p className="text-xs font-semibold text-slate-800">
              {item.fileName || 'bukti-surat.pdf'}
            </p>
            <a
              href={item.dataUrl}
              download={item.fileName || 'bukti-surat.pdf'}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#0F3D73] text-white text-xs font-bold hover:bg-[#1E5BB8]"
            >
              <Download className="w-4 h-4" />
              Unduh Dokumen PDF
            </a>
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
            <img
              src={item.dataUrl}
              alt={item.title}
              className="w-full max-h-[60vh] object-contain mx-auto"
            />
          </div>
        )}
      </div>
    </div>
  );
}
