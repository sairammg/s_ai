/** Pantalla de falla. Nunca «acceso denegado», nunca «404», sin ilustración y sin chiste. */
export interface ErrorStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  /** Identificador técnico, al final y en 11px apagado — para copiarlo, nunca como mensaje. */
  code?: string;
  tone?: 'neutro' | 'aviso';
  style?: React.CSSProperties;
}
export declare function ErrorState(props: ErrorStateProps): JSX.Element;
