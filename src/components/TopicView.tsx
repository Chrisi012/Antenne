import { useEffect, useState } from 'react';
import { BookOpen, Sigma } from 'lucide-react';
import type { Argomento } from '../types/antenna';
import { KatexFormula } from './KatexFormula';
import { LiveMetricsBar } from './LiveMetricsBar';
import { ParameterControls } from './ParameterControls';
import { TopicChart } from './TopicChart';
import { AntennaSchematic } from './AntennaSchematic';
import { RealAntennaCard } from './RealAntennaCard';

interface TopicViewProps {
  moduleName: string;
  argomento: Argomento;
}

function buildDefaults(argomento: Argomento): Record<string, number> {
  const defaults: Record<string, number> = {};
  for (const p of argomento.parametri ?? []) {
    defaults[p.nome] = p.default;
  }
  return defaults;
}

export function TopicView({ moduleName, argomento }: TopicViewProps) {
  const [params, setParams] = useState<Record<string, number>>(() =>
    buildDefaults(argomento)
  );
  const [activeParamKey, setActiveParamKey] = useState<string | null>(null);
  const [hoveredAngleDeg, setHoveredAngleDeg] = useState<number | null>(null);
  const [photoHidden, setPhotoHidden] = useState(false);

  useEffect(() => {
    setParams(buildDefaults(argomento));
    setActiveParamKey(null);
    setHoveredAngleDeg(null);
    setPhotoHidden(false);
  }, [argomento]);

  const handleParamChange = (name: string, value: number) => {
    setParams((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyPreset = (presetValues: Record<string, number>) => {
    const next = buildDefaults(argomento);
    for (const p of argomento.parametri ?? []) {
      if (typeof presetValues[p.nome] === 'number' && Number.isFinite(presetValues[p.nome])) {
        next[p.nome] = Math.min(p.max, Math.max(p.min, presetValues[p.nome]));
      }
    }
    setParams(next);
  };

  const handleReset = () => {
    setParams(buildDefaults(argomento));
  };

  const showRealPhoto = Boolean(argomento.foto_reale) && !photoHidden;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header, Explanation, Main Formula & Live Metrics */}
      <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-1 text-xs font-semibold tracking-wider text-indigo-600 uppercase">
          {moduleName}
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {argomento.titolo}
        </h2>

        <div className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-slate-700">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <p>{argomento.spiegazione}</p>
        </div>

        {/* Main Formula */}
        {argomento.formula_latex && (
          <div className="mt-5 rounded-lg border border-indigo-100 bg-indigo-50/50 px-4 py-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
              <Sigma className="h-3.5 w-3.5" />
              Formula principale
            </div>
            <div className="text-slate-900">
              <KatexFormula latex={argomento.formula_latex} displayMode />
            </div>
          </div>
        )}

        {/* Live Metrics Bar */}
        <LiveMetricsBar argomento={argomento} params={params} />
      </header>

      {/* Chart + Controls Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {showRealPhoto && argomento.foto_reale ? (
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-12">
              <div className="md:col-span-7">
                <AntennaSchematic
                  argomento={argomento}
                  params={params}
                  activeParamKey={activeParamKey}
                  hoveredAngleDeg={hoveredAngleDeg}
                />
              </div>
              <div className="md:col-span-5">
                <RealAntennaCard
                  foto={argomento.foto_reale}
                  onImageError={() => setPhotoHidden(true)}
                />
              </div>
            </div>
          ) : (
            <AntennaSchematic
              argomento={argomento}
              params={params}
              activeParamKey={activeParamKey}
              hoveredAngleDeg={hoveredAngleDeg}
            />
          )}
          <TopicChart
            argomento={argomento}
            params={params}
            onHoverAngle={setHoveredAngleDeg}
          />
        </div>
        <div className="xl:col-span-4">
          <ParameterControls
            parametri={argomento.parametri}
            presets={argomento.presets}
            values={params}
            activeParamKey={activeParamKey}
            onChange={handleParamChange}
            onApplyPreset={handleApplyPreset}
            onActiveParamChange={setActiveParamKey}
            onReset={handleReset}
          />
        </div>
      </div>
    </div>
  );
}
