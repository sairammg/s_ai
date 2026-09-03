/** Casilla de 22px, radio 8. Varias a la vez. El parcial es una raya, no una palomita gris. */
export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  size?: number;
  label?: React.ReactNode;
  /** Conteo a la derecha, en paneles de filtro. Las opciones de cero se apagan pero no se esconden. */
  count?: number | string;
  onChange?: (v: boolean) => void;
  style?: React.CSSProperties;
}
export declare function Checkbox(props: CheckboxProps): JSX.Element;
