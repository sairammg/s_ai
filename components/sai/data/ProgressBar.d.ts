/** Barra de progreso de 3px. Vacía queda plana, para que cero y empezado no se confundan. */
export interface ProgressBarProps {
  /** 0–100. */
  value?: number;
  label?: string;
  /** Siempre con dos decimales y su unidad: «64.00 %». */
  valueLabel?: string;
  height?: number;
  style?: React.CSSProperties;
}
export declare function ProgressBar(props: ProgressBarProps): JSX.Element;
