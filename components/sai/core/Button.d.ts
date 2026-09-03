/**
 * Píldora de acción. Una principal por pantalla, en tinta sólida.
 * El botón nombra la acción: «Comprobar respuesta», nunca «Continuar».
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primaria (tinta) · secundaria (línea) · seleccionada (crema con filete) · texto (salida) · vidrio (sobre malla honda) */
  variant?: 'primaria' | 'secundaria' | 'seleccionada' | 'texto' | 'vidrio';
  /** grande 48 · medio 44 · chico 34 (con área táctil de 44) */
  size?: 'grande' | 'medio' | 'chico';
  /** Apagado al 38%. La razón se escribe al lado, nunca se adivina. */
  disabled?: boolean;
  /** completo llena la columna. Para formularios apilados. */
  ancho?: 'auto' | 'completo';
  /** Relevo de etiqueta con flecha. Solo si el contenido es texto plano. */
  revelar?: boolean;
}
export declare function Button(props: ButtonProps): JSX.Element;
