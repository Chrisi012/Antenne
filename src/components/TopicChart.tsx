import { useEffect, useMemo, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import createPlotlyComponent from 'react-plotly.js/factory';
import type { PlotlyHoverEvent } from 'react-plotly.js/factory';
import { Pin, X } from 'lucide-react';
import type { Argomento } from '../types/antenna';
import {
  DB_FLOOR,
  evaluateCartesian,
  evaluatePolar,
  evaluateSpherical3D,
  linspace,
} from '../utils/mathEval';
import {
  evaluateEHGrid3D,
  evaluateSphericalPattern3D,
} from '../utils/pattern3d';

const Plot = createPlotlyComponent(Plotly);

interface TopicChartProps {
  argomento: Argomento;
  params: Record<string, number>;
  onHoverAngle?: (angleDeg: number | null) => void;
}

type PolarScale = 'linear' | 'db';
type PolarViewMode = 'polar_2d' | 'spherical_3d' | 'eh_surface_3d';

type ChartSnapshot =
  | {
      kind: 'cartesian';
      x: number[];
      y: (number | null)[];
    }
  | {
      kind: 'polar';
      thetaDeg: number[];
      rLinear: number[];
      rDb: number[];
      rLinearE?: number[];
      rDbE?: number[];
    };

const AXIS_LABELS: Record<string, string> = {
  r: 'Distanza r',
  z: 'Distanza di propagazione z [m]',
  z_lambda: 'Posizione normalizzata z / λ',
  r_lambda: 'Distanza normalizzata r / λ',
  omega_t_deg: 'Fase temporale ωt [°]',
  theta: 'Angolo θ [rad]',
  theta_1: 'Larghezza fascio θ₁ [rad]',
  theta_a: 'Angolo antenna θₐ [rad]',
  R_A: 'Resistenza d’antenna Rₐ [Ω]',
  f: 'Frequenza f [MHz]',
  L: 'Attenuazione L [dB]',
  l_lambda: 'Lunghezza elettrica l / λ',
  f_d: 'Rapporto focale f / D',
  r_1_su_r: 'Posizione relativa r₁ / r',
  R: 'Distanza bersaglio R [km]',
};

function getAxisLabel(name: string): string {
  return AXIS_LABELS[name] ?? name;
}

const MULTI_S_VALUES = [0.1, 0.7, 0.8, 0.9, 1.0] as const;
const MULTI_S_COLORS = ['#4f46e5', '#0284c7', '#059669', '#d97706', '#e11d48'] as const;

function evalCornerAxisAF(sLambda: number, nOrder: number): number {
  const nInt = Math.max(1, Math.round(nOrder));
  let re = 0;
  let im = 0;
  for (let m = 0; m < 2 * nInt; m++) {
    const sign = m % 2 === 0 ? 1 : -1;
    const arg = 2 * Math.PI * sLambda * Math.cos((m * Math.PI) / nInt);
    re += sign * Math.cos(arg);
    im += sign * Math.sin(arg);
  }
  return Math.sqrt(re * re + im * im);
}

export function TopicChart({ argomento, params, onHoverAngle }: TopicChartProps) {
  const [polarScale, setPolarScale] = useState<PolarScale>('linear');
  const [polarViewMode, setPolarViewMode] = useState<PolarViewMode>('polar_2d');
  const [multiSCompare, setMultiSCompare] = useState(false);
  const [snapshot, setSnapshot] = useState<ChartSnapshot | null>(null);

  useEffect(() => {
    setSnapshot(null);
  }, [argomento.id]);

  const handleFixSnapshot = () => {
    if (argomento.tipo_grafico === 'cartesiano_2d') {
      const res = evaluateCartesian(argomento, params);
      if (!res.error) {
        setSnapshot({ kind: 'cartesian', x: res.x, y: res.y });
      }
      return;
    }
    if (argomento.tipo_grafico === 'polare_2d') {
      const res = evaluatePolar(argomento, params);
      if (res.error) return;
      const resE = argomento.funzione_js_piano_e
        ? evaluatePolar(argomento, params, argomento.funzione_js_piano_e)
        : null;
      setSnapshot({
        kind: 'polar',
        thetaDeg: res.thetaDeg,
        rLinear: res.rLinear,
        rDb: res.rDb,
        rLinearE: resE && !resE.error ? resE.rLinear : undefined,
        rDbE: resE && !resE.error ? resE.rDb : undefined,
      });
    }
  };

  const canSnapshot =
    argomento.tipo_grafico === 'cartesiano_2d' ||
    (argomento.tipo_grafico === 'polare_2d' &&
      polarViewMode === 'polar_2d' &&
      !(argomento.id === 'riflettore_piano_angolare' && multiSCompare));

  const chartContent = useMemo(() => {
    if (argomento.tipo_grafico === 'cartesiano_2d') {
      const res = evaluateCartesian(argomento, params);
      if (res.error) return { error: res.error };

      const hasSnap = snapshot?.kind === 'cartesian';
      const traces: Record<string, unknown>[] = [];
      if (hasSnap) {
        traces.push({
          type: 'scatter',
          mode: 'lines',
          name: 'Riferimento (Snapshot)',
          x: snapshot.x,
          y: snapshot.y,
          line: { color: '#f97316', width: 2, dash: 'dash' },
          hovertemplate: `Rif. · ${argomento.asse_x.nome}: %{x:.4g}<br>Valore: %{y:.4g}<extra></extra>`,
        });
      }
      traces.push({
        type: 'scatter',
        mode: 'lines',
        name: 'Curva attiva',
        x: res.x,
        y: res.y,
        line: { color: '#4f46e5', width: 2.5 },
        hovertemplate: `${argomento.asse_x.nome}: %{x:.4g}<br>Valore: %{y:.4g}<extra></extra>`,
      });

      return {
        data: traces,
        layout: {
          autosize: true,
          showlegend: hasSnap,
          legend: hasSnap
            ? {
                orientation: 'h',
                x: 0.5,
                xanchor: 'center',
                y: -0.22,
                font: { size: 11, color: '#334155' },
              }
            : undefined,
          margin: { l: 64, r: 24, t: 24, b: hasSnap ? 68 : 56 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: '#ffffff',
          xaxis: {
            title: {
              text: getAxisLabel(argomento.asse_x.nome),
              font: { size: 13, color: '#334155' },
            },
            gridcolor: '#e2e8f0',
            zerolinecolor: '#94a3b8',
            tickfont: { size: 11, color: '#475569' },
          },
          yaxis: {
            title: {
              text: 'Valore calcolato',
              font: { size: 13, color: '#334155' },
            },
            gridcolor: '#e2e8f0',
            zerolinecolor: '#94a3b8',
            tickfont: { size: 11, color: '#475569' },
          },
          hovermode: 'x unified',
        },
      };
    }

    if (argomento.tipo_grafico === 'polare_2d') {
      if (polarViewMode === 'spherical_3d') {
        const res = evaluateSphericalPattern3D(argomento, params);
        return {
          subtitle: `Lobo sferico 3D normalizzato (0–1) · ${res.planeSummary} · trascina per ruotare`,
          data: [
            {
              type: 'surface',
              x: res.x,
              y: res.y,
              z: res.z,
              surfacecolor: res.r,
              colorscale: 'Jet',
              cmin: 0,
              cmax: 1,
              colorbar: {
                title: { text: '|E| norm.', font: { size: 11 } },
                thickness: 14,
                len: 0.75,
              },
              hovertemplate:
                'X: %{x:.3f}<br>Y: %{y:.3f}<br>Z: %{z:.3f}<br>|E|: %{surfacecolor:.3f}<extra></extra>',
            },
          ],
          layout: {
            autosize: true,
            margin: { l: 0, r: 0, t: 16, b: 0 },
            paper_bgcolor: 'transparent',
            scene: {
              aspectmode: 'data',
              xaxis: {
                title: { text: res.xAxisLabel, font: { size: 11 } },
                gridcolor: '#e2e8f0',
              },
              yaxis: {
                title: { text: res.yAxisLabel, font: { size: 11 } },
                gridcolor: '#e2e8f0',
              },
              zaxis: {
                title: { text: res.zAxisLabel, font: { size: 11 } },
                gridcolor: '#e2e8f0',
              },
              camera: {
                eye: { x: 1.5, y: 1.5, z: 1.15 },
              },
            },
          },
        };
      }

      if (polarViewMode === 'eh_surface_3d') {
        const res = evaluateEHGrid3D(argomento, params);
        return {
          subtitle: `Superficie 3D E-H (ampiezza relativa 0–1 su griglia θ_H × θ_E, stile Balanis Fig. 13.10) · ${res.planeSummary}`,
          data: [
            {
              type: 'surface',
              x: res.thetaEDeg,
              y: res.thetaHDeg,
              z: res.amplitude,
              surfacecolor: res.amplitude,
              colorscale: 'Jet',
              cmin: 0,
              cmax: 1,
              colorbar: {
                title: { text: '|E| rel.', font: { size: 11 } },
                thickness: 14,
                len: 0.75,
              },
              hovertemplate:
                'θ_E: %{x:.1f}°<br>θ_H: %{y:.1f}°<br>|E|: %{z:.3f}<extra></extra>',
            },
          ],
          layout: {
            autosize: true,
            margin: { l: 0, r: 0, t: 16, b: 0 },
            paper_bgcolor: 'transparent',
            scene: {
              aspectmode: 'manual',
              aspectratio: { x: 1, y: 1, z: 0.75 },
              xaxis: {
                title: { text: res.eLabel, font: { size: 11 } },
                gridcolor: '#e2e8f0',
              },
              yaxis: {
                title: { text: res.hLabel, font: { size: 11 } },
                gridcolor: '#e2e8f0',
              },
              zaxis: {
                title: { text: 'Ampiezza relativa |E|', font: { size: 11 } },
                range: [0, 1],
                gridcolor: '#e2e8f0',
              },
              camera: {
                eye: { x: 1.55, y: -1.55, z: 1.1 },
              },
            },
          },
        };
      }

      const isDb = polarScale === 'db';
      const isCornerMultiS =
        argomento.id === 'riflettore_piano_angolare' && multiSCompare;

      if (isCornerMultiS) {
        const multiTraces: Record<string, unknown>[] = [];
        for (let idx = 0; idx < MULTI_S_VALUES.length; idx++) {
          const sVal = MULTI_S_VALUES[idx];
          const resS = evaluatePolar(argomento, { ...params, s_lambda: sVal });
          if (resS.error) return { error: resS.error };
          multiTraces.push({
            type: 'scatterpolar',
            mode: 'lines',
            name: `s/λ = ${sVal.toFixed(1)}`,
            theta: resS.thetaDeg,
            r: isDb ? resS.rDb : resS.rLinear,
            line: { color: MULTI_S_COLORS[idx], width: 2.1 },
            hovertemplate: isDb
              ? `s/λ=${sVal.toFixed(1)} · θ: %{theta:.1f}°<br>Livello: %{r:.2f} dB<extra></extra>`
              : `s/λ=${sVal.toFixed(1)} · θ: %{theta:.1f}°<br>Ampiezza: %{r:.4g}<extra></extra>`,
          });
        }
        return {
          subtitle: `Confronto multi-s (Fig. 15.5 Balanis) nel Piano H (|φ| ≤ α/2) · N = ${Math.round(params.N ?? 2)}`,
          data: multiTraces,
          layout: {
            autosize: true,
            showlegend: true,
            legend: {
              orientation: 'h',
              x: 0.5,
              xanchor: 'center',
              y: -0.08,
              font: { size: 11, color: '#334155' },
            },
            margin: { l: 48, r: 48, t: 36, b: 56 },
            paper_bgcolor: 'transparent',
            polar: {
              bgcolor: '#ffffff',
              angularaxis: {
                direction: 'clockwise',
                rotation: 90,
                dtick: 30,
                gridcolor: '#e2e8f0',
                linecolor: '#cbd5e1',
                tickfont: { size: 11, color: '#475569' },
                ticksuffix: '°',
              },
              radialaxis: isDb
                ? {
                    range: [DB_FLOOR, 0],
                    dtick: 10,
                    ticksuffix: ' dB',
                    gridcolor: '#e2e8f0',
                    linecolor: '#cbd5e1',
                    tickfont: { size: 10, color: '#475569' },
                    angle: 45,
                  }
                : {
                    rangemode: 'tozero',
                    gridcolor: '#e2e8f0',
                    linecolor: '#cbd5e1',
                    tickfont: { size: 10, color: '#475569' },
                    angle: 45,
                  },
            },
          },
        };
      }

      const res = evaluatePolar(argomento, params);
      if (res.error) return { error: res.error };

      const hasPianoE = Boolean(argomento.funzione_js_piano_e);
      const resE = hasPianoE
        ? evaluatePolar(argomento, params, argomento.funzione_js_piano_e)
        : null;
      if (resE?.error) return { error: resE.error };

      const rValues = isDb ? res.rDb : res.rLinear;
      const hasSnap = snapshot?.kind === 'polar';

      const traces: Record<string, unknown>[] = [];

      if (hasSnap) {
        traces.push({
          type: 'scatterpolar',
          mode: 'lines',
          name: 'Riferimento (Snapshot)',
          theta: snapshot.thetaDeg,
          r: isDb ? snapshot.rDb : snapshot.rLinear,
          line: { color: '#f97316', width: 2.1, dash: 'dash' },
          hovertemplate: isDb
            ? 'Rif. (Snapshot) · θ: %{theta:.1f}°<br>Livello: %{r:.2f} dB<extra></extra>'
            : 'Rif. (Snapshot) · θ: %{theta:.1f}°<br>Ampiezza: %{r:.4g}<extra></extra>',
        });
        if (hasPianoE && snapshot.rLinearE && snapshot.rDbE) {
          traces.push({
            type: 'scatterpolar',
            mode: 'lines',
            name: 'Rif. Piano E (Snapshot)',
            theta: snapshot.thetaDeg,
            r: isDb ? snapshot.rDbE : snapshot.rLinearE,
            line: { color: '#94a3b8', width: 1.7, dash: 'dot' },
            hovertemplate: isDb
              ? 'Rif. Piano E · θ: %{theta:.1f}°<br>Livello: %{r:.2f} dB<extra></extra>'
              : 'Rif. Piano E · θ: %{theta:.1f}°<br>Ampiezza: %{r:.4g}<extra></extra>',
          });
        }
      }

      traces.push({
        type: 'scatterpolar',
        mode: 'lines',
        name: hasPianoE ? 'Piano H (φ=0°)' : 'Diagramma',
        theta: res.thetaDeg,
        r: rValues,
        fill: 'toself',
        fillcolor: 'rgba(79, 70, 229, 0.14)',
        line: { color: '#4f46e5', width: 2.3 },
        hovertemplate: isDb
          ? `${hasPianoE ? 'Piano H · ' : ''}θ: %{theta:.1f}°<br>Livello: %{r:.2f} dB<extra></extra>`
          : `${hasPianoE ? 'Piano H · ' : ''}θ: %{theta:.1f}°<br>Ampiezza: %{r:.4g}<extra></extra>`,
      });

      if (hasPianoE && resE) {
        traces.push({
          type: 'scatterpolar',
          mode: 'lines',
          name: 'Piano E (φ=90°)',
          theta: resE.thetaDeg,
          r: isDb ? resE.rDb : resE.rLinear,
          fill: 'toself',
          fillcolor: 'rgba(225, 29, 72, 0.10)',
          line: { color: '#e11d48', width: 2.2, dash: 'dash' },
          hovertemplate: isDb
            ? 'Piano E · θ: %{theta:.1f}°<br>Livello: %{r:.2f} dB<extra></extra>'
            : 'Piano E · θ: %{theta:.1f}°<br>Ampiezza: %{r:.4g}<extra></extra>',
        });
      }

      const showPolLegend = hasPianoE || hasSnap;
      return {
        subtitle: hasPianoE
          ? `Confronto Piani Principali 2D: Piano H (φ=0°) e Piano E (φ=90°) · ${argomento.asse_x.punti} punti`
          : undefined,
        data: traces,
        layout: {
          autosize: true,
          showlegend: showPolLegend,
          legend: showPolLegend
            ? {
                orientation: 'h',
                x: 0.5,
                xanchor: 'center',
                y: -0.08,
                font: { size: 11, color: '#334155' },
              }
            : undefined,
          margin: { l: 48, r: 48, t: 36, b: showPolLegend ? 56 : 36 },
          paper_bgcolor: 'transparent',
          polar: {
            bgcolor: '#ffffff',
            angularaxis: {
              direction: 'clockwise',
              rotation: 90,
              dtick: 30,
              gridcolor: '#e2e8f0',
              linecolor: '#cbd5e1',
              tickfont: { size: 11, color: '#475569' },
              ticksuffix: '°',
            },
            radialaxis: isDb
              ? {
                  range: [DB_FLOOR, 0],
                  dtick: 10,
                  ticksuffix: ' dB',
                  gridcolor: '#e2e8f0',
                  linecolor: '#cbd5e1',
                  tickfont: { size: 10, color: '#475569' },
                  angle: 45,
                }
              : {
                  rangemode: 'tozero',
                  gridcolor: '#e2e8f0',
                  linecolor: '#cbd5e1',
                  tickfont: { size: 10, color: '#475569' },
                  angle: 45,
                },
          },
        },
      };
    }

    // sferico_3d
    const res = evaluateSpherical3D(argomento, params);
    if (res.error) return { error: res.error };

    return {
      data: [
        {
          type: 'surface',
          x: res.x,
          y: res.y,
          z: res.z,
          surfacecolor: res.r,
          colorscale: 'Viridis',
          colorbar: {
            title: { text: 'Ampiezza', font: { size: 11 } },
            thickness: 14,
            len: 0.75,
          },
          hovertemplate:
            'X: %{x:.3f}<br>Y: %{y:.3f}<br>Z: %{z:.3f}<extra></extra>',
        },
      ],
      layout: {
        autosize: true,
        margin: { l: 0, r: 0, t: 16, b: 0 },
        paper_bgcolor: 'transparent',
        scene: {
          aspectmode: 'data',
          xaxis: { title: 'X', gridcolor: '#e2e8f0' },
          yaxis: { title: 'Y', gridcolor: '#e2e8f0' },
          zaxis: { title: 'Z', gridcolor: '#e2e8f0' },
          camera: {
            eye: { x: 1.45, y: 1.45, z: 1.1 },
          },
        },
      },
    };
  }, [argomento, params, polarScale, polarViewMode, multiSCompare, snapshot]);

  const handlePlotHover = (ev: PlotlyHoverEvent) => {
    if (!onHoverAngle) return;
    const pt = ev.points?.[0];
    if (!pt) return;
    if (argomento.tipo_grafico === 'polare_2d' && polarViewMode === 'polar_2d') {
      if (typeof pt.theta === 'number' && Number.isFinite(pt.theta)) {
        onHoverAngle(pt.theta);
      }
      return;
    }
    if (
      argomento.tipo_grafico === 'cartesiano_2d' &&
      typeof pt.x === 'number' &&
      Number.isFinite(pt.x)
    ) {
      const xName = argomento.asse_x.nome;
      if (xName === 'theta' || xName === 'theta_a' || xName === 'theta_1') {
        onHoverAngle((pt.x * 180) / Math.PI);
      } else if (xName === 'omega_t_deg') {
        onHoverAngle(pt.x);
      }
    }
  };

  const cornerAxisChart = useMemo(() => {
    if (argomento.id !== 'riflettore_piano_angolare') return null;
    const nOrder = Math.max(1, Math.round(params.N ?? 2));
    const currentS = params.s_lambda ?? 0.5;
    const sGrid = linspace(0, 10, 500);
    const afGrid = sGrid.map((s) => evalCornerAxisAF(s, nOrder));
    const currentAF = evalCornerAxisAF(currentS, nOrder);

    return {
      nOrder,
      currentS,
      currentAF,
      data: [
        {
          type: 'scatter',
          mode: 'lines',
          name: '|E / E₀| = |AF(φ=0°)|',
          x: sGrid,
          y: afGrid,
          line: { color: '#4f46e5', width: 2.3 },
          hovertemplate: 's/λ: %{x:.3f}<br>|E/E₀|: %{y:.3f}<extra></extra>',
        },
        {
          type: 'scatter',
          mode: 'markers',
          name: `Slider s/λ = ${currentS.toFixed(2)}`,
          x: [currentS],
          y: [currentAF],
          marker: {
            color: '#e11d48',
            size: 10,
            line: { color: '#ffffff', width: 2 },
          },
          hovertemplate:
            'Valore corrente<br>s/λ: %{x:.2f}<br>|E/E₀|: %{y:.3f}<extra></extra>',
        },
      ],
      layout: {
        autosize: true,
        showlegend: true,
        legend: {
          orientation: 'h',
          x: 0.5,
          xanchor: 'center',
          y: -0.2,
          font: { size: 11, color: '#334155' },
        },
        margin: { l: 58, r: 24, t: 20, b: 64 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#ffffff',
        xaxis: {
          title: {
            text: 'Distanza normalizzata s / λ',
            font: { size: 13, color: '#334155' },
          },
          range: [0, 10],
          dtick: 1,
          gridcolor: '#e2e8f0',
          zerolinecolor: '#94a3b8',
          tickfont: { size: 11, color: '#475569' },
        },
        yaxis: {
          title: {
            text: '|E / E₀|',
            font: { size: 13, color: '#334155' },
          },
          rangemode: 'tozero',
          gridcolor: '#e2e8f0',
          zerolinecolor: '#94a3b8',
          tickfont: { size: 11, color: '#475569' },
        },
        hovermode: 'closest',
      },
    };
  }, [argomento.id, params]);

  const plotKey =
    argomento.tipo_grafico === 'polare_2d'
      ? `${argomento.id}-polare-${polarViewMode}`
      : `${argomento.id}-${argomento.tipo_grafico}`;

  const subtitle = useMemo(() => {
    if (argomento.tipo_grafico === 'cartesiano_2d') {
      return `Grafico Cartesiano 2D (${argomento.asse_x.punti} punti)`;
    }
    if (argomento.tipo_grafico === 'polare_2d') {
      if ('subtitle' in chartContent && chartContent.subtitle) {
        return chartContent.subtitle;
      }
      return `Diagramma Polare 2D (angolo in gradi, ${argomento.asse_x.punti} punti)`;
    }
    return 'Superficie Sferica 3D interattiva (trascina per ruotare)';
  }, [argomento, chartContent]);

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Visualizzazione grafica
          </h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSnapshot && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleFixSnapshot}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  snapshot
                    ? 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Pin className="h-3.5 w-3.5" />
                {snapshot ? 'Aggiorna confronto' : 'Fissa confronto'}
              </button>
              {snapshot && (
                <button
                  type="button"
                  onClick={() => setSnapshot(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Rimuovi confronto
                </button>
              )}
            </div>
          )}

          {argomento.tipo_grafico === 'polare_2d' && (
            <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Selettore modalità diagramma"
            >
              <button
                type="button"
                onClick={() => setPolarViewMode('polar_2d')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  polarViewMode === 'polar_2d'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Taglio 2D Polare
              </button>
              <button
                type="button"
                onClick={() => setPolarViewMode('spherical_3d')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  polarViewMode === 'spherical_3d'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lobo Sferico 3D
              </button>
              <button
                type="button"
                onClick={() => setPolarViewMode('eh_surface_3d')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  polarViewMode === 'eh_surface_3d'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Superficie 3D E-H
              </button>
            </div>

            {polarViewMode === 'polar_2d' &&
              argomento.id === 'riflettore_piano_angolare' && (
                <button
                  type="button"
                  onClick={() => setMultiSCompare((prev) => !prev)}
                  aria-pressed={multiSCompare}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    multiSCompare
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-xs'
                      : 'border-slate-200 bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Confronto multi-s (Fig. 15.5 Balanis)
                </button>
              )}

            {polarViewMode === 'polar_2d' && (
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
                role="group"
                aria-label="Selettore scala polare"
              >
                <button
                  type="button"
                  onClick={() => setPolarScale('linear')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    polarScale === 'linear'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Lineare
                </button>
                <button
                  type="button"
                  onClick={() => setPolarScale('db')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    polarScale === 'db'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Logaritmica (dB)
                </button>
              </div>
            )}
          </div>
          )}
        </div>
      </div>

      {'error' in chartContent && chartContent.error ? (
        <div className="flex h-80 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Errore di valutazione della funzione: {chartContent.error}
        </div>
      ) : (
        <div className="h-[420px] w-full sm:h-[480px]">
          <Plot
            key={plotKey}
            data={chartContent.data ?? []}
            layout={chartContent.layout ?? {}}
            config={{
              responsive: true,
              displaylogo: false,
              modeBarButtonsToRemove: ['lasso2d', 'select2d'],
            }}
            useResizeHandler
            onHover={handlePlotHover}
            onUnhover={() => onHoverAngle?.(null)}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      )}

      {cornerAxisChart && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2">
            <h4 className="text-sm font-semibold text-slate-900">
              Relative Field Strength Along Axis (θ=90°, φ=0°)
            </h4>
            <p className="text-xs text-slate-500">
              |E/E₀| = |AF(φ=0°)| al variare di s/λ ∈ [0, 10] · N ={' '}
              {cornerAxisChart.nOrder} (α = {(180 / cornerAxisChart.nOrder).toFixed(0)}°) ·
              valore attuale: s/λ = {cornerAxisChart.currentS.toFixed(2)} (|E/E₀| ={' '}
              {cornerAxisChart.currentAF.toFixed(3)})
            </p>
          </div>
          <div className="h-[300px] w-full sm:h-[340px]">
            <Plot
              key={`${argomento.id}-axis-af`}
              data={cornerAxisChart.data}
              layout={cornerAxisChart.layout}
              config={{
                responsive: true,
                displaylogo: false,
                modeBarButtonsToRemove: ['lasso2d', 'select2d'],
              }}
              useResizeHandler
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
