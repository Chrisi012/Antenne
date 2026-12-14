export type TipoGrafico = 'cartesiano_2d' | 'polare_2d' | 'sferico_3d';

export interface Parametro {
  nome: string;
  simbolo_latex: string;
  descrizione: string;
  unita: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface Asse {
  nome: string;
  min: number;
  max: number;
  punti: number;
}

export interface Preset {
  label: string;
  values: Record<string, number>;
}

export interface FotoReale {
  url: string;
  titolo: string;
  didascalia: string;
  applicazioni: string;
  autore?: string;
}

export interface Argomento {
  id: string;
  titolo: string;
  spiegazione: string;
  formula_latex: string;
  parametri: Parametro[];
  presets?: Preset[];
  foto_reale?: FotoReale;
  tipo_grafico: TipoGrafico;
  asse_x: Asse;
  asse_y?: Asse;
  funzione_js: string;
  funzione_js_piano_e?: string;
}

export interface Modulo {
  modulo: string;
  argomenti: Argomento[];
  fileName?: string;
}
