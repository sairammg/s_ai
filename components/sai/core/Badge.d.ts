/** Distintivo de estado: un punto y una palabra. Teñido al 5–8%, texto en el paso 900. */
export interface BadgeProps {
  tone?: 'activo' | 'verificado' | 'inferido' | 'revision' | 'fuera';
  dot?: boolean;
  /** Sin cápsula: solo el punto y la palabra, para celdas de tabla. */
  plain?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Badge(props: BadgeProps): JSX.Element;
