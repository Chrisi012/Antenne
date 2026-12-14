import { useMemo } from 'react';
import { Activity } from 'lucide-react';
import type { Argomento } from '../types/antenna';
import { computeLiveMetrics, type LiveMetricItem } from '../utils/metrics';

interface LiveMetricsBarProps {
  argomento: Argomento;
  params: Record<string, number>;
}

const TONE_CLASSES: Record<NonNullable<LiveMetricItem['tone']>, string> = {
  indigo: 'border-indigo-200/80 bg-indigo-50/60 text-indigo-950',
  emerald: 'border-emerald-200/80 bg-emerald-50/60 text-emerald-950',
  amber: 'border-amber-200/80 bg-amber-50/70 text-amber-950',
  rose: 'border-rose-200/80 bg-rose-50/60 text-rose-950',
  slate: 'border-slate-200 bg-slate-50/70 text-slate-900',
};

const LABEL_CLASSES: Record<NonNullable<LiveMetricItem['tone']>, string> = {
  indigo: 'text-indigo-700',
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
  slate: 'text-slate-500',
};

export function LiveMetricsBar({ argomento, params }: LiveMetricsBarProps) {
  const metrics = useMemo(
    () => computeLiveMetrics(argomento, params),
    [argomento, params]
  );

  if (metrics.length === 0) return null;

  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/40 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
        <Activity className="h-3.5 w-3.5 text-indigo-600" />
        Cruscotto Live — Figure di Merito
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => {
          const tone = m.tone ?? 'slate';
          return (
            <div
              key={m.label}
              className={`rounded-lg border px-3 py-2 transition-colors ${TONE_CLASSES[tone]}`}
            >
              <div
                className={`truncate text-[11px] font-semibold ${LABEL_CLASSES[tone]}`}
                title={m.label}
              >
                {m.label}
              </div>
              <div className="mt-0.5 truncate font-mono text-sm font-bold tabular-nums">
                {m.value}
              </div>
              {m.subtext && (
                <div
                  className="mt-0.5 truncate text-[11px] text-slate-500"
                  title={m.subtext}
                >
                  {m.subtext}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
