/**
 * La superficie del sistema: radio 26, filo de 1px, padding 28 y sin sombra perceptible.
 */
export interface CardProps {
  /** 0 filo · 1–4 elevación atmosférica. El nivel 4 es un modal y solo hay uno en pantalla. */
  level?: 0 | 1 | 2 | 3 | 4;
  /** Nombre de atmósfera para el arte de la mitad superior. Como mucho una por card. */
  atmosphere?: 'aurora' | 'pulse' | 'neuron' | 'clinical' | 'diffusion' | 'mist' | 'signal' | 'cell' | 'oxygen' | 'flow' | 'dusk';
  tone?: 'papel' | 'alta' | 'tinta';
  padding?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Card(props: CardProps): JSX.Element;
