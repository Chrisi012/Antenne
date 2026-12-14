import { useEffect, useState } from 'react';
import { Camera, Radio, X, ZoomIn } from 'lucide-react';
import type { FotoReale } from '../types/antenna';

interface RealAntennaCardProps {
  foto: FotoReale;
  onImageError?: () => void;
}

export function RealAntennaCard({ foto, onImageError }: RealAntennaCardProps) {
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLightboxOpen(false);
  }, [foto.url]);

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
      <section className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Antenna nella realtà
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            <ZoomIn className="h-3 w-3" />
            Clicca per ingrandire
          </span>
        </div>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Ingrandisci fotografia: ${foto.titolo}`}
          className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100/80 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          <img
            src={foto.url}
            alt={foto.titolo}
            loading="lazy"
            onError={() => {
              setFailed(true);
              onImageError?.();
            }}
            className="h-52 w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
          <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
            <ZoomIn className="h-3 w-3" />
            Zoom
          </span>
        </button>

        <div className="mt-3 flex flex-1 flex-col justify-between gap-2.5">
          <div>
            <h4 className="text-xs font-bold tracking-tight text-slate-900 sm:text-sm">
              {foto.titolo}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {foto.didascalia}
            </p>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200/70 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
              <Radio className="h-3 w-3 shrink-0" />
              <span>{foto.applicazioni}</span>
            </div>
            {foto.autore && (
              <p className="truncate text-[10px] text-slate-400" title={foto.autore}>
                Foto: {foto.autore}
              </p>
            )}
          </div>
        </div>
      </section>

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
