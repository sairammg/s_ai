/**
 * Píldora de 52px. Una acción principal por pantalla, en lima.
 * El botón nombra la acción: «Comprobar respuesta», nunca «Continuar».
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primaria (lima) · secundaria (papel con filo) · seleccionada (tinte 050 con filo) · texto (enlace) */
  variant?: 'primaria' | 'secundaria' | 'seleccionada' | 'texto';
  /** grande 52 · medio 44 · chico 38 */
  size?: 'grande' | 'medio' | 'chico';
  /** Apagado al 38%. La razón se escribe al lado, nunca se adivina. */
  disabled?: boolean;
  /** completo llena la columna. Para formularios apilados. */
  ancho?: 'auto' | 'completo';
  /** Relevo de etiqueta con flecha. Solo si el contenido es texto plano. */
  revelar?: boolean;
}
export declare function Button(props: ButtonProps): JSX.Element;
