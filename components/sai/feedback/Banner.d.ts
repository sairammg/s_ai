/** Banner de sistema: ancho completo, pegado bajo el encabezado, persiste hasta resolverse. Nunca hay dos. */
export interface BannerProps {
  tone?: 'aviso' | 'info' | 'neutro';
  action?: string;
  onAction?: () => void;
  /** Pegado bajo el encabezado: sin radio arriba. */
  attached?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Banner(props: BannerProps): JSX.Element;
