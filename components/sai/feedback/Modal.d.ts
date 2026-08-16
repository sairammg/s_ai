/** Nivel 4, uno por pantalla. Solo cuando hay una decisión que tomar. */
export interface ModalProps {
  /** Nombra lo que va a pasar: «Vas a cerrar el bloque». */
  title?: string;
  /** Los botones: la acción segura primero, la destructiva a la derecha. */
  footer?: React.ReactNode;
  width?: number;
  /** Fondo de tinta al 22%, sin desenfoque. */
  backdrop?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Modal(props: ModalProps): JSX.Element;
