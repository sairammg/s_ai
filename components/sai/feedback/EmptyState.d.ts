/**
 * Estado vacío. El símbolo a nivel 0 es la única ilustración del sistema.
 */
export interface EmptyStateProps {
  title?: string;
  description?: string;
  /** Una sola acción. */
  action?: React.ReactNode;
  level?: 0 | 25 | 50 | 65 | 75 | 100;
  /** false en «no existe» y en pantallas sin ilustración. */
  symbol?: boolean;
  style?: React.CSSProperties;
}
export declare function EmptyState(props: EmptyStateProps): JSX.Element;
