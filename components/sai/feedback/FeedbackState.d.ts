/** Retroalimentación de una respuesta. Describe: no felicita ni regaña. */
export interface FeedbackStateProps {
  tone?: 'correcto' | 'revisar' | 'sistema';
  /** La pista: nombra el error conceptual y NUNCA contiene la operación. */
  hint?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function FeedbackState(props: FeedbackStateProps): JSX.Element;
