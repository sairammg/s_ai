/**
 * La barra de dominio. Vacía queda plana, para que cero y empezado no se
 * confundan.
 *
 * Fase 2: pasa de `azul` a `verificado` — una barra de dominio es la medida
 * comprobada contra el banco, no una señal ni un enlace.
 * Fase 4: gana `nombre`, el nombre accesible.
 */
export interface ProgressBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 0–100. */
  value?: number;
  /** La etiqueta VISIBLE, a la izquierda del valor. */
  label?: string;
  /**
   * El nombre accesible, cuando la etiqueta visible vive fuera del componente.
   *
   * Sin `label` ni `nombre`, un lector de pantalla anuncia «barra de progreso,
   * 44» sin decir de qué. axe lo marca como violación seria
   * (`aria-progressbar-name`), y en Progreso pasaba trece veces: el nombre del
   * tema se escribe en su propia línea encima de la barra, así que no se le
   * pasaba `label` para no repetirlo en pantalla — y quedaba sin nombre.
   */
  nombre?: string;
  /** El valor escrito, a la derecha: «44 %». */
  valueLabel?: string;
  /** Alto de la pista en px. Entra como variable CSS. */
  height?: number;
}
export declare function ProgressBar(props: ProgressBarProps): JSX.Element;
