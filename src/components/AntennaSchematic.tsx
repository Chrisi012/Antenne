import { useId } from 'react';
import { Compass } from 'lucide-react';
import type { Argomento } from '../types/antenna';

interface AntennaSchematicProps {
  argomento: Argomento;
  params: Record<string, number>;
}

const VB_W = 640;
const VB_H = 280;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function val(params: Record<string, number>, arg: Argomento, name: string, fallback: number): number {
  if (typeof params[name] === 'number' && !Number.isNaN(params[name])) {
    return params[name];
  }
  const found = arg.parametri?.find((p) => p.nome === name);
  return found ? found.default : fallback;
}

interface DimLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  offset?: number;
  ext?: number;
  color?: string;
  markerId: string;
}

/**
 * CAD-style dimension line with extension lines, double arrowheads, and centered label.
 * Offset shifts perpendicular to (x1,y1)->(x2,y2) to the left-hand normal.
 */
function DimensionLine({
  x1,
  y1,
  x2,
  y2,
  label,
  offset = 0,
  ext = 6,
  color = '#334155',
  markerId,
}: DimLineProps) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const ox1 = x1 + nx * offset;
  const oy1 = y1 + ny * offset;
  const ox2 = x2 + nx * offset;
  const oy2 = y2 + ny * offset;

  const sign = offset >= 0 ? 1 : -1;
  const ex1 = ox1 + nx * ext * sign;
  const ey1 = oy1 + ny * ext * sign;
  const ex2 = ox2 + nx * ext * sign;
  const ey2 = oy2 + ny * ext * sign;

  const mx = (ox1 + ox2) / 2;
  const my = (oy1 + oy2) / 2;
  const pillW = Math.max(36, label.length * 6.4 + 12);

  return (
    <g className="select-none">
      {offset !== 0 && (
        <>
          <line x1={x1} y1={y1} x2={ex1} y2={ey1} stroke="#94a3b8" strokeWidth={0.85} strokeDasharray="2 2" />
          <line x1={x2} y1={y2} x2={ex2} y2={ey2} stroke="#94a3b8" strokeWidth={0.85} strokeDasharray="2 2" />
        </>
      )}
      <line
        x1={ox1}
        y1={oy1}
        x2={ox2}
        y2={oy2}
        stroke={color}
        strokeWidth={1.15}
        markerStart={`url(#${markerId}-start)`}
        markerEnd={`url(#${markerId}-end)`}
      />
      <rect
        x={mx - pillW / 2}
        y={my - 9}
        width={pillW}
        height={18}
        rx={3}
        fill="#ffffff"
        fillOpacity={0.94}
        stroke="#e2e8f0"
        strokeWidth={0.75}
      />
      <text
        x={mx}
        y={my + 3.5}
        textAnchor="middle"
        fontSize={10.5}
        fontWeight={600}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={color}
      >
        {label}
      </text>
    </g>
  );
}

function GroundPlane({
  x1,
  y1,
  x2,
  y2,
  hatchId,
  thickness = 12,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hatchId: string;
  thickness?: number;
}) {
  const w = Math.abs(x2 - x1);
  const x = Math.min(x1, x2);
  return (
    <g>
      <rect x={x} y={y1} width={w} height={thickness} fill={`url(#${hatchId})`} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth={2.2} />
    </g>
  );
}

function FeedTerminals({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 4} r={3} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
      <circle cx={x} cy={y + 4} r={3} fill="#ffffff" stroke="#dc2626" strokeWidth={1.5} />
    </g>
  );
}

function CalloutBadge({ x, y, text, tone = 'slate' }: { x: number; y: number; text: string; tone?: 'slate' | 'indigo' | 'amber' }) {
  const palette = {
    slate: { bg: '#f8fafc', border: '#cbd5e1', fg: '#334155' },
    indigo: { bg: '#eef2ff', border: '#c7d2fe', fg: '#3730a3' },
    amber: { bg: '#fffbeb', border: '#fde68a', fg: '#92400e' },
  }[tone];
  const w = Math.max(54, text.length * 6.2 + 14);
  return (
    <g className="select-none">
      <rect x={x} y={y} width={w} height={20} rx={4} fill={palette.bg} stroke={palette.border} strokeWidth={1} />
      <text
        x={x + w / 2}
        y={y + 13.5}
        textAnchor="middle"
        fontSize={10}
        fontWeight={600}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={palette.fg}
      >
        {text}
      </text>
    </g>
  );
}

/* ============================================================================
 * MODULE 1 SCHEMATICS
 * ========================================================================== */

function SchematicRegioniCampo(arg: Argomento, params: Record<string, number>, mId: string) {
  const D = val(params, arg, 'd', 1);
  const lambda = val(params, arg, 'lambda', 0.1);
  const r1 = 0.62 * Math.sqrt(Math.pow(D, 3) / Math.max(lambda, 0.005));
  const r2 = (2 * D * D) / Math.max(lambda, 0.005);

  const antX = 88;
  const cy = 148;
  const antH = clamp(32 + D * 18, 36, 128);
  const r1Px = clamp(70 + Math.log10(1 + r1) * 58, 60, 175);
  const r2Px = clamp(r1Px + 65 + Math.log10(1 + r2) * 58, r1Px + 55, 420);

  return (
    <g>
      {/* Fraunhofer region fill */}
      <rect x={antX} y={24} width={VB_W - antX - 18} height={VB_H - 48} rx={6} fill="#ecfeff" fillOpacity={0.45} />
      {/* Fresnel region arc */}
      <path
        d={`M ${antX} ${cy - Math.min(r2Px, 118)} A ${r2Px} ${r2Px} 0 0 1 ${antX} ${cy + Math.min(r2Px, 118)} L ${antX} ${cy} Z`}
        fill="#eef2ff"
        fillOpacity={0.75}
      />
      <path
        d={`M ${antX} ${cy - 115} A ${r2Px} ${r2Px} 0 0 1 ${antX + r2Px} ${cy} A ${r2Px} ${r2Px} 0 0 1 ${antX} ${cy + 115}`}
        fill="none"
        stroke="#4f46e5"
        strokeWidth={1.6}
        strokeDasharray="6 3"
      />
      {/* Reactive Near-Field arc */}
      <path
        d={`M ${antX} ${cy - r1Px * 0.78} A ${r1Px} ${r1Px} 0 0 1 ${antX + r1Px} ${cy} A ${r1Px} ${r1Px} 0 0 1 ${antX} ${cy + r1Px * 0.78}`}
        fill="#fef3c7"
        fillOpacity={0.65}
        stroke="#d97706"
        strokeWidth={1.6}
      />
      {/* Antenna aperture */}
      <rect x={antX - 5} y={cy - antH / 2} width={10} height={antH} rx={2} fill="#0f172a" />
      <DimensionLine
        x1={antX - 5}
        y1={cy - antH / 2}
        x2={antX - 5}
        y2={cy + antH / 2}
        label={`D=${D.toFixed(2)}m`}
        offset={26}
        markerId={mId}
      />
      {/* Radial axis */}
      <line x1={antX} y1={cy} x2={VB_W - 28} y2={cy} stroke="#64748b" strokeWidth={1} strokeDasharray="4 3" />
      <DimensionLine x1={antX} y1={cy + 34} x2={antX + r1Px} y2={cy + 34} label={`R₁=${r1.toFixed(2)}m`} offset={-18} color="#b45309" markerId={mId} />
      <DimensionLine x1={antX} y1={cy + 74} x2={Math.min(antX + r2Px, VB_W - 36)} y2={cy + 74} label={`R₂=${r2.toFixed(2)}m`} offset={-18} color="#4338ca" markerId={mId} />

      <text x={antX + r1Px * 0.45} y={cy - 18} textAnchor="middle" fontSize={10} fontWeight={700} fill="#92400e">
        Reattivo
      </text>
      <text x={antX + (r1Px + Math.min(r2Px, 460)) * 0.5} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">
        Fresnel
      </text>
      <text x={Math.min(antX + r2Px + 75, VB_W - 85)} y={cy - 54} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0e7490">
        Fraunhofer (r &gt; R₂)
      </text>
      <CalloutBadge x={VB_W - 148} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="indigo" />
    </g>
  );
}

function SchematicDiagrammaRadiazione(arg: Argomento, params: Record<string, number>, mId: string) {
  const I = val(params, arg, 'I', 1);
  const dl = val(params, arg, 'dl_lambda', 0.05);
  const cx = 210;
  const cy = 148;
  const dipH = clamp(28 + dl * 450, 30, 76);
  const lobeR = clamp(55 + I * 16 + dl * 300, 65, 130);

  // Build sin^2(theta) polar lobes on left and right
  const ptsRight: string[] = [];
  const ptsLeft: string[] = [];
  for (let deg = 0; deg <= 180; deg += 5) {
    const th = (deg * Math.PI) / 180;
    const r = lobeR * Math.pow(Math.sin(th), 2);
    ptsRight.push(`${(cx + r * Math.sin(th)).toFixed(1)},${(cy - r * Math.cos(th)).toFixed(1)}`);
    ptsLeft.push(`${(cx - r * Math.sin(th)).toFixed(1)},${(cy - r * Math.cos(th)).toFixed(1)}`);
  }

  return (
    <g>
      {/* Axes */}
      <line x1={cx} y1={24} x2={cx} y2={258} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={60} y1={cy} x2={560} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
      <text x={cx + 8} y={32} fontSize={11} fontWeight={700} fill="#475569">z (θ=0°)</text>
      <text x={542} y={cy - 8} fontSize={11} fontWeight={700} fill="#475569">x (θ=90°)</text>

      {/* Radiation intensity lobes U(theta) */}
      <polygon points={ptsRight.join(' ')} fill="#4f46e5" fillOpacity={0.14} stroke="#4f46e5" strokeWidth={2} />
      <polygon points={ptsLeft.join(' ')} fill="#4f46e5" fillOpacity={0.14} stroke="#4f46e5" strokeWidth={2} />

      {/* Dipole element */}
      <line x1={cx} y1={cy - dipH / 2} x2={cx} y2={cy + dipH / 2} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      <FeedTerminals x={cx} y={cy} />
      <DimensionLine x1={cx} y1={cy - dipH / 2} x2={cx} y2={cy + dipH / 2} label={`dl=${dl.toFixed(2)}λ`} offset={48} markerId={mId} />

      {/* Poynting ray & solid angle cone */}
      <line x1={cx} y1={cy} x2={cx + 185} y2={cy - 82} stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${mId}-ray)`} />
      <path d={`M ${cx} ${cy - 34} A 34 34 0 0 1 ${cx + 31} ${cy - 14}`} fill="none" stroke="#dc2626" strokeWidth={1.4} />
      <text x={cx + 22} y={cy - 32} fontSize={11} fontWeight={700} fill="#dc2626">θ</text>
      <text x={cx + 190} y={cy - 84} fontSize={11} fontWeight={700} fill="#0284c7">S(r,θ), U(θ)</text>

      <CalloutBadge x={430} y={24} text={`I₀ = ${I.toFixed(2)} A`} tone="indigo" />
      <CalloutBadge x={430} y={50} text={`U_max ∝ (I₀·dl/λ)²`} tone="slate" />
    </g>
  );
}

function SchematicDirettivita(arg: Argomento, params: Record<string, number>, mId: string) {
  const th2 = val(params, arg, 'theta_2', 0.23);
  const eta = val(params, arg, 'eta', 1);
  const cx = 170;
  const cy = 148;
  const halfAngle = clamp(th2 / 2, 0.04, 1.1);
  const rIso = 72;
  const beamLen = clamp(120 + (0.6 / Math.max(th2, 0.08)) * 45, 130, 290);

  const bx1 = cx + beamLen * Math.cos(halfAngle);
  const by1 = cy - beamLen * Math.sin(halfAngle);
  const bx2 = cx + beamLen * Math.cos(halfAngle);
  const by2 = cy + beamLen * Math.sin(halfAngle);

  return (
    <g>
      {/* Isotropic sphere reference */}
      <circle cx={cx} cy={cy} r={rIso} fill="#f1f5f9" fillOpacity={0.5} stroke="#94a3b8" strokeWidth={1.4} strokeDasharray="5 4" />
      <text x={cx - rIso + 6} y={cy - rIso - 6} fontSize={10} fontWeight={600} fill="#64748b">Isotropica (D=1)</text>

      {/* Directive beam cone */}
      <path
        d={`M ${cx} ${cy} L ${bx1} ${by1} Q ${cx + beamLen * 1.12} ${cy} ${bx2} ${by2} Z`}
        fill="#4f46e5"
        fillOpacity={0.18}
        stroke="#4f46e5"
        strokeWidth={2}
      />
      <line x1={cx} y1={cy} x2={cx + beamLen * 1.08} y2={cy} stroke="#4f46e5" strokeWidth={1.2} strokeDasharray="4 3" />

      {/* HPBW arc */}
      <path
        d={`M ${cx + 95 * Math.cos(halfAngle)} ${cy - 95 * Math.sin(halfAngle)} A 95 95 0 0 1 ${cx + 95 * Math.cos(halfAngle)} ${cy + 95 * Math.sin(halfAngle)}`}
        fill="none"
        stroke="#dc2626"
        strokeWidth={1.8}
        markerStart={`url(#${mId}-start)`}
        markerEnd={`url(#${mId}-end)`}
      />
      <text x={cx + 106} y={cy - 10} fontSize={10.5} fontWeight={700} fill="#dc2626">
        HPBW = {(th2 * 180 / Math.PI).toFixed(1)}°
      </text>

      {/* Power flow block */}
      <rect x={28} y={cy - 20} width={72} height={40} rx={5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.5} />
      <text x={64} y={cy - 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">P_in</text>
      <text x={64} y={cy + 11} textAnchor="middle" fontSize={9.5} fill="#475569">η={(eta * 100).toFixed(0)}%</text>
      <line x1={100} y1={cy} x2={cx} y2={cy} stroke="#0f172a" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={5} fill="#0f172a" />

      <CalloutBadge x={445} y={24} text={`G = η·D`} tone="indigo" />
      <CalloutBadge x={445} y={50} text={`P_rad = ${(eta * 100).toFixed(0)}% P_in`} tone="amber" />
    </g>
  );
}

function SchematicPolarizzazione(arg: Argomento, params: Record<string, number>, mId: string) {
  const ex0 = val(params, arg, 'E_x0', 1);
  const ey0 = val(params, arg, 'E_y0', 0);
  const phi = val(params, arg, 'phi', 1.57);

  const cx = 230;
  const cy = 148;
  const scale = 50; // 2 V/m -> 100 px
  const rx = ex0 * scale;
  const ry = ey0 * scale;

  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * 2 * Math.PI;
    const px = cx + rx * Math.cos(t);
    const py = cy - ry * Math.cos(t + phi);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }

  const sense = Math.abs(Math.sin(phi)) < 0.05 || rx < 2 || ry < 2
    ? 'Lineare'
    : Math.sin(phi) > 0
      ? 'Ellittica (CCW)'
      : 'Ellittica (CW)';

  return (
    <g>
      {/* Axes */}
      <line x1={cx - 125} y1={cy} x2={cx + 125} y2={cy} stroke="#94a3b8" strokeWidth={1} />
      <line x1={cx} y1={cy - 115} x2={cx} y2={cy + 115} stroke="#94a3b8" strokeWidth={1} />
      <text x={cx + 128} y={cy + 4} fontSize={11} fontWeight={700} fill="#475569">E_x</text>
      <text x={cx + 6} y={cy - 108} fontSize={11} fontWeight={700} fill="#475569">E_y</text>

      {/* Bounding box */}
      {rx > 2 && ry > 2 && (
        <rect
          x={cx - rx}
          y={cy - ry}
          width={rx * 2}
          height={ry * 2}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      )}

      {/* Polarization ellipse / line */}
      <polyline
        points={pts.join(' ')}
        fill="#4f46e5"
        fillOpacity={0.12}
        stroke="#4f46e5"
        strokeWidth={2.5}
      />

      {/* Instantaneous E vector at t=0 */}
      <line
        x1={cx}
        y1={cy}
        x2={cx + rx}
        y2={cy - ry * Math.cos(phi)}
        stroke="#dc2626"
        strokeWidth={2}
        markerEnd={`url(#${mId}-e)`}
      />

      {/* Dimensions */}
      <DimensionLine x1={cx - rx} y1={cy + ry + 4} x2={cx + rx} y2={cy + ry + 4} label={`2E_x0=${(2 * ex0).toFixed(2)}`} offset={-20} markerId={mId} />
      <DimensionLine x1={cx + rx + 4} y1={cy - ry} x2={cx + rx + 4} y2={cy + ry} label={`2E_y0=${(2 * ey0).toFixed(2)}`} offset={-24} markerId={mId} />

      <CalloutBadge x={430} y={28} text={sense} tone="indigo" />
      <CalloutBadge x={430} y={56} text={`φ = ${(phi * 180 / Math.PI).toFixed(0)}°`} tone="slate" />
    </g>
  );
}

function SchematicImpedenza(arg: Argomento, params: Record<string, number>, mId: string) {
  const xa = val(params, arg, 'X_A', 0);
  const z0 = val(params, arg, 'Z_0', 50);
  const ra = 73;
  const gamma = Math.hypot(ra - z0, xa) / Math.hypot(ra + z0, xa);
  const vswr = (1 + gamma) / Math.max(1 - gamma, 0.02);

  const cy = 148;
  return (
    <g>
      {/* Generator */}
      <circle cx={72} cy={cy} r={22} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
      <path d={`M 60 ${cy} Q 66 ${cy - 10} 72 ${cy} Q 78 ${cy + 10} 84 ${cy}`} fill="none" stroke="#4f46e5" strokeWidth={1.8} />
      <text x={72} y={cy + 36} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">V_g</text>

      {/* Transmission line Z0 */}
      <line x1={72} y1={cy - 22} x2={72} y2={cy - 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy - 44} x2={290} y2={cy - 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy + 22} x2={72} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy + 44} x2={290} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <DimensionLine x1={115} y1={cy - 44} x2={255} y2={cy - 44} label={`Linea Z₀=${z0.toFixed(0)}Ω`} offset={22} markerId={mId} />

      {/* Standing wave envelope on line */}
      <path
        d={`M 120 ${cy} Q 155 ${cy - 12 - gamma * 20} 190 ${cy} Q 225 ${cy + 12 + gamma * 20} 260 ${cy}`}
        fill="none"
        stroke="#0284c7"
        strokeWidth={1.5}
        strokeDasharray="3 2"
      />

      {/* Antenna equivalent: R_A + jX_A */}
      <rect x={290} y={cy - 58} width={175} height={116} rx={8} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1.4} strokeDasharray="5 3" />
      <text x={377} y={cy - 64} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#475569">Circuito Equivalente Antenna</text>

      {/* Resistor R_A */}
      <polyline
        points={`290,${cy - 44} 312,${cy - 44} 318,${cy - 52} 326,${cy - 36} 334,${cy - 52} 342,${cy - 36} 350,${cy - 44} 375,${cy - 44}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth={1.8}
      />
      <text x={332} y={cy - 22} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">R_A=73Ω</text>

      {/* Reactance X_A (inductor / capacitor / short) */}
      {Math.abs(xa) < 2 ? (
        <line x1={375} y1={cy - 44} x2={445} y2={cy - 44} stroke="#059669" strokeWidth={2.2} />
      ) : xa > 0 ? (
        <path
          d={`M 375 ${cy - 44} Q 383 ${cy - 58} 391 ${cy - 44} Q 399 ${cy - 58} 407 ${cy - 44} Q 415 ${cy - 58} 423 ${cy - 44} Q 431 ${cy - 58} 439 ${cy - 44} L 445 ${cy - 44}`}
          fill="none"
          stroke="#d97706"
          strokeWidth={1.8}
        />
      ) : (
        <g>
          <line x1={375} y1={cy - 44} x2={404} y2={cy - 44} stroke="#4f46e5" strokeWidth={1.8} />
          <line x1={404} y1={cy - 56} x2={404} y2={cy - 32} stroke="#4f46e5" strokeWidth={2.2} />
          <line x1={414} y1={cy - 56} x2={414} y2={cy - 32} stroke="#4f46e5" strokeWidth={2.2} />
          <line x1={414} y1={cy - 44} x2={445} y2={cy - 44} stroke="#4f46e5" strokeWidth={1.8} />
        </g>
      )}
      <text x={410} y={cy - 22} textAnchor="middle" fontSize={10} fontWeight={700} fill="#334155">
        jX_A={xa >= 0 ? `+${xa.toFixed(0)}` : xa.toFixed(0)}Ω
      </text>

      <line x1={445} y1={cy - 44} x2={445} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={290} y1={cy + 44} x2={445} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />

      <CalloutBadge x={485} y={40} text={`|Γ| = ${gamma.toFixed(2)}`} tone="indigo" />
      <CalloutBadge x={485} y={68} text={`ROS = ${vswr.toFixed(2)}`} tone={vswr < 1.5 ? 'slate' : 'amber'} />
    </g>
  );
}

function SchematicAreaEfficace(arg: Argomento, params: Record<string, number>, mId: string) {
  const G = val(params, arg, 'G', 1.65);
  const ZL = val(params, arg, 'Z_L', 50);
  const areaR = clamp(24 + Math.sqrt(G) * 14, 30, 82);
  const cx = 295;
  const cy = 148;

  return (
    <g>
      {/* Incident plane wavefronts */}
      {[60, 100, 140].map((x) => (
        <g key={x}>
          <line x1={x} y1={60} x2={x} y2={236} stroke="#0284c7" strokeWidth={1.5} strokeDasharray="5 3" />
          <line x1={x} y1={cy} x2={x + 28} y2={cy} stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${mId}-ray)`} />
        </g>
      ))}
      <text x={100} y={46} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0284c7">Onda piana S_i, E_i</text>

      {/* Effective area Ae */}
      <ellipse cx={cx} cy={cy} rx={areaR * 0.65} ry={areaR} fill="#4f46e5" fillOpacity={0.15} stroke="#4f46e5" strokeWidth={2} />
      <text x={cx} y={cy - areaR - 10} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">
        A_e = (λ²/4π)·G
      </text>

      {/* Receiving dipole + load ZL */}
      <line x1={cx} y1={cy - 42} x2={cx} y2={cy + 42} stroke="#0f172a" strokeWidth={3.5} />
      <FeedTerminals x={cx} y={cy} />
      <line x1={cx + 3} y1={cy - 4} x2={445} y2={cy - 4} stroke="#0f172a" strokeWidth={1.5} />
      <line x1={cx + 3} y1={cy + 4} x2={445} y2={cy + 4} stroke="#0f172a" strokeWidth={1.5} />
      <rect x={445} y={cy - 24} width={76} height={48} rx={6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
      <text x={483} y={cy - 2} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">Z_L</text>
      <text x={483} y={cy + 14} textAnchor="middle" fontSize={10} fill="#475569">{ZL.toFixed(0)} Ω</text>

      <CalloutBadge x={445} y={28} text={`G = ${G.toFixed(2)}`} tone="indigo" />
    </g>
  );
}

function SchematicFriis(arg: Argomento, params: Record<string, number>, mId: string) {
  const wt1 = val(params, arg, 'W_T1', 1);
  const lambda = val(params, arg, 'lambda', 0.15);
  const g1 = val(params, arg, 'G_1', 10);
  const g2 = val(params, arg, 'G_2', 10);

  const txX = 110;
  const rxX = 530;
  const cy = 148;
  const cone1 = clamp(52 - Math.log10(g1) * 18, 14, 52);
  const cone2 = clamp(52 - Math.log10(g2) * 18, 14, 52);

  return (
    <g>
      {/* TX Dish/Horn */}
      <path d={`M ${txX - 18} ${cy - 34} Q ${txX + 10} ${cy} ${txX - 18} ${cy + 34}`} fill="none" stroke="#0f172a" strokeWidth={3} />
      <circle cx={txX + 4} cy={cy} r={4} fill="#dc2626" />
      <text x={txX - 12} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">TX (G₁={g1.toFixed(0)})</text>

      {/* RX Dish/Horn */}
      <path d={`M ${rxX + 18} ${cy - 34} Q ${rxX - 10} ${cy} ${rxX + 18} ${cy + 34}`} fill="none" stroke="#0f172a" strokeWidth={3} />
      <circle cx={rxX - 4} cy={cy} r={4} fill="#059669" />
      <text x={rxX + 12} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">RX (G₂={g2.toFixed(0)})</text>

      {/* Link cone */}
      <polygon
        points={`${txX + 8},${cy - 6} ${rxX - 8},${cy - cone1} ${rxX - 8},${cy + cone1} ${txX + 8},${cy + 6}`}
        fill="#4f46e5"
        fillOpacity={0.12}
        stroke="#4f46e5"
        strokeWidth={1.2}
        strokeDasharray="4 3"
      />
      <polygon
        points={`${rxX - 8},${cy - 6} ${txX + 8},${cy - cone2} ${txX + 8},${cy + cone2} ${rxX - 8},${cy + 6}`}
        fill="#0284c7"
        fillOpacity={0.08}
      />

      <line x1={txX + 10} y1={cy} x2={rxX - 12} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${mId}-ray)`} />
      <DimensionLine x1={txX} y1={cy + 64} x2={rxX} y2={cy + 64} label="Distanza R (Campo lontano)" offset={-18} markerId={mId} />

      <CalloutBadge x={24} y={24} text={`W_T1 = ${wt1.toFixed(1)} W`} tone="indigo" />
      <CalloutBadge x={505} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="slate" />
    </g>
  );
}

function SchematicTemperaturaRumore(arg: Argomento, params: Record<string, number>, mId: string) {
  const ta = val(params, arg, 'T_A', 48);
  const eta = val(params, arg, 'eta', 1);
  const t0 = val(params, arg, 'T_0', 300);
  const alpha = val(params, arg, 'alpha', 0.015);

  const antX = 190;
  const cy = 165;
  return (
    <g>
      {/* Sky / Ground */}
      <path d="M 30 70 Q 190 24 350 70" fill="none" stroke="#0284c7" strokeWidth={1.5} strokeDasharray="5 3" />
      <text x={190} y={38} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0284c7">Cielo T_b(θ,φ) → T_A={ta.toFixed(0)} K</text>

      {/* Main lobe pointing up */}
      <path d={`M ${antX} ${cy} L ${antX - 38} 68 Q ${antX} 54 ${antX + 38} 68 Z`} fill="#4f46e5" fillOpacity={0.16} stroke="#4f46e5" strokeWidth={1.8} />
      {/* Ground plane */}
      <line x1={40} y1={225} x2={340} y2={225} stroke="#92400e" strokeWidth={2} />
      <text x={110} y={242} fontSize={10} fill="#92400e">Suolo (lobi laterali)</text>

      {/* Antenna dish */}
      <path d={`M ${antX - 24} ${cy - 10} Q ${antX} ${cy + 14} ${antX + 24} ${cy - 10}`} fill="none" stroke="#0f172a" strokeWidth={3} />
      <line x1={antX} y1={cy + 2} x2={antX} y2={cy + 36} stroke="#0f172a" strokeWidth={2} />

      {/* Lossy feedline to receiver */}
      <line x1={antX} y1={cy + 36} x2={410} y2={cy + 36} stroke="#d97706" strokeWidth={2.5} markerEnd={`url(#${mId}-ray)`} />
      <text x={300} y={cy + 26} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">
        Guida α={alpha.toFixed(3)} Np/m, T₀={t0.toFixed(0)}K
      </text>

      <rect x={415} y={cy + 14} width={110} height={44} rx={6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
      <text x={470} y={cy + 34} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">Ricevitore</text>
      <text x={470} y={cy + 49} textAnchor="middle" fontSize={10} fill="#475569">η = {(eta * 100).toFixed(0)}%</text>
    </g>
  );
}

/* ============================================================================
 * MODULE 2 SCHEMATICS
 * ========================================================================== */

function SchematicAntennaCorta(arg: Argomento, params: Record<string, number>, mId: string) {
  const L = val(params, arg, 'L_lambda', 0.05);
  const I0 = val(params, arg, 'I_0', 1);
  const cx = 240;
  const cy = 148;
  const h = clamp(50 + L * 1100, 60, 170);
  const iPeak = clamp(24 + I0 * 14, 28, 90);

  return (
    <g>
      {/* Conductor */}
      <line x1={cx} y1={cy - h / 2} x2={cx} y2={cy + h / 2} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      <FeedTerminals x={cx} y={cy} />

      {/* Triangular current distribution I(z) */}
      <polygon
        points={`${cx},${cy - h / 2} ${cx + iPeak},${cy} ${cx},${cy + h / 2}`}
        fill="#dc2626"
        fillOpacity={0.14}
        stroke="#dc2626"
        strokeWidth={2}
      />
      <text x={cx + iPeak + 10} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#dc2626">
        I(z) triangolare (I₀={I0.toFixed(1)}A)
      </text>

      <DimensionLine x1={cx} y1={cy - h / 2} x2={cx} y2={cy + h / 2} label={`L = ${L.toFixed(3)}λ`} offset={58} markerId={mId} />
      <CalloutBadge x={445} y={28} text="L ≪ λ (Dipolo corto)" tone="indigo" />
    </g>
  );
}

function SchematicDipoloFinito(arg: Argomento, params: Record<string, number>, mId: string) {
  const lLam = val(params, arg, 'l_lambda', 1.5);
  const cx = 250;
  const cy = 148;
  const h = clamp(44 + lLam * 72, 52, 224);
  const halfH = h / 2;
  const kL2 = Math.PI * lLam;
  const amp = 68;

  // Sinusoidal current I(z) = sin(k*(l/2 - |z|))
  const pts: string[] = [];
  for (let i = -40; i <= 40; i++) {
    const u = i / 40; // -1..1
    const z = u * halfH;
    const cur = Math.sin(kL2 * (1 - Math.abs(u)));
    pts.push(`${(cx + Math.abs(cur) * amp).toFixed(1)},${(cy + z).toFixed(1)}`);
  }

  return (
    <g>
      <line x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      <FeedTerminals x={cx} y={cy} />

      <polyline points={pts.join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
      <text x={cx + amp + 14} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#dc2626">
        |I(z)| = I_m |sin(k(l/2 - |z|))|
      </text>

      <DimensionLine x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} label={`l = ${lLam.toFixed(2)}λ`} offset={62} markerId={mId} />
      <CalloutBadge x={445} y={28} text={`l/λ = ${lLam.toFixed(2)}`} tone="indigo" />
    </g>
  );
}

function SchematicMezzondaMonopolo(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const pianoMassa = val(params, arg, 'piano_massa', 0);
  const isMonopole = pianoMassa >= 0.5;
  const cx = 260;
  const cy = 158;
  const halfH = 82;

  const ptsTop: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30; // 0..1
    const cur = Math.cos((Math.PI / 2) * u);
    ptsTop.push(`${(cx + cur * 64).toFixed(1)},${(cy - u * halfH).toFixed(1)}`);
  }
  const ptsBot: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const cur = Math.cos((Math.PI / 2) * u);
    ptsBot.push(`${(cx + cur * 64).toFixed(1)},${(cy + u * halfH).toFixed(1)}`);
  }

  return (
    <g>
      {isMonopole ? (
        <>
          <GroundPlane x1={110} y1={cy} x2={410} y2={cy} hatchId={hatchId} />
          <line x1={cx} y1={cy - halfH} x2={cx} y2={cy} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx} y2={cy + halfH} stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="5 4" />
          <polyline points={ptsTop.join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
          <polyline points={ptsBot.join(' ')} fill="none" stroke="#dc2626" strokeWidth={1.4} strokeDasharray="4 3" />
          <DimensionLine x1={cx} y1={cy - halfH} x2={cx} y2={cy} label="h = λ/4" offset={58} markerId={mId} />
          <text x={cx + 74} y={cy + 46} fontSize={10} fill="#64748b">Immagine virtuale</text>
          <CalloutBadge x={435} y={24} text="Monopolo λ/4 su massa" tone="indigo" />
        </>
      ) : (
        <>
          <line x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <FeedTerminals x={cx} y={cy} />
          <polyline points={[...ptsTop.slice().reverse(), ...ptsBot].join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
          <DimensionLine x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} label="l = λ/2" offset={58} markerId={mId} />
          <CalloutBadge x={435} y={24} text="Dipolo λ/2 in spazio libero" tone="indigo" />
        </>
      )}
    </g>
  );
}

function SchematicImpedenzaDipolo(arg: Argomento, params: Record<string, number>, mId: string) {
  const aLam = val(params, arg, 'a_lambda', 0.005);
  const comp = val(params, arg, 'componente', 0);
  const cx = 230;
  const cy = 148;
  const radiusPx = clamp(4 + aLam * 1200, 5, 18);
  const halfH = 88;

  return (
    <g>
      {/* Cylindrical dipole */}
      <rect x={cx - radiusPx} y={cy - halfH} width={radiusPx * 2} height={halfH - 5} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <rect x={cx - radiusPx} y={cy + 5} width={radiusPx * 2} height={halfH - 5} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <FeedTerminals x={cx} y={cy} />

      <DimensionLine x1={cx - radiusPx} y1={cy - halfH} x2={cx + radiusPx} y2={cy - halfH} label={`2a = ${(2 * aLam).toFixed(3)}λ`} offset={20} markerId={mId} />
      <DimensionLine x1={cx + radiusPx} y1={cy - halfH} x2={cx + radiusPx} y2={cy + halfH} label="l" offset={-45} markerId={mId} />

      <CalloutBadge x={390} y={40} text={`Raggio a/λ = ${aLam.toFixed(4)}`} tone="indigo" />
      <CalloutBadge x={390} y={70} text={comp < 0.5 ? 'Parte Reale R_in' : 'Parte Reattiva X_in'} tone="amber" />
    </g>
  );
}

function SchematicDipoloRipiegato(arg: Argomento, params: Record<string, number>, mId: string) {
  const nc = Math.round(clamp(val(params, arg, 'n_conduttori', 2), 1, 3));
  const cx = 270;
  const cy = 148;
  const halfW = 145;
  const gap = 22;

  return (
    <g>
      {/* Outer loop or single dipole */}
      {nc === 1 ? (
        <>
          <line x1={cx - halfW} y1={cy} x2={cx - 8} y2={cy} stroke="#0f172a" strokeWidth={3.5} />
          <line x1={cx + 8} y1={cy} x2={cx + halfW} y2={cy} stroke="#0f172a" strokeWidth={3.5} />
        </>
      ) : (
        <>
          <rect x={cx - halfW} y={cy - gap} width={halfW * 2} height={gap * 2} rx={gap * 0.6} fill="none" stroke="#0f172a" strokeWidth={3} />
          {/* Clear feed gap on bottom conductor */}
          <rect x={cx - 8} y={cy + gap - 4} width={16} height={8} fill="#ffffff" />
          {nc === 3 && (
            <line x1={cx - halfW + 4} y1={cy} x2={cx + halfW - 4} y2={cy} stroke="#4f46e5" strokeWidth={2.5} />
          )}
        </>
      )}
      <FeedTerminals x={cx} y={nc === 1 ? cy : cy + gap} />
      <DimensionLine x1={cx - halfW} y1={cy - gap} x2={cx + halfW} y2={cy - gap} label="l = λ/2" offset={28} markerId={mId} />

      <CalloutBadge x={430} y={24} text={`N_c = ${nc} conduttori`} tone="indigo" />
      <CalloutBadge x={430} y={52} text={`Z_in ≈ ${nc * nc} · Z_d ≈ ${nc * nc * 73} Ω`} tone="amber" />
    </g>
  );
}

function SchematicRombica(arg: Argomento, params: Record<string, number>, mId: string) {
  const L = val(params, arg, 'L_lambda', 6);
  const cx = 300;
  const cy = 148;
  const halfW = clamp(90 + L * 14, 100, 220);
  const halfH = 66;

  return (
    <g>
      {/* Rhombus legs */}
      <polygon
        points={`${cx - halfW},${cy} ${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH}`}
        fill="#4f46e5"
        fillOpacity={0.08}
        stroke="#0f172a"
        strokeWidth={2.6}
      />
      <FeedTerminals x={cx - halfW} y={cy} />
      {/* Terminating resistor R_T */}
      <rect x={cx + halfW - 10} y={cy - 10} width={20} height={20} rx={3} fill="#fef3c7" stroke="#b45309" strokeWidth={1.8} />
      <text x={cx + halfW + 26} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#b45309">R_T</text>

      {/* Main beam arrow */}
      <line x1={cx + halfW + 45} y1={cy} x2={cx + halfW + 95} y2={cy} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${mId}-ray)`} />
      <text x={cx + halfW + 70} y={cy - 10} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">Fascio</text>

      <DimensionLine x1={cx - halfW} y1={cy} x2={cx} y2={cy - halfH} label={`L=${L.toFixed(1)}λ`} offset={22} markerId={mId} />
      <CalloutBadge x={24} y={24} text="Onda progressiva (Rombica)" tone="indigo" />
    </g>
  );
}

function SchematicSchieraDue(arg: Argomento, params: Record<string, number>, mId: string) {
  const k = val(params, arg, 'k', 1);
  const d = val(params, arg, 'd_lambda', 0.5);
  const alpha = val(params, arg, 'alpha', 0);

  const cy = 152;
  const sep = clamp(45 + d * 130, 50, 240);
  const x1 = 290 - sep / 2;
  const x2 = 290 + sep / 2;

  return (
    <g>
      <line x1={x1} y1={cy - 48} x2={x1} y2={cy + 48} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x1} cy={cy} r={4} fill="#dc2626" />
      <text x={x1} y={cy - 58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">Elem. 1 (I₀)</text>

      <line x1={x2} y1={cy - 48} x2={x2} y2={cy + 48} stroke="#4f46e5" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x2} cy={cy} r={4} fill="#dc2626" />
      <text x={x2} y={cy - 58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#4f46e5">
        Elem. 2 (k={k.toFixed(2)}, ∠{(alpha * 180 / Math.PI).toFixed(0)}°)
      </text>

      <DimensionLine x1={x1} y1={cy + 48} x2={x2} y2={cy + 48} label={`d = ${d.toFixed(2)}λ`} offset={-26} markerId={mId} />
      <CalloutBadge x={435} y={24} text={`E_tot = E_el × AF`} tone="indigo" />
    </g>
  );
}

function SchematicSchieraLineare(arg: Argomento, params: Record<string, number>, mId: string) {
  const N = Math.round(clamp(val(params, arg, 'N', 4), 2, 16));
  const d = val(params, arg, 'd_lambda', 0.5);
  const alpha = val(params, arg, 'alpha', 0);

  const cy = 162;
  const maxSpan = 420;
  const step = Math.min(clamp(d * 65, 18, 80), maxSpan / Math.max(N - 1, 1));
  const startX = 290 - ((N - 1) * step) / 2;

  // Main beam direction estimate: cos(theta0) = -alpha / (2*pi*d)
  const cosT = clamp(-alpha / (2 * Math.PI * Math.max(d, 0.1)), -1, 1);
  const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
  const bx = 290 + cosT * 88;
  const by = cy - sinT * 88;

  return (
    <g>
      <line x1={60} y1={cy} x2={520} y2={cy} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />
      {Array.from({ length: N }).map((_, idx) => {
        const ex = startX + idx * step;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 26} x2={ex} y2={cy + 26} stroke="#0f172a" strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={3} fill="#dc2626" />
          </g>
        );
      })}
      {/* Beam direction arrow */}
      <line x1={290} y1={cy} x2={bx} y2={by} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${mId}-ray)`} />
      <text x={bx + 8} y={by - 4} fontSize={10} fontWeight={700} fill="#0284c7">Massimo AF</text>

      <DimensionLine x1={startX} y1={cy + 28} x2={startX + step} y2={cy + 28} label={`d=${d.toFixed(2)}λ`} offset={-26} markerId={mId} />
      <CalloutBadge x={24} y={24} text={`N = ${N} elementi`} tone="indigo" />
      <CalloutBadge x={455} y={24} text={`α = ${(alpha * 180 / Math.PI).toFixed(0)}°`} tone="slate" />
    </g>
  );
}

function SchematicSchieraTchebyscheff(arg: Argomento, params: Record<string, number>, mId: string) {
  const n = Math.round(clamp(val(params, arg, 'n', 4), 2, 10));
  const d = val(params, arg, 'd_lambda', 0.5);
  const b = val(params, arg, 'b', 9);

  const cy = 128;
  const step = Math.min(clamp(d * 75, 28, 70), 400 / Math.max(n - 1, 1));
  const startX = 300 - ((n - 1) * step) / 2;
  const sllDb = (20 * Math.log10(Math.max(b, 1))).toFixed(1);

  return (
    <g>
      {Array.from({ length: n }).map((_, idx) => {
        const ex = startX + idx * step;
        const centerDist = Math.abs(idx - (n - 1) / 2) / Math.max((n - 1) / 2, 1);
        const weight = 1 - 0.65 * centerDist * centerDist;
        const barH = 16 + weight * 56;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 24} x2={ex} y2={cy + 24} stroke="#0f172a" strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={3} fill="#dc2626" />
            {/* Amplitude taper bar */}
            <rect x={ex - 7} y={cy + 42} width={14} height={barH} rx={2} fill="#4f46e5" fillOpacity={0.25} stroke="#4f46e5" strokeWidth={1.3} />
          </g>
        );
      })}
      <DimensionLine x1={startX} y1={cy - 26} x2={startX + step} y2={cy - 26} label={`d=${d.toFixed(2)}λ`} offset={24} markerId={mId} />
      <CalloutBadge x={24} y={24} text={`n = ${n} elementi`} tone="indigo" />
      <CalloutBadge x={445} y={24} text={`SLL ≈ -${sllDb} dB`} tone="amber" />
    </g>
  );
}

function SchematicSchiera2D(arg: Argomento, params: Record<string, number>, mId: string) {
  const Nx = Math.round(clamp(val(params, arg, 'N_x', 4), 1, 12));
  const Ny = Math.round(clamp(val(params, arg, 'N_y', 4), 1, 12));
  const dx = val(params, arg, 'd_x_lambda', 0.5);
  const dy = val(params, arg, 'd_y_lambda', 0.5);

  const cx = 290;
  const cy = 148;
  const stepX = Math.min(34, (140 * dx) / Math.max(Nx, 1) + 12);
  const stepY = Math.min(26, (105 * dy) / Math.max(Ny, 1) + 10);
  const x0 = cx - ((Nx - 1) * stepX) / 2;
  const y0 = cy - ((Ny - 1) * stepY) / 2;

  return (
    <g>
      <rect x={x0 - 18} y={y0 - 16} width={(Nx - 1) * stepX + 36} height={(Ny - 1) * stepY + 32} rx={6} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1.2} />
      {Array.from({ length: Nx }).map((_, ix) =>
        Array.from({ length: Ny }).map((__, iy) => (
          <circle
            key={`${ix}-${iy}`}
            cx={x0 + ix * stepX}
            cy={y0 + iy * stepY}
            r={4.0}
            fill="#4f46e5"
            stroke="#0f172a"
            strokeWidth={1}
          />
        ))
      )}
      {Nx > 1 && <DimensionLine x1={x0} y1={y0} x2={x0 + stepX} y2={y0} label={`dx=${dx.toFixed(2)}λ`} offset={26} markerId={mId} />}
      {Ny > 1 && <DimensionLine x1={x0 + (Nx - 1) * stepX} y1={y0} x2={x0 + (Nx - 1) * stepX} y2={y0 + stepY} label={`dy=${dy.toFixed(2)}λ`} offset={-38} markerId={mId} />}
      <CalloutBadge x={24} y={24} text={`Griglia ${Nx} × ${Ny}`} tone="indigo" />
      <CalloutBadge x={415} y={24} text="Piani H (x) · E (y)" tone="slate" />
    </g>
  );
}

/* ============================================================================
 * MODULE 3 SCHEMATICS
 * ========================================================================== */

function SchematicHuygens(arg: Argomento, params: Record<string, number>, mId: string) {
  const wJ = val(params, arg, 'w_J', 1);
  const wM = val(params, arg, 'w_M', 1);
  const cx = 250;
  const cy = 148;

  return (
    <g>
      {/* Closed Huygens surface S */}
      <ellipse cx={cx} cy={cy} rx={92} ry={74} fill="#eef2ff" fillOpacity={0.5} stroke="#4f46e5" strokeWidth={2.2} strokeDasharray="6 3" />
      <text x={cx} y={cy - 82} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">Superficie di Huygens S</text>

      {/* Original source inside */}
      <circle cx={cx} cy={cy} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#0f172a">J₁,M₁</text>

      {/* Surface currents Js, Ms */}
      <line x1={cx + 92} y1={cy} x2={cx + 130} y2={cy} stroke="#0f172a" strokeWidth={1.6} markerEnd={`url(#${mId}-end)`} />
      <text x={cx + 135} y={cy + 4} fontSize={10} fontWeight={700} fill="#0f172a">n̂</text>

      {wJ > 0.05 && (
        <line x1={cx + 92} y1={cy + 16} x2={cx + 92} y2={cy - 28 * wJ} stroke="#dc2626" strokeWidth={2.4} markerEnd={`url(#${mId}-e)`} />
      )}
      {wM > 0.05 && (
        <line x1={cx - 92} y1={cy + 16} x2={cx - 92} y2={cy - 28 * wM} stroke="#059669" strokeWidth={2.4} markerEnd={`url(#${mId}-h)`} />
      )}

      <CalloutBadge x={430} y={24} text={`J_s = n̂×H (w=${wJ.toFixed(1)})`} tone="indigo" />
      <CalloutBadge x={430} y={52} text={`M_s = -n̂×E (w=${wM.toFixed(1)})`} tone="amber" />
    </g>
  );
}

function SchematicAperturaRettangolare(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const aLam = val(params, arg, 'a_lambda', 3);
  const bLam = val(params, arg, 'b_lambda', 2);
  const cfg = Math.round(val(params, arg, 'config', 0));

  const cx = 295;
  const cy = 148;
  const w = clamp(44 + aLam * 34, 52, 245);
  const h = clamp(38 + bLam * 26, 44, 175);

  return (
    <g>
      {/* Surrounding plane (absorber or PEC) */}
      <rect
        x={cx - w / 2 - 42}
        y={cy - h / 2 - 26}
        width={w + 84}
        height={h + 52}
        rx={4}
        fill={cfg === 1 ? `url(#${hatchId})` : '#e2e8f0'}
        stroke="#64748b"
        strokeWidth={1.2}
      />
      {/* Aperture opening */}
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="#ffffff" stroke="#0f172a" strokeWidth={2.2} />

      {/* E-field vector */}
      <line x1={cx} y1={cy + h * 0.3} x2={cx} y2={cy - h * 0.3} stroke="#dc2626" strokeWidth={2.2} markerEnd={`url(#${mId}-e)`} />
      <text x={cx + 8} y={cy - h * 0.2} fontSize={10.5} fontWeight={700} fill="#dc2626">E_ap</text>

      {/* H-field vector */}
      <line x1={cx - w * 0.3} y1={cy} x2={cx + w * 0.3} y2={cy} stroke="#059669" strokeWidth={2.2} markerEnd={`url(#${mId}-h)`} />
      <text x={cx + w * 0.2} y={cy + 14} fontSize={10.5} fontWeight={700} fill="#059669">H_ap</text>

      <DimensionLine x1={cx - w / 2} y1={cy - h / 2} x2={cx + w / 2} y2={cy - h / 2} label={`a=${aLam.toFixed(1)}λ`} offset={28} markerId={mId} />
      <DimensionLine x1={cx + w / 2} y1={cy - h / 2} x2={cx + w / 2} y2={cy + h / 2} label={`b=${bLam.toFixed(1)}λ`} offset={-38} markerId={mId} />

      <CalloutBadge x={24} y={24} text={cfg === 1 ? 'Piano metallico (PEC)' : 'Piano assorbente'} tone="indigo" />
    </g>
  );
}

function SchematicTromba(arg: Argomento, params: Record<string, number>, mId: string) {
  const a1 = val(params, arg, 'a1_lambda', 5.5);
  const b = val(params, arg, 'b_lambda', 0.25);
  const rho2 = val(params, arg, 'rho2_lambda', 6.0);
  const rho1 = val(params, arg, 'rho1_lambda', 6.0);

  const cy = 148;
  const wgX = 64;
  const wgW = 58;
  const wgH = 32;
  const flareLen = clamp(85 + 0.5 * (rho2 + rho1) * 4.2, 95, 250);
  const apX = wgX + wgW + flareLen;
  const apH = clamp(46 + a1 * 12, 58, 194);
  const depthX = clamp(18 + b * 4.5, 20, 64);
  const depthY = clamp(10 + b * 2.4, 12, 34);

  return (
    <g>
      {/* Waveguide feed */}
      <rect x={wgX} y={cy - wgH / 2} width={wgW} height={wgH} fill="#f1f5f9" stroke="#0f172a" strokeWidth={2.2} />
      {/* Back/depth horn edges for 3D CAD perspective (E-plane height b) */}
      <polygon
        points={`${apX},${cy - apH / 2} ${apX + depthX},${cy - apH / 2 - depthY} ${apX + depthX},${cy + apH / 2 - depthY} ${apX},${cy + apH / 2}`}
        fill="#e0e7ff"
        fillOpacity={0.55}
        stroke="#0f172a"
        strokeWidth={1.8}
      />
      {/* Main horn flare */}
      <polygon
        points={`${wgX + wgW},${cy - wgH / 2} ${apX},${cy - apH / 2} ${apX},${cy + apH / 2} ${wgX + wgW},${cy + wgH / 2}`}
        fill="#eef2ff"
        fillOpacity={0.6}
        stroke="#0f172a"
        strokeWidth={2.2}
      />
      <line x1={wgX + wgW} y1={cy - wgH / 2} x2={apX + depthX} y2={cy - apH / 2 - depthY} stroke="#475569" strokeWidth={1.3} strokeDasharray="4 3" />
      {/* Curved phase front inside aperture */}
      <path
        d={`M ${apX - 16} ${cy - apH / 2 + 6} Q ${apX + 4} ${cy} ${apX - 16} ${cy + apH / 2 - 6}`}
        fill="none"
        stroke="#0284c7"
        strokeWidth={1.8}
        strokeDasharray="4 3"
      />
      <line x1={apX + 8} y1={cy} x2={apX + depthX + 36} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${mId}-ray)`} />

      <DimensionLine x1={apX} y1={cy - apH / 2} x2={apX} y2={cy + apH / 2} label={`a₁=${a1.toFixed(1)}λ`} offset={-42} markerId={mId} />
      <DimensionLine x1={apX} y1={cy - apH / 2} x2={apX + depthX} y2={cy - apH / 2 - depthY} label={`b=${b.toFixed(1)}λ`} offset={18} markerId={mId} />
      <DimensionLine x1={wgX + wgW} y1={cy + apH / 2} x2={apX} y2={cy + apH / 2} label={`ρ₂=${rho2.toFixed(1)}λ`} offset={-26} markerId={mId} />
      <CalloutBadge x={24} y={24} text="Tromba Piramidale" tone="indigo" />
      <CalloutBadge x={24} y={52} text={`ρ₁ = ${rho1.toFixed(1)}λ`} tone="slate" />
    </g>
  );
}

function SchematicRiflettoreAngolare(arg: Argomento, params: Record<string, number>, mId: string) {
  const N = Math.round(clamp(val(params, arg, 'N', 2), 1, 4));
  const s = val(params, arg, 's_lambda', 0.5);
  const alphaDeg = 180 / N;
  const halfRad = ((alphaDeg / 2) * Math.PI) / 180;

  const apexX = 165;
  const cy = 148;
  const wallLen = 135;
  const sPx = clamp(32 + s * 88, 36, 140);

  const w1x = apexX + wallLen * Math.cos(halfRad);
  const w1y = cy - wallLen * Math.sin(halfRad);
  const w2x = apexX + wallLen * Math.cos(halfRad);
  const w2y = cy + wallLen * Math.sin(halfRad);

  return (
    <g>
      {/* Reflector walls */}
      <line x1={apexX} y1={cy} x2={w1x} y2={w1y} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <line x1={apexX} y1={cy} x2={w2x} y2={w2y} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />

      {/* Bisector */}
      <line x1={apexX} y1={cy} x2={apexX + 190} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {/* Driven element */}
      <circle cx={apexX + sPx} cy={cy} r={6} fill="#dc2626" stroke="#ffffff" strokeWidth={1.5} />
      <text x={apexX + sPx} y={cy - 12} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626">Dipolo</text>

      {/* Angle arc */}
      <path
        d={`M ${apexX + 42 * Math.cos(halfRad)} ${cy - 42 * Math.sin(halfRad)} A 42 42 0 0 1 ${apexX + 42 * Math.cos(halfRad)} ${cy + 42 * Math.sin(halfRad)}`}
        fill="none"
        stroke="#4f46e5"
        strokeWidth={1.6}
      />
      <text x={apexX + 48} y={cy - 18} fontSize={10.5} fontWeight={700} fill="#4f46e5">α={alphaDeg.toFixed(0)}°</text>

      <DimensionLine x1={apexX} y1={cy} x2={apexX + sPx} y2={cy} label={`s=${s.toFixed(2)}λ`} offset={-38} markerId={mId} />
      <CalloutBadge x={430} y={24} text={`N = ${N} (α = 180°/${N})`} tone="indigo" />
    </g>
  );
}

function SchematicParabolico(arg: Argomento, params: Record<string, number>, mId: string) {
  const n = val(params, arg, 'n', 2);
  const sigma = val(params, arg, 'sigma_lambda', 0);
  const Dlam = val(params, arg, 'D_lambda', 12);

  const vertexX = 110;
  const cy = 148;
  const D = clamp(96 + Dlam * 2.8, 108, 208);
  const halfD = D / 2;
  const f = clamp(52 + (8 - n) * 14, 48, 138);
  const rimX = vertexX + (halfD * halfD) / (4 * f);

  const pts: string[] = [];
  for (let i = -30; i <= 30; i++) {
    const r = (i / 30) * halfD;
    const x = vertexX + (r * r) / (4 * f);
    pts.push(`${x.toFixed(1)},${(cy + r).toFixed(1)}`);
  }

  const focusX = vertexX + f;
  return (
    <g>
      {/* Parabolic dish */}
      <polyline points={pts.join(' ')} fill="none" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      {/* Feed horn at focus */}
      <circle cx={focusX} cy={cy} r={5.5} fill="#dc2626" />
      <text x={focusX + 8} y={cy - 10} fontSize={10.5} fontWeight={700} fill="#dc2626">Fuoco F</text>

      {/* Ray paths */}
      {[-halfD * 0.62, halfD * 0.62].map((r) => {
        const hitX = vertexX + (r * r) / (4 * f);
        return (
          <g key={r}>
            <line x1={focusX} y1={cy} x2={hitX} y2={cy + r} stroke="#0284c7" strokeWidth={1.3} strokeDasharray="3 2" />
            <line x1={hitX} y1={cy + r} x2={460} y2={cy + r} stroke="#0284c7" strokeWidth={1.7} markerEnd={`url(#${mId}-ray)`} />
          </g>
        );
      })}

      <DimensionLine x1={vertexX} y1={cy + 34} x2={focusX} y2={cy + 34} label="f" offset={-18} markerId={mId} />
      <DimensionLine x1={rimX} y1={cy - halfD} x2={rimX} y2={cy + halfD} label={`D=${Dlam.toFixed(0)}λ`} offset={-34} markerId={mId} />

      <CalloutBadge x={435} y={24} text={`Taper n = ${n.toFixed(0)}`} tone="indigo" />
      <CalloutBadge x={435} y={52} text={`σ/λ = ${sigma.toFixed(3)}`} tone={sigma > 0.02 ? 'amber' : 'slate'} />
    </g>
  );
}

function SchematicPatch(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const W = val(params, arg, 'W_lambda', 0.4);
  const L = val(params, arg, 'L_lambda', 0.3);
  const h = val(params, arg, 'h_lambda', 0.02);

  const cx = 205;
  const cy = 148;
  const pw = clamp(62 + W * 95, 72, 195);
  const pl = clamp(45 + L * 120, 55, 145);
  const hPx = clamp(8 + h * 280, 10, 38);

  return (
    <g>
      {/* Top view: Ground plane & dielectric substrate */}
      <rect x={cx - pw / 2 - 28} y={cy + pl / 2 + 12} width={pw + 56} height={12} fill={`url(#${hatchId})`} stroke="#0f172a" strokeWidth={1.4} />
      <rect x={cx - pw / 2 - 28} y={cy - pl / 2 - 14} width={pw + 56} height={pl + 26} rx={4} fill="#ecfdf5" fillOpacity={0.7} stroke="#10b981" strokeWidth={1.2} />

      {/* Metallic patch */}
      <rect x={cx - pw / 2} y={cy - pl / 2} width={pw} height={pl} fill="#f59e0b" fillOpacity={0.35} stroke="#b45309" strokeWidth={2.2} />
      {/* Microstrip feed */}
      <rect x={cx - 5} y={cy + pl / 2} width={10} height={22} fill="#f59e0b" fillOpacity={0.5} stroke="#b45309" strokeWidth={1.6} />

      {/* Radiating slots */}
      <line x1={cx - pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy - pl / 2} stroke="#dc2626" strokeWidth={3} strokeDasharray="5 3" />
      <line x1={cx - pw / 2} y1={cy + pl / 2} x2={cx + pw / 2} y2={cy + pl / 2} stroke="#dc2626" strokeWidth={3} strokeDasharray="5 3" />

      <DimensionLine x1={cx - pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy - pl / 2} label={`W=${W.toFixed(2)}λ₀`} offset={28} markerId={mId} />
      <DimensionLine x1={cx + pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy + pl / 2} label={`L=${L.toFixed(2)}λ₀`} offset={-38} markerId={mId} />

      {/* Side cross-section showing substrate thickness h */}
      <g transform="translate(390, 0)">
        <text x={72} y={96} textAnchor="middle" fontSize={10} fontWeight={700} fill="#475569">Sezione laterale</text>
        <rect x={12} y={168} width={120} height={12} fill={`url(#${hatchId})`} stroke="#0f172a" strokeWidth={1.4} />
        <rect x={12} y={168 - hPx} width={120} height={hPx} fill="#ecfdf5" stroke="#10b981" strokeWidth={1.4} />
        <rect x={32} y={168 - hPx - 4} width={80} height={4} fill="#f59e0b" stroke="#b45309" strokeWidth={1.2} />
        <DimensionLine x1={132} y1={168 - hPx} x2={132} y2={168} label={`h=${h.toFixed(3)}λ₀`} offset={-34} markerId={mId} />
      </g>

      <CalloutBadge x={24} y={24} text="Patch Rettangolare" tone="indigo" />
    </g>
  );
}

/* ============================================================================
 * MODULE 4 SCHEMATICS
 * ========================================================================== */

function SchematicTroposferica(arg: Argomento, params: Record<string, number>, mId: string) {
  const k = val(params, arg, 'k', 1.33);
  const R0 = val(params, arg, 'R_0', 6370);
  const bulge = clamp(58 / Math.max(k, 0.4), 16, 84);

  const txX = 110;
  const rxX = 530;
  const baseY = 235;
  const peakY = baseY - bulge;

  return (
    <g>
      {/* Curved Earth */}
      <path d={`M 40 ${baseY + 12} Q 320 ${peakY - 12} 600 ${baseY + 12} L 600 265 L 40 265 Z`} fill="#e2e8f0" fillOpacity={0.6} />
      <path d={`M 40 ${baseY + 12} Q 320 ${peakY - 12} 600 ${baseY + 12}`} fill="none" stroke="#0f172a" strokeWidth={2.4} />

      {/* TX and RX towers */}
      <line x1={txX} y1={baseY - 4} x2={txX} y2={115} stroke="#0f172a" strokeWidth={3} />
      <circle cx={txX} cy={115} r={5} fill="#dc2626" />
      <line x1={rxX} y1={baseY - 4} x2={rxX} y2={115} stroke="#0f172a" strokeWidth={3} />
      <circle cx={rxX} cy={115} r={5} fill="#059669" />

      {/* Straight ray in equivalent Earth model */}
      <line x1={txX} y1={115} x2={rxX} y2={115} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${mId}-ray)`} />
      <text x={320} y={104} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0284c7">Raggio rettilineo su R_e = k·R₀</text>

      <CalloutBadge x={24} y={24} text={`k = ${k.toFixed(2)}`} tone="indigo" />
      <CalloutBadge x={430} y={24} text={`R_e = ${(k * R0).toFixed(0)} km`} tone="slate" />
    </g>
  );
}

function SchematicFresnel(arg: Argomento, params: Record<string, number>, mId: string) {
  const k = Math.round(val(params, arg, 'k', 1));
  const lambda = val(params, arg, 'lambda', 0.03);
  const r = val(params, arg, 'r', 40);

  const txX = 85;
  const rxX = 555;
  const cy = 128;
  const rhoK = clamp(24 + Math.sqrt(k * lambda * r) * 18, 28, 92);

  return (
    <g>
      {/* Fresnel ellipsoid */}
      <ellipse cx={320} cy={cy} rx={(rxX - txX) / 2} ry={rhoK} fill="#4f46e5" fillOpacity={0.12} stroke="#4f46e5" strokeWidth={1.8} strokeDasharray="5 3" />
      {/* LOS ray */}
      <line x1={txX} y1={cy} x2={rxX} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${mId}-ray)`} />

      {/* TX / RX */}
      <line x1={txX} y1={cy} x2={txX} y2={245} stroke="#0f172a" strokeWidth={3} />
      <circle cx={txX} cy={cy} r={4.5} fill="#dc2626" />
      <line x1={rxX} y1={cy} x2={rxX} y2={245} stroke="#0f172a" strokeWidth={3} />
      <circle cx={rxX} cy={cy} r={4.5} fill="#059669" />

      {/* Knife-edge obstacle */}
      <polygon points="300,245 320,162 340,245" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <line x1={40} y1={245} x2={600} y2={245} stroke="#0f172a" strokeWidth={2} />

      <DimensionLine x1={320} y1={cy} x2={320} y2={cy - rhoK} label={`ρ_${k}`} offset={36} markerId={mId} />
      <DimensionLine x1={txX} y1={245} x2={rxX} y2={245} label={`r = ${r.toFixed(0)} km`} offset={-18} markerId={mId} />
      <CalloutBadge x={460} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="indigo" />
    </g>
  );
}

function SchematicDueRaggi(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const ht = val(params, arg, 'h_t', 20);
  const hr = val(params, arg, 'h_r', 2);
  const lambda = val(params, arg, 'lambda', 0.3);

  const gY = 232;
  const txX = 110;
  const rxX = 520;
  const htPx = clamp(32 + ht * 3.1, 36, 175);
  const hrPx = clamp(24 + hr * 5.8, 26, 145);
  const txY = gY - htPx;
  const rxY = gY - hrPx;
  const refX = txX + ((rxX - txX) * htPx) / (htPx + hrPx);

  return (
    <g>
      <GroundPlane x1={45} y1={gY} x2={595} y2={gY} hatchId={hatchId} />
      <line x1={txX} y1={gY} x2={txX} y2={txY} stroke="#0f172a" strokeWidth={3.2} />
      <circle cx={txX} cy={txY} r={5} fill="#dc2626" />
      <line x1={rxX} y1={gY} x2={rxX} y2={rxY} stroke="#0f172a" strokeWidth={3.2} />
      <circle cx={rxX} cy={rxY} r={5} fill="#059669" />

      {/* Direct ray R1 */}
      <line x1={txX} y1={txY} x2={rxX} y2={rxY} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${mId}-ray)`} />
      {/* Reflected ray R2 */}
      <polyline points={`${txX},${txY} ${refX},${gY} ${rxX},${rxY}`} fill="none" stroke="#d97706" strokeWidth={1.8} strokeDasharray="5 3" markerEnd={`url(#${mId}-ray)`} />
      <circle cx={refX} cy={gY} r={4} fill="#d97706" />

      <DimensionLine x1={txX} y1={txY} x2={txX} y2={gY} label={`h_t=${ht.toFixed(0)}m`} offset={42} markerId={mId} />
      <DimensionLine x1={rxX} y1={rxY} x2={rxX} y2={gY} label={`h_r=${hr.toFixed(0)}m`} offset={-42} markerId={mId} />
      <CalloutBadge x={255} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="indigo" />
    </g>
  );
}

function SchematicMultipathUrbano(arg: Argomento, params: Record<string, number>, mId: string) {
  const lambda = val(params, arg, 'lambda', 0.33);
  const exp = val(params, arg, 'esponente', 4);
  const lPen = val(params, arg, 'L_pen', 0);

  const gY = 238;
  return (
    <g>
      <line x1={35} y1={gY} x2={605} y2={gY} stroke="#0f172a" strokeWidth={2} />
      {/* TX mast */}
      <line x1={95} y1={gY} x2={95} y2={78} stroke="#0f172a" strokeWidth={3.5} />
      <circle cx={95} cy={78} r={6} fill="#dc2626" />
      <text x={95} y={64} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">BS (TX)</text>

      {/* Urban buildings */}
      <rect x={185} y={118} width={68} height={120} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.6} />
      <rect x={310} y={96} width={72} height={142} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.6} />
      {/* Target building with penetration loss */}
      <rect x={445} y={135} width={96} height={103} fill={lPen > 0 ? '#fef3c7' : '#f1f5f9'} stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={493} cy={205} r={5.5} fill="#059669" />
      <text x={493} y={224} textAnchor="middle" fontSize={10} fontWeight={700} fill="#059669">RX</text>

      {/* Multipath rays */}
      <polyline points="95,78 346,96 493,205" fill="none" stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${mId}-ray)`} />
      <polyline points="95,78 219,118 280,238 493,205" fill="none" stroke="#4f46e5" strokeWidth={1.4} strokeDasharray="4 3" />

      <CalloutBadge x={24} y={24} text={`n = ${exp.toFixed(1)} | λ=${lambda.toFixed(2)}m`} tone="indigo" />
      <CalloutBadge x={435} y={24} text={`L_pen = ${lPen.toFixed(0)} dB`} tone={lPen > 0 ? 'amber' : 'slate'} />
    </g>
  );
}

/* ============================================================================
 * MODULE 2 / 3 / 5 NEW SCHEMATICS
 * ========================================================================== */

function SchematicSpiraCircolare(arg: Argomento, params: Record<string, number>, mId: string) {
  const a = val(params, arg, 'a_lambda', 0.15);
  const I0 = val(params, arg, 'I0', 1.0);

  const cx = 290;
  const cy = 156;
  const rx = clamp(42 + a * 78, 46, 150);
  const ry = rx * 0.44;
  const strokeW = clamp(2.0 + Math.log10(1 + I0) * 1.4, 2.0, 4.2);
  const mLen = clamp(64 + a * 26, 68, 108);

  return (
    <g>
      {/* Coordinate axes */}
      <line x1={cx - rx - 38} y1={cy} x2={cx + rx + 42} y2={cy} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={cx} y1={cy + ry + 32} x2={cx} y2={cy - mLen - 16} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />

      {/* Tilted circular loop in x-y plane */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="#eef2ff"
        fillOpacity={0.35}
        stroke="#0f172a"
        strokeWidth={strokeW}
      />

      {/* Feed terminals on left side */}
      <rect x={cx - rx - 5} y={cy - 7} width={10} height={14} fill="#ffffff" />
      <FeedTerminals x={cx - rx} y={cy} />

      {/* Current direction arrow I0 along front arc */}
      <path
        d={`M ${cx - rx * 0.38} ${cy + ry * 0.92} Q ${cx} ${cy + ry * 1.06} ${cx + rx * 0.42} ${cy + ry * 0.90}`}
        fill="none"
        stroke="#dc2626"
        strokeWidth={2.2}
        markerEnd={`url(#${mId}-e)`}
      />
      <text x={cx + rx * 0.5} y={cy + ry + 18} fontSize={10.5} fontWeight={700} fill="#dc2626">
        I₀ = {I0.toFixed(1)} A
      </text>

      {/* Magnetic dipole moment vector m along +z */}
      <line
        x1={cx}
        y1={cy}
        x2={cx}
        y2={cy - mLen}
        stroke="#4f46e5"
        strokeWidth={2.4}
        markerEnd={`url(#${mId}-ray)`}
      />
      <text x={cx + 12} y={cy - mLen + 6} fontSize={11} fontWeight={700} fill="#4f46e5">
        m⃗ = I₀πa² ẑ
      </text>

      {/* Radius dimension a */}
      <line x1={cx} y1={cy} x2={cx + rx} y2={cy} stroke="#334155" strokeWidth={1.1} strokeDasharray="3 2" />
      <DimensionLine
        x1={cx}
        y1={cy}
        x2={cx + rx}
        y2={cy}
        label={`a=${a.toFixed(2)}λ`}
        offset={22}
        markerId={mId}
      />

      <CalloutBadge
        x={24}
        y={24}
        text={`βa = ${(2 * Math.PI * a).toFixed(2)} rad (${a < 0.16 ? 'Spira piccola' : 'Spira finita'})`}
        tone="indigo"
      />
      <CalloutBadge x={455} y={24} text={`C = ${(2 * Math.PI * a).toFixed(2)}λ`} tone="slate" />
    </g>
  );
}

function SchematicAntennaElica(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const mode = val(params, arg, 'mode', 1);
  const C = val(params, arg, 'C_lambda', 1.0);
  const S = val(params, arg, 'S_lambda', 0.25);
  const N = Math.round(clamp(val(params, arg, 'N', 6), 2, 16));

  const isAxial = mode >= 0.5;
  const gx = 108;
  const cy = 152;
  const diamPx = clamp(28 + (C / Math.PI) * 150, 36, 128);
  const halfD = diamPx / 2;
  const pitchPx = clamp(14 + S * 72, 16, Math.min(46, 300 / N));
  const totalLen = N * pitchPx;
  const pitchAngleDeg = (Math.atan2(S, Math.max(C, 0.01)) * 180) / Math.PI;

  // Build back-half and front-half helix segments
  const backPaths: string[] = [];
  const frontPaths: string[] = [];
  for (let i = 0; i < N; i++) {
    const x0 = gx + i * pitchPx;
    const xMid = x0 + pitchPx * 0.5;
    const x1 = x0 + pitchPx;
    backPaths.push(`M ${x0} ${cy - halfD} C ${x0 + pitchPx * 0.28} ${cy - halfD}, ${xMid - pitchPx * 0.08} ${cy + halfD}, ${xMid} ${cy + halfD}`);
    frontPaths.push(`M ${xMid} ${cy + halfD} C ${xMid + pitchPx * 0.08} ${cy + halfD}, ${x1 - pitchPx * 0.28} ${cy - halfD}, ${x1} ${cy - halfD}`);
  }

  return (
    <g>
      {/* Vertical ground plane on left */}
      <rect x={gx - 12} y={cy - halfD - 28} width={12} height={diamPx + 56} fill={`url(#${hatchId})`} />
      <line x1={gx} y1={cy - halfD - 28} x2={gx} y2={cy + halfD + 28} stroke="#0f172a" strokeWidth={2.4} />

      {/* Helix axis */}
      <line x1={gx} y1={cy} x2={gx + totalLen + 50} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {/* Back half turns */}
      {backPaths.map((d, idx) => (
        <path key={`b-${idx}`} d={d} fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeDasharray="3 2" />
      ))}
      {/* Front half turns */}
      {frontPaths.map((d, idx) => (
        <path key={`f-${idx}`} d={d} fill="none" stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round" />
      ))}

      {/* Coaxial feed */}
      <line x1={gx - 22} y1={cy - halfD} x2={gx} y2={cy - halfD} stroke="#dc2626" strokeWidth={2} />
      <FeedTerminals x={gx} y={cy - halfD} />

      {/* Diameter D = C/pi dimension */}
      <DimensionLine
        x1={gx + totalLen}
        y1={cy - halfD}
        x2={gx + totalLen}
        y2={cy + halfD}
        label={`D=${(C / Math.PI).toFixed(2)}λ`}
        offset={-38}
        markerId={mId}
      />

      {/* Pitch S dimension */}
      <DimensionLine
        x1={gx}
        y1={cy + halfD + 4}
        x2={gx + pitchPx}
        y2={cy + halfD + 4}
        label={`S=${S.toFixed(2)}λ`}
        offset={-24}
        markerId={mId}
      />

      {/* Radiation mode indicator */}
      {isAxial ? (
        <g>
          <path
            d={`M ${gx + totalLen + 14} ${cy} Q ${gx + totalLen + 78} ${cy - 32} ${gx + totalLen + 125} ${cy} Q ${gx + totalLen + 78} ${cy + 32} ${gx + totalLen + 14} ${cy}`}
            fill="#0284c7"
            fillOpacity={0.14}
            stroke="#0284c7"
            strokeWidth={1.4}
          />
          <line
            x1={gx + totalLen + 10}
            y1={cy}
            x2={gx + totalLen + 122}
            y2={cy}
            stroke="#0284c7"
            strokeWidth={2.4}
            markerEnd={`url(#${mId}-ray)`}
          />
          <text x={gx + totalLen + 68} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">
            Modo Assiale
          </text>
        </g>
      ) : (
        <g>
          <line
            x1={gx + totalLen * 0.5}
            y1={cy - halfD - 6}
            x2={gx + totalLen * 0.5}
            y2={cy - halfD - 46}
            stroke="#0284c7"
            strokeWidth={2.2}
            markerEnd={`url(#${mId}-ray)`}
          />
          <line
            x1={gx + totalLen * 0.5}
            y1={cy + halfD + 6}
            x2={gx + totalLen * 0.5}
            y2={cy + halfD + 46}
            stroke="#0284c7"
            strokeWidth={2.2}
            markerEnd={`url(#${mId}-ray)`}
          />
          <text x={gx + totalLen * 0.5 + 10} y={cy - halfD - 28} fontSize={10} fontWeight={700} fill="#0284c7">
            Modo Normale (Broadside)
          </text>
        </g>
      )}

      <CalloutBadge x={24} y={22} text={`N=${N} spire | C=${C.toFixed(2)}λ`} tone="indigo" />
      <CalloutBadge x={435} y={22} text={`α = ${pitchAngleDeg.toFixed(1)}° | L=${(N * S).toFixed(2)}λ`} tone="slate" />
    </g>
  );
}

function SchematicYagiUda(arg: Argomento, params: Record<string, number>, mId: string) {
  const Ndir = Math.round(clamp(val(params, arg, 'N_dir', 4), 1, 12));
  const dRefl = val(params, arg, 'd_refl', 0.25);
  const dDir = val(params, arg, 'd_dir', 0.3);
  const alphaDeg = val(params, arg, 'alpha_deg', -100);

  const cy = 148;
  const reflX = 110;
  const reflSepPx = clamp(28 + dRefl * 95, 34, 85);
  const drvX = reflX + reflSepPx;
  const maxDirSpan = 260;
  const dirSepPx = Math.min(clamp(24 + dDir * 95, 28, 72), maxDirSpan / Math.max(Ndir, 1));
  const lastDirX = drvX + Ndir * dirSepPx;

  return (
    <g>
      {/* Metallic boom */}
      <line x1={reflX - 16} y1={cy} x2={lastDirX + 20} y2={cy} stroke="#64748b" strokeWidth={4} strokeLinecap="round" />

      {/* Reflector */}
      <line x1={reflX} y1={cy - 68} x2={reflX} y2={cy + 68} stroke="#475569" strokeWidth={3.4} strokeLinecap="round" />
      <text x={reflX} y={cy - 76} textAnchor="middle" fontSize={10} fontWeight={700} fill="#475569">Rifl.</text>

      {/* Driven dipole */}
      <line x1={drvX} y1={cy - 56} x2={drvX} y2={cy + 56} stroke="#0f172a" strokeWidth={3.4} strokeLinecap="round" />
      <FeedTerminals x={drvX} y={cy} />
      <text x={drvX} y={cy - 64} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626">Attivo</text>

      {/* Directors */}
      {Array.from({ length: Ndir }).map((_, idx) => {
        const dx = drvX + (idx + 1) * dirSepPx;
        const halfH = clamp(46 - idx * 1.1, 32, 46);
        return (
          <g key={idx}>
            <line x1={dx} y1={cy - halfH} x2={dx} y2={cy + halfH} stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round" />
            {idx === 0 && (
              <text x={dx} y={cy - halfH - 8} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#334155">
                Dir.
              </text>
            )}
          </g>
        );
      })}

      {/* Forward beam lobe and arrow */}
      <path
        d={`M ${lastDirX + 24} ${cy} Q ${lastDirX + 86} ${cy - 34} ${lastDirX + 132} ${cy} Q ${lastDirX + 86} ${cy + 34} ${lastDirX + 24} ${cy}`}
        fill="#0284c7"
        fillOpacity={0.14}
        stroke="#0284c7"
        strokeWidth={1.3}
      />
      <line
        x1={lastDirX + 22}
        y1={cy}
        x2={lastDirX + 128}
        y2={cy}
        stroke="#0284c7"
        strokeWidth={2.4}
        markerEnd={`url(#${mId}-ray)`}
      />
      <text x={lastDirX + 76} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">
        Fascio End-Fire
      </text>

      {/* Dimensions */}
      <DimensionLine
        x1={reflX}
        y1={cy + 68}
        x2={drvX}
        y2={cy + 68}
        label={`d_refl=${dRefl.toFixed(2)}λ`}
        offset={-24}
        markerId={mId}
      />
      <DimensionLine
        x1={drvX}
        y1={cy + 56}
        x2={drvX + dirSepPx}
        y2={cy + 56}
        label={`d_dir=${dDir.toFixed(2)}λ`}
        offset={-22}
        markerId={mId}
      />

      <CalloutBadge x={24} y={24} text={`Yagi-Uda: 1 + 1 + ${Ndir} dir`} tone="indigo" />
      <CalloutBadge x={445} y={24} text={`α = ${alphaDeg.toFixed(0)}°`} tone="slate" />
    </g>
  );
}

function SchematicDigitalBeamforming(arg: Argomento, params: Record<string, number>, mId: string) {
  const N = Math.round(clamp(val(params, arg, 'N', 8), 2, 16));
  const d = val(params, arg, 'd_lambda', 0.5);
  const theta0 = val(params, arg, 'theta0_deg', 30);
  const taper = val(params, arg, 'taper', 0);

  const hasTaper = taper >= 0.5;
  const cx = 310;
  const cy = 190;
  const maxSpan = 380;
  const step = Math.min(clamp(d * 62, 20, 68), maxSpan / Math.max(N - 1, 1));
  const startX = cx - ((N - 1) * step) / 2;

  const rad = (theta0 * Math.PI) / 180;
  const beamLen = 122;
  const bx = cx + Math.sin(rad) * beamLen;
  const by = cy - Math.cos(rad) * beamLen;

  // Unit vector perpendicular to beam direction for tilted wavefront
  const px = Math.cos(rad);
  const py = Math.sin(rad);
  const wfLen = 96;

  return (
    <g>
      {/* Broadside normal reference */}
      <line x1={cx} y1={42} x2={cx} y2={cy} stroke="#94a3b8" strokeWidth={1.1} strokeDasharray="4 3" />

      {/* Array elements & digital phase-shifter weights */}
      <line x1={startX - 18} y1={cy + 56} x2={startX + (N - 1) * step + 18} y2={cy + 56} stroke="#475569" strokeWidth={2} />
      <text x={cx} y={cy + 72} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#475569">
        DSP / Digital Beamformer (wₙ = aₙ e^(-jnβd sinθ₀))
      </text>

      {Array.from({ length: N }).map((_, idx) => {
        const ex = startX + idx * step;
        const a_n = hasTaper && N > 1 ? 0.54 - 0.46 * Math.cos((2 * Math.PI * idx) / (N - 1)) : 1.0;
        const boxH = 10 + a_n * 18;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 18} x2={ex} y2={cy + 14} stroke="#0f172a" strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={3} fill="#dc2626" />
            <line x1={ex} y1={cy + 14} x2={ex} y2={cy + 56} stroke="#64748b" strokeWidth={1.1} />
            <rect
              x={ex - 6}
              y={cy + 22 + (28 - boxH)}
              width={12}
              height={boxH}
              rx={2}
              fill={hasTaper ? '#4f46e5' : '#0284c7'}
              fillOpacity={0.25 + 0.55 * a_n}
              stroke={hasTaper ? '#4f46e5' : '#0284c7'}
              strokeWidth={1.2}
            />
          </g>
        );
      })}

      {/* Tilted wavefronts */}
      {[0.45, 0.72].map((frac, idx) => {
        const wcx = cx + Math.sin(rad) * (beamLen * frac);
        const wcy = cy - Math.cos(rad) * (beamLen * frac);
        return (
          <line
            key={idx}
            x1={wcx - px * wfLen}
            y1={wcy - py * wfLen}
            x2={wcx + px * wfLen}
            y2={wcy + py * wfLen}
            stroke="#0284c7"
            strokeWidth={1.4}
            strokeDasharray="5 3"
          />
        );
      })}

      {/* Steered beam */}
      <line x1={cx} y1={cy} x2={bx} y2={by} stroke="#0284c7" strokeWidth={2.6} markerEnd={`url(#${mId}-ray)`} />
      <text
        x={bx + (theta0 >= 0 ? 10 : -10)}
        y={by - 4}
        textAnchor={theta0 >= 0 ? 'start' : 'end'}
        fontSize={10.5}
        fontWeight={700}
        fill="#0284c7"
      >
        θ₀ = {theta0.toFixed(0)}°
      </text>

      {N >= 2 && (
        <DimensionLine
          x1={startX}
          y1={cy - 18}
          x2={startX + step}
          y2={cy - 18}
          label={`d=${d.toFixed(2)}λ`}
          offset={22}
          markerId={mId}
        />
      )}

      <CalloutBadge x={24} y={24} text={`N = ${N} | d = ${d.toFixed(2)}λ`} tone="indigo" />
      <CalloutBadge x={435} y={24} text={`Taper: ${hasTaper ? 'Hamming (aₙ)' : 'Uniforme (1.0)'}`} tone={hasTaper ? 'indigo' : 'slate'} />
    </g>
  );
}

function SchematicRisMetasuperfici(arg: Argomento, params: Record<string, number>, mId: string, hatchId: string) {
  const Ncells = Math.round(clamp(val(params, arg, 'N_cells', 16), 4, 64));
  const dx = val(params, arg, 'dx_lambda', 0.25);
  const tiDeg = val(params, arg, 'theta_i_deg', -20);
  const trDeg = val(params, arg, 'theta_r_deg', 40);

  const cx = 320;
  const cy = 204;
  const visCells = Math.min(Ncells, 14);
  const cellW = clamp(24 + dx * 30, 22, 34);
  const totalW = visCells * cellW;
  const startX = cx - totalW / 2;

  const tiRad = (tiDeg * Math.PI) / 180;
  const trRad = (trDeg * Math.PI) / 180;
  const dPhiDeg = 360 * dx * (Math.sin(trRad) - Math.sin(tiRad));

  const rayLen = 132;
  const ix = cx + Math.sin(tiRad) * rayLen;
  const iy = cy - Math.cos(tiRad) * rayLen;
  const rx = cx + Math.sin(trRad) * rayLen;
  const ry = cy - Math.cos(trRad) * rayLen;

  return (
    <g>
      {/* Surface normal */}
      <line x1={cx} y1={42} x2={cx} y2={cy} stroke="#94a3b8" strokeWidth={1.1} strokeDasharray="4 3" />

      {/* Grounded substrate */}
      <rect x={startX - 10} y={cy + 8} width={totalW + 20} height={12} fill={`url(#${hatchId})`} />
      <line x1={startX - 10} y1={cy + 8} x2={startX + totalW + 10} y2={cy + 8} stroke="#0f172a" strokeWidth={2} />

      {/* Unit cells */}
      {Array.from({ length: visCells }).map((_, idx) => {
        const ux = startX + idx * cellW;
        const phaseFrac = ((idx * dPhiDeg) % 360 + 360) % 360 / 360;
        return (
          <g key={idx}>
            <rect
              x={ux + 1.5}
              y={cy - 8}
              width={cellW - 3}
              height={14}
              rx={2}
              fill="#4f46e5"
              fillOpacity={0.18 + 0.65 * phaseFrac}
              stroke="#312e81"
              strokeWidth={1.2}
            />
          </g>
        );
      })}

      {/* Incident wave arrow (toward surface) */}
      <line
        x1={ix}
        y1={iy}
        x2={cx - Math.sin(tiRad) * 14}
        y2={cy + Math.cos(tiRad) * 14 - 16}
        stroke="#d97706"
        strokeWidth={2.4}
        markerEnd={`url(#${mId}-e)`}
      />
      <text
        x={ix + (tiDeg >= 0 ? 8 : -8)}
        y={iy + 4}
        textAnchor={tiDeg >= 0 ? 'start' : 'end'}
        fontSize={10.5}
        fontWeight={700}
        fill="#b45309"
      >
        Incidente θᵢ={tiDeg.toFixed(0)}°
      </text>

      {/* Anomalous reflected beam arrow (away from surface) */}
      <line
        x1={cx}
        y1={cy - 8}
        x2={rx}
        y2={ry}
        stroke="#0284c7"
        strokeWidth={2.6}
        markerEnd={`url(#${mId}-ray)`}
      />
      <text
        x={rx + (trDeg >= 0 ? 8 : -8)}
        y={ry + 4}
        textAnchor={trDeg >= 0 ? 'start' : 'end'}
        fontSize={10.5}
        fontWeight={700}
        fill="#0284c7"
      >
        Riflesso θᵣ={trDeg.toFixed(0)}°
      </text>

      <DimensionLine
        x1={startX}
        y1={cy + 24}
        x2={startX + cellW}
        y2={cy + 24}
        label={`p=${dx.toFixed(2)}λ`}
        offset={-22}
        markerId={mId}
      />

      <CalloutBadge x={24} y={24} text={`RIS: ${Ncells} celle | p=${dx.toFixed(2)}λ`} tone="indigo" />
      <CalloutBadge x={425} y={24} text={`ΔΦ = ${dPhiDeg.toFixed(1)}° / cella`} tone="amber" />
    </g>
  );
}

function SchematicEquazioneRadarRcs(arg: Argomento, params: Record<string, number>, mId: string) {
  const Pt = val(params, arg, 'Pt_kW', 50);
  const G = val(params, arg, 'G_dBi', 30);
  const f = val(params, arg, 'f_GHz', 10);
  const sigma = val(params, arg, 'sigma_m2', 5);

  const dishX = 86;
  const cy = 148;
  const targetX = 524;
  const targetR = clamp(16 + Math.log10(1 + sigma) * 14, 16, 44);
  const lambdaCm = (30 / Math.max(f, 0.1)).toFixed(1);

  return (
    <g>
      {/* Monostatic radar dish */}
      <path
        d={`M ${dishX - 18} ${cy - 48} Q ${dishX + 16} ${cy} ${dishX - 18} ${cy + 48}`}
        fill="none"
        stroke="#0f172a"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line x1={dishX - 2} y1={cy} x2={dishX + 28} y2={cy} stroke="#475569" strokeWidth={2} />
      <circle cx={dishX + 28} cy={cy} r={4.5} fill="#dc2626" />
      <text x={dishX + 6} y={cy + 66} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
        Radar (TX/RX)
      </text>

      {/* Outgoing incident wave */}
      <line
        x1={dishX + 44}
        y1={cy - 18}
        x2={targetX - targetR - 14}
        y2={cy - 18}
        stroke="#0284c7"
        strokeWidth={2.4}
        markerEnd={`url(#${mId}-ray)`}
      />
      <text x={(dishX + targetX) / 2} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">
        Onda incidente: Sᵢ = P_t G / (4πR²)
      </text>

      {/* Backscattered wave */}
      <line
        x1={targetX - targetR - 14}
        y1={cy + 18}
        x2={dishX + 44}
        y2={cy + 18}
        stroke="#d97706"
        strokeWidth={2}
        strokeDasharray="6 3"
        markerEnd={`url(#${mId}-e)`}
      />
      <text x={(dishX + targetX) / 2} y={cy + 36} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">
        Eco retrodiffuso: P_r = P_t G² λ² σ / ((4π)³ R⁴)
      </text>

      {/* Target with RCS sigma */}
      <polygon
        points={`${targetX - targetR},${cy} ${targetX - targetR * 0.25},${cy - targetR * 0.72} ${targetX + targetR},${cy - targetR * 0.28} ${targetX + targetR * 0.65},${cy} ${targetX + targetR},${cy + targetR * 0.28} ${targetX - targetR * 0.25},${cy + targetR * 0.72}`}
        fill="#fef3c7"
        stroke="#b45309"
        strokeWidth={2.2}
      />
      <text x={targetX} y={cy + targetR + 22} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">
        σ = {sigma.toFixed(2)} m²
      </text>

      {/* Range dimension R */}
      <DimensionLine
        x1={dishX + 28}
        y1={cy + 58}
        x2={targetX}
        y2={cy + 58}
        label="Distanza R [km]"
        offset={-24}
        markerId={mId}
      />

      <CalloutBadge x={24} y={24} text={`P_t=${Pt.toFixed(0)}kW | G=${G.toFixed(0)}dBi`} tone="indigo" />
      <CalloutBadge x={430} y={24} text={`f=${f.toFixed(1)}GHz (λ=${lambdaCm}cm)`} tone="slate" />
    </g>
  );
}

/* ============================================================================
 * MAIN COMPONENT
 * ========================================================================== */

export function AntennaSchematic({ argomento, params }: AntennaSchematicProps) {
  const uid = useId().replace(/:/g, '');
  const mId = `cad-${uid}`;
  const gridId = `grid-${uid}`;
  const hatchId = `hatch-${uid}`;

  const renderScene = () => {
    switch (argomento.id) {
      // Module 1
      case 'regioni_di_campo':
        return SchematicRegioniCampo(argomento, params, mId);
      case 'diagramma_e_intensita_radiazione':
        return SchematicDiagrammaRadiazione(argomento, params, mId);
      case 'direttivita_guadagno_efficienza':
        return SchematicDirettivita(argomento, params, mId);
      case 'polarizzazione_e_plf':
        return SchematicPolarizzazione(argomento, params, mId);
      case 'impedenza_e_adattamento':
        return SchematicImpedenza(argomento, params, mId);
      case 'lunghezza_area_efficace_antenna_factor':
        return SchematicAreaEfficace(argomento, params, mId);
      case 'equazione_di_friis':
        return SchematicFriis(argomento, params, mId);
      case 'temperatura_rumore_antenna':
        return SchematicTemperaturaRumore(argomento, params, mId);

      // Module 2
      case 'antenna_corta':
        return SchematicAntennaCorta(argomento, params, mId);
      case 'dipolo_lunghezza_finita':
        return SchematicDipoloFinito(argomento, params, mId);
      case 'dipolo_mezzonda_monopolo_quarto':
        return SchematicMezzondaMonopolo(argomento, params, mId, hatchId);
      case 'impedenza_ingresso_dipolo':
        return SchematicImpedenzaDipolo(argomento, params, mId);
      case 'dipolo_ripiegato':
        return SchematicDipoloRipiegato(argomento, params, mId);
      case 'antenna_onda_progressiva_rombica':
        return SchematicRombica(argomento, params, mId);
      case 'schiera_due_elementi_moltiplicazione':
        return SchematicSchieraDue(argomento, params, mId);
      case 'schiera_lineare_uniforme':
        return SchematicSchieraLineare(argomento, params, mId);
      case 'schiera_binomiale_tchebyscheff':
        return SchematicSchieraTchebyscheff(argomento, params, mId);
      case 'schelkunoff_fourier_schiere_2d':
        return SchematicSchiera2D(argomento, params, mId);

      // Module 3
      case 'teorema_equivalenza_huygens':
        return SchematicHuygens(argomento, params, mId);
      case 'apertura_rettangolare':
        return SchematicAperturaRettangolare(argomento, params, mId, hatchId);
      case 'antenna_a_tromba_guida':
        return SchematicTromba(argomento, params, mId);
      case 'riflettore_piano_angolare':
        return SchematicRiflettoreAngolare(argomento, params, mId);
      case 'riflettore_parabolico':
        return SchematicParabolico(argomento, params, mId);
      case 'patch_microstriscia_rettangolare':
        return SchematicPatch(argomento, params, mId, hatchId);

      // Module 4
      case 'propagazione_troposferica_raggio_equivalente':
        return SchematicTroposferica(argomento, params, mId);
      case 'diffrazione_ellissoidi_fresnel':
        return SchematicFresnel(argomento, params, mId);
      case 'riflessione_suolo_modello_due_raggi':
        return SchematicDueRaggi(argomento, params, mId, hatchId);
      case 'multipath_path_loss_urbano':
        return SchematicMultipathUrbano(argomento, params, mId);

      // Module 2 / 3 / 5 new topics
      case 'spira_circolare':
        return SchematicSpiraCircolare(argomento, params, mId);
      case 'antenna_elica':
        return SchematicAntennaElica(argomento, params, mId, hatchId);
      case 'yagi_uda':
        return SchematicYagiUda(argomento, params, mId);
      case 'digital_beamforming':
        return SchematicDigitalBeamforming(argomento, params, mId);
      case 'ris_metasuperfici':
        return SchematicRisMetasuperfici(argomento, params, mId, hatchId);
      case 'equazione_radar_rcs':
        return SchematicEquazioneRadarRcs(argomento, params, mId);

      default:
        return (
          <text x={VB_W / 2} y={VB_H / 2} textAnchor="middle" fontSize={12} fill="#64748b">
            Schema CAD non disponibile per {argomento.id}
          </text>
        );
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Schema Tecnico CAD (Balanis)
          </h3>
        </div>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          Geometria reattiva ai parametri
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/40">
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`Schema CAD per ${argomento.titolo}`}
        >
          <defs>
            <pattern id={gridId} width={20} height={20} patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth={0.6} />
            </pattern>
            <pattern id={hatchId} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1={0} y1={0} x2={0} y2={8} stroke="#64748b" strokeWidth={1.4} />
            </pattern>
            <marker id={`${mId}-start`} viewBox="0 0 10 10" refX={1} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 9 1 L 1 5 L 9 9 z" fill="#334155" />
            </marker>
            <marker id={`${mId}-end`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#334155" />
            </marker>
            <marker id={`${mId}-ray`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#0284c7" />
            </marker>
            <marker id={`${mId}-e`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#dc2626" />
            </marker>
            <marker id={`${mId}-h`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#059669" />
            </marker>
          </defs>

          <rect width={VB_W} height={VB_H} fill="#ffffff" />
          <rect width={VB_W} height={VB_H} fill={`url(#${gridId})`} />
          {renderScene()}
        </svg>
      </div>
    </section>
  );
}
