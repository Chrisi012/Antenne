import type { Argomento } from '../../types/antenna';
import {
  CalloutBadge,
  DimensionLine,
  FeedTerminals,
  VB_H,
  VB_W,
  clamp,
  isActive,
  val,
  type SchematicCtx,
} from './cadPrimitives';

export function SchematicMaxwellOndaPiana(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const fMHz = val(params, arg, 'f_MHz', 100);
  const epsR = Math.max(1, val(params, arg, 'eps_r', 4.0));
  const sigma = Math.max(0, val(params, arg, 'sigma', 0.02));
  const muR = Math.max(1, val(params, arg, 'mu_r', 1.0));

  const omega = 2 * Math.PI * fMHz * 1e6;
  const eps0 = 8.8541878e-12;
  const mu0 = 4 * Math.PI * 1e-7;
  const tanD = sigma / Math.max(omega * eps0 * epsR, 1e-18);
  const root = Math.sqrt(1 + tanD * tanD);
  const alpha = omega * Math.sqrt(((mu0 * muR * eps0 * epsR) / 2) * (root - 1));

  const x0 = 96;
  const xEnd = 560;
  const cy = 152;
  const span = xEnd - x0;
  const amp = 56;
  const cycles = clamp(2.2 + Math.sqrt(epsR) * 0.45 + Math.log10(1 + fMHz / 100) * 1.2, 2.2, 6.0);
  const attScale = clamp(alpha * 0.9, 0, 2.6);
  const phaseShift = ctx.isAnimating ? ctx.phase : 0;

  const wavePts: string[] = [];
  const envTop: string[] = [];
  const envBot: string[] = [];
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const px = x0 + u * span;
    const env = amp * Math.exp(-attScale * u);
    const eVal = env * Math.cos(2 * Math.PI * cycles * u - phaseShift);
    wavePts.push(`${px.toFixed(1)},${(cy - eVal).toFixed(1)}`);
    envTop.push(`${px.toFixed(1)},${(cy - env).toFixed(1)}`);
    envBot.push(`${px.toFixed(1)},${(cy + env).toFixed(1)}`);
  }

  return (
    <g>
      {/* Lossy dielectric slab */}
      <rect
        x={x0}
        y={64}
        width={span}
        height={176}
        rx={6}
        fill="#eef2ff"
        fillOpacity={clamp(0.18 + Math.min(tanD, 2) * 0.2, 0.18, 0.55)}
        stroke="#94a3b8"
        strokeWidth={1.2}
      />

      {/* Propagation axis +z */}
      <line x1={x0 - 20} y1={cy} x2={xEnd + 24} y2={cy} stroke="#475569" strokeWidth={1.2} strokeDasharray="4 3" />
      <text x={xEnd + 28} y={cy + 4} fontSize={10.5} fontWeight={700} fill="#334155">z</text>

      {/* Right-hand triad E, H, k */}
      <line x1={52} y1={cy} x2={52} y2={cy - 44} stroke="#dc2626" strokeWidth={2.2} markerEnd={`url(#${ctx.mId}-e)`} />
      <text x={42} y={cy - 48} fontSize={10.5} fontWeight={700} fill="#dc2626">E</text>
      <line x1={52} y1={cy} x2={78} y2={cy + 26} stroke="#059669" strokeWidth={2} markerEnd={`url(#${ctx.mId}-h)`} />
      <text x={80} y={cy + 34} fontSize={10.5} fontWeight={700} fill="#059669">H</text>
      <line x1={52} y1={cy} x2={88} y2={cy} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={72} y={cy - 8} fontSize={10} fontWeight={700} fill="#0284c7">k̂</text>

      {/* Exponential envelope */}
      <polyline points={envTop.join(' ')} fill="none" stroke="#d97706" strokeWidth={1.3} strokeDasharray="4 3" />
      <polyline points={envBot.join(' ')} fill="none" stroke="#d97706" strokeWidth={1.3} strokeDasharray="4 3" />

      {/* Propagating E-field wave */}
      <polyline points={wavePts.join(' ')} fill="none" stroke="#4f46e5" strokeWidth={2.4} />

      <DimensionLine
        x1={x0}
        y1={240}
        x2={x0 + span / cycles}
        y2={240}
        label="λ_m"
        offset={-18}
        markerId={ctx.mId}
        highlighted={isActive(ctx, ['f_MHz', 'eps_r', 'mu_r'])}
      />

      <CalloutBadge
        x={24}
        y={22}
        text={`εr=${epsR.toFixed(1)} | μr=${muR.toFixed(1)} | σ=${sigma.toFixed(2)} S/m`}
        tone="indigo"
        highlighted={isActive(ctx, ['eps_r', 'mu_r', 'sigma'])}
      />
      <CalloutBadge
        x={410}
        y={22}
        text={`f=${fMHz.toFixed(0)}MHz | tanδ=${tanD < 0.01 && tanD > 0 ? tanD.toExponential(1) : tanD.toFixed(3)}`}
        tone={tanD > 0.1 ? 'amber' : 'slate'}
        highlighted={isActive(ctx, ['f_MHz', 'sigma'])}
      />
    </g>
  );
}

export function SchematicCondizioniContorno(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const er1 = Math.max(1, val(params, arg, 'eps_r1', 1));
  const er2 = Math.max(1, val(params, arg, 'eps_r2', 9));
  const pec = val(params, arg, 'pec_mode', 0) >= 0.5;
  const fGHz = val(params, arg, 'f_GHz', 3.0);

  const eta0 = 120 * Math.PI;
  const eta1 = eta0 / Math.sqrt(er1);
  const eta2 = eta0 / Math.sqrt(er2);
  const gamma = pec ? -1 : (eta2 - eta1) / (eta2 + eta1);
  const tau = 1 + gamma;

  const midX = 320;
  const cy = 152;
  const phaseShift = ctx.isAnimating ? ctx.phase : 0;

  // Standing wave in medium 1 (x: 60..midX) and transmitted wave in medium 2 (midX..580)
  const pts1: string[] = [];
  const pts2: string[] = [];
  const k1 = 3.2 * Math.sqrt(er1);
  const k2 = 3.2 * Math.sqrt(er2);
  for (let i = 0; i <= 70; i++) {
    const u = i / 70; // 0..1
    const px = 60 + u * (midX - 60);
    const zNorm = u - 1; // -1..0
    const reE = Math.cos(2 * Math.PI * k1 * zNorm - phaseShift) + gamma * Math.cos(-2 * Math.PI * k1 * zNorm - phaseShift);
    pts1.push(`${px.toFixed(1)},${(cy - 34 * reE).toFixed(1)}`);
  }
  for (let i = 0; i <= 70; i++) {
    const u = i / 70; // 0..1
    const px = midX + u * (580 - midX);
    const trE = pec ? 0 : tau * Math.cos(2 * Math.PI * k2 * u - phaseShift);
    pts2.push(`${px.toFixed(1)},${(cy - 34 * trE).toFixed(1)}`);
  }

  return (
    <g>
      {/* Medium 1 & Medium 2 */}
      <rect x={40} y={56} width={midX - 40} height={192} fill="#f8fafc" />
      <rect
        x={midX}
        y={56}
        width={VB_W - midX - 40}
        height={192}
        fill={pec ? `url(#${ctx.hatchId})` : '#e0f2fe'}
        fillOpacity={pec ? 0.9 : 0.55}
      />
      {/* Boundary z=0 */}
      <line x1={midX} y1={56} x2={midX} y2={248} stroke="#0f172a" strokeWidth={3} />
      <text x={midX} y={264} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0f172a">
        Interfaccia z = 0 (E_tan, H_tan continui)
      </text>

      {/* Axis */}
      <line x1={50} y1={cy} x2={590} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {/* Incident / Reflected arrows */}
      <line x1={95} y1={84} x2={245} y2={84} stroke="#0284c7" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <text x={170} y={76} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0284c7">Incidente (1)</text>

      {Math.abs(gamma) > 0.02 && (
        <>
          <line x1={245} y1={222} x2={95} y2={222} stroke="#d97706" strokeWidth={2} strokeDasharray="5 3" markerEnd={`url(#${ctx.mId}-e)`} />
          <text x={170} y={238} textAnchor="middle" fontSize={10} fontWeight={700} fill="#b45309">
            Riflessa (Γ={gamma.toFixed(2)})
          </text>
        </>
      )}

      {!pec && (
        <>
          <line x1={380} y1={84} x2={530} y2={84} stroke="#059669" strokeWidth={2} markerEnd={`url(#${ctx.mId}-h)`} />
          <text x={455} y={76} textAnchor="middle" fontSize={10} fontWeight={700} fill="#059669">
            Trasmessa (τ={tau.toFixed(2)})
          </text>
        </>
      )}

      {/* Waves */}
      <polyline points={pts1.join(' ')} fill="none" stroke="#4f46e5" strokeWidth={2.2} />
      <polyline points={pts2.join(' ')} fill="none" stroke={pec ? '#64748b' : '#059669'} strokeWidth={2.2} />

      <CalloutBadge
        x={24}
        y={20}
        text={`Mezzo 1: εr₁=${er1.toFixed(1)} (η₁=${eta1.toFixed(0)}Ω)`}
        tone="indigo"
        highlighted={isActive(ctx, 'eps_r1')}
      />
      <CalloutBadge
        x={380}
        y={20}
        text={pec ? `PEC (Γ=-1) | f=${fGHz.toFixed(1)}GHz` : `Mezzo 2: εr₂=${er2.toFixed(1)} (η₂=${eta2.toFixed(0)}Ω)`}
        tone={pec ? 'amber' : 'slate'}
        highlighted={isActive(ctx, ['eps_r2', 'pec_mode', 'f_GHz'])}
      />
    </g>
  );
}

export function SchematicPoynting(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const e0 = val(params, arg, 'E_0', 20);
  const epsR = Math.max(1, val(params, arg, 'eps_r', 2.2));
  const tanD = Math.max(0, val(params, arg, 'tan_d', 0.1));
  const fGHz = val(params, arg, 'f_GHz', 1.0);

  const eta0 = 120 * Math.PI;
  const eps0 = 8.8541878e-12;
  const mu0 = 4 * Math.PI * 1e-7;
  const omega = 2 * Math.PI * fGHz * 1e9;
  const root = Math.sqrt(1 + tanD * tanD);
  const alpha = omega * Math.sqrt(((mu0 * eps0 * epsR) / 2) * (root - 1));

  const x0 = 96;
  const xEnd = 550;
  const cy = 148;
  const span = xEnd - x0;
  const attScale = clamp(alpha * 0.15, 0, 2.5);
  const offset = ctx.isAnimating ? (ctx.phase / (2 * Math.PI)) : 0;

  return (
    <g>
      {/* Dissipative volume V */}
      <rect
        x={x0}
        y={70}
        width={span}
        height={156}
        rx={8}
        fill="#fef3c7"
        fillOpacity={clamp(0.15 + tanD * 0.25, 0.15, 0.55)}
        stroke="#d97706"
        strokeWidth={1.6}
        strokeDasharray="6 3"
      />
      <text x={(x0 + xEnd) / 2} y={88} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#92400e">
        Volume dissipativo V: P_d = ½ σ |E|²
      </text>

      {/* Decaying Poynting flux arrows */}
      {[0, 0.25, 0.5, 0.75].map((baseFrac, idx) => {
        const frac = (baseFrac + offset * 0.25) % 1;
        const px = x0 + 18 + frac * (span - 68);
        const decay = Math.exp(-2 * attScale * frac);
        const arrowLen = clamp(24 + 44 * decay, 18, 72);
        return (
          <g key={idx} opacity={0.35 + 0.65 * decay}>
            <line
              x1={px}
              y1={cy}
              x2={px + arrowLen}
              y2={cy}
              stroke="#0284c7"
              strokeWidth={1.5 + 2.5 * decay}
              markerEnd={`url(#${ctx.mId}-ray)`}
            />
            <line
              x1={px}
              y1={cy + 30 * decay}
              x2={px}
              y2={cy - 30 * decay}
              stroke="#dc2626"
              strokeWidth={1.6}
              markerEnd={`url(#${ctx.mId}-e)`}
            />
          </g>
        );
      })}

      {/* Exponential S(z) curve */}
      <path
        d={Array.from({ length: 45 })
          .map((_, i) => {
            const u = i / 44;
            const px = x0 + u * span;
            const py = 216 - 88 * Math.exp(-2 * attScale * u);
            return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
          })
          .join(' ')}
        fill="none"
        stroke="#4f46e5"
        strokeWidth={2.2}
      />

      <DimensionLine
        x1={x0}
        y1={226}
        x2={xEnd}
        y2={226}
        label="Profondità z = 1 m"
        offset={-22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, ['f_GHz', 'tan_d'])}
      />

      <CalloutBadge
        x={24}
        y={22}
        text={`E₀=${e0.toFixed(0)}V/m | εr=${epsR.toFixed(1)}`}
        tone="indigo"
        highlighted={isActive(ctx, ['E_0', 'eps_r'])}
      />
      <CalloutBadge
        x={395}
        y={22}
        text={`tanδ=${tanD.toFixed(2)} | η₀/√εr=${(eta0 / Math.sqrt(epsR)).toFixed(0)}Ω`}
        tone="amber"
        highlighted={isActive(ctx, ['tan_d', 'f_GHz'])}
      />
    </g>
  );
}

export function SchematicDipoloHertziano(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const rLam = val(params, arg, 'r_lambda', 0.16);
  const thetaDeg = val(params, arg, 'theta_deg', 90);
  const dlLam = val(params, arg, 'dl_lambda', 0.05);
  const i0 = val(params, arg, 'I_0', 1.0);

  const cx = 190;
  const cy = 148;
  const rBoundPx = 62; // r = lambda / (2*pi) ~= 0.159 lambda
  const rObsPx = clamp((rLam / 0.15915) * rBoundPx, 22, 230);
  const dipH = clamp(24 + dlLam * 360, 26, 62);
  const thRad = (thetaDeg * Math.PI) / 180;
  const ox = cx + rObsPx * Math.sin(thRad);
  const oy = cy - rObsPx * Math.cos(thRad);
  const pulse = ctx.isAnimating ? 0.5 + 0.5 * Math.cos(ctx.phase) : 1;

  return (
    <g>
      {/* Far-field TEM zone */}
      <rect x={30} y={24} width={VB_W - 60} height={VB_H - 48} rx={8} fill="#ecfeff" fillOpacity={0.45} />

      {/* Reactive boundary circle r = lambda / (2*pi) */}
      <circle
        cx={cx}
        cy={cy}
        r={rBoundPx}
        fill="#fef3c7"
        fillOpacity={0.65}
        stroke="#d97706"
        strokeWidth={1.8}
        strokeDasharray="5 3"
      />
      <text x={cx} y={cy + rBoundPx + 15} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#92400e">
        Confine r = λ/(2π) ≈ 0.159λ
      </text>

      {/* Animated outgoing wavefront ripple */}
      {ctx.isAnimating && (
        <circle
          cx={cx}
          cy={cy}
          r={20 + ((ctx.phase / (2 * Math.PI)) * 180)}
          fill="none"
          stroke="#0284c7"
          strokeWidth={1.5}
          strokeOpacity={1 - ctx.phase / (2 * Math.PI)}
        />
      )}

      {/* Axes */}
      <line x1={cx} y1={32} x2={cx} y2={250} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />
      <line x1={60} y1={cy} x2={580} y2={cy} stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 3" />

      {/* Hertzian dipole */}
      <line
        x1={cx}
        y1={cy - dipH / 2}
        x2={cx}
        y2={cy + dipH / 2}
        stroke="#0f172a"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy - (dipH / 2) * pulse}
        x2={cx}
        y2={cy + (dipH / 2) * pulse}
        stroke="#dc2626"
        strokeWidth={2.5}
      />
      <FeedTerminals x={cx} y={cy} />

      {/* Observation ray & probe point */}
      <line x1={cx} y1={cy} x2={ox} y2={oy} stroke="#4f46e5" strokeWidth={2} markerEnd={`url(#${ctx.mId}-ray)`} />
      <circle cx={ox} cy={oy} r={5.5} fill="#4f46e5" stroke="#ffffff" strokeWidth={1.5} />
      <text x={ox + 9} y={oy - 6} fontSize={10} fontWeight={700} fill="#3730a3">
        P({rLam.toFixed(2)}λ, {thetaDeg.toFixed(0)}°)
      </text>

      <DimensionLine
        x1={cx}
        y1={cy - dipH / 2}
        x2={cx}
        y2={cy + dipH / 2}
        label={`dl=${dlLam.toFixed(2)}λ`}
        offset={52}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'dl_lambda')}
      />
      <DimensionLine
        x1={cx}
        y1={cy}
        x2={ox}
        y2={oy}
        label={`r=${rLam.toFixed(2)}λ`}
        offset={-22}
        markerId={ctx.mId}
        highlighted={isActive(ctx, ['r_lambda', 'theta_deg'])}
      />

      <CalloutBadge
        x={435}
        y={24}
        text={rLam < 0.14 ? 'Zona Reattiva (1/r³)' : rLam <= 0.25 ? 'Zona Transizione' : 'Campo Lontano TEM'}
        tone={rLam < 0.14 ? 'amber' : 'indigo'}
        highlighted={isActive(ctx, 'r_lambda')}
      />
      <CalloutBadge
        x={435}
        y={52}
        text={`I₀=${i0.toFixed(1)}A | θ=${thetaDeg.toFixed(0)}°`}
        tone="slate"
        highlighted={isActive(ctx, ['I_0', 'theta_deg'])}
      />
    </g>
  );
}

export function SchematicPolarizzazioneEllisse(
  arg: Argomento,
  params: Record<string, number>,
  ctx: SchematicCtx
) {
  const ex0 = val(params, arg, 'E_x0', 1.0);
  const ey0 = val(params, arg, 'E_y0', 1.0);
  const dpDeg = val(params, arg, 'delta_phi_deg', -90);
  const dp = (dpDeg * Math.PI) / 180;

  const cx = 240;
  const cy = 148;
  const scale = 50;
  const rx = ex0 * scale;
  const ry = ey0 * scale;

  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * 2 * Math.PI;
    pts.push(`${(cx + rx * Math.cos(t)).toFixed(1)},${(cy - ry * Math.cos(t + dp)).toFixed(1)}`);
  }

  const wt = ctx.isAnimating ? ctx.phase : 0;
  const tipX = cx + rx * Math.cos(wt);
  const tipY = cy - ry * Math.cos(wt + dp);

  const sinDp = Math.sin(dp);
  const sense =
    Math.abs(sinDp) < 0.04 || rx < 2 || ry < 2
      ? 'Lineare'
      : sinDp < 0
        ? Math.abs(ex0 - ey0) < 0.05 && Math.abs(Math.abs(dpDeg) - 90) < 5
          ? 'Circolare RHCP'
          : 'Ellittica RHCP'
        : Math.abs(ex0 - ey0) < 0.05 && Math.abs(Math.abs(dpDeg) - 90) < 5
          ? 'Circolare LHCP'
          : 'Ellittica LHCP';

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

      {/* Rotating E(t) vector */}
      <line
        x1={cx}
        y1={cy}
        x2={tipX}
        y2={tipY}
        stroke="#dc2626"
        strokeWidth={2.3}
        markerEnd={`url(#${ctx.mId}-e)`}
      />
      <circle cx={tipX} cy={tipY} r={4} fill="#dc2626" />

      <DimensionLine
        x1={cx - rx}
        y1={cy + ry + 4}
        x2={cx + rx}
        y2={cy + ry + 4}
        label={`2E_x0=${(2 * ex0).toFixed(1)}`}
        offset={-20}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'E_x0')}
      />
      <DimensionLine
        x1={cx + rx + 4}
        y1={cy - ry}
        x2={cx + rx + 4}
        y2={cy + ry}
        label={`2E_y0=${(2 * ey0).toFixed(1)}`}
        offset={-24}
        markerId={ctx.mId}
        highlighted={isActive(ctx, 'E_y0')}
      />

      <CalloutBadge
        x={430}
        y={28}
        text={sense}
        tone="indigo"
        highlighted={isActive(ctx, 'delta_phi_deg')}
      />
      <CalloutBadge
        x={430}
        y={56}
        text={`Δφ = ${dpDeg.toFixed(0)}°`}
        tone="slate"
        highlighted={isActive(ctx, 'delta_phi_deg')}
      />
      <CalloutBadge
        x={430}
        y={84}
        text="Onda uscente (+z)"
        tone="amber"
      />
    </g>
  );
}

