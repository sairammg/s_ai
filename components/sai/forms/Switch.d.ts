/** Interruptor de 52 × 32. Aplica de inmediato, sin botón de guardar. */
export interface SwitchProps {
  checked?: boolean;
  disabled?: boolean;
  label?: string;
  /** La razón cuando está deshabilitado: «requiere acceso». Se escribe, no se adivina. */
  note?: string;
  onChange?: (v: boolean) => void;
  style?: React.CSSProperties;
}
export declare function Switch(props: SwitchProps): JSX.Element;
