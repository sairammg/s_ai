/**
 * El campo de respuesta: recuadro de 28 con relleno gris, sin borde, con la unidad fija a la derecha.
 */
export interface AnswerFieldProps {
  /** Overline sobre el campo: «TU RESPUESTA». */
  label?: string;
  value?: string;
  /** g · mL · g/mL. Fija a la derecha, en apagado. */
  unit?: string;
  /** El error se dice debajo, en texto y con punto. Nunca solo un borde. */
  note?: string;
  state?: 'reposo' | 'foco' | 'corregido';
  placeholder?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  style?: React.CSSProperties;
}
export declare function AnswerField(props: AnswerFieldProps): JSX.Element;
