/** Esqueleto de carga. Estático por decisión: sin brillo, sin pulso, sin animación. */
export interface SkeletonProps {
  /** Anchos en % — la forma de lo que va a llegar. */
  lines?: number[];
  height?: number;
  radius?: number;
  gap?: number;
  tone?: 'clara' | 'media';
  style?: React.CSSProperties;
}
export declare function Skeleton(props: SkeletonProps): JSX.Element;
