/** Pasos de un formulario. Tres como máximo, y el paso se nombra: «paso 2 de 3 · pago». */
export interface FormStepsProps {
  steps?: string[];
  current?: number;
  style?: React.CSSProperties;
}
export declare function FormSteps(props: FormStepsProps): JSX.Element;
