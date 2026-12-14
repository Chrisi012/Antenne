import { useEffect, useId, useState } from 'react';
import { Camera, ChevronDown, ChevronUp, Compass, Pause, Play } from 'lucide-react';
import type { Argomento } from '../types/antenna';
import {
  CalloutBadge,
  DimensionLine,
  FeedTerminals,
  GroundPlane,
  VB_H,
  VB_W,
  clamp,
  isActive,
  val,
  type SchematicCtx,
} from './schematics/cadPrimitives';
import {
  SchematicCondizioniContorno,
  SchematicDipoloHertziano,
  SchematicMaxwellOndaPiana,
  SchematicPolarizzazioneEllisse,
  SchematicPoynting,
} from './schematics/modulo0Schematics';

interface AntennaSchematicProps {
  argomento: Argomento;
  params: Record<string, number>;
  activeParamKey?: string | null;
  hoveredAngleDeg?: number | null;
  hasRealPhoto?: boolean;
  isPhotoOpen?: boolean;
  onTogglePhoto?: () => void;
}

/* ============================================================================
 * MODULE 1 SCHEMATICS
 * ========================================================================== */

function SchematicRegioniCampo(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const D = val(params, arg, 'd', 1);
  const lambda = val(params, arg, 'lambda', 0.1);
  const rObs = val(params, arg, 'r_obs', 20);
  const r1 = 0.62 * Math.sqrt(Math.pow(D, 3) / Math.max(lambda, 0.005));
  const r2 = (2 * D * D) / Math.max(lambda, 0.005);

  const antX = 88;
  const cy = 148;
  const antH = clamp(32 + D * 18, 36, 128);
  const r1Px = clamp(70 + Math.log10(1 + r1) * 58, 60, 175);
  const r2Px = clamp(r1Px + 65 + Math.log10(1 + r2) * 58, r1Px + 55, 420);
  const rObsPx = clamp(antX + 20 + Math.log10(1 + rObs) * 260, antX + 25, VB_W - 32);
  const waveFrac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <rect x={antX} y={24} width={VB_W - antX - 18} height={VB_H - 48} rx={6} fill="#ecfeff" fillOpacity={0.45} />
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
      <path
        d={`M ${antX} ${cy - r1Px * 0.78} A ${r1Px} ${r1Px} 0 0 1 ${antX + r1Px} ${cy} A ${r1Px} ${r1Px} 0 0 1 ${antX} ${cy + r1Px * 0.78}`}
        fill="#fef3c7"
        fillOpacity={0.65}
        stroke="#d97706"
        strokeWidth={1.6}
      />

      {ctx.isAnimating && (
        <circle
          cx={antX}
          cy={cy}
          r={24 + waveFrac * 420}
          fill="none"
          stroke="#0284c7"
          strokeWidth={1.5}
          strokeOpacity={Math.max(0, 1 - waveFrac)}
        />
      )}

      <rect x={antX - 5} y={cy - antH / 2} width={10} height={antH} rx={2} fill="#0f172a" />
      <DimensionLine
        x1={antX - 5}
        y1={cy - antH / 2}
        x2={antX - 5}
        y2={cy + antH / 2}
        label={`D=${D.toFixed(2)}m`}
        offset={26}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'd')}
      />

      <line x1={antX} y1={cy} x2={VB_W - 28} y2={cy} stroke="#64748b" strokeWidth={1} strokeDasharray="4 3" />
      <DimensionLine
        x1={antX}
        y1={cy + 34}
        x2={antX + r1Px}
        y2={cy + 34}
        label={`R₁=${r1.toFixed(2)}m`}
        offset={-18}
        color="#b45309"
        markerId={ctx.mId}
        highlighted={isActive(ctx, ['d', 'lambda'])}
      />
      <DimensionLine
        x1={antX}
        y1={cy + 74}
        x2={Math.min(antX + r2Px, VB_W - 36)}
        y2={cy + 74}
        label={`R₂=${r2.toFixed(2)}m`}
        offset={-18}
        color="#4338ca"
        markerId={ctx.mId}
        highlighted={isActive(ctx, ['d', 'lambda'])}
      />

      <circle cx={rObsPx} cy={cy} r={5} fill="#dc2626" stroke="#ffffff" strokeWidth={1.5} />
      <text x={rObsPx} y={cy - 12} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#dc2626">
        r_obs={rObs.toFixed(1)}m
      </text>

      <text x={antX + r1Px * 0.45} y={cy - 18} textAnchor="middle" fontSize={10} fontWeight={700} fill="#92400e">
        Reattivo
      </text>
      <text x={antX + (r1Px + Math.min(r2Px, 460)) * 0.5} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">
        Fresnel
      </text>
      <text x={Math.min(antX + r2Px + 75, VB_W - 85)} y={cy - 54} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0e7490">
        Fraunhofer (r &gt; R₂)
      </text>
      <CalloutBadge
        x={VB_W - 148}
        y={24}
        text={`λ = ${lambda.toFixed(2)} m`}
        tone="indigo"
        highlighted={isActive(ctx, 'lambda')}
      />
      <CalloutBadge
        x={VB_W - 148}
        y={52}
        text={`r_obs = ${rObs.toFixed(1)} m`}
        tone="amber"
        highlighted={isActive(ctx, 'r_obs')}
      />
    </g>
  );
}

function SchematicDiagrammaRadiazione(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const I = val(params, arg, 'I', 1);
  const dl = val(params, arg, 'dl_lambda', 0.05);
  const fMHz = val(params, arg, 'f_MHz', 300);
  const cx = 210;
  const cy = 148;
  const dipH = clamp(28 + dl * 450, 30, 76);
  const lobeR = clamp(55 + I * 16 + dl * 300, 65, 130);
  const osc = ctx.isAnimating ? Math.cos(ctx.phase) : 1;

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
      <line x1={cx} y1={24} x2={cx} y2={258} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={60} y1={cy} x2={560} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
      <text x={cx + 8} y={32} fontSize={11} fontWeight={700} fill="#475569">z (θ=0°)</text>
      <text x={542} y={cy - 8} fontSize={11} fontWeight={700} fill="#475569">x (θ=90°)</text>

      <polygon points={ptsRight.join(' ')} fill="#4f46e5" fillOpacity={0.14} stroke="#4f46e5" strokeWidth={2} />
      <polygon points={ptsLeft.join(' ')} fill="#4f46e5" fillOpacity={0.14} stroke="#4f46e5" strokeWidth={2} />

      <line x1={cx} y1={cy - dipH / 2} x2={cx} y2={cy + dipH / 2} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      {ctx.isAnimating && (
        <line
          x1={cx}
          y1={cy - (dipH / 2) * Math.abs(osc)}
          x2={cx}
          y2={cy + (dipH / 2) * Math.abs(osc)}
          stroke="#dc2626"
          strokeWidth={3}
        />
      )}
      <FeedTerminals x={cx} y={cy} />
      <DimensionLine
        x1={cx}
        y1={cy - dipH / 2}
        x2={cx}
        y2={cy + dipH / 2}
        label={`dl=${dl.toFixed(2)}λ`}
        offset={48}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'dl_lambda')}
      />

      <line x1={cx} y1={cy} x2={cx + 185} y2={cy - 82} stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${ctx.mId}-ray)`} />
      <path d={`M ${cx} ${cy - 34} A 34 34 0 0 1 ${cx + 31} ${cy - 14}`} fill="none" stroke="#dc2626" strokeWidth={1.4} />
      <text x={cx + 22} y={cy - 32} fontSize={11} fontWeight={700} fill="#dc2626">θ</text>
      <text x={cx + 190} y={cy - 84} fontSize={11} fontWeight={700} fill="#0284c7">S(r,θ), U(θ)</text>

      <CalloutBadge x={430} y={24} text={`I₀ = ${I.toFixed(2)} A`} tone="indigo" highlighted={isActive(ctx, 'I')} />
      <CalloutBadge x={430} y={50} text={`f = ${fMHz.toFixed(0)} MHz`} tone="slate" highlighted={isActive(ctx, 'f_MHz')} />
    </g>
  );
}

function SchematicDirettivita(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const th2 = val(params, arg, 'theta_2', 0.23);
  const eta = val(params, arg, 'eta', 1);
  const th1 = val(params, arg, 'theta_1_op', 0.25);
  const cx = 170;
  const cy = 148;
  const halfAngle = clamp(th2 / 2, 0.04, 1.1);
  const rIso = 72;
  const beamLen = clamp(120 + (0.6 / Math.max(th2, 0.08)) * 45, 130, 290);
  const waveFrac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  const bx1 = cx + beamLen * Math.cos(halfAngle);
  const by1 = cy - beamLen * Math.sin(halfAngle);
  const bx2 = cx + beamLen * Math.cos(halfAngle);
  const by2 = cy + beamLen * Math.sin(halfAngle);

  return (
    <g>
      <circle cx={cx} cy={cy} r={rIso} fill="#f1f5f9" fillOpacity={0.5} stroke="#94a3b8" strokeWidth={1.4} strokeDasharray="5 4" />
      <text x={cx - rIso + 6} y={cy - rIso - 6} fontSize={10} fontWeight={600} fill="#64748b">Isotropica (D=1)</text>

      <path
        d={`M ${cx} ${cy} L ${bx1} ${by1} Q ${cx + beamLen * 1.12} ${cy} ${bx2} ${by2} Z`}
        fill="#4f46e5"
        fillOpacity={0.18}
        stroke="#4f46e5"
        strokeWidth={2}
      />
      <line x1={cx} y1={cy} x2={cx + beamLen * 1.08} y2={cy} stroke="#4f46e5" strokeWidth={1.2} strokeDasharray="4 3" />

      {ctx.isAnimating && [0.3, 0.65].map((b, idx) => {
        const rArc = 30 + ((b + waveFrac) % 1) * (beamLen - 35);
        return (
          <path
            key={idx}
            d={`M ${cx + rArc * Math.cos(halfAngle)} ${cy - rArc * Math.sin(halfAngle)} A ${rArc} ${rArc} 0 0 1 ${cx + rArc * Math.cos(halfAngle)} ${cy + rArc * Math.sin(halfAngle)}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth={1.5}
            strokeOpacity={0.75}
          />
        );
      })}

      <path
        d={`M ${cx + 95 * Math.cos(halfAngle)} ${cy - 95 * Math.sin(halfAngle)} A 95 95 0 0 1 ${cx + 95 * Math.cos(halfAngle)} ${cy + 95 * Math.sin(halfAngle)}`}
        fill="none"
        stroke={isActive(ctx, 'theta_2') ? '#4f46e5' : '#dc2626'}
        strokeWidth={isActive(ctx, 'theta_2') ? 2.6 : 1.8}
        markerStart={`url(#${ctx.mId}-start)`}
        markerEnd={`url(#${ctx.mId}-end)`}
      />
      <text x={cx + 106} y={cy - 10} fontSize={10.5} fontWeight={700} fill={isActive(ctx, 'theta_2') ? '#4f46e5' : '#dc2626'}>
        θ₂ = {((th2 * 180) / Math.PI).toFixed(1)}°
      </text>

      <rect
        x={28}
        y={cy - 20}
        width={72}
        height={40}
        rx={5}
        fill={isActive(ctx, 'eta') ? '#eef2ff' : '#ffffff'}
        stroke={isActive(ctx, 'eta') ? '#4f46e5' : '#0f172a'}
        strokeWidth={isActive(ctx, 'eta') ? 2.2 : 1.5}
      />
      <text x={64} y={cy - 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">P_in</text>
      <text x={64} y={cy + 11} textAnchor="middle" fontSize={9.5} fill="#475569">η={(eta * 100).toFixed(0)}%</text>
      <line x1={100} y1={cy} x2={cx} y2={cy} stroke="#0f172a" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={5} fill="#0f172a" />

      <CalloutBadge x={445} y={24} text={`θ₁ = ${((th1 * 180) / Math.PI).toFixed(1)}°`} tone="indigo" highlighted={isActive(ctx, 'theta_1_op')} />
      <CalloutBadge x={445} y={52} text={`P_rad = ${(eta * 100).toFixed(0)}% P_in`} tone="amber" highlighted={isActive(ctx, 'eta')} />
    </g>
  );
}

function SchematicPolarizzazione(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const ex0 = val(params, arg, 'E_x0', 1);
  const ey0 = val(params, arg, 'E_y0', 0);
  const phi = val(params, arg, 'phi', 1.57);

  const cx = 230;
  const cy = 148;
  const scale = 50;
  const rx = ex0 * scale;
  const ry = ey0 * scale;

  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * 2 * Math.PI;
    const px = cx + rx * Math.cos(t);
    const py = cy - ry * Math.cos(t + phi);
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }

  const wt = ctx.isAnimating ? ctx.phase : 0;
  const tipX = cx + rx * Math.cos(wt);
  const tipY = cy - ry * Math.cos(wt + phi);

  const sense =
    Math.abs(Math.sin(phi)) < 0.05 || rx < 2 || ry < 2
      ? 'Lineare'
      : Math.sin(phi) < 0
        ? 'Ellittica (RHCP)'
        : 'Ellittica (LHCP)';

  return (
    <g>
      <line x1={cx - 125} y1={cy} x2={cx + 125} y2={cy} stroke="#94a3b8" strokeWidth={1} />
      <line x1={cx} y1={cy - 115} x2={cx} y2={cy + 115} stroke="#94a3b8" strokeWidth={1} />
      <text x={cx + 128} y={cy + 4} fontSize={11} fontWeight={700} fill="#475569">E_x</text>
      <text x={cx + 6} y={cy - 108} fontSize={11} fontWeight={700} fill="#475569">E_y</text>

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

      <polyline
        points={pts.join(' ')}
        fill="#4f46e5"
        fillOpacity={0.12}
        stroke="#4f46e5"
        strokeWidth={2.5}
      />

      <line
        x1={cx}
        y1={cy}
        x2={tipX}
        y2={tipY}
        stroke="#dc2626"
        strokeWidth={2.2}
        markerEnd={`url(#${ctx.mId}-e)`}
      />
      <circle cx={tipX} cy={tipY} r={3.5} fill="#dc2626" />

      <DimensionLine
        x1={cx - rx}
        y1={cy + ry + 4}
        x2={cx + rx}
        y2={cy + ry + 4}
        label={`2E_x0=${(2 * ex0).toFixed(2)}`}
        offset={-20}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'E_x0')}
      />
      <DimensionLine
        x1={cx + rx + 4}
        y1={cy - ry}
        x2={cx + rx + 4}
        y2={cy + ry}
        label={`2E_y0=${(2 * ey0).toFixed(2)}`}
        offset={-24}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'E_y0')}
      />

      <CalloutBadge x={430} y={28} text={sense} tone="indigo" highlighted={isActive(ctx, 'phi')} />
      <CalloutBadge x={430} y={56} text={`φ = ${((phi * 180) / Math.PI).toFixed(0)}°`} tone="slate" highlighted={isActive(ctx, 'phi')} />
    </g>
  );
}

function SchematicImpedenza(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const xa = val(params, arg, 'X_A', 0);
  const z0 = val(params, arg, 'Z_0', 50);
  const ra = val(params, arg, 'R_A_op', 73);
  const ecd = val(params, arg, 'e_cd', 0.95);
  const gamma = Math.hypot(ra - z0, xa) / Math.max(1e-9, Math.hypot(ra + z0, xa));
  const vswr = (1 + gamma) / Math.max(1 - gamma, 0.02);

  const cy = 148;
  const swPhase = ctx.isAnimating ? ctx.phase : 0;
  const swPts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const px = 115 + u * 150;
    const amp = 14 * Math.sqrt(1 + gamma * gamma + 2 * gamma * Math.cos(4 * Math.PI * u));
    const py = cy + amp * Math.sin(4 * Math.PI * u - swPhase);
    swPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }

  return (
    <g>
      <circle cx={72} cy={cy} r={22} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
      <path d={`M 60 ${cy} Q 66 ${cy - 10} 72 ${cy} Q 78 ${cy + 10} 84 ${cy}`} fill="none" stroke="#4f46e5" strokeWidth={1.8} />
      <text x={72} y={cy + 36} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">V_g</text>

      <line x1={72} y1={cy - 22} x2={72} y2={cy - 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy - 44} x2={290} y2={cy - 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy + 22} x2={72} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={72} y1={cy + 44} x2={290} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <DimensionLine
        x1={115}
        y1={cy - 44}
        x2={255}
        y2={cy - 44}
        label={`Linea Z₀=${z0.toFixed(0)}Ω`}
        offset={22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'Z_0')}
      />

      <polyline points={swPts.join(' ')} fill="none" stroke="#0284c7" strokeWidth={1.6} />

      <rect x={290} y={cy - 58} width={175} height={116} rx={8} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1.4} strokeDasharray="5 3" />
      <text x={377} y={cy - 64} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#475569">Circuito Equivalente Antenna</text>

      <polyline
        points={`290,${cy - 44} 312,${cy - 44} 318,${cy - 52} 326,${cy - 36} 334,${cy - 52} 342,${cy - 36} 350,${cy - 44} 375,${cy - 44}`}
        fill="none"
        stroke={isActive(ctx, 'R_A_op') ? '#4f46e5' : '#0f172a'}
        strokeWidth={isActive(ctx, 'R_A_op') ? 2.6 : 1.8}
      />
      <text x={332} y={cy - 22} textAnchor="middle" fontSize={10} fontWeight={700} fill={isActive(ctx, 'R_A_op') ? '#4f46e5' : '#0f172a'}>
        R_A={ra.toFixed(0)}Ω
      </text>

      {Math.abs(xa) < 2 ? (
        <line x1={375} y1={cy - 44} x2={445} y2={cy - 44} stroke={isActive(ctx, 'X_A') ? '#4f46e5' : '#059669'} strokeWidth={isActive(ctx, 'X_A') ? 3 : 2.2} />
      ) : xa > 0 ? (
        <path
          d={`M 375 ${cy - 44} Q 383 ${cy - 58} 391 ${cy - 44} Q 399 ${cy - 58} 407 ${cy - 44} Q 415 ${cy - 58} 423 ${cy - 44} Q 431 ${cy - 58} 439 ${cy - 44} L 445 ${cy - 44}`}
          fill="none"
          stroke={isActive(ctx, 'X_A') ? '#4f46e5' : '#d97706'}
          strokeWidth={isActive(ctx, 'X_A') ? 2.8 : 1.8}
        />
      ) : (
        <g>
          <line x1={375} y1={cy - 44} x2={404} y2={cy - 44} stroke="#4f46e5" strokeWidth={1.8} />
          <line x1={404} y1={cy - 56} x2={404} y2={cy - 32} stroke="#4f46e5" strokeWidth={2.2} />
          <line x1={414} y1={cy - 56} x2={414} y2={cy - 32} stroke="#4f46e5" strokeWidth={2.2} />
          <line x1={414} y1={cy - 44} x2={445} y2={cy - 44} stroke="#4f46e5" strokeWidth={1.8} />
        </g>
      )}
      <text x={410} y={cy - 22} textAnchor="middle" fontSize={10} fontWeight={700} fill={isActive(ctx, 'X_A') ? '#4f46e5' : '#334155'}>
        jX_A={xa >= 0 ? `+${xa.toFixed(0)}` : xa.toFixed(0)}Ω
      </text>

      <line x1={445} y1={cy - 44} x2={445} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={290} y1={cy + 44} x2={445} y2={cy + 44} stroke="#0f172a" strokeWidth={1.8} />

      <CalloutBadge x={485} y={32} text={`|Γ| = ${gamma.toFixed(2)}`} tone="indigo" highlighted={isActive(ctx, ['Z_0', 'R_A_op', 'X_A'])} />
      <CalloutBadge x={485} y={60} text={`ROS = ${vswr.toFixed(2)}`} tone={vswr < 1.5 ? 'slate' : 'amber'} highlighted={isActive(ctx, ['Z_0', 'R_A_op', 'X_A'])} />
      <CalloutBadge x={485} y={88} text={`e_cd = ${(ecd * 100).toFixed(0)}%`} tone="slate" highlighted={isActive(ctx, 'e_cd')} />
    </g>
  );
}

function SchematicAreaEfficace(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const G = val(params, arg, 'G', 1.65);
  const ZL = val(params, arg, 'Z_L', 50);
  const fOp = val(params, arg, 'f_op', 100);
  const areaR = clamp(24 + Math.sqrt(G) * 14, 30, 82);
  const cx = 295;
  const cy = 148;
  const shift = ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * 40 : 0;

  return (
    <g>
      {[60, 100, 140].map((baseX) => {
        const x = baseX + shift;
        return (
          <g key={baseX}>
            <line x1={x} y1={60} x2={x} y2={236} stroke="#0284c7" strokeWidth={1.5} strokeDasharray="5 3" />
            <line x1={x} y1={cy} x2={x + 28} y2={cy} stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${ctx.mId}-ray)`} />
          </g>
        );
      })}
      <text x={100} y={46} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0284c7">Onda piana S_i, E_i</text>

      <ellipse
        cx={cx}
        cy={cy}
        rx={areaR * 0.65}
        ry={areaR}
        fill="#4f46e5"
        fillOpacity={isActive(ctx, 'G') ? 0.28 : 0.15}
        stroke="#4f46e5"
        strokeWidth={isActive(ctx, 'G') ? 3 : 2}
      />
      <text x={cx} y={cy - areaR - 10} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">
        A_e = (λ²/4π)·G
      </text>

      <line x1={cx} y1={cy - 42} x2={cx} y2={cy + 42} stroke="#0f172a" strokeWidth={3.5} />
      <FeedTerminals x={cx} y={cy} />
      <line x1={cx + 3} y1={cy - 4} x2={445} y2={cy - 4} stroke="#0f172a" strokeWidth={1.5} />
      <line x1={cx + 3} y1={cy + 4} x2={445} y2={cy + 4} stroke="#0f172a" strokeWidth={1.5} />
      <rect
        x={445}
        y={cy - 24}
        width={76}
        height={48}
        rx={6}
        fill={isActive(ctx, 'Z_L') ? '#eef2ff' : '#ffffff'}
        stroke={isActive(ctx, 'Z_L') ? '#4f46e5' : '#0f172a'}
        strokeWidth={isActive(ctx, 'Z_L') ? 2.5 : 1.8}
      />
      <text x={483} y={cy - 2} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">Z_L</text>
      <text x={483} y={cy + 14} textAnchor="middle" fontSize={10} fill="#475569">{ZL.toFixed(0)} Ω</text>

      <CalloutBadge x={445} y={24} text={`G = ${G.toFixed(2)}`} tone="indigo" highlighted={isActive(ctx, 'G')} />
      <CalloutBadge x={445} y={52} text={`f_op = ${fOp.toFixed(0)} MHz`} tone="slate" highlighted={isActive(ctx, 'f_op')} />
    </g>
  );
}

function SchematicFriis(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const wt1 = val(params, arg, 'W_T1', 1);
  const lambda = val(params, arg, 'lambda', 0.15);
  const g1 = val(params, arg, 'G_1', 10);
  const g2 = val(params, arg, 'G_2', 10);
  const rOp = val(params, arg, 'r_op', 100);

  const txX = 110;
  const rxX = 530;
  const cy = 148;
  const cone1 = clamp(52 - Math.log10(g1) * 18, 14, 52);
  const cone2 = clamp(52 - Math.log10(g2) * 18, 14, 52);
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <path d={`M ${txX - 18} ${cy - 34} Q ${txX + 10} ${cy} ${txX - 18} ${cy + 34}`} fill="none" stroke={isActive(ctx, 'G_1') ? '#4f46e5' : '#0f172a'} strokeWidth={isActive(ctx, 'G_1') ? 4 : 3} />
      <circle cx={txX + 4} cy={cy} r={4} fill="#dc2626" />
      <text x={txX - 12} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={isActive(ctx, 'G_1') ? '#4f46e5' : '#0f172a'}>
        TX (G₁={g1.toFixed(0)})
      </text>

      <path d={`M ${rxX + 18} ${cy - 34} Q ${rxX - 10} ${cy} ${rxX + 18} ${cy + 34}`} fill="none" stroke={isActive(ctx, 'G_2') ? '#4f46e5' : '#0f172a'} strokeWidth={isActive(ctx, 'G_2') ? 4 : 3} />
      <circle cx={rxX - 4} cy={cy} r={4} fill="#059669" />
      <text x={rxX + 12} y={cy - 44} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={isActive(ctx, 'G_2') ? '#4f46e5' : '#0f172a'}>
        RX (G₂={g2.toFixed(0)})
      </text>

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

      {ctx.isAnimating && [0, 0.33, 0.66].map((b, idx) => {
        const u = (b + frac) % 1;
        const px = txX + 20 + u * (rxX - txX - 40);
        const h = 10 + u * cone1 * 0.8;
        return (
          <path
            key={idx}
            d={`M ${px} ${cy - h} Q ${px + 12} ${cy} ${px} ${cy + h}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth={1.6}
            strokeOpacity={0.85 - u * 0.4}
          />
        );
      })}

      <line x1={txX + 10} y1={cy} x2={rxX - 12} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <DimensionLine
        x1={txX}
        y1={cy + 64}
        x2={rxX}
        y2={cy + 64}
        label={`Distanza r = ${rOp.toFixed(0)} m`}
        offset={-18}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'r_op')}
      />

      <CalloutBadge x={24} y={24} text={`W_T1 = ${wt1.toFixed(1)} W`} tone="indigo" highlighted={isActive(ctx, 'W_T1')} />
      <CalloutBadge x={505} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="slate" highlighted={isActive(ctx, 'lambda')} />
    </g>
  );
}

function SchematicTemperaturaRumore(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const ta = val(params, arg, 'T_A', 48);
  const eta = val(params, arg, 'eta', 1);
  const t0 = val(params, arg, 'T_0', 300);
  const alpha = val(params, arg, 'alpha', 0.015);
  const lOp = val(params, arg, 'L_op', 20);

  const antX = 190;
  const cy = 165;
  const dotX = antX + (ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * 210 : 105);

  return (
    <g>
      <path d="M 30 70 Q 190 24 350 70" fill="none" stroke="#0284c7" strokeWidth={1.5} strokeDasharray="5 3" />
      <text x={190} y={38} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={isActive(ctx, 'T_A') ? '#4f46e5' : '#0284c7'}>
        Cielo T_b(θ,φ) → T_A={ta.toFixed(0)} K
      </text>

      <path d={`M ${antX} ${cy} L ${antX - 38} 68 Q ${antX} 54 ${antX + 38} 68 Z`} fill="#4f46e5" fillOpacity={0.16} stroke="#4f46e5" strokeWidth={1.8} />
      <line x1={40} y1={225} x2={340} y2={225} stroke="#92400e" strokeWidth={2} />
      <text x={110} y={242} fontSize={10} fill="#92400e">Suolo (lobi laterali)</text>

      <path d={`M ${antX - 24} ${cy - 10} Q ${antX} ${cy + 14} ${antX + 24} ${cy - 10}`} fill="none" stroke="#0f172a" strokeWidth={3} />
      <line x1={antX} y1={cy + 2} x2={antX} y2={cy + 36} stroke="#0f172a" strokeWidth={2} />

      <line x1={antX} y1={cy + 36} x2={410} y2={cy + 36} stroke={isActive(ctx, ['alpha', 'L_op']) ? '#4f46e5' : '#d97706'} strokeWidth={isActive(ctx, ['alpha', 'L_op']) ? 3.2 : 2.5} markerEnd={`url(#${ctx.mId}-ray)`} />
      {ctx.isAnimating && <circle cx={dotX} cy={cy + 36} r={4} fill="#dc2626" />}
      <text x={300} y={cy + 26} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">
        Guida L={lOp.toFixed(0)}m, α={alpha.toFixed(3)} Np/m
      </text>

      <rect x={415} y={cy + 14} width={110} height={44} rx={6} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
      <text x={470} y={cy + 34} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">Ricevitore</text>
      <text x={470} y={cy + 49} textAnchor="middle" fontSize={10} fill="#475569">η = {(eta * 100).toFixed(0)}%</text>

      <CalloutBadge x={430} y={24} text={`T₀ = ${t0.toFixed(0)} K`} tone="slate" highlighted={isActive(ctx, 'T_0')} />
      <CalloutBadge x={430} y={52} text={`η = ${(eta * 100).toFixed(0)}%`} tone="indigo" highlighted={isActive(ctx, 'eta')} />
    </g>
  );
}

/* ============================================================================
 * MODULE 2 SCHEMATICS
 * ========================================================================== */

function SchematicAntennaCorta(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const L = val(params, arg, 'L_lambda', 0.05);
  const I0 = val(params, arg, 'I_0', 1);
  const ecd = val(params, arg, 'e_cd', 0.85);
  const cx = 240;
  const cy = 148;
  const h = clamp(50 + L * 1100, 60, 170);
  const osc = ctx.isAnimating ? Math.cos(ctx.phase) : 1;
  const iPeak = clamp(24 + I0 * 14, 28, 90) * osc;

  return (
    <g>
      <line x1={cx} y1={cy - h / 2} x2={cx} y2={cy + h / 2} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      <FeedTerminals x={cx} y={cy} />

      <polygon
        points={`${cx},${cy - h / 2} ${cx + iPeak},${cy} ${cx},${cy + h / 2}`}
        fill="#dc2626"
        fillOpacity={0.14}
        stroke="#dc2626"
        strokeWidth={2}
      />
      <text x={cx + Math.abs(iPeak) + 12} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#dc2626">
        I(z) triangolare (I₀={I0.toFixed(1)}A)
      </text>

      <DimensionLine
        x1={cx}
        y1={cy - h / 2}
        x2={cx}
        y2={cy + h / 2}
        label={`L = ${L.toFixed(3)}λ`}
        offset={58}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'L_lambda')}
      />
      <CalloutBadge x={445} y={28} text={`I₀ = ${I0.toFixed(1)} A`} tone="indigo" highlighted={isActive(ctx, 'I_0')} />
      <CalloutBadge x={445} y={56} text={`e_cd = ${(ecd * 100).toFixed(0)}%`} tone="amber" highlighted={isActive(ctx, 'e_cd')} />
    </g>
  );
}

function SchematicDipoloFinito(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const lLam = val(params, arg, 'l_lambda', 1.5);
  const ecd = val(params, arg, 'e_cd', 0.95);
  const cx = 250;
  const cy = 148;
  const h = clamp(44 + lLam * 72, 52, 224);
  const halfH = h / 2;
  const kL2 = Math.PI * lLam;
  const amp = 68;
  const osc = ctx.isAnimating ? Math.cos(ctx.phase) : 1;

  const pts: string[] = [];
  for (let i = -40; i <= 40; i++) {
    const u = i / 40;
    const z = u * halfH;
    const cur = Math.sin(kL2 * (1 - Math.abs(u)));
    const xOff = ctx.isAnimating ? cur * osc * amp : Math.abs(cur) * amp;
    pts.push(`${(cx + xOff).toFixed(1)},${(cy + z).toFixed(1)}`);
  }

  return (
    <g>
      <line x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
      <FeedTerminals x={cx} y={cy} />

      <polyline points={pts.join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
      <text x={cx + amp + 14} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#dc2626">
        {ctx.isAnimating ? 'I(z,t) = I_m sin(k(l/2-|z|))cos(ωt)' : '|I(z)| = I_m |sin(k(l/2 - |z|))|'}
      </text>

      <DimensionLine
        x1={cx}
        y1={cy - halfH}
        x2={cx}
        y2={cy + halfH}
        label={`l = ${lLam.toFixed(2)}λ`}
        offset={62}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'l_lambda')}
      />
      <CalloutBadge x={445} y={28} text={`l/λ = ${lLam.toFixed(2)}`} tone="indigo" highlighted={isActive(ctx, 'l_lambda')} />
      <CalloutBadge x={445} y={56} text={`e_cd = ${(ecd * 100).toFixed(0)}%`} tone="slate" highlighted={isActive(ctx, 'e_cd')} />
    </g>
  );
}

function SchematicMezzondaMonopolo(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const pianoMassa = val(params, arg, 'piano_massa', 0);
  const zl = val(params, arg, 'Z_L', 50);
  const isMonopole = pianoMassa >= 0.5;
  const cx = 260;
  const cy = 158;
  const halfH = 82;
  const osc = ctx.isAnimating ? Math.cos(ctx.phase) : 1;

  const ptsTop: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const cur = Math.cos((Math.PI / 2) * u) * osc;
    ptsTop.push(`${(cx + cur * 64).toFixed(1)},${(cy - u * halfH).toFixed(1)}`);
  }
  const ptsBot: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const cur = Math.cos((Math.PI / 2) * u) * osc;
    ptsBot.push(`${(cx + cur * 64).toFixed(1)},${(cy + u * halfH).toFixed(1)}`);
  }

  return (
    <g>
      {isMonopole ? (
        <>
          <GroundPlane x1={110} y1={cy} x2={410} y2={cy} hatchId={ctx.hatchId} />
          <line x1={cx} y1={cy - halfH} x2={cx} y2={cy} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx} y2={cy + halfH} stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="5 4" />
          <polyline points={ptsTop.join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
          <polyline points={ptsBot.join(' ')} fill="none" stroke="#dc2626" strokeWidth={1.4} strokeDasharray="4 3" />
          <DimensionLine x1={cx} y1={cy - halfH} x2={cx} y2={cy} label="h = λ/4" offset={58} markerId={ctx.mId} highlighted={isActive(ctx, 'piano_massa')} />
          <text x={cx + 74} y={cy + 46} fontSize={10} fill="#64748b">Immagine virtuale</text>
          <CalloutBadge x={435} y={24} text="Monopolo λ/4 su PEC" tone="indigo" highlighted={isActive(ctx, 'piano_massa')} />
        </>
      ) : (
        <>
          <line x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} stroke="#0f172a" strokeWidth={4} strokeLinecap="round" />
          <FeedTerminals x={cx} y={cy} />
          <polyline points={[...ptsTop.slice().reverse(), ...ptsBot].join(' ')} fill="#dc2626" fillOpacity={0.14} stroke="#dc2626" strokeWidth={2} />
          <DimensionLine x1={cx} y1={cy - halfH} x2={cx} y2={cy + halfH} label="l = λ/2" offset={58} markerId={ctx.mId} highlighted={isActive(ctx, 'piano_massa')} />
          <CalloutBadge x={435} y={24} text="Dipolo λ/2 spazio libero" tone="indigo" highlighted={isActive(ctx, 'piano_massa')} />
        </>
      )}
      <CalloutBadge x={435} y={52} text={`Linea Z₀ = ${zl.toFixed(0)} Ω`} tone="slate" highlighted={isActive(ctx, 'Z_L')} />
    </g>
  );
}

function SchematicImpedenzaDipolo(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const aLam = val(params, arg, 'a_lambda', 0.005);
  const comp = val(params, arg, 'componente', 0);
  const lOp = val(params, arg, 'l_op', 0.5);
  const z0 = val(params, arg, 'Z_0', 50);
  const cx = 230;
  const cy = 148;
  const radiusPx = clamp(4 + aLam * 1200, 5, 18);
  const halfH = clamp(44 + lOp * 54, 48, 108);

  return (
    <g>
      <rect x={cx - radiusPx} y={cy - halfH} width={radiusPx * 2} height={halfH - 5} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <rect x={cx - radiusPx} y={cy + 5} width={radiusPx * 2} height={halfH - 5} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <FeedTerminals x={cx} y={cy} />

      <DimensionLine
        x1={cx - radiusPx}
        y1={cy - halfH}
        x2={cx + radiusPx}
        y2={cy - halfH}
        label={`2a=${(2 * aLam).toFixed(3)}λ`}
        offset={22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'a_lambda')}
      />
      <DimensionLine
        x1={cx + radiusPx}
        y1={cy - halfH}
        x2={cx + radiusPx}
        y2={cy + halfH}
        label={`l=${lOp.toFixed(2)}λ`}
        offset={-48}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'l_op')}
      />

      <CalloutBadge x={390} y={24} text={`Raggio a/λ = ${aLam.toFixed(4)}`} tone="indigo" highlighted={isActive(ctx, 'a_lambda')} />
      <CalloutBadge x={390} y={52} text={comp < 0.5 ? 'Parte Reale R_in' : 'Parte Reattiva X_in'} tone="amber" highlighted={isActive(ctx, 'componente')} />
      <CalloutBadge x={390} y={80} text={`Linea Z₀ = ${z0.toFixed(0)} Ω`} tone="slate" highlighted={isActive(ctx, 'Z_0')} />
    </g>
  );
}

function SchematicDipoloRipiegato(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const nc = Math.round(clamp(val(params, arg, 'n_conduttori', 2), 1, 3));
  const zl = val(params, arg, 'Z_L', 300);
  const cx = 270;
  const cy = 148;
  const halfW = 145;
  const gap = 22;
  const osc = ctx.isAnimating ? 0.5 + 0.5 * Math.cos(ctx.phase) : 1;

  return (
    <g>
      {nc === 1 ? (
        <>
          <line x1={cx - halfW} y1={cy} x2={cx - 8} y2={cy} stroke="#0f172a" strokeWidth={3.5} />
          <line x1={cx + 8} y1={cy} x2={cx + halfW} y2={cy} stroke="#0f172a" strokeWidth={3.5} />
        </>
      ) : (
        <>
          <rect
            x={cx - halfW}
            y={cy - gap}
            width={halfW * 2}
            height={gap * 2}
            rx={gap * 0.6}
            fill="none"
            stroke={ctx.isAnimating ? `rgba(220,38,38,${0.35 + 0.65 * osc})` : '#0f172a'}
            strokeWidth={3}
          />
          <rect x={cx - 8} y={cy + gap - 4} width={16} height={8} fill="#ffffff" />
          {nc === 3 && (
            <line x1={cx - halfW + 4} y1={cy} x2={cx + halfW - 4} y2={cy} stroke="#4f46e5" strokeWidth={2.5} />
          )}
        </>
      )}
      <FeedTerminals x={cx} y={nc === 1 ? cy : cy + gap} />
      <DimensionLine x1={cx - halfW} y1={cy - gap} x2={cx + halfW} y2={cy - gap} label="l = λ/2" offset={28} markerId={ctx.mId} />

      <CalloutBadge x={430} y={24} text={`N_c = ${nc} conduttori`} tone="indigo" highlighted={isActive(ctx, 'n_conduttori')} />
      <CalloutBadge x={430} y={52} text={`Z_in ≈ ${nc * nc * 73} Ω | Z₀=${zl.toFixed(0)}Ω`} tone="amber" highlighted={isActive(ctx, ['n_conduttori', 'Z_L'])} />
    </g>
  );
}

function SchematicRombica(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const L = val(params, arg, 'L_lambda', 6);
  const zl = val(params, arg, 'Z_L', 600);
  const cx = 300;
  const cy = 148;
  const halfW = clamp(90 + L * 14, 100, 220);
  const halfH = 66;
  const u = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <polygon
        points={`${cx - halfW},${cy} ${cx},${cy - halfH} ${cx + halfW},${cy} ${cx},${cy + halfH}`}
        fill="#4f46e5"
        fillOpacity={0.08}
        stroke="#0f172a"
        strokeWidth={2.6}
      />
      {ctx.isAnimating && (
        <>
          <circle cx={cx - halfW + u * 2 * halfW} cy={cy - (u <= 0.5 ? u * 2 * halfH : (1 - u) * 2 * halfH)} r={4} fill="#dc2626" />
          <circle cx={cx - halfW + u * 2 * halfW} cy={cy + (u <= 0.5 ? u * 2 * halfH : (1 - u) * 2 * halfH)} r={4} fill="#dc2626" />
        </>
      )}
      <FeedTerminals x={cx - halfW} y={cy} />
      <rect
        x={cx + halfW - 10}
        y={cy - 10}
        width={20}
        height={20}
        rx={3}
        fill={isActive(ctx, 'Z_L') ? '#eef2ff' : '#fef3c7'}
        stroke={isActive(ctx, 'Z_L') ? '#4f46e5' : '#b45309'}
        strokeWidth={isActive(ctx, 'Z_L') ? 2.4 : 1.8}
      />
      <text x={cx + halfW + 26} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#b45309">
        R_T={zl.toFixed(0)}Ω
      </text>

      <line x1={cx + halfW + 68} y1={cy} x2={cx + halfW + 108} y2={cy} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <DimensionLine
        x1={cx - halfW}
        y1={cy}
        x2={cx}
        y2={cy - halfH}
        label={`L=${L.toFixed(1)}λ`}
        offset={22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'L_lambda')}
      />
      <CalloutBadge x={24} y={24} text="Onda progressiva (Rombica)" tone="indigo" />
    </g>
  );
}

function SchematicSchieraDue(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const k = val(params, arg, 'k', 1);
  const d = val(params, arg, 'd_lambda', 0.5);
  const alpha = val(params, arg, 'alpha', 0);

  const cy = 152;
  const sep = clamp(45 + d * 130, 50, 240);
  const x1 = 290 - sep / 2;
  const x2 = 290 + sep / 2;
  const p1 = ctx.isAnimating ? Math.cos(ctx.phase) : 1;
  const p2 = ctx.isAnimating ? Math.cos(ctx.phase + alpha) * k : k;

  return (
    <g>
      <line x1={x1} y1={cy - 48} x2={x1} y2={cy + 48} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x1} cy={cy} r={3 + Math.abs(p1) * 3} fill="#dc2626" />
      <text x={x1} y={cy - 58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#0f172a">Elem. 1 (I₀)</text>

      <line x1={x2} y1={cy - 48} x2={x2} y2={cy + 48} stroke="#4f46e5" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={x2} cy={cy} r={3 + Math.abs(p2) * 3} fill="#dc2626" />
      <text x={x2} y={cy - 58} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#4f46e5">
        Elem. 2 (k={k.toFixed(2)}, ∠{((alpha * 180) / Math.PI).toFixed(0)}°)
      </text>

      <DimensionLine
        x1={x1}
        y1={cy + 48}
        x2={x2}
        y2={cy + 48}
        label={`d = ${d.toFixed(2)}λ`}
        offset={-26}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'd_lambda')}
      />
      <CalloutBadge x={435} y={24} text={`k = ${k.toFixed(2)} | α = ${((alpha * 180) / Math.PI).toFixed(0)}°`} tone="indigo" highlighted={isActive(ctx, ['k', 'alpha'])} />
    </g>
  );
}

function SchematicSchieraLineare(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const N = Math.round(clamp(val(params, arg, 'N', 4), 2, 16));
  const d = val(params, arg, 'd_lambda', 0.5);
  const alpha = val(params, arg, 'alpha', 0);

  const cy = 162;
  const maxSpan = 420;
  const step = Math.min(clamp(d * 65, 18, 80), maxSpan / Math.max(N - 1, 1));
  const startX = 290 - ((N - 1) * step) / 2;

  const cosT = clamp(-alpha / (2 * Math.PI * Math.max(d, 0.1)), -1, 1);
  const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
  const bx = 290 + cosT * 88;
  const by = cy - sinT * 88;
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <line x1={60} y1={cy} x2={520} y2={cy} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />
      {Array.from({ length: N }).map((_, idx) => {
        const ex = startX + idx * step;
        const amp = ctx.isAnimating ? 0.4 + 0.6 * Math.abs(Math.cos(ctx.phase + idx * alpha)) : 1;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 26} x2={ex} y2={cy + 26} stroke="#0f172a" strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={2.5 + 2 * amp} fill="#dc2626" />
          </g>
        );
      })}

      {ctx.isAnimating && [0.35, 0.7].map((b, idx) => {
        const wDist = 30 + ((b + frac) % 1) * 70;
        const wx = 290 + cosT * wDist;
        const wy = cy - sinT * wDist;
        const px = sinT * 36;
        const py = cosT * 36;
        return (
          <line key={idx} x1={wx - px} y1={wy - py} x2={wx + px} y2={wy + py} stroke="#0284c7" strokeWidth={1.4} strokeDasharray="4 3" />
        );
      })}

      <line x1={290} y1={cy} x2={bx} y2={by} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={bx + 8} y={by - 4} fontSize={10} fontWeight={700} fill="#0284c7">Massimo AF</text>

      <DimensionLine
        x1={startX}
        y1={cy + 28}
        x2={startX + step}
        y2={cy + 28}
        label={`d=${d.toFixed(2)}λ`}
        offset={-26}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'd_lambda')}
      />
      <CalloutBadge x={24} y={24} text={`N = ${N} elementi`} tone="indigo" highlighted={isActive(ctx, 'N')} />
      <CalloutBadge x={455} y={24} text={`α = ${((alpha * 180) / Math.PI).toFixed(0)}°`} tone="slate" highlighted={isActive(ctx, 'alpha')} />
    </g>
  );
}

function SchematicSchieraTchebyscheff(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const n = Math.round(clamp(val(params, arg, 'n', 4), 2, 10));
  const d = val(params, arg, 'd_lambda', 0.5);
  const b = val(params, arg, 'b', 9);

  const cy = 128;
  const step = Math.min(clamp(d * 75, 28, 70), 400 / Math.max(n - 1, 1));
  const startX = 300 - ((n - 1) * step) / 2;
  const sllDb = (20 * Math.log10(Math.max(b, 1))).toFixed(1);
  const osc = ctx.isAnimating ? 0.55 + 0.45 * Math.cos(ctx.phase) : 1;

  return (
    <g>
      {Array.from({ length: n }).map((_, idx) => {
        const ex = startX + idx * step;
        const centerDist = Math.abs(idx - (n - 1) / 2) / Math.max((n - 1) / 2, 1);
        const weight = 1 - 0.65 * centerDist * centerDist;
        const barH = (16 + weight * 56) * osc;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 24} x2={ex} y2={cy + 24} stroke="#0f172a" strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={3} fill="#dc2626" />
            <rect x={ex - 7} y={cy + 42} width={14} height={Math.max(6, barH)} rx={2} fill="#4f46e5" fillOpacity={0.25} stroke="#4f46e5" strokeWidth={1.3} />
          </g>
        );
      })}
      <DimensionLine
        x1={startX}
        y1={cy - 26}
        x2={startX + step}
        y2={cy - 26}
        label={`d=${d.toFixed(2)}λ`}
        offset={24}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'd_lambda')}
      />
      <CalloutBadge x={24} y={24} text={`n = ${n} elementi`} tone="indigo" highlighted={isActive(ctx, 'n')} />
      <CalloutBadge x={445} y={24} text={`SLL ≈ -${sllDb} dB (b=${b})`} tone="amber" highlighted={isActive(ctx, 'b')} />
    </g>
  );
}

function SchematicSchiera2D(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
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
  const pulse = ctx.isAnimating ? 0.5 + 0.5 * Math.cos(ctx.phase) : 1;

  return (
    <g>
      <rect x={x0 - 18} y={y0 - 16} width={(Nx - 1) * stepX + 36} height={(Ny - 1) * stepY + 32} rx={6} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1.2} />
      {Array.from({ length: Nx }).map((_, ix) =>
        Array.from({ length: Ny }).map((__, iy) => (
          <circle
            key={`${ix}-${iy}`}
            cx={x0 + ix * stepX}
            cy={y0 + iy * stepY}
            r={3.2 + pulse * 1.1}
            fill="#4f46e5"
            stroke="#0f172a"
            strokeWidth={1}
          />
        ))
      )}
      {Nx > 1 && (
        <DimensionLine
          x1={x0}
          y1={y0}
          x2={x0 + stepX}
          y2={y0}
          label={`dx=${dx.toFixed(2)}λ`}
          offset={26}
          markerId={ctx.mId}
          highlighted={isActive(ctx, 'd_x_lambda')}
        />
      )}
      {Ny > 1 && (
        <DimensionLine
          x1={x0 + (Nx - 1) * stepX}
          y1={y0}
          x2={x0 + (Nx - 1) * stepX}
          y2={y0 + stepY}
          label={`dy=${dy.toFixed(2)}λ`}
          offset={-38}
          markerId={ctx.mId}
          highlighted={isActive(ctx, 'd_y_lambda')}
        />
      )}
      <CalloutBadge x={24} y={24} text={`Griglia ${Nx} × ${Ny}`} tone="indigo" highlighted={isActive(ctx, ['N_x', 'N_y'])} />
      <CalloutBadge x={415} y={24} text="Piani H (x) · E (y)" tone="slate" />
    </g>
  );
}

/* ============================================================================
 * MODULE 3 SCHEMATICS
 * ========================================================================== */

function SchematicHuygens(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const wJ = val(params, arg, 'w_J', 1);
  const wM = val(params, arg, 'w_M', 1);
  const e0 = val(params, arg, 'E_0', 1);
  const cx = 250;
  const cy = 148;
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={92} ry={74} fill="#eef2ff" fillOpacity={0.5} stroke="#4f46e5" strokeWidth={2.2} strokeDasharray="6 3" />
      <text x={cx} y={cy - 82} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#3730a3">Superficie di Huygens S</text>

      {ctx.isAnimating && (
        <ellipse
          cx={cx}
          cy={cy}
          rx={92 + frac * 52}
          ry={74 + frac * 42}
          fill="none"
          stroke="#0284c7"
          strokeWidth={1.6}
          strokeOpacity={1 - frac}
        />
      )}

      <circle cx={cx} cy={cy} r={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#0f172a">J₁,M₁</text>

      <line x1={cx + 92} y1={cy} x2={cx + 130} y2={cy} stroke="#0f172a" strokeWidth={1.6} markerEnd={`url(#${ctx.mId}-end)`} />
      <text x={cx + 135} y={cy + 4} fontSize={10} fontWeight={700} fill="#0f172a">n̂</text>

      {wJ > 0.05 && (
        <line x1={cx + 92} y1={cy + 16} x2={cx + 92} y2={cy - 28 * wJ} stroke="#dc2626" strokeWidth={isActive(ctx, 'w_J') ? 3.5 : 2.4} markerEnd={`url(#${ctx.mId}-e)`} />
      )}
      {wM > 0.05 && (
        <line x1={cx - 92} y1={cy + 16} x2={cx - 92} y2={cy - 28 * wM} stroke="#059669" strokeWidth={isActive(ctx, 'w_M') ? 3.5 : 2.4} markerEnd={`url(#${ctx.mId}-h)`} />
      )}

      <CalloutBadge x={430} y={24} text={`J_s = n̂×H (w=${wJ.toFixed(1)})`} tone="indigo" highlighted={isActive(ctx, 'w_J')} />
      <CalloutBadge x={430} y={52} text={`M_s = -n̂×E (w=${wM.toFixed(1)})`} tone="amber" highlighted={isActive(ctx, 'w_M')} />
      <CalloutBadge x={430} y={80} text={`E₀ = ${e0.toFixed(1)} V/m`} tone="slate" highlighted={isActive(ctx, 'E_0')} />
    </g>
  );
}

function SchematicAperturaRettangolare(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const aLam = val(params, arg, 'a_lambda', 3);
  const bLam = val(params, arg, 'b_lambda', 2);
  const cfg = Math.round(val(params, arg, 'config', 0));

  const cx = 295;
  const cy = 148;
  const w = clamp(44 + aLam * 34, 52, 245);
  const h = clamp(38 + bLam * 26, 44, 175);
  const osc = ctx.isAnimating ? Math.cos(ctx.phase) : 1;

  return (
    <g>
      <rect
        x={cx - w / 2 - 42}
        y={cy - h / 2 - 26}
        width={w + 84}
        height={h + 52}
        rx={4}
        fill={cfg === 1 ? `url(#${ctx.hatchId})` : '#e2e8f0'}
        stroke="#64748b"
        strokeWidth={1.2}
      />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="#ffffff" stroke="#0f172a" strokeWidth={2.2} />

      <line x1={cx} y1={cy + h * 0.3 * osc} x2={cx} y2={cy - h * 0.3 * osc} stroke="#dc2626" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-e)`} />
      <text x={cx + 8} y={cy - h * 0.2} fontSize={10.5} fontWeight={700} fill="#dc2626">E_ap</text>

      <line x1={cx - w * 0.3 * osc} y1={cy} x2={cx + w * 0.3 * osc} y2={cy} stroke="#059669" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-h)`} />
      <text x={cx + w * 0.2} y={cy + 14} fontSize={10.5} fontWeight={700} fill="#059669">H_ap</text>

      <DimensionLine x1={cx - w / 2} y1={cy - h / 2} x2={cx + w / 2} y2={cy - h / 2} label={`a=${aLam.toFixed(1)}λ`} offset={28} markerId={ctx.mId} highlighted={isActive(ctx, 'a_lambda')} />
      <DimensionLine x1={cx + w / 2} y1={cy - h / 2} x2={cx + w / 2} y2={cy + h / 2} label={`b=${bLam.toFixed(1)}λ`} offset={-38} markerId={ctx.mId} highlighted={isActive(ctx, 'b_lambda')} />

      <CalloutBadge x={24} y={24} text={cfg === 1 ? 'Piano metallico (PEC)' : 'Piano assorbente'} tone="indigo" highlighted={isActive(ctx, 'config')} />
    </g>
  );
}

function SchematicTromba(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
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
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <rect x={wgX} y={cy - wgH / 2} width={wgW} height={wgH} fill="#f1f5f9" stroke="#0f172a" strokeWidth={2.2} />
      <polygon
        points={`${apX},${cy - apH / 2} ${apX + depthX},${cy - apH / 2 - depthY} ${apX + depthX},${cy + apH / 2 - depthY} ${apX},${cy + apH / 2}`}
        fill="#e0e7ff"
        fillOpacity={0.55}
        stroke="#0f172a"
        strokeWidth={1.8}
      />
      <polygon
        points={`${wgX + wgW},${cy - wgH / 2} ${apX},${cy - apH / 2} ${apX},${cy + apH / 2} ${wgX + wgW},${cy + wgH / 2}`}
        fill="#eef2ff"
        fillOpacity={0.6}
        stroke="#0f172a"
        strokeWidth={2.2}
      />
      <line x1={wgX + wgW} y1={cy - wgH / 2} x2={apX + depthX} y2={cy - apH / 2 - depthY} stroke="#475569" strokeWidth={1.3} strokeDasharray="4 3" />

      <path
        d={`M ${apX - 16} ${cy - apH / 2 + 6} Q ${apX + 4} ${cy} ${apX - 16} ${cy + apH / 2 - 6}`}
        fill="none"
        stroke="#0284c7"
        strokeWidth={1.8}
        strokeDasharray="4 3"
      />

      {ctx.isAnimating && [0, 0.5].map((bShift, idx) => {
        const u = (bShift + frac) % 1;
        const wx = wgX + wgW + u * (flareLen + 65);
        const halfWaveH = u < 0.78 ? wgH * 0.4 + u * (apH * 0.48 - wgH * 0.4) : apH * 0.48;
        return (
          <path
            key={idx}
            d={`M ${wx - 8} ${cy - halfWaveH} Q ${wx + 10} ${cy} ${wx - 8} ${cy + halfWaveH}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth={1.7}
            strokeOpacity={0.85 - u * 0.4}
          />
        );
      })}

      <line x1={apX + 8} y1={cy} x2={apX + depthX + 36} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />

      <DimensionLine x1={apX} y1={cy - apH / 2} x2={apX} y2={cy + apH / 2} label={`a₁=${a1.toFixed(1)}λ`} offset={-42} markerId={ctx.mId} highlighted={isActive(ctx, 'a1_lambda')} />
      <DimensionLine x1={apX} y1={cy - apH / 2} x2={apX + depthX} y2={cy - apH / 2 - depthY} label={`b=${b.toFixed(1)}λ`} offset={18} markerId={ctx.mId} highlighted={isActive(ctx, 'b_lambda')} />
      <DimensionLine x1={wgX + wgW} y1={cy + apH / 2} x2={apX} y2={cy + apH / 2} label={`ρ₂=${rho2.toFixed(1)}λ`} offset={-26} markerId={ctx.mId} highlighted={isActive(ctx, 'rho2_lambda')} />
      <CalloutBadge x={24} y={24} text="Tromba Piramidale" tone="indigo" />
      <CalloutBadge x={24} y={52} text={`ρ₁ = ${rho1.toFixed(1)}λ`} tone="slate" highlighted={isActive(ctx, 'rho1_lambda')} />
    </g>
  );
}

function SchematicRiflettoreAngolare(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const N = Math.round(clamp(val(params, arg, 'N', 2), 1, 4));
  const s = val(params, arg, 's_lambda', 0.5);
  const ecd = val(params, arg, 'e_cd', 0.95);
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
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <line x1={apexX} y1={cy} x2={w1x} y2={w1y} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <line x1={apexX} y1={cy} x2={w2x} y2={w2y} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <line x1={apexX} y1={cy} x2={apexX + 190} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {ctx.isAnimating && (
        <path
          d={`M ${apexX + sPx + (20 + frac * 110) * Math.cos(halfRad)} ${cy - (20 + frac * 110) * Math.sin(halfRad)} A ${20 + frac * 110} ${20 + frac * 110} 0 0 1 ${apexX + sPx + (20 + frac * 110) * Math.cos(halfRad)} ${cy + (20 + frac * 110) * Math.sin(halfRad)}`}
          fill="none"
          stroke="#0284c7"
          strokeWidth={1.6}
          strokeOpacity={1 - frac}
        />
      )}

      <circle cx={apexX + sPx} cy={cy} r={6} fill="#dc2626" stroke="#ffffff" strokeWidth={1.5} />
      <text x={apexX + sPx} y={cy - 12} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626">Dipolo</text>

      <path
        d={`M ${apexX + 42 * Math.cos(halfRad)} ${cy - 42 * Math.sin(halfRad)} A 42 42 0 0 1 ${apexX + 42 * Math.cos(halfRad)} ${cy + 42 * Math.sin(halfRad)}`}
        fill="none"
        stroke={isActive(ctx, 'N') ? '#4f46e5' : '#6366f1'}
        strokeWidth={isActive(ctx, 'N') ? 2.6 : 1.6}
      />
      <text x={apexX + 48} y={cy - 18} fontSize={10.5} fontWeight={700} fill="#4f46e5">α={alphaDeg.toFixed(0)}°</text>

      <DimensionLine x1={apexX} y1={cy} x2={apexX + sPx} y2={cy} label={`s=${s.toFixed(2)}λ`} offset={-38} markerId={ctx.mId} highlighted={isActive(ctx, 's_lambda')} />
      <CalloutBadge x={430} y={24} text={`N = ${N} (α = 180°/${N})`} tone="indigo" highlighted={isActive(ctx, 'N')} />
      <CalloutBadge x={430} y={52} text={`e_cd = ${(ecd * 100).toFixed(0)}%`} tone="slate" highlighted={isActive(ctx, 'e_cd')} />
    </g>
  );
}

function SchematicParabolico(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const n = val(params, arg, 'n', 2);
  const sigma = val(params, arg, 'sigma_lambda', 0);
  const Dlam = val(params, arg, 'D_lambda', 12);
  const fD = val(params, arg, 'f_D', 0.45);
  const etaIll = val(params, arg, 'eta_ill', 0.9);

  const vertexX = 110;
  const cy = 148;
  const D = clamp(96 + Dlam * 2.8, 108, 208);
  const halfD = D / 2;
  const f = clamp(D * fD, 48, 150);
  const rimX = vertexX + (halfD * halfD) / (4 * f);

  const pts: string[] = [];
  for (let i = -30; i <= 30; i++) {
    const r = (i / 30) * halfD;
    const x = vertexX + (r * r) / (4 * f);
    pts.push(`${x.toFixed(1)},${(cy + r).toFixed(1)}`);
  }

  const focusX = vertexX + f;
  const wfX = rimX + 24 + (ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * 140 : 40);

  return (
    <g>
      <polyline points={pts.join(' ')} fill="none" stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={focusX} cy={cy} r={5.5} fill="#dc2626" />
      <text x={focusX + 8} y={cy - 10} fontSize={10.5} fontWeight={700} fill="#dc2626">Fuoco F</text>

      {[-halfD * 0.62, halfD * 0.62].map((r) => {
        const hitX = vertexX + (r * r) / (4 * f);
        return (
          <g key={r}>
            <line x1={focusX} y1={cy} x2={hitX} y2={cy + r} stroke="#0284c7" strokeWidth={1.3} strokeDasharray="3 2" />
            <line x1={hitX} y1={cy + r} x2={460} y2={cy + r} stroke="#0284c7" strokeWidth={1.7} markerEnd={`url(#${ctx.mId}-ray)`} />
          </g>
        );
      })}

      {ctx.isAnimating && (
        <line x1={wfX} y1={cy - halfD * 0.8} x2={wfX} y2={cy + halfD * 0.8} stroke="#4f46e5" strokeWidth={2} strokeDasharray="5 3" />
      )}

      <DimensionLine x1={vertexX} y1={cy + 34} x2={focusX} y2={cy + 34} label={`f/D=${fD.toFixed(2)}`} offset={-18} markerId={ctx.mId} highlighted={isActive(ctx, 'f_D')} />
      <DimensionLine x1={rimX} y1={cy - halfD} x2={rimX} y2={cy + halfD} label={`D=${Dlam.toFixed(0)}λ`} offset={-34} markerId={ctx.mId} highlighted={isActive(ctx, 'D_lambda')} />

      <CalloutBadge x={435} y={24} text={`Taper n = ${n.toFixed(0)}`} tone="indigo" highlighted={isActive(ctx, 'n')} />
      <CalloutBadge x={435} y={52} text={`σ/λ = ${sigma.toFixed(3)}`} tone={sigma > 0.02 ? 'amber' : 'slate'} highlighted={isActive(ctx, 'sigma_lambda')} />
      <CalloutBadge x={435} y={80} text={`η_ill = ${(etaIll * 100).toFixed(0)}%`} tone="slate" highlighted={isActive(ctx, 'eta_ill')} />
    </g>
  );
}

function SchematicPatch(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const W = val(params, arg, 'W_lambda', 0.4);
  const L = val(params, arg, 'L_lambda', 0.3);
  const h = val(params, arg, 'h_lambda', 0.02);
  const epsR = val(params, arg, 'eps_r', 2.2);
  const fGHz = val(params, arg, 'f_GHz', 2.4);

  const cx = 205;
  const cy = 148;
  const pw = clamp(62 + W * 95, 72, 195);
  const pl = clamp(45 + L * 120, 55, 145);
  const hPx = clamp(8 + h * 280, 10, 38);
  const slotOp = ctx.isAnimating ? 0.35 + 0.65 * Math.abs(Math.cos(ctx.phase)) : 1;

  return (
    <g>
      <rect x={cx - pw / 2 - 28} y={cy + pl / 2 + 12} width={pw + 56} height={12} fill={`url(#${ctx.hatchId})`} stroke="#0f172a" strokeWidth={1.4} />
      <rect
        x={cx - pw / 2 - 28}
        y={cy - pl / 2 - 14}
        width={pw + 56}
        height={pl + 26}
        rx={4}
        fill={isActive(ctx, 'eps_r') ? '#a7f3d0' : '#ecfdf5'}
        fillOpacity={0.7}
        stroke={isActive(ctx, 'eps_r') ? '#4f46e5' : '#10b981'}
        strokeWidth={isActive(ctx, 'eps_r') ? 2.2 : 1.2}
      />

      <rect x={cx - pw / 2} y={cy - pl / 2} width={pw} height={pl} fill="#f59e0b" fillOpacity={0.35} stroke="#b45309" strokeWidth={2.2} />
      <rect x={cx - 5} y={cy + pl / 2} width={10} height={22} fill="#f59e0b" fillOpacity={0.5} stroke="#b45309" strokeWidth={1.6} />

      <line x1={cx - pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy - pl / 2} stroke="#dc2626" strokeWidth={3} strokeOpacity={slotOp} strokeDasharray="5 3" />
      <line x1={cx - pw / 2} y1={cy + pl / 2} x2={cx + pw / 2} y2={cy + pl / 2} stroke="#dc2626" strokeWidth={3} strokeOpacity={slotOp} strokeDasharray="5 3" />

      <DimensionLine x1={cx - pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy - pl / 2} label={`W=${W.toFixed(2)}λ₀`} offset={28} markerId={ctx.mId} highlighted={isActive(ctx, 'W_lambda')} />
      <DimensionLine x1={cx + pw / 2} y1={cy - pl / 2} x2={cx + pw / 2} y2={cy + pl / 2} label={`L=${L.toFixed(2)}λ₀`} offset={-38} markerId={ctx.mId} highlighted={isActive(ctx, 'L_lambda')} />

      <g transform="translate(390, 0)">
        <text x={72} y={96} textAnchor="middle" fontSize={10} fontWeight={700} fill="#475569">Sezione laterale (εr={epsR.toFixed(1)})</text>
        <rect x={12} y={168} width={120} height={12} fill={`url(#${ctx.hatchId})`} stroke="#0f172a" strokeWidth={1.4} />
        <rect x={12} y={168 - hPx} width={120} height={hPx} fill="#ecfdf5" stroke="#10b981" strokeWidth={1.4} />
        <rect x={32} y={168 - hPx - 4} width={80} height={4} fill="#f59e0b" stroke="#b45309" strokeWidth={1.2} />
        <DimensionLine x1={132} y1={168 - hPx} x2={132} y2={168} label={`h=${h.toFixed(3)}λ₀`} offset={-34} markerId={ctx.mId} highlighted={isActive(ctx, 'h_lambda')} />
      </g>

      <CalloutBadge x={24} y={24} text={`εr = ${epsR.toFixed(1)} | f_r = ${fGHz.toFixed(1)} GHz`} tone="indigo" highlighted={isActive(ctx, ['eps_r', 'f_GHz'])} />
    </g>
  );
}

/* ============================================================================
 * MODULE 4 SCHEMATICS
 * ========================================================================== */

function SchematicTroposferica(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const k = val(params, arg, 'k', 1.33);
  const R0 = val(params, arg, 'R_0', 6370);
  const ht = val(params, arg, 'h_t', 40);
  const hr = val(params, arg, 'h_r', 10);
  const bulge = clamp(58 / Math.max(k, 0.4), 16, 84);

  const txX = 110;
  const rxX = 530;
  const baseY = 235;
  const peakY = baseY - bulge;
  const txTop = baseY - clamp(35 + ht * 0.75, 35, 145);
  const rxTop = baseY - clamp(30 + hr * 1.1, 30, 130);
  const dotX = txX + (ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * (rxX - txX) : (rxX - txX) * 0.5);
  const dotY = txTop + ((dotX - txX) / (rxX - txX)) * (rxTop - txTop);

  return (
    <g>
      <path d={`M 40 ${baseY + 12} Q 320 ${peakY - 12} 600 ${baseY + 12} L 600 265 L 40 265 Z`} fill="#e2e8f0" fillOpacity={0.6} />
      <path d={`M 40 ${baseY + 12} Q 320 ${peakY - 12} 600 ${baseY + 12}`} fill="none" stroke="#0f172a" strokeWidth={2.4} />

      <line x1={txX} y1={baseY - 4} x2={txX} y2={txTop} stroke="#0f172a" strokeWidth={3} />
      <circle cx={txX} cy={txTop} r={5} fill="#dc2626" />
      <line x1={rxX} y1={baseY - 4} x2={rxX} y2={rxTop} stroke="#0f172a" strokeWidth={3} />
      <circle cx={rxX} cy={rxTop} r={5} fill="#059669" />

      <line x1={txX} y1={txTop} x2={rxX} y2={rxTop} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      {ctx.isAnimating && <circle cx={dotX} cy={dotY} r={4.5} fill="#4f46e5" />}

      <DimensionLine x1={txX} y1={txTop} x2={txX} y2={baseY} label={`h_t=${ht.toFixed(0)}m`} offset={40} markerId={ctx.mId} highlighted={isActive(ctx, 'h_t')} />
      <DimensionLine x1={rxX} y1={rxTop} x2={rxX} y2={baseY} label={`h_r=${hr.toFixed(0)}m`} offset={-40} markerId={ctx.mId} highlighted={isActive(ctx, 'h_r')} />

      <CalloutBadge x={24} y={24} text={`k = ${k.toFixed(2)}`} tone="indigo" highlighted={isActive(ctx, 'k')} />
      <CalloutBadge x={430} y={24} text={`R_e = ${(k * R0).toFixed(0)} km`} tone="slate" highlighted={isActive(ctx, ['k', 'R_0'])} />
    </g>
  );
}

function SchematicFresnel(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const k = Math.round(val(params, arg, 'k', 1));
  const lambda = val(params, arg, 'lambda', 0.03);
  const r = val(params, arg, 'r', 40);
  const ht = val(params, arg, 'h_t', 30);
  const hr = val(params, arg, 'h_r', 20);

  const txX = 85;
  const rxX = 555;
  const cy = 128;
  const rhoK = clamp(24 + Math.sqrt(k * lambda * r) * 18, 28, 92);
  const dotX = txX + (ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * (rxX - txX) : (rxX - txX) * 0.5);

  return (
    <g>
      <ellipse cx={320} cy={cy} rx={(rxX - txX) / 2} ry={rhoK} fill="#4f46e5" fillOpacity={0.12} stroke="#4f46e5" strokeWidth={1.8} strokeDasharray="5 3" />
      <line x1={txX} y1={cy} x2={rxX} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      {ctx.isAnimating && <circle cx={dotX} cy={cy} r={4.5} fill="#0284c7" />}

      <line x1={txX} y1={cy} x2={txX} y2={245} stroke="#0f172a" strokeWidth={3} />
      <circle cx={txX} cy={cy} r={4.5} fill="#dc2626" />
      <line x1={rxX} y1={cy} x2={rxX} y2={245} stroke="#0f172a" strokeWidth={3} />
      <circle cx={rxX} cy={cy} r={4.5} fill="#059669" />

      <polygon points="300,245 320,162 340,245" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.8} />
      <line x1={40} y1={245} x2={600} y2={245} stroke="#0f172a" strokeWidth={2} />

      <DimensionLine x1={320} y1={cy} x2={320} y2={cy - rhoK} label={`ρ_${k}`} offset={36} markerId={ctx.mId} highlighted={isActive(ctx, ['k', 'lambda'])} />
      <DimensionLine x1={txX} y1={245} x2={rxX} y2={245} label={`r = ${r.toFixed(0)} km`} offset={-18} markerId={ctx.mId} highlighted={isActive(ctx, 'r')} />
      <CalloutBadge x={24} y={24} text={`h_t=${ht.toFixed(0)}m | h_r=${hr.toFixed(0)}m`} tone="slate" highlighted={isActive(ctx, ['h_t', 'h_r'])} />
      <CalloutBadge x={460} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="indigo" highlighted={isActive(ctx, 'lambda')} />
    </g>
  );
}

function SchematicDueRaggi(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const ht = val(params, arg, 'h_t', 20);
  const hr = val(params, arg, 'h_r', 2);
  const lambda = val(params, arg, 'lambda', 0.3);
  const gs = val(params, arg, 'Gamma_s', 1.0);

  const gY = 232;
  const txX = 110;
  const rxX = 520;
  const htPx = clamp(32 + ht * 3.1, 36, 175);
  const hrPx = clamp(24 + hr * 5.8, 26, 145);
  const txY = gY - htPx;
  const rxY = gY - hrPx;
  const refX = txX + ((rxX - txX) * htPx) / (htPx + hrPx);
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0.5;

  return (
    <g>
      <GroundPlane x1={45} y1={gY} x2={595} y2={gY} hatchId={ctx.hatchId} />
      <line x1={txX} y1={gY} x2={txX} y2={txY} stroke="#0f172a" strokeWidth={3.2} />
      <circle cx={txX} cy={txY} r={5} fill="#dc2626" />
      <line x1={rxX} y1={gY} x2={rxX} y2={rxY} stroke="#0f172a" strokeWidth={3.2} />
      <circle cx={rxX} cy={rxY} r={5} fill="#059669" />

      <line x1={txX} y1={txY} x2={rxX} y2={rxY} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <polyline points={`${txX},${txY} ${refX},${gY} ${rxX},${rxY}`} fill="none" stroke="#d97706" strokeWidth={1.8} strokeDasharray="5 3" markerEnd={`url(#${ctx.mId}-ray)`} />
      <circle cx={refX} cy={gY} r={4} fill="#d97706" />

      {ctx.isAnimating && (
        <circle
          cx={txX + frac * (rxX - txX)}
          cy={txY + frac * (rxY - txY)}
          r={4}
          fill="#0284c7"
        />
      )}

      <DimensionLine x1={txX} y1={txY} x2={txX} y2={gY} label={`h_t=${ht.toFixed(0)}m`} offset={42} markerId={ctx.mId} highlighted={isActive(ctx, 'h_t')} />
      <DimensionLine x1={rxX} y1={rxY} x2={rxX} y2={gY} label={`h_r=${hr.toFixed(0)}m`} offset={-42} markerId={ctx.mId} highlighted={isActive(ctx, 'h_r')} />
      <CalloutBadge x={200} y={24} text={`λ = ${lambda.toFixed(2)} m`} tone="indigo" highlighted={isActive(ctx, 'lambda')} />
      <CalloutBadge x={340} y={24} text={`|Γ_s| = ${gs.toFixed(2)}`} tone="amber" highlighted={isActive(ctx, 'Gamma_s')} />
    </g>
  );
}

function SchematicMultipathUrbano(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const lambda = val(params, arg, 'lambda', 0.33);
  const exp = val(params, arg, 'esponente', 4);
  const lPen = val(params, arg, 'L_pen', 0);
  const ht = val(params, arg, 'h_t', 30);
  const hr = val(params, arg, 'h_r', 1.5);

  const gY = 238;
  const mastTop = gY - clamp(80 + ht * 1.1, 80, 170);

  return (
    <g>
      <line x1={35} y1={gY} x2={605} y2={gY} stroke="#0f172a" strokeWidth={2} />
      <line x1={95} y1={gY} x2={95} y2={mastTop} stroke="#0f172a" strokeWidth={3.5} />
      <circle cx={95} cy={mastTop} r={6} fill="#dc2626" />
      <text x={95} y={mastTop - 12} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
        BS ({ht.toFixed(0)}m)
      </text>

      <rect x={185} y={118} width={68} height={120} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.6} />
      <rect x={310} y={96} width={72} height={142} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.6} />
      <rect x={445} y={135} width={96} height={103} fill={lPen > 0 ? '#fef3c7' : '#f1f5f9'} stroke="#0f172a" strokeWidth={1.8} />
      <circle cx={493} cy={205} r={5.5} fill="#059669" />
      <text x={493} y={224} textAnchor="middle" fontSize={10} fontWeight={700} fill="#059669">
        UE ({hr.toFixed(1)}m)
      </text>

      <polyline points={`95,${mastTop} 346,96 493,205`} fill="none" stroke="#0284c7" strokeWidth={1.8} markerEnd={`url(#${ctx.mId}-ray)`} />
      <polyline points={`95,${mastTop} 219,118 280,238 493,205`} fill="none" stroke="#4f46e5" strokeWidth={1.4} strokeDasharray="4 3" />

      <CalloutBadge x={24} y={24} text={`γ = ${exp.toFixed(1)} | λ=${lambda.toFixed(2)}m`} tone="indigo" highlighted={isActive(ctx, ['esponente', 'lambda'])} />
      <CalloutBadge x={250} y={24} text={`h_t=${ht.toFixed(0)}m · h_r=${hr.toFixed(1)}m`} tone="slate" highlighted={isActive(ctx, ['h_t', 'h_r'])} />
      <CalloutBadge x={445} y={24} text={`L_pen = ${lPen.toFixed(0)} dB`} tone={lPen > 0 ? 'amber' : 'slate'} highlighted={isActive(ctx, 'L_pen')} />
    </g>
  );
}

/* ============================================================================
 * MODULE 1 / 2 / 5 SPECIAL SCHEMATICS
 * ========================================================================== */

function SchematicSpiraCircolare(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const a = val(params, arg, 'a_lambda', 0.1);
  const I0 = val(params, arg, 'I0', 1.0);
  const ecd = val(params, arg, 'e_cd', 0.9);

  const cx = 290;
  const cy = 156;
  const rx = clamp(42 + a * 78, 46, 150);
  const ry = rx * 0.44;
  const strokeW = clamp(2.0 + Math.log10(1 + I0) * 1.4, 2.0, 4.2);
  const mLen = clamp(64 + a * 26, 68, 108);
  const dotX = cx + rx * Math.cos(ctx.phase);
  const dotY = cy + ry * Math.sin(ctx.phase);

  return (
    <g>
      <line x1={cx - rx - 38} y1={cy} x2={cx + rx + 42} y2={cy} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={cx} y1={cy + ry + 32} x2={cx} y2={cy - mLen - 16} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 3" />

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

      {ctx.isAnimating && <circle cx={dotX} cy={dotY} r={4.5} fill="#dc2626" stroke="#ffffff" strokeWidth={1.2} />}

      <rect x={cx - rx - 5} y={cy - 7} width={10} height={14} fill="#ffffff" />
      <FeedTerminals x={cx - rx} y={cy} />

      <path
        d={`M ${cx - rx * 0.38} ${cy + ry * 0.92} Q ${cx} ${cy + ry * 1.06} ${cx + rx * 0.42} ${cy + ry * 0.90}`}
        fill="none"
        stroke="#dc2626"
        strokeWidth={2.2}
        markerEnd={`url(#${ctx.mId}-e)`}
      />
      <text x={cx + rx * 0.5} y={cy + ry + 18} fontSize={10.5} fontWeight={700} fill={isActive(ctx, 'I0') ? '#4f46e5' : '#dc2626'}>
        I₀ = {I0.toFixed(1)} A
      </text>

      <line x1={cx} y1={cy} x2={cx} y2={cy - mLen} stroke="#4f46e5" strokeWidth={2.4} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={cx + 12} y={cy - mLen + 6} fontSize={11} fontWeight={700} fill="#4f46e5">m⃗ = I₀πa² ẑ</text>

      <line x1={cx} y1={cy} x2={cx + rx} y2={cy} stroke="#334155" strokeWidth={1.1} strokeDasharray="3 2" />
      <DimensionLine
        x1={cx}
        y1={cy}
        x2={cx + rx}
        y2={cy}
        label={`a=${a.toFixed(2)}λ`}
        offset={22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'a_lambda')}
      />

      <CalloutBadge x={24} y={24} text={`βa = ${(2 * Math.PI * a).toFixed(2)} rad`} tone="indigo" highlighted={isActive(ctx, 'a_lambda')} />
      <CalloutBadge x={455} y={24} text={`e_cd = ${(ecd * 100).toFixed(0)}%`} tone="slate" highlighted={isActive(ctx, 'e_cd')} />
    </g>
  );
}

function SchematicAntennaElica(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const mode = val(params, arg, 'mode', 1);
  const C = val(params, arg, 'C_lambda', 1.0);
  const S = val(params, arg, 'S_lambda', 0.25);
  const N = Math.round(clamp(val(params, arg, 'N', 6), 2, 16));

  const isAxial = mode >= 1.5;
  const gx = 108;
  const cy = 152;
  const diamPx = clamp(28 + (C / Math.PI) * 150, 36, 128);
  const halfD = diamPx / 2;
  const pitchPx = clamp(14 + S * 72, 16, Math.min(46, 300 / N));
  const totalLen = N * pitchPx;
  const pitchAngleDeg = (Math.atan2(S, Math.max(C, 0.01)) * 180) / Math.PI;
  const uAnim = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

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
      <rect x={gx - 12} y={cy - halfD - 28} width={12} height={diamPx + 56} fill={`url(#${ctx.hatchId})`} />
      <line x1={gx} y1={cy - halfD - 28} x2={gx} y2={cy + halfD + 28} stroke="#0f172a" strokeWidth={2.4} />
      <line x1={gx} y1={cy} x2={gx + totalLen + 50} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {backPaths.map((d, idx) => (
        <path key={`b-${idx}`} d={d} fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeDasharray="3 2" />
      ))}
      {frontPaths.map((d, idx) => (
        <path key={`f-${idx}`} d={d} fill="none" stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round" />
      ))}

      {ctx.isAnimating && (
        <circle
          cx={gx + uAnim * totalLen}
          cy={cy - halfD * Math.cos(uAnim * N * 2 * Math.PI)}
          r={4.5}
          fill="#dc2626"
          stroke="#ffffff"
          strokeWidth={1.2}
        />
      )}

      <line x1={gx - 22} y1={cy - halfD} x2={gx} y2={cy - halfD} stroke="#dc2626" strokeWidth={2} />
      <FeedTerminals x={gx} y={cy - halfD} />

      <DimensionLine
        x1={gx + totalLen}
        y1={cy - halfD}
        x2={gx + totalLen}
        y2={cy + halfD}
        label={`D=${(C / Math.PI).toFixed(2)}λ`}
        offset={-38}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'C_lambda')}
      />
      <DimensionLine
        x1={gx}
        y1={cy + halfD + 4}
        x2={gx + pitchPx}
        y2={cy + halfD + 4}
        label={`S=${S.toFixed(2)}λ`}
        offset={-24}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'S_lambda')}
      />

      {isAxial ? (
        <g>
          <path
            d={`M ${gx + totalLen + 14} ${cy} Q ${gx + totalLen + 78} ${cy - 32} ${gx + totalLen + 125} ${cy} Q ${gx + totalLen + 78} ${cy + 32} ${gx + totalLen + 14} ${cy}`}
            fill="#0284c7"
            fillOpacity={0.14}
            stroke="#0284c7"
            strokeWidth={1.4}
          />
          <line x1={gx + totalLen + 10} y1={cy} x2={gx + totalLen + 122} y2={cy} stroke="#0284c7" strokeWidth={2.4} markerEnd={`url(#${ctx.mId}-ray)`} />
          <text x={gx + totalLen + 68} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">
            Modo Assiale
          </text>
        </g>
      ) : (
        <g>
          <line x1={gx + totalLen * 0.5} y1={cy - halfD - 6} x2={gx + totalLen * 0.5} y2={cy - halfD - 46} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-ray)`} />
          <line x1={gx + totalLen * 0.5} y1={cy + halfD + 6} x2={gx + totalLen * 0.5} y2={cy + halfD + 46} stroke="#0284c7" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-ray)`} />
          <text x={gx + totalLen * 0.5 + 10} y={cy - halfD - 28} fontSize={10} fontWeight={700} fill="#0284c7">
            Modo Normale
          </text>
        </g>
      )}

      <CalloutBadge x={24} y={22} text={`N=${N} spire | C=${C.toFixed(2)}λ`} tone="indigo" highlighted={isActive(ctx, ['N', 'C_lambda', 'mode'])} />
      <CalloutBadge x={435} y={22} text={`α = ${pitchAngleDeg.toFixed(1)}° | L=${(N * S).toFixed(2)}λ`} tone="slate" highlighted={isActive(ctx, 'S_lambda')} />
    </g>
  );
}

function SchematicYagiUda(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const Ndir = Math.round(clamp(val(params, arg, 'N_dir', 4), 1, 12));
  const dRefl = val(params, arg, 'd_refl', 0.25);
  const dDir = val(params, arg, 'd_dir', 0.3);
  const alphaDeg = val(params, arg, 'alpha_deg', -100);
  const alphaRad = (alphaDeg * Math.PI) / 180;

  const cy = 148;
  const reflX = 110;
  const reflSepPx = clamp(28 + dRefl * 95, 34, 85);
  const drvX = reflX + reflSepPx;
  const maxDirSpan = 260;
  const dirSepPx = Math.min(clamp(24 + dDir * 95, 28, 72), maxDirSpan / Math.max(Ndir, 1));
  const lastDirX = drvX + Ndir * dirSepPx;

  return (
    <g>
      <line x1={reflX - 16} y1={cy} x2={lastDirX + 20} y2={cy} stroke="#64748b" strokeWidth={4} strokeLinecap="round" />

      <line x1={reflX} y1={cy - 68} x2={reflX} y2={cy + 68} stroke="#475569" strokeWidth={3.4} strokeLinecap="round" />
      {ctx.isAnimating && (
        <circle cx={reflX} cy={cy} r={3 + 2.5 * Math.abs(Math.cos(ctx.phase - alphaRad))} fill="#64748b" />
      )}
      <text x={reflX} y={cy - 76} textAnchor="middle" fontSize={10} fontWeight={700} fill="#475569">Rifl.</text>

      <line x1={drvX} y1={cy - 56} x2={drvX} y2={cy + 56} stroke="#0f172a" strokeWidth={3.4} strokeLinecap="round" />
      <FeedTerminals x={drvX} y={cy} />
      <text x={drvX} y={cy - 64} textAnchor="middle" fontSize={10} fontWeight={700} fill="#dc2626">Attivo</text>

      {Array.from({ length: Ndir }).map((_, idx) => {
        const dx = drvX + (idx + 1) * dirSepPx;
        const halfH = clamp(46 - idx * 1.1, 32, 46);
        const cur = ctx.isAnimating ? Math.abs(Math.cos(ctx.phase + (idx + 1) * alphaRad)) : 0;
        return (
          <g key={idx}>
            <line x1={dx} y1={cy - halfH} x2={dx} y2={cy + halfH} stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round" />
            {ctx.isAnimating && <circle cx={dx} cy={cy} r={2.2 + 2.5 * cur} fill="#dc2626" />}
            {idx === 0 && (
              <text x={dx} y={cy - halfH - 8} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#334155">Dir.</text>
            )}
          </g>
        );
      })}

      <path
        d={`M ${lastDirX + 24} ${cy} Q ${lastDirX + 86} ${cy - 34} ${lastDirX + 132} ${cy} Q ${lastDirX + 86} ${cy + 34} ${lastDirX + 24} ${cy}`}
        fill="#0284c7"
        fillOpacity={0.14}
        stroke="#0284c7"
        strokeWidth={1.3}
      />
      <line x1={lastDirX + 22} y1={cy} x2={lastDirX + 128} y2={cy} stroke="#0284c7" strokeWidth={2.4} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={lastDirX + 76} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">Fascio End-Fire</text>

      <DimensionLine x1={reflX} y1={cy + 68} x2={drvX} y2={cy + 68} label={`d_refl=${dRefl.toFixed(2)}λ`} offset={-24} markerId={ctx.mId} highlighted={isActive(ctx, 'd_refl')} />
      <DimensionLine x1={drvX} y1={cy + 56} x2={drvX + dirSepPx} y2={cy + 56} label={`d_dir=${dDir.toFixed(2)}λ`} offset={-22} markerId={ctx.mId} highlighted={isActive(ctx, 'd_dir')} />

      <CalloutBadge x={24} y={24} text={`Yagi-Uda: 1 + 1 + ${Ndir} dir`} tone="indigo" highlighted={isActive(ctx, 'N_dir')} />
      <CalloutBadge x={445} y={24} text={`α = ${alphaDeg.toFixed(0)}°`} tone="slate" highlighted={isActive(ctx, 'alpha_deg')} />
    </g>
  );
}

function SchematicDigitalBeamforming(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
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

  const px = Math.cos(rad);
  const py = Math.sin(rad);
  const wfLen = 96;
  const fracShift = ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) * 0.36 : 0;

  return (
    <g>
      <line x1={cx} y1={42} x2={cx} y2={cy} stroke="#94a3b8" strokeWidth={1.1} strokeDasharray="4 3" />
      <line x1={startX - 18} y1={cy + 56} x2={startX + (N - 1) * step + 18} y2={cy + 56} stroke="#475569" strokeWidth={2} />
      <text x={cx} y={cy + 72} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#475569">
        DSP / Digital Beamformer (wₙ = aₙ e^(-jnβd sinθ₀))
      </text>

      {Array.from({ length: N }).map((_, idx) => {
        const ex = startX + idx * step;
        const a_n = hasTaper && N > 1 ? 0.54 - 0.46 * Math.cos((2 * Math.PI * idx) / (N - 1)) : 1.0;
        const boxH = 10 + a_n * 18;
        const phaseN = idx * 2 * Math.PI * d * Math.sin(rad);
        const dotR = ctx.isAnimating ? 2.5 + 1.8 * Math.abs(Math.cos(ctx.phase - phaseN)) : 3;
        return (
          <g key={idx}>
            <line x1={ex} y1={cy - 18} x2={ex} y2={cy + 14} stroke="#0f172a" strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={ex} cy={cy} r={dotR} fill="#dc2626" />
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

      {[0.25, 0.58, 0.9].map((baseFrac, idx) => {
        const frac = ((baseFrac + fracShift) % 0.95) + 0.1;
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

      <line x1={cx} y1={cy} x2={bx} y2={by} stroke="#0284c7" strokeWidth={2.6} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text
        x={bx + (theta0 >= 0 ? 10 : -10)}
        y={by - 4}
        textAnchor={theta0 >= 0 ? 'start' : 'end'}
        fontSize={10.5}
        fontWeight={700}
        fill={isActive(ctx, 'theta0_deg') ? '#4f46e5' : '#0284c7'}
      >
        θ₀ = {theta0.toFixed(0)}°
      </text>

      {N >= 2 && (
        <DimensionLine x1={startX} y1={cy - 18} x2={startX + step} y2={cy - 18} label={`d=${d.toFixed(2)}λ`} offset={22} markerId={ctx.mId} highlighted={isActive(ctx, 'd_lambda')} />
      )}

      <CalloutBadge x={24} y={24} text={`N = ${N} | d = ${d.toFixed(2)}λ`} tone="indigo" highlighted={isActive(ctx, ['N', 'd_lambda'])} />
      <CalloutBadge x={435} y={24} text={`Taper: ${hasTaper ? 'Hamming (aₙ)' : 'Uniforme (1.0)'}`} tone={hasTaper ? 'indigo' : 'slate'} highlighted={isActive(ctx, 'taper')} />
    </g>
  );
}

function SchematicRisMetasuperfici(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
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
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <line x1={cx} y1={42} x2={cx} y2={cy} stroke="#94a3b8" strokeWidth={1.1} strokeDasharray="4 3" />
      <rect x={startX - 10} y={cy + 8} width={totalW + 20} height={12} fill={`url(#${ctx.hatchId})`} />
      <line x1={startX - 10} y1={cy + 8} x2={startX + totalW + 10} y2={cy + 8} stroke="#0f172a" strokeWidth={2} />

      {Array.from({ length: visCells }).map((_, idx) => {
        const ux = startX + idx * cellW;
        const phaseFrac = (((idx * dPhiDeg) % 360) + 360) % 360 / 360;
        return (
          <rect
            key={idx}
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
        );
      })}

      <line
        x1={ix}
        y1={iy}
        x2={cx - Math.sin(tiRad) * 14}
        y2={cy + Math.cos(tiRad) * 14 - 16}
        stroke="#d97706"
        strokeWidth={isActive(ctx, 'theta_i_deg') ? 3.4 : 2.4}
        markerEnd={`url(#${ctx.mId}-e)`}
      />
      <text x={ix + (tiDeg >= 0 ? 8 : -8)} y={iy + 4} textAnchor={tiDeg >= 0 ? 'start' : 'end'} fontSize={10.5} fontWeight={700} fill="#b45309">
        Incidente θᵢ={tiDeg.toFixed(0)}°
      </text>

      <line
        x1={cx}
        y1={cy - 8}
        x2={rx}
        y2={ry}
        stroke="#0284c7"
        strokeWidth={isActive(ctx, 'theta_r_deg') ? 3.6 : 2.6}
        markerEnd={`url(#${ctx.mId}-ray)`}
      />
      {ctx.isAnimating && (
        <>
          <circle cx={ix + (cx - ix) * frac} cy={iy + (cy - 8 - iy) * frac} r={4} fill="#d97706" />
          <circle cx={cx + (rx - cx) * frac} cy={cy - 8 + (ry - (cy - 8)) * frac} r={4} fill="#0284c7" />
        </>
      )}
      <text x={rx + (trDeg >= 0 ? 8 : -8)} y={ry + 4} textAnchor={trDeg >= 0 ? 'start' : 'end'} fontSize={10.5} fontWeight={700} fill="#0284c7">
        Riflesso θᵣ={trDeg.toFixed(0)}°
      </text>

      <DimensionLine x1={startX} y1={cy + 24} x2={startX + cellW} y2={cy + 24} label={`p=${dx.toFixed(2)}λ`} offset={-22} markerId={ctx.mId} highlighted={isActive(ctx, 'dx_lambda')} />
      <CalloutBadge x={24} y={24} text={`RIS: ${Ncells} celle | p=${dx.toFixed(2)}λ`} tone="indigo" highlighted={isActive(ctx, ['N_cells', 'dx_lambda'])} />
      <CalloutBadge x={425} y={24} text={`ΔΦ = ${dPhiDeg.toFixed(1)}° / cella`} tone="amber" highlighted={isActive(ctx, ['theta_i_deg', 'theta_r_deg'])} />
    </g>
  );
}

function SchematicEquazioneRadarRcs(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const Pt = val(params, arg, 'Pt_kW', 50);
  const G = val(params, arg, 'G_dBi', 30);
  const f = val(params, arg, 'f_GHz', 10);
  const sigma = val(params, arg, 'sigma_m2', 5);

  const dishX = 86;
  const cy = 148;
  const targetX = 524;
  const targetR = clamp(16 + Math.log10(1 + sigma) * 14, 16, 44);
  const lambdaCm = (30 / Math.max(f, 0.1)).toFixed(1);
  const frac = ctx.isAnimating ? ctx.phase / (2 * Math.PI) : 0;

  return (
    <g>
      <path d={`M ${dishX - 18} ${cy - 48} Q ${dishX + 16} ${cy} ${dishX - 18} ${cy + 48}`} fill="none" stroke={isActive(ctx, 'G_dBi') ? '#4f46e5' : '#0f172a'} strokeWidth={isActive(ctx, 'G_dBi') ? 5 : 4} strokeLinecap="round" />
      <line x1={dishX - 2} y1={cy} x2={dishX + 28} y2={cy} stroke="#475569" strokeWidth={2} />
      <circle cx={dishX + 28} cy={cy} r={4.5} fill="#dc2626" />
      <text x={dishX + 6} y={cy + 66} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">Radar (TX/RX)</text>

      <line x1={dishX + 44} y1={cy - 18} x2={targetX - targetR - 14} y2={cy - 18} stroke="#0284c7" strokeWidth={2.4} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={(dishX + targetX) / 2} y={cy - 28} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">Onda incidente: Sᵢ = P_t G / (4πR²)</text>

      <line x1={targetX - targetR - 14} y1={cy + 18} x2={dishX + 44} y2={cy + 18} stroke="#d97706" strokeWidth={2} strokeDasharray="6 3" markerEnd={`url(#${ctx.mId}-e)`} />
      <text x={(dishX + targetX) / 2} y={cy + 36} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">Eco retrodiffuso: P_r = P_t G² λ² σ / ((4π)³ R⁴)</text>

      {ctx.isAnimating && (
        <>
          <circle cx={dishX + 44 + frac * (targetX - targetR - 58 - dishX)} cy={cy - 18} r={4.5} fill="#0284c7" />
          <circle cx={targetX - targetR - 14 - frac * (targetX - targetR - 58 - dishX)} cy={cy + 18} r={4.5} fill="#d97706" />
        </>
      )}

      <polygon
        points={`${targetX - targetR},${cy} ${targetX - targetR * 0.25},${cy - targetR * 0.72} ${targetX + targetR},${cy - targetR * 0.28} ${targetX + targetR * 0.65},${cy} ${targetX + targetR},${cy + targetR * 0.28} ${targetX - targetR * 0.25},${cy + targetR * 0.72}`}
        fill="#fef3c7"
        stroke={isActive(ctx, 'sigma_m2') ? '#4f46e5' : '#b45309'}
        strokeWidth={isActive(ctx, 'sigma_m2') ? 3.2 : 2.2}
      />
      <text x={targetX} y={cy + targetR + 22} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">σ = {sigma.toFixed(2)} m²</text>

      <DimensionLine x1={dishX + 28} y1={cy + 58} x2={targetX} y2={cy + 58} label="Distanza R [km]" offset={-24} markerId={ctx.mId} />
      <CalloutBadge x={24} y={24} text={`P_t=${Pt.toFixed(0)}kW | G=${G.toFixed(0)}dBi`} tone="indigo" highlighted={isActive(ctx, ['Pt_kW', 'G_dBi'])} />
      <CalloutBadge x={430} y={24} text={`f=${f.toFixed(1)}GHz (λ=${lambdaCm}cm)`} tone="slate" highlighted={isActive(ctx, 'f_GHz')} />
    </g>
  );
}

/* ============================================================================
 * HOVER ANGLE RAY OVERLAY
 * ========================================================================== */

function getSchematicRayOrigin(id: string): {
  ox: number;
  oy: number;
  zeroAxisDeg: number;
} | null {
  switch (id) {
    // Vertical axis antennas (theta=0° is +z upwards => -90° in SVG)
    case 'diagramma_e_intensita_radiazione':
      return { ox: 210, oy: 148, zeroAxisDeg: -90 };
    case 'antenna_corta':
      return { ox: 240, oy: 148, zeroAxisDeg: -90 };
    case 'dipolo_lunghezza_finita':
      return { ox: 250, oy: 148, zeroAxisDeg: -90 };
    case 'dipolo_mezzonda_monopolo_quarto':
      return { ox: 260, oy: 158, zeroAxisDeg: -90 };
    case 'dipolo_ripiegato':
      return { ox: 270, oy: 148, zeroAxisDeg: 0 };
    case 'schiera_due_elementi_moltiplicazione':
    case 'schiera_lineare_uniforme':
      return { ox: 290, oy: 162, zeroAxisDeg: 0 };
    case 'schiera_binomiale_tchebyscheff':
      return { ox: 300, oy: 128, zeroAxisDeg: 0 };
    case 'schelkunoff_fourier_schiere_2d':
    case 'spira_circolare':
      return { ox: 290, oy: 152, zeroAxisDeg: -90 };
    case 'digital_beamforming':
      return { ox: 310, oy: 190, zeroAxisDeg: -90 };
    case 'ris_metasuperfici':
      return { ox: 320, oy: 198, zeroAxisDeg: -90 };
    case 'teorema_equivalenza_huygens':
      return { ox: 250, oy: 148, zeroAxisDeg: -90 };
    case 'apertura_rettangolare':
      return { ox: 295, oy: 148, zeroAxisDeg: -90 };
    case 'patch_microstriscia_rettangolare':
      return { ox: 205, oy: 148, zeroAxisDeg: -90 };
    case 'polarizzazione_e_plf':
      return { ox: 230, oy: 148, zeroAxisDeg: 0 };
    case 'onda_piana_polarizzazione_ellisse':
      return { ox: 240, oy: 148, zeroAxisDeg: 0 };

    // Horizontal axis antennas (theta=0° is +x rightwards => 0° in SVG)
    case 'antenna_onda_progressiva_rombica':
      return { ox: 300, oy: 148, zeroAxisDeg: 0 };
    case 'antenna_a_tromba_guida':
      return { ox: 260, oy: 148, zeroAxisDeg: 0 };
    case 'riflettore_piano_angolare':
      return { ox: 165, oy: 148, zeroAxisDeg: 0 };
    case 'antenna_elica':
      return { ox: 220, oy: 152, zeroAxisDeg: 0 };
    case 'yagi_uda':
      return { ox: 230, oy: 148, zeroAxisDeg: 0 };

    default:
      return null;
  }
}

function renderHoverAngleRay(
  argId: string,
  hoveredAngleDeg: number | null,
  mId: string
) {
  if (hoveredAngleDeg === null || !Number.isFinite(hoveredAngleDeg)) {
    return null;
  }
  const origin = getSchematicRayOrigin(argId);
  if (!origin) return null;

  const { ox, oy, zeroAxisDeg } = origin;
  const svgAngleRad = ((zeroAxisDeg + hoveredAngleDeg) * Math.PI) / 180;
  const rayLen = 135;
  const ex = ox + rayLen * Math.cos(svgAngleRad);
  const ey = oy + rayLen * Math.sin(svgAngleRad);

  const labelX = clamp(ox + (rayLen - 24) * Math.cos(svgAngleRad), 42, VB_W - 68);
  const labelY = clamp(oy + (rayLen - 24) * Math.sin(svgAngleRad), 20, VB_H - 18);

  return (
    <g className="pointer-events-none select-none">
      <line
        x1={ox}
        y1={oy}
        x2={ex}
        y2={ey}
        stroke="#7c3aed"
        strokeWidth={2}
        strokeDasharray="6 3"
        markerEnd={`url(#${mId}-hover-ray)`}
      />
      <circle cx={ox} cy={oy} r={3.5} fill="#7c3aed" />
      <rect
        x={labelX - 30}
        y={labelY - 10}
        width={60}
        height={18}
        rx={4}
        fill="#7c3aed"
        fillOpacity={0.92}
      />
      <text
        x={labelX}
        y={labelY + 2.5}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight={700}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill="#ffffff"
      >
        θ={hoveredAngleDeg.toFixed(1)}°
      </text>
    </g>
  );
}

/* ============================================================================
 * MAIN COMPONENT
 * ========================================================================== */

export function AntennaSchematic({
  argomento,
  params,
  activeParamKey = null,
  hoveredAngleDeg = null,
  hasRealPhoto = false,
  isPhotoOpen = false,
  onTogglePhoto,
}: AntennaSchematicProps) {
  const uid = useId().replace(/:/g, '');
  const mId = `cad-${uid}`;
  const gridId = `grid-${uid}`;
  const hatchId = `hatch-${uid}`;

  const [isAnimating, setIsAnimating] = useState(false);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!isAnimating) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      setPhase((prev) => (prev + dt * 2.6) % (2 * Math.PI));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAnimating]);

  const ctx: SchematicCtx = {
    mId,
    hatchId,
    activeParamKey,
    phase,
    isAnimating,
  };

  const renderScene = () => {
    switch (argomento.id) {
      // Module 0
      case 'maxwell_mezzi_onda_piana':
        return SchematicMaxwellOndaPiana(argomento, params, ctx);
      case 'condizioni_contorno_riflessione':
        return SchematicCondizioniContorno(argomento, params, ctx);
      case 'teorema_poynting_energia':
        return SchematicPoynting(argomento, params, ctx);
      case 'dipolo_hertziano_campi':
        return SchematicDipoloHertziano(argomento, params, ctx);
      case 'onda_piana_polarizzazione_ellisse':
        return SchematicPolarizzazioneEllisse(argomento, params, ctx);

      // Module 1
      case 'regioni_di_campo':
        return SchematicRegioniCampo(argomento, params, ctx);
      case 'diagramma_e_intensita_radiazione':
        return SchematicDiagrammaRadiazione(argomento, params, ctx);
      case 'direttivita_guadagno_efficienza':
        return SchematicDirettivita(argomento, params, ctx);
      case 'polarizzazione_e_plf':
        return SchematicPolarizzazione(argomento, params, ctx);
      case 'impedenza_e_adattamento':
        return SchematicImpedenza(argomento, params, ctx);
      case 'lunghezza_area_efficace_antenna_factor':
        return SchematicAreaEfficace(argomento, params, ctx);
      case 'equazione_di_friis':
        return SchematicFriis(argomento, params, ctx);
      case 'temperatura_rumore_antenna':
        return SchematicTemperaturaRumore(argomento, params, ctx);

      // Module 2
      case 'antenna_corta':
        return SchematicAntennaCorta(argomento, params, ctx);
      case 'dipolo_lunghezza_finita':
        return SchematicDipoloFinito(argomento, params, ctx);
      case 'dipolo_mezzonda_monopolo_quarto':
        return SchematicMezzondaMonopolo(argomento, params, ctx);
      case 'impedenza_ingresso_dipolo':
        return SchematicImpedenzaDipolo(argomento, params, ctx);
      case 'dipolo_ripiegato':
        return SchematicDipoloRipiegato(argomento, params, ctx);
      case 'antenna_onda_progressiva_rombica':
        return SchematicRombica(argomento, params, ctx);
      case 'schiera_due_elementi_moltiplicazione':
        return SchematicSchieraDue(argomento, params, ctx);
      case 'schiera_lineare_uniforme':
        return SchematicSchieraLineare(argomento, params, ctx);
      case 'schiera_binomiale_tchebyscheff':
        return SchematicSchieraTchebyscheff(argomento, params, ctx);
      case 'schelkunoff_fourier_schiere_2d':
        return SchematicSchiera2D(argomento, params, ctx);

      // Module 3
      case 'teorema_equivalenza_huygens':
        return SchematicHuygens(argomento, params, ctx);
      case 'apertura_rettangolare':
        return SchematicAperturaRettangolare(argomento, params, ctx);
      case 'antenna_a_tromba_guida':
        return SchematicTromba(argomento, params, ctx);
      case 'riflettore_piano_angolare':
        return SchematicRiflettoreAngolare(argomento, params, ctx);
      case 'riflettore_parabolico':
        return SchematicParabolico(argomento, params, ctx);
      case 'patch_microstriscia_rettangolare':
        return SchematicPatch(argomento, params, ctx);

      // Module 4
      case 'propagazione_troposferica_raggio_equivalente':
        return SchematicTroposferica(argomento, params, ctx);
      case 'diffrazione_ellissoidi_fresnel':
        return SchematicFresnel(argomento, params, ctx);
      case 'riflessione_suolo_modello_due_raggi':
        return SchematicDueRaggi(argomento, params, ctx);
      case 'multipath_path_loss_urbano':
        return SchematicMultipathUrbano(argomento, params, ctx);

      // Module 1/2/5 extra topics
      case 'spira_circolare':
        return SchematicSpiraCircolare(argomento, params, ctx);
      case 'antenna_elica':
        return SchematicAntennaElica(argomento, params, ctx);
      case 'yagi_uda':
        return SchematicYagiUda(argomento, params, ctx);
      case 'digital_beamforming':
        return SchematicDigitalBeamforming(argomento, params, ctx);
      case 'ris_metasuperfici':
        return SchematicRisMetasuperfici(argomento, params, ctx);
      case 'equazione_radar_rcs':
        return SchematicEquazioneRadarRcs(argomento, params, ctx);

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
        <div className="flex flex-wrap items-center gap-2">
          {hasRealPhoto && onTogglePhoto && (
            <button
              type="button"
              onClick={onTogglePhoto}
              aria-expanded={isPhotoOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                isPhotoOpen
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                  : 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              {isPhotoOpen ? 'Nascondi foto' : 'Vedi nella realtà'}
              {isPhotoOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsAnimating((prev) => !prev)}
            aria-pressed={isAnimating}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              isAnimating
                ? 'border-indigo-400 bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {isAnimating ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Animazione Onda / Corrente
          </button>
          <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
            Geometria reattiva ai parametri
          </span>
        </div>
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
            <marker id={`${mId}-active-start`} viewBox="0 0 10 10" refX={1} refY={5} markerWidth={7} markerHeight={7} orient="auto">
              <path d="M 9 1 L 1 5 L 9 9 z" fill="#4f46e5" />
            </marker>
            <marker id={`${mId}-active-end`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#4f46e5" />
            </marker>
            <marker id={`${mId}-ray`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#0284c7" />
            </marker>
            <marker id={`${mId}-hover-ray`} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="#7c3aed" />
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
          {renderHoverAngleRay(argomento.id, hoveredAngleDeg, mId)}
        </svg>
      </div>
    </section>
  );
}
