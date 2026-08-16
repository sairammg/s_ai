/** Campo de texto de una línea, recuadro de 28. La ayuda va debajo y siempre está visible. */
export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  label?: string;
  /** Ayuda permanente. Si solo aparece al fallar, era un error disfrazado de ayuda. */
  help?: string;
  /** Sustituye a la ayuda cuando el campo falla. Frase completa con punto. */
  error?: string;
  height?: number;
  /** Se marca lo opcional, no lo obligatorio. */
  optional?: boolean;
  style?: React.CSSProperties;
}
export declare function TextField(props: TextFieldProps): JSX.Element;
