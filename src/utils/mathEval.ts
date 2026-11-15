import type { Argomento } from '../types/antenna';

type CompiledFn1D = (x: number, params: Record<string, number>) => number;
type CompiledFn2D = (
  theta: number,
  phi: number,
  params: Record<string, number>
) => number;

const fnCache = new Map<string, CompiledFn1D>();

export function getCompiledFn1D(code: string): CompiledFn1D {
  let fn = fnCache.get(code);
  if (!fn) {
    fn = new Function('x', 'params', code) as CompiledFn1D;
    fnCache.set(code, fn);
  }
  return fn;
}

/**
 * Genera un array di valori equidistanti tra `min` e `max`.
 */
export function linspace(min: number, max: number, count: number): number[] {
  const n = Math.max(2, Math.floor(count));
  const step = (max - min) / (n - 1);
  const arr = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    arr[i] = min + i * step;
  }
  return arr;
}

export interface CartesianData {
  x: number[];
  y: (number | null)[];
  error?: string;
}

export function evaluateCartesian(
  argomento: Argomento,
  params: Record<string, number>
): CartesianData {
  try {
    const fn = getCompiledFn1D(argomento.funzione_js);
    const { min, max, punti } = argomento.asse_x;
    const x = linspace(min, max, punti);
    const y = x.map((xi) => {
      const val = fn(xi, params);
      return Number.isFinite(val) ? val : null;
    });
    return { x, y };
  } catch (err) {
    return {
      x: [],
      y: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface PolarData {
  thetaDeg: number[];
  rLinear: number[];
  rDb: number[];
  maxVal: number;
  error?: string;
}

export const DB_FLOOR = -40;

export function evaluatePolar(
  argomento: Argomento,
  params: Record<string, number>,
  fnCodeOverride?: string
): PolarData {
  try {
    const fn = getCompiledFn1D(fnCodeOverride ?? argomento.funzione_js);
    const { min, max, punti } = argomento.asse_x;
    const thetaRad = linspace(min, max, punti);
    const thetaDeg = thetaRad.map((t) => (t * 180) / Math.PI);

    const raw = thetaRad.map((t) => {
      const val = fn(t, params);
      return Number.isFinite(val) ? Math.abs(val) : 0;
    });

    const maxVal = raw.reduce((m, v) => (v > m ? v : m), 0);
    const safeMax = maxVal > 1e-15 ? maxVal : 1;

    // Se la funzione rappresenta già una densità/intensità di potenza (es. Phi)
    // o un campo normalizzato, la scala dB normalizzata al massimo con 20*log10 vs 10*log10
    // mantiene la dinamica leggibile; usiamo 20*log10(|F|/max) per pattern di campo
    // o 10*log10(P/max) se l'intensità è quadratica.
    const isPowerQuantity =
      argomento.id.includes('intensita') ||
      argomento.formula_latex.includes('\\Phi') ||
      argomento.formula_latex.includes('sin^2');
    const dbFactor = isPowerQuantity ? 10 : 20;

    const rDb = raw.map((v) => {
      const ratio = v / safeMax;
      if (ratio <= 1e-12) return DB_FLOOR;
      const db = dbFactor * Math.log10(ratio);
      return Math.max(DB_FLOOR, db);
    });

    return {
      thetaDeg,
      rLinear: raw,
      rDb,
      maxVal,
    };
  } catch (err) {
    return {
      thetaDeg: [],
      rLinear: [],
      rDb: [],
      maxVal: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface Spherical3DData {
  x: number[][];
  y: number[][];
  z: number[][];
  r: number[][];
  error?: string;
}

export function evaluateSpherical3D(
  argomento: Argomento,
  params: Record<string, number>
): Spherical3DData {
  try {
    const usesPhi =
      Boolean(argomento.asse_y) || /\bphi\b/.test(argomento.funzione_js);
    const fn2D: CompiledFn2D = usesPhi
      ? (new Function('theta', 'phi', 'params', argomento.funzione_js) as CompiledFn2D)
      : (() => {
          const fn1D = getCompiledFn1D(argomento.funzione_js);
          return (theta: number, _phi: number, p: Record<string, number>) =>
            fn1D(theta, p);
        })();

    const thetaAxis = argomento.asse_x ?? { nome: 'theta', min: 0, max: Math.PI, punti: 60 };
    const phiAxis = argomento.asse_y ?? { nome: 'phi', min: 0, max: 2 * Math.PI, punti: 72 };

    const nTheta = Math.min(Math.max(24, thetaAxis.punti), 90);
    const nPhi = Math.min(Math.max(24, phiAxis.punti), 100);

    const thetas = linspace(thetaAxis.min, thetaAxis.max, nTheta);
    const phis = linspace(phiAxis.min, phiAxis.max, nPhi);

    const x: number[][] = [];
    const y: number[][] = [];
    const z: number[][] = [];
    const r: number[][] = [];

    for (let i = 0; i < thetas.length; i++) {
      const th = thetas[i];
      const sinTh = Math.sin(th);
      const cosTh = Math.cos(th);
      const rowX: number[] = [];
      const rowY: number[] = [];
      const rowZ: number[] = [];
      const rowR: number[] = [];

      for (let j = 0; j < phis.length; j++) {
        const ph = phis[j];
        const raw = fn2D(th, ph, params);
        const rad = Number.isFinite(raw) ? Math.abs(raw) : 0;
        rowR.push(rad);
        rowX.push(rad * sinTh * Math.cos(ph));
        rowY.push(rad * sinTh * Math.sin(ph));
        rowZ.push(rad * cosTh);
      }

      x.push(rowX);
      y.push(rowY);
      z.push(rowZ);
      r.push(rowR);
    }

    return { x, y, z, r };
  } catch (err) {
    return {
      x: [],
      y: [],
      z: [],
      r: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
