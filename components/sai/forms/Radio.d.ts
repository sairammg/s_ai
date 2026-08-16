/** Opción única, 22px circular. El foco es el anillo de 4px, igual que en el campo. */
export interface RadioProps {
  checked?: boolean;
  focused?: boolean;
  disabled?: boolean;
  label?: string;
  /** Dato al lado: «480.00 MXN». */
  note?: string;
  onChange?: (v: boolean) => void;
  style?: React.CSSProperties;
}
export declare function Radio(props: RadioProps): JSX.Element;
