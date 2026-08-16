/**
 * Píldora de 52px. Una acción principal por pantalla, en tinta.
 * El botón nombra la acción: «Comprobar respuesta», nunca «Continuar».
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primaria (tinta) · secundaria (papel con filo) · seleccionada (orilla en degradado) · texto (enlace) */
  variant?: 'primaria' | 'secundaria' | 'seleccionada' | 'texto';
  /** grande 52 · medio 44 · chico 38 */
  size?: 'grande' | 'medio' | 'chico';
  /** Apagado al 38%. La razón se escribe al lado, nunca se adivina. */
  disabled?: boolean;
}
export declare function Button(props: ButtonProps): JSX.Element;
