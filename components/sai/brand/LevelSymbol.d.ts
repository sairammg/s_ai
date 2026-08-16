/**
 * El símbolo de marca: recipiente con líquido a nivel. Monocromo siempre, mínimo 14px,
 * resguardo de un diámetro. Niveles 0 · 25 · 50 · 65 (marca) · 75 · 100.
 */
export interface LevelSymbolProps {
  /** 0 · 25 · 50 · 65 · 75 · 100 */
  level?: 0 | 25 | 50 | 65 | 75 | 100;
  /** Diámetro en px. Mínimo 14. */
  size?: number;
  /** Menisco ondulado. Por defecto, ondulado a partir de 40px. */
  wave?: boolean;
  strokeWidth?: number;
  /** Texto para lector de pantalla: «progreso del bloque, 65 de 100». */
  title?: string;
  style?: React.CSSProperties;
}
export declare function LevelSymbol(props: LevelSymbolProps): JSX.Element;
