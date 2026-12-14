import type { Argomento } from '../types/antenna';
import { evaluateCartesian, evaluatePolar } from './mathEval';
import { evaluateSphericalPattern3D } from './pattern3d';

export interface LiveMetricItem {
  label: string;
  value: string;
  subtext?: string;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
}

function pval(
  params: Record<string, number>,
  arg: Argomento,
  key: string,
  fallback: number
): number {
  if (typeof params[key] === 'number' && Number.isFinite(params[key])) {
    return params[key];
  }
  const found = arg.parametri?.find((p) => p.nome === key);
  return found ? found.default : fallback;
}

function fmtEng(v: number, unit: string): string {
  if (!Number.isFinite(v)) return `∞ ${unit}`.trim();
  const abs = Math.abs(v);
  if (abs === 0) return `0 ${unit}`.trim();
  if (abs >= 1e6) return `${(v / 1e6).toFixed(2)} M${unit}`.trim();
  if (abs >= 1e3) return `${(v / 1e3).toFixed(2)} k${unit}`.trim();
  if (abs >= 1) return `${v.toFixed(2)} ${unit}`.trim();
  if (abs >= 1e-3) return `${(v * 1e3).toFixed(2)} m${unit}`.trim();
  if (abs >= 1e-6) return `${(v * 1e6).toFixed(2)} µ${unit}`.trim();
  return `${v.toExponential(2)} ${unit}`.trim();
}

interface PolarCutStats {
  hpbwDeg: number | null;
  fnbwDeg: number | null;
  sllDb: number | null;
  isOmni: boolean;
}

function computePolarCutStats(
  thetaDeg: number[],
  rLinear: number[],
  rDb: number[]
): PolarCutStats {
  const nRaw = rLinear.length;
  if (nRaw < 8) {
    return { hpbwDeg: null, fnbwDeg: null, sllDb: null, isOmni: false };
  }

  // Drop duplicate endpoint if 0° and 360° coincide
  const closesLoop = Math.abs((thetaDeg[nRaw - 1] - thetaDeg[0]) - 360) < 2.0;
  const n = closesLoop ? nRaw - 1 : nRaw;
  const stepDeg = 360 / n;

  let maxLin = 0;
  let iMax = 0;
  let minLin = Infinity;
  for (let i = 0; i < n; i++) {
    if (rLinear[i] > maxLin) {
      maxLin = rLinear[i];
      iMax = i;
    }
    if (rLinear[i] < minLin) {
      minLin = rLinear[i];
    }
  }

  if (maxLin <= 1e-12) {
    return { hpbwDeg: null, fnbwDeg: null, sllDb: null, isOmni: false };
  }

  // Omnidirectional check (variation < 0.5 dB across entire cut)
  if (minLin / maxLin > 0.94) {
    return { hpbwDeg: null, fnbwDeg: null, sllDb: null, isOmni: true };
  }

  const wrap = (idx: number) => ((idx % n) + n) % n;

  // Check mirror symmetry across 0°/180° line (r(theta) == r(-theta))
  let symmetric = true;
  const halfN = Math.floor(n / 2);
  for (let k = 1; k < halfN; k++) {
    if (Math.abs(rLinear[k] - rLinear[n - k]) > 0.015 * maxLin) {
      symmetric = false;
      break;
    }
  }

  // If symmetric and peak was picked on the mirror half (> 180°), fold to [0, halfN]
  const peakIdx = symmetric && iMax > halfN ? n - iMax : iMax;

  // 1. HPBW (-3.0103 dB crossing)
  const targetDb = -3.0103;
  let fwdHalf: number | null = null;
  for (let step = 1; step <= halfN; step++) {
    const prev = rDb[wrap(peakIdx + step - 1)];
    const curr = rDb[wrap(peakIdx + step)];
    if (curr <= targetDb) {
      const frac =
        Math.abs(curr - prev) > 1e-9 ? (targetDb - prev) / (curr - prev) : 1;
      fwdHalf = (step - 1 + Math.max(0, Math.min(1, frac))) * stepDeg;
      break;
    }
  }

  let bwdHalf: number | null = null;
  for (let step = 1; step <= halfN; step++) {
    const prev = rDb[wrap(peakIdx - step + 1)];
    const curr = rDb[wrap(peakIdx - step)];
    if (curr <= targetDb) {
      const frac =
        Math.abs(curr - prev) > 1e-9 ? (targetDb - prev) / (curr - prev) : 1;
      bwdHalf = (step - 1 + Math.max(0, Math.min(1, frac))) * stepDeg;
      break;
    }
  }

  const hpbwDeg =
    fwdHalf !== null && bwdHalf !== null ? fwdHalf + bwdHalf : null;

  // 2. Main-lobe valley boundaries & FNBW
  let fwdNullSteps: number | null = null;
  let fwdValleySteps = halfN;
  for (let step = 1; step <= halfN; step++) {
    const curr = rLinear[wrap(peakIdx + step)];
    const next = rLinear[wrap(peakIdx + step + 1)];
    if (curr <= 0.02 * maxLin) {
      fwdNullSteps = step;
      fwdValleySteps = step;
      break;
    }
    if (next > curr + 1e-7 * maxLin && curr < 0.7 * maxLin) {
      fwdValleySteps = step;
      if (rDb[wrap(peakIdx + step)] <= -18) {
        fwdNullSteps = step;
      }
      break;
    }
  }

  let bwdNullSteps: number | null = null;
  let bwdValleySteps = halfN;
  for (let step = 1; step <= halfN; step++) {
    const curr = rLinear[wrap(peakIdx - step)];
    const next = rLinear[wrap(peakIdx - step - 1)];
    if (curr <= 0.02 * maxLin) {
      bwdNullSteps = step;
      bwdValleySteps = step;
      break;
    }
    if (next > curr + 1e-7 * maxLin && curr < 0.7 * maxLin) {
      bwdValleySteps = step;
      if (rDb[wrap(peakIdx - step)] <= -18) {
        bwdNullSteps = step;
      }
      break;
    }
  }

  const fnbwDeg =
    fwdNullSteps !== null && bwdNullSteps !== null
      ? (fwdNullSteps + bwdNullSteps) * stepDeg
      : null;

  // 3. First Sidelobe Level (SLL) outside main-lobe valleys
  const inMainLobe = (idx: number): boolean => {
    let diff = idx - peakIdx;
    if (diff > halfN) diff -= n;
    if (diff < -halfN) diff += n;
    return diff >= -bwdValleySteps && diff <= fwdValleySteps;
  };

  let maxSideDb = -Infinity;
  const searchStart = 0;
  const searchEnd = symmetric ? halfN : n - 1;

  for (let i = searchStart; i <= searchEnd; i++) {
    if (inMainLobe(i)) continue;
    const prev = rLinear[wrap(i - 1)];
    const curr = rLinear[i];
    const next = rLinear[wrap(i + 1)];
    if (curr >= prev && curr >= next && curr > 1e-4 * maxLin) {
      if (rDb[i] > maxSideDb) {
        maxSideDb = rDb[i];
      }
    }
  }

  const sllDb = Number.isFinite(maxSideDb) ? maxSideDb : null;
  return { hpbwDeg, fnbwDeg, sllDb, isOmni: false };
}

function computePolarMetrics(
  argomento: Argomento,
  params: Record<string, number>
): LiveMetricItem[] {
  const cutH = evaluatePolar(argomento, params);
  const cutE = argomento.funzione_js_piano_e
    ? evaluatePolar(argomento, params, argomento.funzione_js_piano_e)
    : null;

  const statsH = computePolarCutStats(cutH.thetaDeg, cutH.rLinear, cutH.rDb);
  const statsE = cutE
    ? computePolarCutStats(cutE.thetaDeg, cutE.rLinear, cutE.rDb)
    : null;

  // Numerical 3D directivity integration: D0 = 4*pi / integral(Fn(theta,phi)*sin(theta) dtheta dphi)
  const pat3D = evaluateSphericalPattern3D(argomento, params, 48, 60);
  const nTheta = pat3D.r.length;
  const nPhi = nTheta > 0 ? pat3D.r[0].length : 0;
  const isPowerQuantity =
    argomento.id.includes('intensita') ||
    argomento.formula_latex.includes('\\Phi') ||
    argomento.formula_latex.includes('sin^2');

  let d0 = 1;
  if (nTheta >= 2 && nPhi >= 2) {
    const dTheta = Math.PI / (nTheta - 1);
    const phiCount = nPhi - 1;
    let omegaA = 0;

    for (let i = 0; i < nTheta; i++) {
      const th = i * dTheta;
      const sinTh = Math.sin(th);
      let rowSum = 0;
      for (let j = 0; j < phiCount; j++) {
        const val = pat3D.r[i][j];
        rowSum += isPowerQuantity ? val : val * val;
      }
      const phiAvg = rowSum / phiCount;
      const weight = i === 0 || i === nTheta - 1 ? 0.5 : 1.0;
      omegaA += weight * phiAvg * sinTh * dTheta;
    }
    omegaA *= 2 * Math.PI;
    d0 = (4 * Math.PI) / Math.max(omegaA, 1e-6);
  }

  const d0Dbi = 10 * Math.log10(Math.max(d0, 1e-6));
  const ecd =
    typeof params.e_cd === 'number' && Number.isFinite(params.e_cd)
      ? params.e_cd
      : null;
  const gainDbi = ecd !== null ? 10 * Math.log10(Math.max(d0 * ecd, 1e-6)) : null;

  const hpbwText = statsH.isOmni
    ? 'Omni (360°)'
    : statsH.hpbwDeg !== null
      ? `${statsH.hpbwDeg.toFixed(1)}°`
      : 'N/D';
  const hpbwSub =
    statsE && statsE.hpbwDeg !== null
      ? `Piano E: ${statsE.hpbwDeg.toFixed(1)}°`
      : statsE?.isOmni
        ? 'Piano E: Omni'
        : 'Larghezza a -3 dB';

  const fnbwText =
    statsH.fnbwDeg !== null ? `${statsH.fnbwDeg.toFixed(1)}°` : 'N/D';
  const fnbwSub =
    statsE && statsE.fnbwDeg !== null
      ? `Piano E: ${statsE.fnbwDeg.toFixed(1)}°`
      : 'Tra i primi nulli';

  let sllText = 'Nessuno';
  let sllTone: LiveMetricItem['tone'] = 'emerald';
  if (statsH.sllDb !== null) {
    sllText = `${statsH.sllDb.toFixed(1)} dB`;
    if (statsH.sllDb > -0.3) {
      sllText = `${statsH.sllDb.toFixed(1)} dB (Grating)`;
      sllTone = 'rose';
    } else if (statsH.sllDb > -10) {
      sllTone = 'amber';
    } else {
      sllTone = 'emerald';
    }
  }

  return [
    {
      label: 'Direttività stimata D₀',
      value: `${d0.toFixed(2)} (${d0Dbi.toFixed(2)} dBi)`,
      subtext:
        gainDbi !== null
          ? `Guadagno G = ${gainDbi.toFixed(2)} dBi (e_cd=${(ecd! * 100).toFixed(0)}%)`
          : 'Integrazione numerica 3D',
      tone: 'indigo',
    },
    {
      label: 'HPBW (-3 dB)',
      value: hpbwText,
      subtext: hpbwSub,
      tone: 'slate',
    },
    {
      label: 'FNBW (primi nulli)',
      value: fnbwText,
      subtext: fnbwSub,
      tone: 'slate',
    },
    {
      label: 'SLL (1° lobo laterale)',
      value: sllText,
      subtext:
        statsE?.sllDb !== null && statsE?.sllDb !== undefined
          ? `Piano E: ${statsE.sllDb.toFixed(1)} dB`
          : 'Rispetto al lobo principale',
      tone: sllTone,
    },
  ];
}

function polarizationMetrics(
  ex0: number,
  ey0: number,
  deltaPhiRad: number
): {
  arText: string;
  arSub: string;
  sense: string;
  senseTone: LiveMetricItem['tone'];
  tiltDeg: number;
} {
  const normSq = ex0 * ex0 + ey0 * ey0;
  if (normSq < 1e-12) {
    return {
      arText: 'N/D',
      arSub: 'Campo nullo',
      sense: 'Campo nullo',
      senseTone: 'slate',
      tiltDeg: 0,
    };
  }
  const cos2g = (ex0 * ex0 - ey0 * ey0) / normSq;
  const sin2g = (2 * ex0 * ey0) / normSq;
  const sin2eps = Math.max(-1, Math.min(1, sin2g * Math.sin(deltaPhiRad)));
  const eps = 0.5 * Math.asin(sin2eps);
  const tanEps = Math.abs(Math.tan(eps));

  const isLinear = tanEps < 0.02;
  const isCircular = Math.abs(tanEps - 1) < 0.03;

  const arLin = isLinear ? Infinity : 1 / tanEps;
  const arDb = isLinear ? Infinity : 20 * Math.log10(arLin);

  const tiltRad = 0.5 * Math.atan2(sin2g * Math.cos(deltaPhiRad), cos2g);
  const tiltDeg = (tiltRad * 180) / Math.PI;

  let sense = 'Lineare';
  let senseTone: LiveMetricItem['tone'] = 'slate';
  if (!isLinear) {
    if (sin2eps < 0) {
      sense = isCircular ? 'Circolare RHCP' : 'Ellittica RHCP';
      senseTone = 'indigo';
    } else {
      sense = isCircular ? 'Circolare LHCP' : 'Ellittica LHCP';
      senseTone = 'emerald';
    }
  }

  return {
    arText: isLinear ? '∞ dB (Lineare)' : `${arDb.toFixed(2)} dB`,
    arSub: isLinear ? 'AR lineare → ∞' : `AR lineare = ${arLin.toFixed(2)}:1`,
    sense,
    senseTone,
    tiltDeg,
  };
}

function evalDipoleImpedance(l: number, aLambda: number): { ra: number; xa: number } {
  const kl = 2 * Math.PI * Math.max(l, 0.05);
  const si = (u: number) => {
    let s = 0;
    const n = 40;
    const dt = u / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * dt;
      s += (t < 1e-8 ? 1 : Math.sin(t) / t) * dt;
    }
    return s;
  };
  const cin = (u: number) => {
    let s = 0;
    const n = 40;
    const dt = u / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * dt;
      s += (t < 1e-8 ? 0 : (1 - Math.cos(t)) / t) * dt;
    }
    return s;
  };
  const s2 = Math.pow(Math.sin(kl / 2), 2);
  const denom = Math.max(s2, 0.08);
  const rr =
    60 *
    (cin(kl) +
      0.5 * Math.sin(kl) * (si(2 * kl) - 2 * si(kl)) +
      0.5 * Math.cos(kl) * (2 * cin(kl) - cin(2 * kl)));
  const argA = (4 * Math.PI * aLambda * aLambda) / Math.max(l, 0.05);
  const logTerm = 2 * Math.log(Math.max(l / (2 * aLambda), 1.1));
  const xm =
    30 *
    (2 * si(kl) +
      Math.cos(kl) * (2 * si(kl) - si(2 * kl)) -
      Math.sin(kl) * (logTerm - 2 * cin(kl) + cin(2 * kl) + cin(argA)));
  return { ra: rr / denom, xa: xm / denom };
}

function matchingStatus(vswr: number): {
  label: string;
  tone: LiveMetricItem['tone'];
} {
  if (vswr <= 1.25) return { label: 'Ottimo (VSWR ≤ 1.25)', tone: 'emerald' };
  if (vswr <= 2.0) return { label: 'Accettabile (RL < -10 dB)', tone: 'indigo' };
  if (vswr <= 3.5) return { label: 'Disadattato (RL > -10 dB)', tone: 'amber' };
  return { label: 'Critico (Forte riflessione)', tone: 'rose' };
}

export function computeLiveMetrics(
  argomento: Argomento,
  params: Record<string, number>
): LiveMetricItem[] {
  if (argomento.tipo_grafico === 'polare_2d') {
    return computePolarMetrics(argomento, params);
  }

  const eps0 = 8.8541878e-12;
  const mu0 = 4 * Math.PI * 1e-7;
  const eta0 = 120 * Math.PI;

  switch (argomento.id) {
    case 'maxwell_mezzi_onda_piana': {
      const fMHz = pval(params, argomento, 'f_MHz', 100);
      const epsR = Math.max(1, pval(params, argomento, 'eps_r', 4));
      const sigma = Math.max(0, pval(params, argomento, 'sigma', 0.02));
      const muR = Math.max(1, pval(params, argomento, 'mu_r', 1));
      const omega = 2 * Math.PI * fMHz * 1e6;
      const eps = eps0 * epsR;
      const mu = mu0 * muR;
      const tanD = sigma / Math.max(omega * eps, 1e-18);
      const root = Math.sqrt(1 + tanD * tanD);
      const alpha = omega * Math.sqrt(((mu * eps) / 2) * (root - 1));
      const beta = omega * Math.sqrt(((mu * eps) / 2) * (root + 1));
      const etaMag =
        (eta0 * Math.sqrt(muR / epsR)) / Math.pow(1 + tanD * tanD, 0.25);
      const etaDeg = ((0.5 * Math.atan(tanD)) * 180) / Math.PI;
      const regime =
        tanD < 0.05
          ? 'Dielettrico basse perdite'
          : tanD > 10
            ? 'Buon conduttore'
            : 'Mezzo quasi-conduttore';
      const regimeTone: LiveMetricItem['tone'] =
        tanD < 0.05 ? 'emerald' : tanD > 10 ? 'rose' : 'amber';
      const deltaText = alpha > 1e-6 ? fmtEng(1 / alpha, 'm') : '∞ m';

      return [
        {
          label: 'Tangente di perdita tan δ',
          value: tanD < 1e-3 && tanD > 0 ? tanD.toExponential(2) : tanD.toFixed(4),
          subtext: `σ = ${sigma.toFixed(2)} S/m`,
          tone: 'indigo',
        },
        {
          label: 'Regime del mezzo',
          value: regime,
          subtext:
            tanD < 0.05
              ? 'tan δ ≪ 1 (propagazione)'
              : tanD > 10
                ? 'tan δ ≫ 1 (effetto pelle)'
                : '0.05 ≤ tan δ ≤ 10',
          tone: regimeTone,
        },
        {
          label: 'Impedenza intrinseca η',
          value: `${etaMag.toFixed(1)} Ω ∠ ${etaDeg.toFixed(1)}°`,
          subtext: `vₚ = ${((omega / Math.max(beta, 1e-9)) / 1e8).toFixed(2)}×10⁸ m/s`,
          tone: 'slate',
        },
        {
          label: 'Profondità δ = 1/α',
          value: deltaText,
          subtext: `α = ${alpha.toFixed(3)} Np/m`,
          tone: 'slate',
        },
      ];
    }

    case 'condizioni_contorno_riflessione': {
      const er1 = Math.max(1, pval(params, argomento, 'eps_r1', 1));
      const er2 = Math.max(1, pval(params, argomento, 'eps_r2', 9));
      const pec = pval(params, argomento, 'pec_mode', 0) >= 0.5;
      const eta1 = eta0 / Math.sqrt(er1);
      const eta2 = eta0 / Math.sqrt(er2);
      const gamma = pec ? -1 : (eta2 - eta1) / (eta2 + eta1);
      const gammaAbs = Math.abs(gamma);
      const vswr = gammaAbs >= 0.999 ? Infinity : (1 + gammaAbs) / (1 - gammaAbs);
      const rlDb =
        gammaAbs <= 1e-6 ? -Infinity : -20 * Math.log10(gammaAbs);
      const match = matchingStatus(vswr);
      const tPow = (1 - gammaAbs * gammaAbs) * 100;

      return [
        {
          label: 'Riflessione |Γ|',
          value: `${gammaAbs.toFixed(3)} (Γ=${gamma.toFixed(2)})`,
          subtext: `τ = ${(1 + gamma).toFixed(2)} | T = ${tPow.toFixed(1)}%`,
          tone: 'indigo',
        },
        {
          label: 'VSWR (ROS)',
          value: Number.isFinite(vswr) ? vswr.toFixed(2) : '∞',
          subtext: `η₁=${eta1.toFixed(0)} Ω → η₂=${pec ? '0' : eta2.toFixed(0)} Ω`,
          tone: 'slate',
        },
        {
          label: 'Return Loss (RL)',
          value: Number.isFinite(rlDb) ? `${rlDb.toFixed(2)} dB` : '∞ dB',
          subtext: 'Attenuazione onda riflessa',
          tone: 'slate',
        },
        {
          label: 'Stato adattamento',
          value: match.label,
          subtext: pec ? 'Cortocircuito ideale (E_tan=0)' : 'Interfaccia dielettrica',
          tone: match.tone,
        },
      ];
    }

    case 'teorema_poynting_energia': {
      const e0 = pval(params, argomento, 'E_0', 20);
      const epsR = Math.max(1, pval(params, argomento, 'eps_r', 2.2));
      const tanD = Math.max(0, pval(params, argomento, 'tan_d', 0.1));
      const fGHz = pval(params, argomento, 'f_GHz', 1.0);
      const omega = 2 * Math.PI * fGHz * 1e9;
      const root = Math.sqrt(1 + tanD * tanD);
      const etaMag = (eta0 / Math.sqrt(epsR)) * Math.pow(root, -0.5);
      const thetaEta = 0.5 * Math.atan(tanD);
      const alpha = omega * Math.sqrt(((mu0 * eps0 * epsR) / 2) * (root - 1));
      const s0 = ((e0 * e0) / (2 * etaMag)) * Math.cos(thetaEta);
      const penPow = alpha > 1e-6 ? fmtEng(1 / (2 * alpha), 'm') : '∞ m';

      return [
        {
          label: 'Poynting S(z=0)',
          value: `${s0.toFixed(3)} W/m²`,
          subtext: `cos(θ_η) = ${Math.cos(thetaEta).toFixed(3)}`,
          tone: 'indigo',
        },
        {
          label: 'Impedenza |η|',
          value: `${etaMag.toFixed(1)} Ω`,
          subtext: `Sfasamento E–H: ${((thetaEta * 180) / Math.PI).toFixed(1)}°`,
          tone: 'slate',
        },
        {
          label: 'Attenuazione α',
          value: `${alpha.toFixed(2)} Np/m`,
          subtext: `${(alpha * 8.686).toFixed(2)} dB/m`,
          tone: alpha > 5 ? 'rose' : alpha > 0.5 ? 'amber' : 'emerald',
        },
        {
          label: 'Profondità potenza 1/(2α)',
          value: penPow,
          subtext: 'Dimezzamento a 1/e di S_av',
          tone: 'slate',
        },
      ];
    }

    case 'dipolo_hertziano_campi': {
      const rLam = Math.max(0.01, pval(params, argomento, 'r_lambda', 0.16));
      const thetaDeg = pval(params, argomento, 'theta_deg', 90);
      const kr = 2 * Math.PI * rLam;
      const zw =
        (eta0 * Math.hypot(1 - 1 / (kr * kr), -1 / kr)) /
        Math.hypot(1, -1 / kr);
      const thRad = (thetaDeg * Math.PI) / 180;
      const eThetaMag = Math.hypot(1 - 1 / (kr * kr), -1 / kr) * Math.sin(thRad);
      const eRadMag = Math.hypot(1 / (kr * kr), 1 / kr) * 2 * Math.cos(thRad);
      const eFarMag = Math.max(1e-9, Math.sin(thRad));
      const nearOverFar = Math.hypot(eThetaMag, eRadMag) / eFarMag;
      const regime =
        rLam < 0.14
          ? 'Campo Vicino Reattivo'
          : rLam <= 0.25
            ? 'Confine r ≈ λ/2π'
            : 'Campo Lontano TEM';
      const tone: LiveMetricItem['tone'] =
        rLam < 0.14 ? 'amber' : rLam <= 0.25 ? 'indigo' : 'emerald';

      return [
        {
          label: 'Impedenza d’onda |Z_w(r)|',
          value: `${zw.toFixed(1)} Ω`,
          subtext: `η₀ = 377.0 Ω (kr = ${kr.toFixed(2)})`,
          tone: 'indigo',
        },
        {
          label: 'Rapporto Vicino / Lontano',
          value: `${nearOverFar.toFixed(2)}×`,
          subtext: `Termine 1/(kr) = ${(1 / kr).toFixed(2)}`,
          tone: 'slate',
        },
        {
          label: 'Regime del campo',
          value: regime,
          subtext: `r/λ = ${rLam.toFixed(2)} (confine 0.159λ)`,
          tone,
        },
        {
          label: 'Componente radiale |E_r/E_θ|',
          value: `${(eRadMag / Math.max(eThetaMag, 1e-6)).toFixed(2)}`,
          subtext: `Direzione θ = ${thetaDeg.toFixed(0)}°`,
          tone: 'slate',
        },
      ];
    }

    case 'onda_piana_polarizzazione_ellisse': {
      const ex0 = pval(params, argomento, 'E_x0', 1);
      const ey0 = pval(params, argomento, 'E_y0', 1);
      const dpDeg = pval(params, argomento, 'delta_phi_deg', -90);
      const pol = polarizationMetrics(ex0, ey0, (dpDeg * Math.PI) / 180);
      return [
        {
          label: 'Axial Ratio (AR)',
          value: pol.arText,
          subtext: pol.arSub,
          tone: 'indigo',
        },
        {
          label: 'Verso di polarizzazione',
          value: pol.sense,
          subtext: `Δφ = ${dpDeg.toFixed(0)}° (IEEE)`,
          tone: pol.senseTone,
        },
        {
          label: 'Angolo di tilt τ',
          value: `${pol.tiltDeg.toFixed(1)}°`,
          subtext: 'Inclinazione asse maggiore',
          tone: 'slate',
        },
        {
          label: 'Ampiezza picco |E|',
          value: `${Math.hypot(ex0, ey0).toFixed(2)} V/m`,
          subtext: `E_x0=${ex0.toFixed(1)}, E_y0=${ey0.toFixed(1)} V/m`,
          tone: 'slate',
        },
      ];
    }

    case 'polarizzazione_e_plf': {
      const ex0 = pval(params, argomento, 'E_x0', 1);
      const ey0 = pval(params, argomento, 'E_y0', 0);
      const phi = pval(params, argomento, 'phi', 1.57);
      const pol = polarizationMetrics(ex0, ey0, phi);
      const res = evaluateCartesian(argomento, params);
      const vals = res.y.filter((v): v is number => v !== null);
      const maxPlf = vals.length ? Math.max(...vals) : 1;
      const minPlf = vals.length ? Math.min(...vals) : 0;
      return [
        {
          label: 'Axial Ratio (AR)',
          value: pol.arText,
          subtext: pol.arSub,
          tone: 'indigo',
        },
        {
          label: 'Stato & Verso',
          value: pol.sense,
          subtext: `Tilt τ = ${pol.tiltDeg.toFixed(1)}°`,
          tone: pol.senseTone,
        },
        {
          label: 'PLF massimo',
          value: `${(maxPlf * 100).toFixed(1)}%`,
          subtext: `${(10 * Math.log10(Math.max(maxPlf, 1e-4))).toFixed(2)} dB`,
          tone: 'emerald',
        },
        {
          label: 'PLF minimo',
          value: `${(minPlf * 100).toFixed(1)}%`,
          subtext: 'Disadattamento ortogonale',
          tone: minPlf < 0.1 ? 'amber' : 'slate',
        },
      ];
    }

    case 'impedenza_e_adattamento': {
      const xa = pval(params, argomento, 'X_A', 0);
      const z0 = pval(params, argomento, 'Z_0', 50);
      const ra = pval(params, argomento, 'R_A_op', 73);
      const ecd = pval(params, argomento, 'e_cd', 0.95);
      const gamma = Math.hypot(ra - z0, xa) / Math.max(1e-9, Math.hypot(ra + z0, xa));
      const vswr = gamma >= 0.999 ? Infinity : (1 + gamma) / (1 - gamma);
      const rlDb = gamma <= 1e-6 ? -Infinity : -20 * Math.log10(gamma);
      const match = matchingStatus(vswr);
      const effTot = ecd * (1 - gamma * gamma);

      return [
        {
          label: 'Riflessione |Γ|',
          value: gamma.toFixed(3),
          subtext: `Z_A = ${ra.toFixed(0)}${xa >= 0 ? '+' : ''}${xa.toFixed(0)}j Ω`,
          tone: 'indigo',
        },
        {
          label: 'VSWR (ROS)',
          value: Number.isFinite(vswr) ? vswr.toFixed(2) : '∞',
          subtext: `Linea Z₀ = ${z0.toFixed(0)} Ω`,
          tone: 'slate',
        },
        {
          label: 'Return Loss (RL)',
          value: Number.isFinite(rlDb) ? `${rlDb.toFixed(2)} dB` : '∞ dB',
          subtext: `Efficienza tot = ${(effTot * 100).toFixed(1)}%`,
          tone: 'slate',
        },
        {
          label: 'Stato adattamento',
          value: match.label,
          subtext: `Potenza trasmessa ${((1 - gamma * gamma) * 100).toFixed(1)}%`,
          tone: match.tone,
        },
      ];
    }

    case 'impedenza_ingresso_dipolo': {
      const aLam = pval(params, argomento, 'a_lambda', 0.005);
      const z0 = pval(params, argomento, 'Z_0', 50);
      const lOp = pval(params, argomento, 'l_op', 0.5);
      const { ra, xa } = evalDipoleImpedance(lOp, aLam);
      const gamma = Math.hypot(ra - z0, xa) / Math.max(1e-9, Math.hypot(ra + z0, xa));
      const vswr = gamma >= 0.999 ? Infinity : (1 + gamma) / (1 - gamma);
      const rlDb = gamma <= 1e-6 ? -Infinity : -20 * Math.log10(gamma);
      const match = matchingStatus(vswr);

      return [
        {
          label: `Z_in (l=${lOp.toFixed(2)}λ)`,
          value: `${ra.toFixed(1)} ${xa >= 0 ? '+' : '-'} j${Math.abs(xa).toFixed(1)} Ω`,
          subtext: `a/λ = ${aLam.toFixed(3)}`,
          tone: 'indigo',
        },
        {
          label: 'Riflessione |Γ| / VSWR',
          value: `${gamma.toFixed(3)} / ${Number.isFinite(vswr) ? vswr.toFixed(2) : '∞'}`,
          subtext: `Su linea Z₀ = ${z0.toFixed(0)} Ω`,
          tone: 'slate',
        },
        {
          label: 'Return Loss (RL)',
          value: Number.isFinite(rlDb) ? `${rlDb.toFixed(2)} dB` : '∞ dB',
          subtext: 'Accoppiamento d’ingresso',
          tone: 'slate',
        },
        {
          label: 'Stato adattamento',
          value: match.label,
          subtext: Math.abs(xa) < 10 ? 'Prossimo alla risonanza' : 'Compensare reattanza X_in',
          tone: match.tone,
        },
      ];
    }

    case 'equazione_di_friis': {
      const wt1 = pval(params, argomento, 'W_T1', 1);
      const lam = pval(params, argomento, 'lambda', 0.15);
      const g1 = pval(params, argomento, 'G_1', 10);
      const g2 = pval(params, argomento, 'G_2', 10);
      const rOp = pval(params, argomento, 'r_op', 100);
      const wr2 = wt1 * Math.pow(lam / (4 * Math.PI * rOp), 2) * g1 * g2;
      const prDbm = 10 * Math.log10(Math.max(wr2 * 1000, 1e-18));
      const fspl = 20 * Math.log10((4 * Math.PI * rOp) / lam);
      const eirpDbm = 10 * Math.log10(wt1 * g1 * 1000);
      const freqMHz = 300 / lam;

      return [
        {
          label: `Potenza ricevuta P_r(${rOp}m)`,
          value: `${prDbm.toFixed(2)} dBm`,
          subtext: fmtEng(wr2, 'W'),
          tone: prDbm > -70 ? 'emerald' : prDbm > -95 ? 'amber' : 'rose',
        },
        {
          label: 'Free-Space Path Loss',
          value: `${fspl.toFixed(1)} dB`,
          subtext: `r = ${rOp.toFixed(0)} m`,
          tone: 'indigo',
        },
        {
          label: 'EIRP Tx',
          value: `${eirpDbm.toFixed(1)} dBm`,
          subtext: `G₁=${(10 * Math.log10(g1)).toFixed(1)} dBi, G₂=${(10 * Math.log10(g2)).toFixed(1)} dBi`,
          tone: 'slate',
        },
        {
          label: 'Frequenza operativa',
          value: freqMHz >= 1000 ? `${(freqMHz / 1000).toFixed(2)} GHz` : `${freqMHz.toFixed(0)} MHz`,
          subtext: `λ = ${lam.toFixed(2)} m`,
          tone: 'slate',
        },
      ];
    }

    case 'equazione_radar_rcs': {
      const ptKw = pval(params, argomento, 'Pt_kW', 50);
      const gDbi = pval(params, argomento, 'G_dBi', 30);
      const fGhz = pval(params, argomento, 'f_GHz', 10);
      const sigma = pval(params, argomento, 'sigma_m2', 5);
      const ptW = ptKw * 1000;
      const g = Math.pow(10, gDbi / 10);
      const lam = 0.3 / Math.max(fGhz, 0.01);
      const rTestM = 50000;
      const pr50 =
        (ptW * g * g * lam * lam * sigma) /
        (Math.pow(4 * Math.PI, 3) * Math.pow(rTestM, 4));
      const pr50Dbm = 10 * Math.log10(Math.max(pr50 * 1000, 1e-30));
      const pMinW = 1e-14; // -110 dBm receiver sensitivity
      const rMaxKm =
        Math.pow(
          (ptW * g * g * lam * lam * sigma) / (Math.pow(4 * Math.PI, 3) * pMinW),
          0.25
        ) / 1000;
      const rcsDb = 10 * Math.log10(Math.max(sigma, 1e-6));

      return [
        {
          label: 'Eco ricevuto P_r(50 km)',
          value: `${pr50Dbm.toFixed(1)} dBm`,
          subtext: 'Decadimento 1/R⁴',
          tone: pr50Dbm > -110 ? 'emerald' : 'rose',
        },
        {
          label: 'Portata max (S = -110 dBm)',
          value: `${rMaxKm.toFixed(1)} km`,
          subtext: `P_t = ${ptKw.toFixed(0)} kW, G = ${gDbi.toFixed(0)} dBi`,
          tone: 'indigo',
        },
        {
          label: 'RCS bersaglio',
          value: `${sigma.toFixed(2)} m² (${rcsDb.toFixed(1)} dBsm)`,
          subtext: 'Sezione equivalente radar',
          tone: 'slate',
        },
        {
          label: 'Lunghezza d’onda λ',
          value: `${(lam * 100).toFixed(2)} cm`,
          subtext: `f = ${fGhz.toFixed(1)} GHz`,
          tone: 'slate',
        },
      ];
    }

    case 'regioni_di_campo': {
      const d = pval(params, argomento, 'd', 1.0);
      const lam = pval(params, argomento, 'lambda', 0.1);
      const rObs = pval(params, argomento, 'r_obs', 20);
      const r1 = 0.62 * Math.sqrt(Math.pow(d, 3) / lam);
      const r2 = (2 * d * d) / lam;
      const errDeg = (((2 * Math.PI) / lam) * d * d / (16 * rObs)) * (180 / Math.PI);
      const region =
        rObs < r1
          ? 'Campo Vicino Reattivo'
          : rObs < r2
            ? 'Fresnel (Vicino Radiativo)'
            : 'Fraunhofer (Campo Lontano)';
      const tone: LiveMetricItem['tone'] =
        rObs >= r2 ? 'emerald' : rObs >= r1 ? 'indigo' : 'amber';

      return [
        {
          label: 'Confine Reattivo R₁',
          value: `${r1.toFixed(2)} m`,
          subtext: '0.62√(d³/λ)',
          tone: 'slate',
        },
        {
          label: 'Confine Fraunhofer R₂',
          value: `${r2.toFixed(2)} m`,
          subtext: '2d²/λ (Δφ < 22.5°)',
          tone: 'indigo',
        },
        {
          label: `Regime a r = ${rObs.toFixed(1)} m`,
          value: region,
          subtext: `Errore fase = ${errDeg.toFixed(1)}°`,
          tone,
        },
        {
          label: 'Apertura elettrica d/λ',
          value: `${(d / lam).toFixed(1)} λ`,
          subtext: `f = ${(300 / lam).toFixed(0)} MHz`,
          tone: 'slate',
        },
      ];
    }

    case 'direttivita_guadagno_efficienza': {
      const th2 = pval(params, argomento, 'theta_2', 0.23);
      const eta = pval(params, argomento, 'eta', 1.0);
      const th1 = pval(params, argomento, 'theta_1_op', 0.25);
      const d = (4 * Math.PI) / Math.max(th1 * th2, 1e-4);
      const g = eta * d;
      const dDbi = 10 * Math.log10(d);
      const gDbi = 10 * Math.log10(Math.max(g, 1e-6));
      return [
        {
          label: 'Direttività stimata D₀',
          value: `${d.toFixed(1)} (${dDbi.toFixed(2)} dBi)`,
          subtext: '4π / (θ₁·θ₂)',
          tone: 'indigo',
        },
        {
          label: 'Guadagno reale G',
          value: `${g.toFixed(1)} (${gDbi.toFixed(2)} dBi)`,
          subtext: `Efficienza η = ${(eta * 100).toFixed(0)}%`,
          tone: eta >= 0.7 ? 'emerald' : 'amber',
        },
        {
          label: 'HPBW piano 1 / piano 2',
          value: `${((th1 * 180) / Math.PI).toFixed(1)}° × ${((th2 * 180) / Math.PI).toFixed(1)}°`,
          subtext: 'Angoli a -3 dB',
          tone: 'slate',
        },
        {
          label: 'Angolo solido Ω_A',
          value: `${(th1 * th2).toFixed(3)} sr`,
          subtext: `${((th1 * th2 * 100) / (4 * Math.PI)).toFixed(2)}% della sfera`,
          tone: 'slate',
        },
      ];
    }

    case 'lunghezza_area_efficace_antenna_factor': {
      const g = pval(params, argomento, 'G', 1.65);
      const zl = pval(params, argomento, 'Z_L', 50);
      const fOp = pval(params, argomento, 'f_op', 100);
      const lam = 300 / fOp;
      const ae = (lam * lam * g) / (4 * Math.PI);
      const afLin = ((fOp * 1e6) / 3e8) * Math.sqrt((4 * Math.PI * eta0) / (zl * g));
      const afDb = 20 * Math.log10(afLin);
      const leff = (lam / Math.PI) * Math.sqrt((g * zl) / (eta0 / Math.PI));

      return [
        {
          label: `Antenna Factor (${fOp} MHz)`,
          value: `${afDb.toFixed(2)} dB/m`,
          subtext: `${afLin.toFixed(2)} m⁻¹`,
          tone: 'indigo',
        },
        {
          label: 'Area efficace A_eff',
          value: `${ae.toFixed(3)} m²`,
          subtext: `(λ²/4π)·G con λ=${lam.toFixed(2)} m`,
          tone: 'slate',
        },
        {
          label: 'Lunghezza efficace l_eff',
          value: `${leff.toFixed(3)} m`,
          subtext: `Z_L = ${zl.toFixed(0)} Ω`,
          tone: 'slate',
        },
        {
          label: 'Guadagno G',
          value: `${g.toFixed(2)} (${(10 * Math.log10(g)).toFixed(2)} dBi)`,
          subtext: 'Adattato in polarizzazione',
          tone: 'emerald',
        },
      ];
    }

    case 'temperatura_rumore_antenna': {
      const ta = pval(params, argomento, 'T_A', 48);
      const eta = pval(params, argomento, 'eta', 1.0);
      const t0 = pval(params, argomento, 'T_0', 300);
      const alpha = pval(params, argomento, 'alpha', 0.015);
      const lOp = pval(params, argomento, 'L_op', 20);
      const tAeff = ta * eta + t0 * (1 - eta);
      const att = Math.exp(-2 * alpha * lOp);
      const tRx = tAeff * att + t0 * (1 - att);
      const nfLineDb = 10 * Math.log10(1 / Math.max(att * eta, 1e-6));

      return [
        {
          label: 'T_A efficace (post-antenna)',
          value: `${tAeff.toFixed(1)} K`,
          subtext: `T_A=${ta.toFixed(0)} K, η=${(eta * 100).toFixed(0)}%`,
          tone: 'slate',
        },
        {
          label: `T_a al ricevitore (L=${lOp}m)`,
          value: `${tRx.toFixed(1)} K`,
          subtext: `Linea α=${alpha.toFixed(3)} Np/m`,
          tone: tRx < 150 ? 'emerald' : 'amber',
        },
        {
          label: 'Perdita totale catena',
          value: `${nfLineDb.toFixed(2)} dB`,
          subtext: `Attenuazione linea ${(2 * alpha * lOp * 4.343).toFixed(2)} dB`,
          tone: 'indigo',
        },
        {
          label: 'Densità rumore k·T_a',
          value: `${(10 * Math.log10(1.38e-23 * tRx * 1000)).toFixed(1)} dBm/Hz`,
          subtext: `T₀ = ${t0.toFixed(0)} K`,
          tone: 'slate',
        },
      ];
    }

    case 'riflettore_parabolico': {
      const n = pval(params, argomento, 'n', 2);
      const sigma = pval(params, argomento, 'sigma_lambda', 0);
      const dLam = pval(params, argomento, 'D_lambda', 12);
      const fD = pval(params, argomento, 'f_D', 0.45);
      const etaIll = pval(params, argomento, 'eta_ill', 0.9);
      const theta0 = 2 * Math.atan(1 / (4 * fD));
      const steps = 30;
      const dt = theta0 / steps;
      let integral = 0;
      for (let i = 0; i < steps; i++) {
        const th = (i + 0.5) * dt;
        integral += Math.pow(Math.cos(th), n / 2) * Math.tan(th / 2) * dt;
      }
      const cotHalf = 4 * fD;
      const etaFeed = 2 * (n + 1) * cotHalf * cotHalf * integral * integral;
      const rough = Math.exp(-Math.pow(4 * Math.PI * sigma, 2));
      const etaAp = Math.min(1.0, etaFeed * rough * etaIll);
      const gain = Math.pow(Math.PI * dLam, 2) * etaAp;
      const gainDbi = 10 * Math.log10(Math.max(gain, 1e-6));
      const hpbw = 70 / Math.max(dLam, 0.1);

      return [
        {
          label: `Efficienza apertura (f/D=${fD.toFixed(2)})`,
          value: `${(etaAp * 100).toFixed(1)}%`,
          subtext: `Ruze: ${(rough * 100).toFixed(1)}% · Ill: ${(etaIll * 100).toFixed(0)}%`,
          tone: etaAp >= 0.65 ? 'emerald' : 'amber',
        },
        {
          label: 'Guadagno stimato G',
          value: `${gainDbi.toFixed(2)} dBi`,
          subtext: `D = ${dLam.toFixed(1)}λ`,
          tone: 'indigo',
        },
        {
          label: 'HPBW ≈ 70°·(λ/D)',
          value: `${hpbw.toFixed(2)}°`,
          subtext: `Semiangolo θ₀ = ${((theta0 * 180) / Math.PI).toFixed(1)}°`,
          tone: 'slate',
        },
        {
          label: 'Perdita rugosità',
          value: `${(-10 * Math.log10(Math.max(rough, 1e-6))).toFixed(2)} dB`,
          subtext: `σ/λ = ${sigma.toFixed(3)}`,
          tone: rough > 0.9 ? 'emerald' : 'rose',
        },
      ];
    }

    case 'propagazione_troposferica_raggio_equivalente': {
      const k = pval(params, argomento, 'k', 1.33);
      const r0 = pval(params, argomento, 'R_0', 6370);
      const ht = pval(params, argomento, 'h_t', 40);
      const hr = pval(params, argomento, 'h_r', 10);
      const re = k * r0;
      const rHor = Math.sqrt(2 * k * r0 * (ht / 1000)) + Math.sqrt(2 * k * r0 * (hr / 1000));
      const bulge30 = (1000 * 30 * 30) / (2 * k * r0);

      return [
        {
          label: 'Raggio equivalente R_e',
          value: `${re.toFixed(0)} km`,
          subtext: `k = ${k.toFixed(2)} (R₀=${r0} km)`,
          tone: 'indigo',
        },
        {
          label: 'Orizzonte radio TX+RX',
          value: `${rHor.toFixed(1)} km`,
          subtext: `h_t=${ht} m, h_r=${hr} m`,
          tone: 'emerald',
        },
        {
          label: 'Freccia terrestre (30 km)',
          value: `${bulge30.toFixed(1)} m`,
          subtext: 'h = r² / (2kR₀)',
          tone: 'slate',
        },
        {
          label: 'Regime atmosferico',
          value: k < 1 ? 'Sub-standard' : k <= 1.5 ? 'Standard ITU-R' : 'Super-rifrazione',
          subtext: k < 1 ? 'Orizzonte ridotto' : 'Propagazione estesa',
          tone: k < 1 ? 'amber' : 'emerald',
        },
      ];
    }

    case 'diffrazione_ellissoidi_fresnel': {
      const k = pval(params, argomento, 'k', 1);
      const lam = pval(params, argomento, 'lambda', 0.03);
      const rKm = pval(params, argomento, 'r', 40);
      const rhoMax = Math.sqrt(k * lam * rKm * 1000 * 0.25);
      const clearance60 = 0.6 * rhoMax;
      const freqGHz = 0.3 / lam;

      return [
        {
          label: `Raggio max ρ_${k} (metà tratta)`,
          value: `${rhoMax.toFixed(2)} m`,
          subtext: `Tratta r = ${rKm.toFixed(0)} km`,
          tone: 'indigo',
        },
        {
          label: 'Clearance min (60% F₁)',
          value: `${clearance60.toFixed(2)} m`,
          subtext: 'Soglia assenza diffrazione',
          tone: 'emerald',
        },
        {
          label: 'Frequenza collegamento',
          value: freqGHz >= 1 ? `${freqGHz.toFixed(2)} GHz` : `${(freqGHz * 1000).toFixed(0)} MHz`,
          subtext: `λ = ${lam.toFixed(2)} m`,
          tone: 'slate',
        },
        {
          label: 'Eccesso cammino k·λ/2',
          value: `${((k * lam * 100) / 2).toFixed(2)} cm`,
          subtext: `Ordine ellissoide k = ${k}`,
          tone: 'slate',
        },
      ];
    }

    case 'riflessione_suolo_modello_due_raggi': {
      const ht = pval(params, argomento, 'h_t', 20);
      const hr = pval(params, argomento, 'h_r', 2);
      const lam = pval(params, argomento, 'lambda', 0.3);
      const gs = pval(params, argomento, 'Gamma_s', 1.0);
      const dBreak = (4 * ht * hr) / lam;
      const dLastPeak = (4 * ht * hr) / lam;
      const maxFadeDb = gs < 0.999 ? 20 * Math.log10(1 - gs) : -40;

      return [
        {
          label: 'Distanza breakpoint d_b',
          value: dBreak >= 1000 ? `${(dBreak / 1000).toFixed(2)} km` : `${dBreak.toFixed(0)} m`,
          subtext: '4·h_t·h_r / λ (transizione r⁻²→r⁻⁴)',
          tone: 'indigo',
        },
        {
          label: 'Ultimo massimo costruttivo',
          value: dLastPeak >= 1000 ? `${(dLastPeak / 1000).toFixed(2)} km` : `${dLastPeak.toFixed(0)} m`,
          subtext: `Ampiezza picco = ${(1 + gs).toFixed(2)}×`,
          tone: 'slate',
        },
        {
          label: 'Profondità fading',
          value: `${maxFadeDb.toFixed(1)} dB`,
          subtext: `|Γ_suolo| = ${gs.toFixed(2)}`,
          tone: gs > 0.9 ? 'rose' : 'amber',
        },
        {
          label: 'Frequenza operativa',
          value: `${(300 / lam).toFixed(0)} MHz`,
          subtext: `h_t=${ht} m, h_r=${hr} m`,
          tone: 'slate',
        },
      ];
    }

    case 'multipath_path_loss_urbano': {
      const lam = pval(params, argomento, 'lambda', 0.33);
      const exp = pval(params, argomento, 'esponente', 4.0);
      const lPen = pval(params, argomento, 'L_pen', 0);
      const ht = pval(params, argomento, 'h_t', 30);
      const hr = pval(params, argomento, 'h_r', 1.5);
      const pl0 = 20 * Math.log10((4 * Math.PI * 100) / lam);
      const heightGain = 10 * Math.log10(Math.max(ht * hr, 1) / 45);
      const pl1km = pl0 + 10 * exp * Math.log10(10) + lPen - heightGain;
      const freqMHz = 300 / lam;

      return [
        {
          label: 'Path Loss a 1 km',
          value: `${pl1km.toFixed(1)} dB`,
          subtext: `Pendenza ${(10 * exp).toFixed(0)} dB/decade`,
          tone: pl1km > 135 ? 'rose' : pl1km > 115 ? 'amber' : 'emerald',
        },
        {
          label: 'Esponente canale γ',
          value: exp.toFixed(1),
          subtext: exp <= 2.2 ? 'Quasi spazio libero' : 'Regime multipath NLOS',
          tone: 'indigo',
        },
        {
          label: 'Guadagno quota & L_pen',
          value: `${heightGain >= 0 ? '+' : ''}${heightGain.toFixed(1)} dB / -${lPen} dB`,
          subtext: `BS ${ht} m · UE ${hr} m`,
          tone: 'slate',
        },
        {
          label: 'Frequenza segnale',
          value: freqMHz >= 1000 ? `${(freqMHz / 1000).toFixed(2)} GHz` : `${freqMHz.toFixed(0)} MHz`,
          subtext: `λ = ${lam.toFixed(2)} m`,
          tone: 'slate',
        },
      ];
    }

    default: {
      const res = evaluateCartesian(argomento, params);
      const vals = res.y.filter((v): v is number => v !== null);
      if (vals.length === 0) return [];
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const avgV = vals.reduce((a, b) => a + b, 0) / vals.length;
      return [
        { label: 'Valore minimo', value: minV.toFixed(3), tone: 'slate' },
        { label: 'Valore massimo', value: maxV.toFixed(3), tone: 'indigo' },
        { label: 'Media curva', value: avgV.toFixed(3), tone: 'slate' },
      ];
    }
  }
}
