/**
 * El mapa de dominio: seis ejes, cuatro anillos. Se conserva de V2 sin cambios.
 */
export interface DomainMapProps {
  /** Seis nombres de bloque. Se pintan en overline a 15px con +1.6 de tracking. */
  axes?: string[];
  /** Seis valores 0–100, en el mismo orden. */
  values?: number[];
  /** Qué es cada punto: azul donde el motor verificó, lavanda donde hubo inferencia,
   *  menta donde el bloque está cerrado, apagado donde no hay datos suficientes. */
  kinds?: Array<'motor' | 'inferido' | 'cerrado' | 'sinDatos'>;
  size?: number;
  style?: React.CSSProperties;
}
export declare function DomainMap(props: DomainMapProps): JSX.Element;
