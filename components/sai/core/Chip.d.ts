/** Chip de filtro. Activo en tinta sólida; en filtro múltiple el activo lleva el glifo correcto en lugar de invertirse. */
export interface ChipProps {
  active?: boolean;
  disabled?: boolean;
  /** Filtro múltiple: el activo se marca con el glifo, no invirtiéndose. */
  multiple?: boolean;
  /** Con onRemove el chip se vuelve un filtro aplicado, con su ✕. */
  onRemove?: () => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Chip(props: ChipProps): JSX.Element;
