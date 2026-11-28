import { useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

export function BrandLogo({ compact = false, showTagline = false }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`${
          compact ? 'w-10 h-10 rounded-xl' : 'w-14 h-14 rounded-2xl'
        } bg-white border border-slate-200/90 shadow-2xs overflow-hidden shrink-0 flex items-center justify-center p-0.5`}
      >
        {!imgError ? (
          <img
            src="/assets/aistudio/image_5be3b8f6_0eef75da.jpg"
            alt="Logo PantauVokasi"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <div className="w-full h-full bg-[#0F3D73] text-white flex items-center justify-center rounded-lg">
            <GraduationCap className={compact ? 'w-5 h-5' : 'w-7 h-7'} />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className="font-display font-extrabold tracking-tight text-slate-900 whitespace-nowrap truncate text-base sm:text-lg leading-none">
          <span className="text-[#0B2E59]">Pantau</span>
          <span className="text-[#0D9488]">Vokasi</span>
        </div>
        {showTagline && (
          <p className="text-xs font-medium text-slate-500 truncate mt-1">
            Sinergi, Pantau Akurat, Vokasi Hebat
          </p>
        )}
      </div>
    </div>
  );
}
