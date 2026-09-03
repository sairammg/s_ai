/** Toast: una línea, sin título, abajo al centro, 4s. Nunca para un error que exige decisión. */
export interface ToastProps {
  tone?: 'ok' | 'aviso' | 'neutro';
  /** Casi siempre «Deshacer». */
  action?: string;
  onAction?: () => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Toast(props: ToastProps): JSX.Element;
