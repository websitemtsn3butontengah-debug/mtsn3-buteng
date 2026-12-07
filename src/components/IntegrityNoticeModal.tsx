import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { AppSection } from './Navbar';

interface IntegrityNoticeModalProps {
  onNavigate: (section: AppSection) => void;
}

export function IntegrityNoticeModal({ onNavigate }: IntegrityNoticeModalProps) {
  const [isOpen, setIsOpen] = useState(true);

  const handleClose = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const posterSrc = `${import.meta.env.BASE_URL}assets/aistudio/Poster_Integritas_MTsN_3_Buton_Tengah_11ac742f.png`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="integrity-notice-title"
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white border border-stone-200 rounded-xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-xl"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-200">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0" />
            <h2
              id="integrity-notice-title"
              className="font-serif text-sm sm:text-base font-semibold text-stone-900 truncate"
            >
              Maklumat &amp; Kampanye Anti-Gratifikasi
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup pemberitahuan"
            onClick={handleClose}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Poster Image */}
        <div className="p-3 sm:p-4 bg-[#FAF9F6]">
          <div className="w-full rounded-lg overflow-hidden border border-stone-200 bg-white">
            <img
              src={posterSrc}
              alt="Poster Stop Gratifikasi MTsN 3 Buton Tengah — Berintegritas, Melayani dengan Hati, Bersih Melayani Tanpa Gratifikasi"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[62vh] object-contain mx-auto block"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-stone-200 bg-white flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              handleClose();
              onNavigate('zi');
            }}
            className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lihat Zona Integritas
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup &amp; Masuk Website
          </button>
        </div>
      </div>
    </div>
  );
}
