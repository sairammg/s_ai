/** Nombra un icono o amplía una abreviatura. Seis palabras como máximo. */
export interface TooltipProps {
  /** Orilla por la que sale la flecha, hacia el disparador. */
  side?: 'left' | 'right' | 'top' | 'bottom';
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Tooltip(props: TooltipProps): JSX.Element;
