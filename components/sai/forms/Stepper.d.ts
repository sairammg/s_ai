/** Contador para cantidades chicas y discretas. Hasta 20 unidades; arriba de eso, campo numérico. */
export interface StepperProps {
  value?: number;
  unit?: string;
  min?: number;
  max?: number;
  onChange?: (v: number) => void;
  style?: React.CSSProperties;
}
export declare function Stepper(props: StepperProps): JSX.Element;
