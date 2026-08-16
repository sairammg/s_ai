/** Un dato con su unidad. Un número sin unidad no se muestra: está incompleto y se trata como ausente. */
export interface NumericValueProps {
  value: number | string;
  /** g · mL · g/mL · mEq/L · % v/v · MXN. Nunca se traduce ni se pluraliza. */
  unit?: string;
  size?: number;
  /** Valor del modelo: añade el signo ≈ y lo pinta en lavanda 900. */
  inferred?: boolean;
  /** Fuera de rango: terracota. Siempre acompañado de la palabra. */
  outOfRange?: boolean;
  /** Sin dato: raya, no un cero. */
  absent?: boolean;
  /** Pendiente de cálculo: ···, nunca un cero temporal. */
  pending?: boolean;
  decimals?: number;
  style?: React.CSSProperties;
}
export declare function NumericValue(props: NumericValueProps): JSX.Element;
