import { useEffect, useState } from 'react';
import { Camera, Radio, X, ZoomIn } from 'lucide-react';
import type { FotoReale } from '../types/antenna';

interface RealAntennaCardProps {
  foto: FotoReale;
  isOpen: boolean;
  onClose: () => void;
  onImageError?: () => void;
}

export function RealAntennaCard({
  foto,
  isOpen,
  onClose,
  onImageError,
}: RealAntennaCardProps) {
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLightboxOpen(false);
  }, [foto.url]);

  useEffect(() => {
    if (!isOpen) {
      setLightboxOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (failed) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden={!isOpen}
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen
            ? 'mt-4 grid-rows-[1fr] opacity-100'
            : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <section className="rounded-xl border border-indigo-200/80 bg-white p-4 shadow-xs sm:p-5">
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <button
                  type="button"
                  tabIndex={isOpen ? 0 : -1}
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Ingrandisci fotografia: ${foto.titolo}`}
                  className="group relative block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100/80 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <img
                    src={foto.url}
                    alt={foto.titolo}
                    loading="lazy"
                    onError={() => {
                      setFailed(true);
                      onImageError?.();
                    }}
                    className="h-44 w-full object-contain transition-transform duration-200 group-hover:scale-[1.02] sm:h-48"
                  />
                  <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2 py-1 text-[10px] font-medium text-white opacity-90 transition-opacity group-hover:opacity-100">
                    <ZoomIn className="h-3 w-3" />
                    Ingrandisci
                  </span>
                </button>
              </div>

              <div className="flex flex-col justify-between gap-2.5 sm:col-span-7">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-indigo-600" />
                    <span className="text-xs font-semibold tracking-wide text-indigo-700 uppercase">
                      Antenna nella realtà
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={onClose}
                    aria-label="Chiudi pannello foto reale"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <X className="h-3.5 w-3.5" />
                    Chiudi
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-bold tracking-tight text-slate-900">
                    {foto.titolo}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                    {foto.didascalia}
                  </p>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200/70 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                    <Radio className="h-3 w-3 shrink-0" />
                    <span>{foto.applicazioni}</span>
                  </div>
                  {foto.autore && (
                    <p
                      className="truncate text-[10px] text-slate-400"
                      title={foto.autore}
                    >
                      Foto: {foto.autore}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={foto.titolo}
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">
                  {foto.titolo}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Chiudi ingrandimento"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-center bg-slate-950/95 p-4">
              <img
                src={foto.url}
                alt={foto.titolo}
                className="max-h-[64vh] w-auto max-w-full rounded-lg object-contain"
              />
            </div>

            <div className="space-y-2 border-t border-slate-100 bg-white px-5 py-4">
              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                {foto.didascalia}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200/70 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  <Radio className="h-3.5 w-3.5" />
                  {foto.applicazioni}
                </span>
                {foto.autore && (
                  <span className="text-[11px] text-slate-400">
                    Fonte / Autore: {foto.autore}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
