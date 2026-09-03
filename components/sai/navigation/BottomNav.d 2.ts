/** Barra inferior de 56px. Cuatro destinos fijos. El único elemento fijo del producto en móvil. */
export interface BottomNavProps {
  /** Exactamente cuatro. */
  items?: string[];
  value?: string;
  onChange?: (v: string) => void;
  style?: React.CSSProperties;
}
export declare function BottomNav(props: BottomNavProps): JSX.Element;
