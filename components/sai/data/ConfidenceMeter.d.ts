/** Confianza en tres niveles. Nunca un porcentaje: un número inventado se lee como medición. */
export interface ConfidenceMeterProps {
  level?: 'alta' | 'media' | 'baja';
  /** Qué sostiene ese nivel. En «baja», qué falta. */
  reason?: string;
  inline?: boolean;
  style?: React.CSSProperties;
}
export declare function ConfidenceMeter(props: ConfidenceMeterProps): JSX.Element;
