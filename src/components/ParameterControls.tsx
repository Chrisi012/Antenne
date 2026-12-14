import { RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { Parametro, Preset } from '../types/antenna';
import { KatexFormula } from './KatexFormula';

interface ParameterControlsProps {
  parametri: Parametro[];
  presets?: Preset[];
  values: Record<string, number>;
  activeParamKey?: string | null;
  onChange: (name: string, value: number) => void;
  onApplyPreset?: (values: Record<string, number>) => void;
  onActiveParamChange?: (paramKey: string | null) => void;
  onReset: () => void;
}

function isPresetActive(
  preset: Preset,
  values: Record<string, number>
): boolean {
  const entries = Object.entries(preset.values);
  if (entries.length === 0) return false;
  return entries.every(([k, v]) => {
    const current = values[k];
    return typeof current === 'number' && Math.abs(current - v) <= 1e-3;
  });
}

export function ParameterControls({
  parametri,
  presets,
  values,
  activeParamKey,
  onChange,
  onApplyPreset,
  onActiveParamChange,
  onReset,
}: ParameterControlsProps) {
  if (!parametri || parametri.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Parametri interattivi
          </h3>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {presets && presets.length > 0 && onApplyPreset && (
        <div className="mb-5 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Preset didattici (Casi notevoli)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const active = isPresetActive(preset, values);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onApplyPreset(preset.values)}
                  className={`rounded-md border px-2.5 py-1 text-left text-xs font-medium transition-all ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                      : 'border-indigo-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-4">
        {parametri.map((param) => {
          const currentVal = values[param.nome] ?? param.default;
          const isHighlighted = activeParamKey === param.nome;

          const handleNumericChange = (raw: string) => {
            const parsed = parseFloat(raw);
            if (!Number.isNaN(parsed)) {
              const clamped = Math.min(param.max, Math.max(param.min, parsed));
              onChange(param.nome, clamped);
            }
          };

          return (
            <div
              key={param.nome}
              onMouseEnter={() => onActiveParamChange?.(param.nome)}
              onMouseLeave={() => onActiveParamChange?.(null)}
              className={`-mx-2 space-y-1.5 rounded-lg px-2 py-2 transition-colors ${
                isHighlighted
                  ? 'bg-indigo-50/80 ring-1 ring-indigo-300'
                  : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      <KatexFormula latex={param.simbolo_latex || param.nome} />
                    </span>
                    {param.unita && param.unita !== 'adim' && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        <KatexFormula latex={param.unita} />
                      </span>
                    )}
                    {param.unita === 'adim' && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        adim.
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{param.descrizione}</p>
                </div>

                <input
                  type="number"
                  value={currentVal}
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  onFocus={() => onActiveParamChange?.(param.nome)}
                  onBlur={() => onActiveParamChange?.(null)}
                  onChange={(e) => handleNumericChange(e.target.value)}
                  className="w-24 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-right font-mono text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  aria-label={param.descrizione}
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="w-10 font-mono text-[10px] text-slate-400">
                  {param.min}
                </span>
                <input
                  type="range"
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  value={currentVal}
                  onPointerDown={() => onActiveParamChange?.(param.nome)}
                  onPointerUp={() => onActiveParamChange?.(null)}
                  onFocus={() => onActiveParamChange?.(param.nome)}
                  onBlur={() => onActiveParamChange?.(null)}
                  onChange={(e) => onChange(param.nome, parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
                  aria-label={`Slider ${param.nome}`}
                />
                <span className="w-10 text-right font-mono text-[10px] text-slate-400">
                  {param.max}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
