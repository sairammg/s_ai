/** El símbolo dentro de su disco de papel o tinta. 16 favicon · 28 avatar · 44 app · 72 encabezado. */
export interface IsotypeBadgeProps {
  size?: number;
  level?: 0 | 25 | 50 | 65 | 75 | 100;
  /** Fondo del disco. Tinta sobre claro, papel sobre oscuro. */
  background?: string;
  /** Color del símbolo. */
  color?: string;
  /** Círculo. En 16px (favicon) se pasa false: cuadrado con esquinas de 4. */
  round?: boolean;
  style?: React.CSSProperties;
}
export declare function IsotypeBadge(props: IsotypeBadgeProps): JSX.Element;
