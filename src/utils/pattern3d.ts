import type { Argomento } from '../types/antenna';
import { getCompiledFn1D, linspace } from './mathEval';

export interface SphericalPattern3D {
  x: number[][];
  y: number[][];
  z: number[][];
  r: number[][];
  xAxisLabel: string;
  yAxisLabel: string;
  zAxisLabel: string;
  planeSummary: string;
}

export interface EHGridSurface3D {
  thetaEDeg: number[];
  thetaHDeg: number[];
  amplitude: number[][];
  eLabel: string;
  hLabel: string;
  planeSummary: string;
}

function sinc(u: number): number {
  if (Math.abs(u) < 1e-6) return 1.0;
  return Math.sin(u) / u;
}

function halfWaveDipoleTheta(theta: number): number {
  const s = Math.sin(theta);
  if (Math.abs(s) < 1e-6) return 0;
  return Math.abs(Math.cos((Math.PI / 2) * Math.cos(theta)) / s);
}

function finiteDipoleTheta(theta: number, lLambda: number): number {
  const s = Math.sin(theta);
  if (Math.abs(s) < 1e-6) return 0;
  const betaL = Math.PI * lLambda;
  const norm = 1 - Math.cos(betaL);
  const num = Math.cos(betaL * Math.cos(theta)) - Math.cos(betaL);
  if (Math.abs(norm) < 1e-5) {
    return Math.abs(num / (2 * s));
  }
  return Math.abs(num / (norm * s));
}

function uniformArrayFactor(
  theta: number,
  N: number,
  dLambda: number,
  alpha: number
): number {
  const psi = 2 * Math.PI * dLambda * Math.cos(theta) + alpha;
  const halfPsi = psi / 2;
  const denom = Math.sin(halfPsi);
  if (Math.abs(denom) < 1e-6) return 1.0;
  return Math.abs(Math.sin(N * halfPsi) / (N * denom));
}

function chebyshevArrayFactor(
  theta: number,
  n: number,
  dLambda: number,
  b: number
): number {
  const m = Math.max(1, Math.round(n) - 1);
  const bSafe = Math.max(b, 1.0001);
  const x0 = Math.cosh(Math.acosh(bSafe) / m);
  const psi = 2 * Math.PI * dLambda * Math.cos(theta);
  const u = x0 * Math.cos(psi / 2);
  let tPrev = 1;
  let tCurr = u;
  if (m > 1) {
    for (let k = 1; k < m; k++) {
      const tNext = 2 * u * tCurr - tPrev;
      tPrev = tCurr;
      tCurr = tNext;
    }
  }
  return Math.abs(tCurr) / bSafe;
}

function hornIntegral(
  dimLambda: number,
  rhoLambda: number,
  sinAng: number,
  cosineTaper: boolean
): number {
  const steps = 24;
  const du = 1.0 / steps;
  const kPhase = (Math.PI * dimLambda * dimLambda) / Math.max(rhoLambda, 0.1);
  const kSin = 2 * Math.PI * dimLambda * sinAng;
  let re = 0;
  let im = 0;
  for (let i = 0; i < steps; i++) {
    const u = -0.5 + (i + 0.5) * du;
    const w = cosineTaper ? Math.cos(Math.PI * u) : 1.0;
    const phase = kSin * u - kPhase * u * u;
    re += w * Math.cos(phase) * du;
    im += w * Math.sin(phase) * du;
  }
  const scale = cosineTaper ? Math.PI / 2 : 1.0;
  return scale * Math.sqrt(re * re + im * im);
}

function cornerReflectorAF(phi: number, N: number, sLambda: number): number {
  const nInt = Math.max(1, Math.round(N));
  const halfAlpha = Math.PI / (2 * nInt);
  const phiWrap = Math.atan2(Math.sin(phi), Math.cos(phi));
  if (Math.abs(phiWrap) > halfAlpha) return 0;

  let re = 0;
  let im = 0;
  for (let m = 0; m < 2 * nInt; m++) {
    const sign = m % 2 === 0 ? 1 : -1;
    const arg = 2 * Math.PI * sLambda * Math.cos(phiWrap - (m * Math.PI) / nInt);
    re += sign * Math.cos(arg);
    im += sign * Math.sin(arg);
  }
  return Math.sqrt(re * re + im * im);
}

function te10Factor(u: number): number {
  const halfPi = Math.PI / 2;
  if (Math.abs(Math.abs(u) - halfPi) < 1e-5) {
    return Math.PI / 4;
  }
  return Math.abs((halfPi * halfPi * Math.cos(u)) / (u * u - halfPi * halfPi));
}

function besselJ1(x: number): number {
  const ax = Math.abs(x);
  if (ax < 8.0) {
    const y = x * x;
    const ans1 =
      x *
      (72362614232.0 +
        y *
          (-7895059235.0 +
            y *
              (242396853.1 +
                y * (-2972611.439 + y * (15704.4826 + y * -30.16036606)))));
    const ans2 =
      144725228442.0 +
      y *
        (2300535178.0 +
          y *
            (18583304.74 +
              y * (99447.43394 + y * (376.9991397 + y * 1.0))));
    return ans1 / ans2;
  }
  const z = 8.0 / ax;
  const y = z * z;
  const xx = ax - 2.356194491;
  const ans1 =
    1.0 +
    y *
      (0.183105e-2 +
        y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6)));
  const ans2 =
    0.04687499995 +
    y *
      (-0.2002690873e-3 +
        y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  const ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * ans1 - z * Math.sin(xx) * ans2);
  return x < 0 ? -ans : ans;
}

function helicalAxialPattern(theta: number, sLambda: number, N: number): number {
  const cosT = Math.cos(theta);
  if (cosT < 0) return 0;
  const nInt = Math.max(1, Math.round(N));
  const psi = 2 * Math.PI * sLambda * (cosT - 1) - Math.PI / nInt;
  const halfPsi = psi / 2;
  const denom = Math.sin(halfPsi);
  const af = Math.abs(denom) < 1e-6 ? 1.0 : Math.abs(Math.sin(nInt * halfPsi) / (nInt * denom));
  return cosT * af;
}

function normalizeMatrix(mat: number[][]): number[][] {
  let maxVal = 0;
  for (const row of mat) {
    for (const v of row) {
      if (v > maxVal) maxVal = v;
    }
  }
  const safeMax = maxVal > 1e-12 ? maxVal : 1;
  return mat.map((row) => row.map((v) => v / safeMax));
}

interface AxisMetadata {
  xAxisLabel: string;
  yAxisLabel: string;
  zAxisLabel: string;
  eLabel: string;
  hLabel: string;
  planeSummary: string;
}

function getMetadata(id: string): AxisMetadata {
  switch (id) {
    case 'diagramma_e_intensita_radiazione':
    case 'antenna_corta':
    case 'dipolo_lunghezza_finita':
    case 'dipolo_mezzonda_monopolo_quarto':
    case 'dipolo_ripiegato':
      return {
        xAxisLabel: 'X (Piano H)',
        yAxisLabel: 'Y (Piano H)',
        zAxisLabel: 'Z (Asse Z · Piano E)',
        eLabel: 'θ_E [°] (Piano E, asse Z)',
        hLabel: 'θ_H [°] (Piano H, azimut φ)',
        planeSummary: 'Asse Z = filo (Piano E in elevazione θ, Piano H omnidirezionale in φ)',
      };
    case 'antenna_onda_progressiva_rombica':
    case 'schiera_lineare_uniforme':
    case 'schiera_binomiale_tchebyscheff':
      return {
        xAxisLabel: 'X (Piano H)',
        yAxisLabel: 'Y (Piano H)',
        zAxisLabel: 'Z (Asse schiera / filo)',
        eLabel: 'θ_E [°] (Elevazione θ)',
        hLabel: 'θ_H [°] (Azimut φ)',
        planeSummary: 'Simmetria assiale attorno all’asse Z',
      };
    case 'riflettore_piano_angolare':
      return {
        xAxisLabel: 'X (Bisettrice · Piano H)',
        yAxisLabel: 'Y (Piano H)',
        zAxisLabel: 'Z (Dipolo · Piano E)',
        eLabel: 'θ_E [°] (Piano E, dipolo)',
        hLabel: 'θ_H [°] (Piano H, riflettore)',
        planeSummary: 'Piano E = elevazione dipolo Z, Piano H = azimut riflettore X-Y',
      };
    case 'spira_circolare':
      return {
        xAxisLabel: 'X (Piano E · spira)',
        yAxisLabel: 'Y (Piano E · spira)',
        zAxisLabel: 'Z (Asse m · Piano H)',
        eLabel: 'θ_E [°] (Piano E, azimut φ)',
        hLabel: 'θ_H [°] (Piano H, elevazione θ)',
        planeSummary: 'Spira nel piano X-Y: Piano E omnidirezionale in φ, Piano H in elevazione θ',
      };
    case 'antenna_elica':
      return {
        xAxisLabel: 'X (Piano trasverso)',
        yAxisLabel: 'Y (Piano trasverso)',
        zAxisLabel: 'Z (Asse elica)',
        eLabel: 'θ_E [°] (Elevazione rispetto asse Z)',
        hLabel: 'θ_H [°] (Elevazione ortogonale)',
        planeSummary: 'Simmetria assiale attorno all’asse Z (modo normale ⊥ Z, modo assiale +Z)',
      };
    case 'yagi_uda':
      return {
        xAxisLabel: 'X (Piano H, φ=0°)',
        yAxisLabel: 'Y (Piano E, dipoli)',
        zAxisLabel: 'Z (Asse boom · end-fire)',
        eLabel: 'θ_E [°] (Piano E, dipoli)',
        hLabel: 'θ_H [°] (Piano H, boom)',
        planeSummary: 'Boom lungo +Z: Piano H (X-Z) × Piano E (Y-Z) con fattore dipolo',
      };
    case 'digital_beamforming':
      return {
        xAxisLabel: 'X (Piano H · scansione θ₀)',
        yAxisLabel: 'Y (Piano E · elemento)',
        zAxisLabel: 'Z (Broadside, θ=0°)',
        eLabel: 'θ_E [°] (Piano E, elemento)',
        hLabel: 'θ_H [°] (Piano H, beam steering θ₀)',
        planeSummary: 'Array lineare lungo X: Piano H sterzato a θ₀ × Piano E elemento',
      };
    case 'ris_metasuperfici':
      return {
        xAxisLabel: 'X (Piano H · riflessione θᵣ)',
        yAxisLabel: 'Y (Piano E · cella)',
        zAxisLabel: 'Z (Normale RIS, θ=0°)',
        eLabel: 'θ_E [°] (Piano E, cella)',
        hLabel: 'θ_H [°] (Piano H, riflessione anomala θᵣ)',
        planeSummary: 'Metasuperficie nel piano X-Y: riflessione anomala a θᵣ nel Piano H (X-Z)',
      };
    default:
      return {
        xAxisLabel: 'X (Piano E, φ=0°)',
        yAxisLabel: 'Y (Piano H, φ=90°)',
        zAxisLabel: 'Z (Massimo, θ=0°)',
        eLabel: 'θ_E [°] (Piano E)',
        hLabel: 'θ_H [°] (Piano H)',
        planeSummary: 'Piano E (φ=0°, X-Z) × Piano H (φ=90°, Y-Z)',
      };
  }
}

function eval3DPoint(
  id: string,
  theta: number,
  phi: number,
  params: Record<string, number>
): number {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);

  switch (id) {
    case 'diagramma_e_intensita_radiazione':
      return sinT * sinT;

    case 'antenna_corta':
      return Math.abs(sinT);

    case 'dipolo_lunghezza_finita':
      return finiteDipoleTheta(theta, params.l_lambda ?? 1.5);

    case 'dipolo_mezzonda_monopolo_quarto': {
      if ((params.piano_massa ?? 0) >= 0.5 && cosT < 0) return 0;
      return halfWaveDipoleTheta(theta);
    }

    case 'dipolo_ripiegato':
      return halfWaveDipoleTheta(theta);

    case 'antenna_onda_progressiva_rombica': {
      const L = params.L_lambda ?? 6;
      const cMinus1 = cosT - 1;
      if (Math.abs(cMinus1) < 1e-6) return 0;
      return (
        (2 * Math.abs(sinT) * Math.abs(Math.sin(Math.PI * L * cMinus1))) /
        Math.abs(cMinus1)
      );
    }

    case 'schiera_due_elementi_moltiplicazione': {
      const k = params.k ?? 1;
      const d = params.d_lambda ?? 0.5;
      const alpha = params.alpha ?? 0;
      const elem = Math.abs(sinT);
      const psi = alpha + 2 * Math.PI * d * sinT * cosP;
      const af = Math.sqrt(Math.max(0, 1 + k * k + 2 * k * Math.cos(psi)));
      return (elem * af) / (1 + k);
    }

    case 'schiera_lineare_uniforme':
      return uniformArrayFactor(
        theta,
        params.N ?? 4,
        params.d_lambda ?? 0.5,
        params.alpha ?? 0
      );

    case 'schiera_binomiale_tchebyscheff':
      return chebyshevArrayFactor(
        theta,
        params.n ?? 4,
        params.d_lambda ?? 0.5,
        params.b ?? 9
      );

    case 'schelkunoff_fourier_schiere_2d': {
      const Nx = params.N_x ?? 4;
      const Ny = params.N_y ?? 4;
      const dxL = params.d_x_lambda ?? 0.5;
      const dyL = params.d_y_lambda ?? 0.5;
      const psix = 2 * Math.PI * dxL * sinT * cosP;
      const psiy = 2 * Math.PI * dyL * sinT * sinP;
      const dx = Math.sin(psix / 2);
      const dy = Math.sin(psiy / 2);
      const fx =
        Math.abs(dx) < 1e-6 ? 1.0 : Math.abs(Math.sin((Nx * psix) / 2) / (Nx * dx));
      const fy =
        Math.abs(dy) < 1e-6 ? 1.0 : Math.abs(Math.sin((Ny * psiy) / 2) / (Ny * dy));
      return fx * fy;
    }

    case 'teorema_equivalenza_huygens': {
      const wJ = params.w_J ?? 1;
      const wM = params.w_M ?? 1;
      const denom = wJ + wM;
      if (denom <= 1e-6) return 0;
      const eTheta = (wJ * cosT + wM) * cosP;
      const ePhi = -(wJ + wM * cosT) * sinP;
      return Math.sqrt(eTheta * eTheta + ePhi * ePhi) / denom;
    }

    case 'apertura_rettangolare': {
      const a = params.a_lambda ?? 3;
      const b = params.b_lambda ?? 2;
      const cfg = params.config ?? 0;
      const ux = Math.PI * a * sinT * cosP;
      const uy = Math.PI * b * sinT * sinP;
      if (cfg < 0.5) {
        return 0.5 * (1 + cosT) * Math.abs(sinc(ux)) * Math.abs(sinc(uy));
      }
      if (cosT < 0) return 0;
      if (cfg < 1.5) {
        return cosT * Math.abs(sinc(ux)) * Math.abs(sinc(uy));
      }
      return cosT * te10Factor(ux) * Math.abs(sinc(uy));
    }

    case 'antenna_a_tromba_guida': {
      if (cosT < 0) return 0;
      const a1 = params.a1_lambda ?? 5.5;
      const b1 = params.b_lambda ?? 0.25;
      const rho2 = params.rho2_lambda ?? 6.0;
      const rho1 = params.rho1_lambda ?? 6.0;
      const fH = hornIntegral(a1, rho2, sinT * cosP, true);
      const fE = hornIntegral(b1, rho1, sinT * sinP, false);
      return cosT * fH * fE;
    }

    case 'riflettore_piano_angolare': {
      const N = params.N ?? 2;
      const s = params.s_lambda ?? 0.5;
      return halfWaveDipoleTheta(theta) * cornerReflectorAF(phi, N, s);
    }

    case 'patch_microstriscia_rettangolare': {
      if (cosT < 0) return 0;
      const W = params.W_lambda ?? 0.4;
      const L = params.L_lambda ?? 0.3;
      const h = params.h_lambda ?? 0.02;
      const uh = Math.PI * h * sinT * sinP;
      const fE = Math.abs(sinc(uh) * Math.cos(Math.PI * L * sinT * sinP));
      const fH = Math.abs(sinc(Math.PI * W * sinT * cosP));
      return cosT * fE * fH;
    }

    case 'spira_circolare': {
      const a = params.a_lambda ?? 0.1;
      return Math.abs(besselJ1(2 * Math.PI * a * sinT));
    }

    case 'antenna_elica': {
      const mode = params.mode ?? 1;
      if (mode < 0.5) return Math.abs(sinT);
      return helicalAxialPattern(theta, params.S_lambda ?? 0.25, params.N ?? 10);
    }

    default:
      return Math.abs(sinT);
  }
}

function evalEHPoint(
  id: string,
  thetaE: number,
  thetaH: number,
  params: Record<string, number>
): number {
  switch (id) {
    case 'diagramma_e_intensita_radiazione':
      return Math.cos(thetaE) * Math.cos(thetaE);

    case 'antenna_corta':
      return Math.abs(Math.cos(thetaE));

    case 'dipolo_lunghezza_finita':
      return finiteDipoleTheta(Math.PI / 2 - thetaE, params.l_lambda ?? 1.5);

    case 'dipolo_mezzonda_monopolo_quarto': {
      const th = Math.PI / 2 - thetaE;
      if ((params.piano_massa ?? 0) >= 0.5 && Math.cos(th) < 0) return 0;
      return halfWaveDipoleTheta(th);
    }

    case 'dipolo_ripiegato':
      return halfWaveDipoleTheta(Math.PI / 2 - thetaE);

    case 'antenna_onda_progressiva_rombica': {
      const L = params.L_lambda ?? 6;
      const th = Math.abs(thetaE);
      const cMinus1 = Math.cos(th) - 1;
      if (Math.abs(cMinus1) < 1e-6) return 0;
      return (
        (2 * Math.abs(Math.sin(th)) * Math.abs(Math.sin(Math.PI * L * cMinus1))) /
        Math.abs(cMinus1)
      );
    }

    case 'schiera_due_elementi_moltiplicazione': {
      const k = params.k ?? 1;
      const d = params.d_lambda ?? 0.5;
      const alpha = params.alpha ?? 0;
      const fE = Math.abs(Math.cos(thetaE));
      const psi = alpha + 2 * Math.PI * d * Math.sin(thetaH);
      const fH = Math.sqrt(Math.max(0, 1 + k * k + 2 * k * Math.cos(psi))) / (1 + k);
      return fE * fH;
    }

    case 'schiera_lineare_uniforme':
      return uniformArrayFactor(
        Math.PI / 2 - thetaE,
        params.N ?? 4,
        params.d_lambda ?? 0.5,
        params.alpha ?? 0
      );

    case 'schiera_binomiale_tchebyscheff':
      return chebyshevArrayFactor(
        Math.PI / 2 - thetaE,
        params.n ?? 4,
        params.d_lambda ?? 0.5,
        params.b ?? 9
      );

    case 'schelkunoff_fourier_schiere_2d': {
      const M = params.M ?? 4;
      const N = params.N ?? 4;
      const d = params.d_lambda ?? 0.5;
      const psix = 2 * Math.PI * d * Math.sin(thetaE);
      const psiy = 2 * Math.PI * d * Math.sin(thetaH);
      const dx = Math.sin(psix / 2);
      const dy = Math.sin(psiy / 2);
      const fx =
        Math.abs(dx) < 1e-6 ? 1.0 : Math.abs(Math.sin((M * psix) / 2) / (M * dx));
      const fy =
        Math.abs(dy) < 1e-6 ? 1.0 : Math.abs(Math.sin((N * psiy) / 2) / (N * dy));
      return fx * fy;
    }

    case 'teorema_equivalenza_huygens': {
      const wJ = params.w_J ?? 1;
      const wM = params.w_M ?? 1;
      const denom = wJ + wM;
      if (denom <= 1e-6) return 0;
      const fE = Math.abs(wJ * Math.cos(thetaE) + wM) / denom;
      const fH = Math.abs(wJ + wM * Math.cos(thetaH)) / denom;
      return fE * fH;
    }

    case 'apertura_rettangolare': {
      const a = params.a_lambda ?? 3;
      const b = params.b_lambda ?? 2;
      const cfg = params.config ?? 0;
      const uE = Math.PI * b * Math.sin(thetaE);
      const uH = Math.PI * a * Math.sin(thetaH);
      if (cfg < 0.5) {
        const obE = 0.5 * (1 + Math.cos(thetaE));
        const obH = 0.5 * (1 + Math.cos(thetaH));
        return obE * obH * Math.abs(sinc(uE)) * Math.abs(sinc(uH));
      }
      if (cfg < 1.5) {
        return (
          Math.cos(thetaE) *
          Math.cos(thetaH) *
          Math.abs(sinc(uE)) *
          Math.abs(sinc(uH))
        );
      }
      return (
        Math.cos(thetaE) *
        Math.cos(thetaH) *
        Math.abs(sinc(uE)) *
        te10Factor(uH)
      );
    }

    case 'antenna_a_tromba_guida': {
      const a1 = params.a1_lambda ?? 5.5;
      const rho2 = params.rho2_lambda ?? 6;
      const b1 = 0.75 * a1;
      const fE = Math.cos(thetaE) * hornIntegral(b1, rho2, Math.sin(thetaE), false);
      const fH = Math.cos(thetaH) * hornIntegral(a1, rho2, Math.sin(thetaH), true);
      return fE * fH;
    }

    case 'riflettore_piano_angolare': {
      const N = params.N ?? 2;
      const s = params.s_lambda ?? 0.5;
      const fE = halfWaveDipoleTheta(Math.PI / 2 - thetaE);
      const fH = cornerReflectorAF(thetaH, N, s);
      return fE * fH;
    }

    case 'patch_microstriscia_rettangolare': {
      const W = params.W_lambda ?? 0.4;
      const L = params.L_lambda ?? 0.3;
      const fE = Math.cos(thetaE) * Math.abs(Math.cos(Math.PI * L * Math.sin(thetaE)));
      const fH = Math.cos(thetaH) * Math.abs(sinc(Math.PI * W * Math.sin(thetaH)));
      return fE * fH;
    }

    case 'spira_circolare': {
      const a = params.a_lambda ?? 0.1;
      return Math.abs(besselJ1(2 * Math.PI * a * Math.cos(thetaH)));
    }

    case 'antenna_elica': {
      const mode = params.mode ?? 1;
      if (mode < 0.5) return Math.abs(Math.cos(thetaE));
      const cosAngle = Math.max(-1, Math.min(1, Math.cos(thetaE) * Math.cos(thetaH)));
      const th = Math.acos(cosAngle);
      return helicalAxialPattern(th, params.S_lambda ?? 0.25, params.N ?? 10);
    }

    default:
      return Math.abs(Math.cos(thetaE));
  }
}

export function evaluateSphericalPattern3D(
  argomento: Argomento,
  params: Record<string, number>,
  nTheta = 64,
  nPhi = 84
): SphericalPattern3D {
  const thetas = linspace(0, Math.PI, nTheta);
  const phis = linspace(0, 2 * Math.PI, nPhi);

  const hasDualPlanes = Boolean(argomento.funzione_js_piano_e);
  const fnH = getCompiledFn1D(argomento.funzione_js);
  const fnE = argomento.funzione_js_piano_e
    ? getCompiledFn1D(argomento.funzione_js_piano_e)
    : null;

  // For broadside +z apertures & planar arrays with dual planes, reconstruct 3D from exact fnH & fnE
  const useDualPlaneSeparable =
    hasDualPlanes &&
    argomento.id !== 'schiera_due_elementi_moltiplicazione' &&
    argomento.id !== 'riflettore_piano_angolare' &&
    argomento.id !== 'teorema_equivalenza_huygens';

  const rawR: number[][] = [];
  for (let i = 0; i < thetas.length; i++) {
    const th = thetas[i];
    const sinTh = Math.sin(th);
    const cosTh = Math.cos(th);
    const row: number[] = [];
    for (let j = 0; j < phis.length; j++) {
      const ph = phis[j];
      let val: number;
      if (useDualPlaneSeparable && fnE) {
        const sx = Math.max(-1, Math.min(1, sinTh * Math.cos(ph)));
        const sy = Math.max(-1, Math.min(1, sinTh * Math.sin(ph)));
        const thX = cosTh >= 0 ? Math.asin(sx) : Math.PI - Math.asin(sx);
        const thY = cosTh >= 0 ? Math.asin(sy) : Math.PI - Math.asin(sy);
        val = Math.abs(fnH(thX, params)) * Math.abs(fnE(thY, params));
      } else if (!hasDualPlanes) {
        val = Math.abs(fnH(th, params));
      } else {
        val = eval3DPoint(argomento.id, th, ph, params);
      }
      row.push(Number.isFinite(val) ? Math.max(0, val) : 0);
    }
    rawR.push(row);
  }

  const r = normalizeMatrix(rawR);
  const x: number[][] = [];
  const y: number[][] = [];
  const z: number[][] = [];

  for (let i = 0; i < thetas.length; i++) {
    const sinTh = Math.sin(thetas[i]);
    const cosTh = Math.cos(thetas[i]);
    const rowX: number[] = [];
    const rowY: number[] = [];
    const rowZ: number[] = [];
    for (let j = 0; j < phis.length; j++) {
      const rad = r[i][j];
      rowX.push(rad * sinTh * Math.cos(phis[j]));
      rowY.push(rad * sinTh * Math.sin(phis[j]));
      rowZ.push(rad * cosTh);
    }
    x.push(rowX);
    y.push(rowY);
    z.push(rowZ);
  }

  const meta = getMetadata(argomento.id);
  return {
    x,
    y,
    z,
    r,
    xAxisLabel: meta.xAxisLabel,
    yAxisLabel: meta.yAxisLabel,
    zAxisLabel: meta.zAxisLabel,
    planeSummary: meta.planeSummary,
  };
}

export function evaluateEHGrid3D(
  argomento: Argomento,
  params: Record<string, number>,
  nGrid = 65
): EHGridSurface3D {
  const thetaERad = linspace(-Math.PI / 2, Math.PI / 2, nGrid);
  const thetaHRad = linspace(-Math.PI / 2, Math.PI / 2, nGrid);
  const thetaEDeg = thetaERad.map((t) => (t * 180) / Math.PI);
  const thetaHDeg = thetaHRad.map((t) => (t * 180) / Math.PI);

  const fnH = getCompiledFn1D(argomento.funzione_js);
  const fnE = argomento.funzione_js_piano_e
    ? getCompiledFn1D(argomento.funzione_js_piano_e)
    : null;

  // z[i][j] corresponds to (thetaH[i], thetaE[j]) in Plotly surface
  const raw: number[][] = [];
  for (let i = 0; i < thetaHRad.length; i++) {
    const thH = thetaHRad[i];
    const hVal = fnE ? Math.abs(fnH(thH, params)) : 1;
    const row: number[] = [];
    for (let j = 0; j < thetaERad.length; j++) {
      const thE = thetaERad[j];
      const val = fnE
        ? hVal * Math.abs(fnE(thE, params))
        : evalEHPoint(argomento.id, thE, thH, params);
      row.push(Number.isFinite(val) ? Math.max(0, val) : 0);
    }
    raw.push(row);
  }

  const amplitude = normalizeMatrix(raw);
  const meta = getMetadata(argomento.id);

  return {
    thetaEDeg,
    thetaHDeg,
    amplitude,
    eLabel: meta.eLabel,
    hLabel: meta.hLabel,
    planeSummary: meta.planeSummary,
  };
}
