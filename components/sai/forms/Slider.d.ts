/** Deslizador. Solo cuando el valor exacto no importa; nunca para una concentración ni una dosis. */
export interface SliderProps {
  value?: number;
  min?: number;
  max?: number;
  label?: string;
  /** El valor en palabras: «Bloque 3 de 4». Es la fuente de verdad. */
  valueLabel?: string;
  ticks?: boolean;
  onChange?: (v: number) => void;
  style?: React.CSSProperties;
}
export declare function Slider(props: SliderProps): JSX.Element;
